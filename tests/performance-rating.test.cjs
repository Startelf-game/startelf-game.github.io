"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
require("../performance-rating.js");
const R=globalThis.StartelfPerformance;
const keys=Object.keys(R.names);

function prepare(level){
  const attributes=Object.fromEntries(keys.map(key=>[key,level]));
  const s={world:{day:20300},stats:[level,level,level],dribbling:level,standards:[level,level,level],energy:100,life:{fatigue:0}};
  return {s,attributes};
}
function play(s,physical,role,note,extra={}){
  const m={done:true,starter:true,rating:note,minutes:90,seed:++s.world.day,...extra};
  return [R.settle(s,m,physical,role,{opponent:65,season:"2025/26"}),m];
}

test("all playable positions approach 90 in five full 9.0 performances, and can reach 99",()=>{
  for(const role of ["ST","AM","DM","CM","LW","RW","LB","RB","CB"]){
    const {s,attributes}=prepare(60),levels=[];
    for(let i=0;i<5;i++){
      const outcome=play(s,attributes,role,9)[0];
      levels.push(outcome.to);
      assert(outcome.to>outcome.from,JSON.stringify(levels));
    }
    const now=R.current(s,attributes,role);
    assert(now.overall>=89&&now.overall<=92,JSON.stringify({role,levels}));
    assert.equal(R.overall(now.attributes,role),now.overall);
    assert(now.attributes.finishing>74);
    assert(now.attributes.control>74);
    assert.equal(s.stats[0],60);
    assert.equal(R.labels[now.form],"Form seines Lebens");
    for(let i=0;i<5;i++)play(s,attributes,role,10);
    assert.equal(R.current(s,attributes,role).overall,99);
  }
});

test("five poor performances pull a 90-rated player down near 54, but tiny cameos do not",()=>{
  const {s,attributes}=prepare(90);
  for(let i=0;i<5;i++)play(s,attributes,"ST",9);
  for(let i=0;i<5;i++)play(s,attributes,"ST",i%2?5:5.5);
  assert(R.current(s,attributes,"ST").overall<=57);
  const starting=prepare(60);
  for(let i=0;i<5;i++)play(starting.s,starting.attributes,"AM",9,{minutes:1});
  assert(R.current(starting.s,starting.attributes,"AM").overall<65);
  assert.equal(R.current(starting.s,starting.attributes,"AM").form,4);
});

test("severe injuries cause an immediate decrease and a good comeback restores the rating",()=>{
  const {s,attributes}=prepare(60);
  for(let i=0;i<5;i++)play(s,attributes,"ST",9);
  const peak=R.current(s,attributes,"ST");
  s.life.injury={severity:3};
  const injured=R.current(s,attributes,"ST");
  assert(peak.overall-injured.overall>=21);
  assert(peak.attributes.pace-injured.attributes.pace>peak.attributes.finishing-injured.attributes.finishing);
  R.returnFromInjury(s,s.life.injury,peak.overall);
  s.life.injury=null;
  assert(R.current(s,attributes,"ST").overall<peak.overall-15);
  for(let i=0;i<5;i++)play(s,attributes,"ST",9.1);
  assert(R.current(s,attributes,"ST").overall>=peak.overall-1);
  assert(s.performanceRating.records.comeback?.rating>=89);
});

test("role actions strengthen relevant attributes and training helps stabilize form and rehabilitation",()=>{
  const scorer=prepare(61),provider=prepare(61);
  for(let i=0;i<5;i++){
    play(scorer.s,scorer.attributes,"ST",8.5,{goals:2,sceneShots:4});
    play(provider.s,provider.attributes,"AM",8.5,{assists:2,completedPasses:9});
  }
  const striker=R.current(scorer.s,scorer.attributes,"ST"),creator=R.current(provider.s,provider.attributes,"AM");
  assert(striker.attributes.finishing>striker.attributes.passing);
  assert(creator.attributes.passing>creator.attributes.finishing);
  assert(creator.attributes.finishing>creator.base.finishing);
  R.returnFromInjury(provider.s,{severity:3},creator.overall);
  const without=structuredClone(provider.s);
  R.train(provider.s,65);
  R.train(without,0);
  assert(provider.s.performanceRating.stability>without.performanceRating.stability);
  assert(provider.s.performanceRating.comeback.impact<without.performanceRating.comeback.impact);
});

test("settlement remains idempotent when a completed match and its career are reloaded",()=>{
  const {s,attributes}=prepare(59),[result,m]=play(s,attributes,"DM",8.8,{actionsDone:{defense:3}});
  assert(result.changes.some(([k,a,b])=>k==="tackling"&&a<b));
  const resumed=JSON.parse(JSON.stringify(s)),match=JSON.parse(JSON.stringify(m));
  assert.equal(R.settle(resumed,match,attributes,"DM",{season:"2025/26"}),null);
  delete match.performanceSettled;
  assert.equal(R.settle(resumed,match,attributes,"DM",{season:"2025/26"}),null);
  assert.deepEqual(resumed.performanceRating,s.performanceRating);
});

test("the computer can break through and slump while ordinary players converge near their own base",()=>{
  const samples=n=>Array.from({length:10},(_,i)=>[i,0,0,90,n]);
  const level=(base,start,n)=>Array.from({length:10}).reduce(x=>R.crewLevel(base,x,R.summarize(samples(n),true)),start);
  assert(level(68,68,88)>=88);
  assert(level(94,94,49)<=80);
  assert(level(48,48,62)<52);
  assert(level(88,88,62)>85);
  assert(level(99,99,62)<96);
  assert(level(88,88,96)>=98.5);
});

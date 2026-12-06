const assert=require("node:assert/strict");
const test=require("node:test");
require("../match-environment.js");
require("../match-pass.js");
const E=globalThis.StartelfMatchEnvironment;
const P=globalThis.StartelfMatchPass;
const day=(month,d=15)=>Date.UTC(2026,month-1,d)/86400000;

test("simulated weather has all four seasons, opposite hemispheres and local temperatures",()=>{
  for(const [month,season] of [[4,0],[7,1],[10,2],[1,3]]){
    const north=E.make({day:day(month),seed:120,venue:"Innsbruck",country:"Österreich"});
    const south=E.make({day:day(month),seed:120,venue:"São Paulo",country:"Brasilien"});
    assert.equal(north.season,season);
    assert.equal(south.season,(season+2)%4);
    assert(north.altitude>=600);
  }
  const opts={day:day(12),seed:1,venue:"Innsbruck",country:"Österreich"};
  const cold=E.make(opts),hot=E.make({...opts,venue:"Riyadh",country:"Saudi-Arabien"});
  assert(cold.temp<hot.temp-15);
  assert.deepEqual(E.make(opts),cold);
  assert.deepEqual(E.at(JSON.parse(JSON.stringify(cold)),53),E.at(cold,53));
});

test("weather variants and match lighting evolve with bounded gradual changes",()=>{
  const seen=new Set(),lights=new Set();
  for(let m=1;m<=12;m++)for(let seed=0;seed<220;seed++){
    const env=E.make({day:day(m),seed,country:seed%2?"Österreich":"Brasilien",rating:51,tier:3});
    seen.add(env.first);
    for(const minute of [0,20,45,63,90]){
      const a=E.at(env,minute),b=E.at(env,minute+1);
      assert(Math.abs(a.rain-b.rain)<.09);
      assert(Math.abs(a.snow-b.snow)<.09);
      assert(a.cover<=.58);
      lights.add(a.light);
      if(env.first==="snow"&&minute===0)assert(a.winterBall);
    }
  }
  assert.deepEqual([...seen].sort(),Object.keys(E.labels).sort());
  assert(lights.has("Morgen")&&lights.has("Mittag")&&lights.has("Nachmittag")&&lights.has("Abendlicht")&&lights.has("Nacht"));
  const expected=[[48,4,false,"local"],[67,2,false,"medium"],[83,1,false,"large"],[71,1,true,"arena"]];
  for(const [rating,tier,major,stadium] of expected)assert.equal(E.make({day:day(7),seed:3,rating,tier,major}).stadium,stadium);
});

test("graphics profile chooses bounded detail, resolution and frame cap",()=>{
  assert.equal(E.quality("auto",{hardwareConcurrency:2,deviceMemory:2},320).fps,30);
  assert.equal(E.quality("auto",{hardwareConcurrency:8,deviceMemory:8},393).level,"medium");
  assert.equal(E.quality("auto",{hardwareConcurrency:8,deviceMemory:8},1280).level,"high");
  assert(E.quality("ultra").particles>E.quality("low").particles);
  assert.deepEqual(E.clean({quality:"unknown",play:130,crowd:0,weather:-5}),{quality:"auto",play:100,crowd:0,weather:0});
});

test("tap selection uses screen positions and keeps gesture power with the chosen target",()=>{
  const view={ox:160,oy:52,scale:4.7,scaleY:6.7};
  const players=[{id:0,x:0,y:49,team:"home"},{id:1,x:0,y:32,team:"home"},{id:2,x:0,y:26,team:"home"},{id:3,x:12,y:14,team:"away"}];
  const bounds={width:320,height:670};
  assert.equal(P.receiverAt(players,view,{x:160,y:217},bounds),2);
  assert.equal(P.receiverAt(players,view,{x:160,y:266},bounds),1);
  assert.equal(P.receiverAt(players,view,{x:215,y:144},bounds),null);
  const a=P.aim({x:0,y:40},players[2],{ux:1,uy:0,p:.63,action:"pass"});
  assert.deepEqual(a,{ux:0,uy:-1,p:.63,action:"pass",target:2});
});

test("only teammates in the ball lane make physically suitable dummy or sidestep reactions",()=>{
  const b={x:0,y:24,z:0,vx:0,vy:-15,vz:0};
  const path=Array.from({length:8},(_,i)=>({x:0,y:24-1.5*(i+1),z:0,t:(i+1)/10}));
  const front={x:0,y:20,id:1},second={x:0,y:17,id:2};
  for(const [p,type] of [[front,"dummy"],[second,"hop"]]){
    const reaction=P.reaction(p,b,path);
    assert.equal(reaction.type,type);
    p.passReaction={...reaction,start:0,end:reaction.arrival+.29,crossing:reaction.arrival};
    assert(P.clears(p,{x:0,y:p.y,z:0},reaction.arrival));
    assert(!P.clears(p,{x:.9,y:p.y,z:.8},reaction.arrival));
  }
  assert.equal(P.reaction({x:4,y:19,id:3},b,path),null);
  assert.equal(P.reaction({x:0,y:23.7,id:3},b,path.slice(0,1)),null);
});

test("the automatic mobile graphics profile draws at Retina resolution within the pixel budget",()=>{
  const preset=E.quality("auto",{hardwareConcurrency:8,deviceMemory:8},393);
  assert.equal(E.pixelRatio(preset,3,393,780),3);
  assert.equal(E.pixelRatio(E.quality("low"),3,393,780),2);
  assert(E.pixelRatio(E.quality("ultra"),4,660,1750)<2);
});

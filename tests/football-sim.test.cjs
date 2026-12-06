"use strict";

const assert=require("node:assert/strict");
const test=require("node:test");
require("../football-sim.js");
require("../football-scenes.js");
const F=globalThis.StartelfFootball,S=globalThis.StartelfScenes;

function rng(seed){
  let n=seed>>>0;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
const team=(side,rating=68)=>({
  formation:"4-3-3",rating,attack:54,
  pool:F.slotRoles.map((role,i)=>({
    id:side+i,role,rating,form:54,fitness:94,trust:65,
    attributes:F.traits(rating,role,rng(211+i)),
  })),
});
const context={role:"ST",own:68,rival:68,attack:54,finishing:69,passing:66,form:55,minute:24,score:0,formation:"4-3-3",minutes:90,start:0,end:90};

test("a single ledger determines scores, multiple goals, assists and own goals",()=>{
  const plan=F.prepare(team("a"),team("b"),{seed:55,rng});
  const [shooter,creator]=F.pitch(plan.sides[0].lineup,20).filter(p=>p.role!=="GK");
  const opponent=F.pitch(plan.sides[1].lineup,20).find(p=>p.role==="CB");
  const events=[
    [10,0,shooter.id,creator.id,180,"goal","open",null],
    [20,0,shooter.id,null,760,"goal","penalty",null],
    [30,0,shooter.id,creator.id,310,"goal","open",null],
    [40,0,creator.id,shooter.id,100,"own","corner",opponent.id],
  ];
  const r=F.settle(plan.sides,events,237,rng);
  assert.deepEqual(r.score,[4,0]);
  assert.deepEqual(r.own,[1,0]);
  assert.deepEqual(r.goals.at(-1),[40,0,opponent.id,null,"own"]);
  assert.equal(r.rows[0].find(x=>x.id===shooter.id).g,3);
  assert.equal(r.rows[0].find(x=>x.id===shooter.id).a,0);
  assert.equal(r.rows[0].find(x=>x.id===creator.id).a,2);
  assert.equal(r.rows[0].find(x=>x.id===creator.id).xa,490);
});

test("players on the pitch account for all simulated chances and minutes",()=>{
  const bits={...team("a").pool[14],id:"player",start:61,minutes:29};
  for(let seed=1;seed<=180;seed++){
    const plan=F.prepare(team("a"),team("b"),{seed,rng,provided:{side:0,player:bits}});
    for(const minute of [1,45,61,62,90]){
      assert.equal(F.pitch(plan.sides[0].lineup,minute).length,11);
      assert.equal(F.pitch(plan.sides[1].lineup,minute).length,11);
    }
    const result=F.settle(plan.sides,plan.chances,seed,rng);
    assert.equal(result.rows[0].find(x=>x.id==="player").minutes,29);
    for(const chance of plan.chances){
      const ids=F.pitch(plan.sides[chance[1]].lineup,chance[0]).map(x=>x.id);
      assert.ok(ids.includes(chance[2]));
      if(chance[3]){
        assert.ok(ids.includes(chance[3]));
        assert.notEqual(chance[2],chance[3]);
      }
    }
    result.rows.forEach((rows,i)=>{
      assert.equal(rows.reduce((n,x)=>n+x.g,0)+result.own[i],result.score[i]);
      assert.ok(rows.reduce((n,x)=>n+x.a,0)<=result.score[i]-result.own[i]);
    });
    const scenes=S.chooseSlots(plan,0,{...context,start:61,end:90,minutes:29},rng(seed));
    assert.ok(scenes.every(x=>x.minute>61&&x.minute<90));
  }
});

test("the player position changes distance and type of open-play opportunities",()=>{
  const results={};
  for(const role of F.playable){
    const roll=rng(553201);
    const plays=Array.from({length:2500},()=>S.descriptor({...context,role},roll));
    results[role]=plays;
    assert.ok(new Set(plays.map(p=>p.title)).size>=12);
    for(const p of plays)assert.ok(Math.abs(Math.hypot(p.x,p.y)-p.distance)<.001);
  }
  assert.ok(results.ST.filter(p=>p.distance>=5&&p.distance<=25).length>1700);
  for(const role of ["CM","AM","DM"]){
    assert.ok(results[role].filter(p=>p.distance>=20&&p.distance<=55).length>1775);
  }
  for(const role of ["LW","RW"]){
    const sign=role==="LW"?-1:1;
    assert.ok(results[role].every(p=>Math.sign(p.x)===sign));
  }
  assert.ok(results.CB.filter(p=>p.category==="defense").length>1400);
  assert.equal(S.descriptor({...context,role:"CB",opponent:true},rng(24)).defense,true);
  assert.ok(S.points("defense","block")>S.points("finish","block"));
  assert.ok(S.points("build","assist")>S.points("finish","assist"));
});

test("ice-cold form and weak finishing yield fewer goals than an in-form striker",()=>{
  const baseline=team("a"),rival=team("b");
  function run(form,finishing){
    let goals=0;
    for(let i=1;i<=1800;i++){
      const provided={...baseline.pool[13],id:"player",rating:70,form,minutes:90,start:0,
        attributes:{...baseline.pool[13].attributes,finishing,accuracy:finishing,composure:finishing}};
      const plan=F.prepare(baseline,rival,{seed:i*97,rng,provided:{side:0,player:provided}});
      goals+=F.settle(plan.sides,plan.chances,i,rng).rows[0].find(p=>p.id==="player").g;
    }
    return goals;
  }
  const ordinary=run(52,65);
  const sharp=run(52,90);assert.ok(sharp>ordinary*1.15,{sharp,ordinary});
  assert.ok(run(82,65)>ordinary*1.19);
  assert.ok(run(18,65)<ordinary*.85);
});

test("starting positions make room around the ball without moving the keeper or free-kick wall",()=>{
  const move=globalThis.StartelfScenes.spread;
  const carrier={id:0,x:0,y:18};
  const keeper={id:99,keeper:true,x:0,y:2};
  const wall=[{id:10,x:-1.24,y:9},{id:11,x:0,y:9},{id:12,x:1.24,y:9}];
  const runners=[{id:1,x:0,y:18},{id:2,x:0,y:18},{id:13,x:0,y:18}];
  move([carrier,...wall,...runners],keeper,"free");
  assert.deepEqual([carrier.x,carrier.y],[0,18]);
  assert.deepEqual(wall.map(p=>[p.x,p.y]),[[-1.24,9],[0,9],[1.24,9]]);
  assert.deepEqual([keeper.x,keeper.y],[0,2]);
  for(const player of runners){
    assert(Math.hypot(player.x/2.45,(player.y-18)/3.35)>.95);
    assert.deepEqual([player.sx,player.sy],[player.x,player.y]);
  }
});

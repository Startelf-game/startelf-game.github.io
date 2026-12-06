const test=require("node:test");
const assert=require("node:assert/strict");
require("../match-camera.js");
require("../match-pass.js");
require("../match-gesture.js");
const C=StartelfMatchCamera,G=StartelfMatchGesture;
const GW=7.6,GH=2.65,b={x:1,y:18};

function path(start,end,ms,arc=0,count=12){
  const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
  return Array.from({length:count+1},(_,i)=>{
    const t=i/count,bend=Math.sin(Math.PI*t)*arc;
    return {x:start.x+dx*t-dy/length*bend,y:start.y+dy*t+dx/length*bend,t:ms*t};
  });
}
function scene(kind="open",ball=b){
  const players=[
    {id:0,team:"home",x:ball.x,y:ball.y+1.6},
    {id:1,team:"home",x:-12,y:14,figureHeight:28},
    {id:2,team:"home",x:12,y:9,figureHeight:30},
  ];
  return {kind,b:ball,players,actions:0,view:{camera:C.frame(393,800,ball,players,GW,GH),width:393,height:800}};
}

test("a fast short flick has more power than a long slow swipe",()=>{
  const q={x:160,y:250};
  const short=G.measure(path(q,{x:160,y:118},72),393);
  const slow=G.measure(path(q,{x:160,y:18},800),393);
  assert(short.p>slow.p+.55);
  const sameFast=G.measure(path(q,{x:160,y:118},66),393);
  const sameSlow=G.measure(path(q,{x:160,y:118},440),393);
  assert(sameFast.p>sameSlow.p+.55);
  assert(Math.abs(G.measure(path(q,{x:160,y:190},100),393).p-G.measure(path(q,{x:160,y:70},300),393).p)<1e-8);
  assert.equal(G.measure(path(q,{x:160,y:245},72),393),null);
  assert(G.measure(path(q,{x:160,y:118},550,0,1),393).p<.20);
});

test("automatic play distinguishes a shot, a pass to an actual teammate and a dribble",()=>{
  const s=scene(),v=s.view.camera,start=C.project(v,b.x,b.y,.13);
  const net=C.project(v,5,0,1.22),mate=C.project(v,-12,14,.9);
  const shot=G.read(s,path(start,net,260),GW,GH);
  assert.equal(shot.action,"shot");
  assert(Math.abs(b.x-b.y*shot.ux/shot.uy-5)<1e-7);
  const quick=G.read(s,path(start,{x:start.x+(net.x-start.x)*.16,y:start.y+(net.y-start.y)*.16},30),GW,GH);
  assert.equal(quick.action,"shot");
  assert(quick.p>shot.p);
  const pass=G.read(s,path(start,mate,290),GW,GH);
  assert.equal(pass.action,"pass");
  assert.equal(pass.target,1);
  const space=C.project(v,3,20,0);
  assert.equal(G.read(s,path(start,space,300),GW,GH).action,"dribble");
});

test("a penalty is a shot and a corner aimed at a teammate is a pass",()=>{
  const penalty=scene("penalty",{x:0,y:11}),v=penalty.view.camera;
  assert.equal(G.read(penalty,path(C.project(v,0,11,.13),C.project(v,-12,14,1),270),GW,GH).action,"shot");
  const corner=scene("corner",{x:-33,y:.72}),c=corner.view.camera;
  assert.equal(G.read(corner,path(C.project(c,-33,.72,.13),C.project(c,-12,14,1),330),GW,GH).target,1);
});

test("drawn bows turn the flight in opposite directions and retain the intended landing line",()=>{
  const s=scene(),v=s.view.camera,start=C.project(v,b.x,b.y,.13),net=C.project(v,5,0,1.22);
  const right=G.read(s,path(start,net,180,28),GW,GH),left=G.read(s,path(start,net,180,-28),GW,GH);
  const straight=G.read(s,path(start,net,180),GW,GH);
  assert(right.curve>.22&&left.curve<-.22);
  assert.equal(Math.abs(straight.curve),0);
  for(const aim of [right,left]){
    const spin=-aim.curve*6.2,speed=31,distance=18,vz=.65;
    const angle=-G.bendOffset(distance,speed,vz,spin);
    const ball={x:0,y:0,z:.05,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),vz,spin};
    while(ball.x<distance*.53&&Math.hypot(ball.vx,ball.vy)>3)G.advance(ball,1/120);
    assert(Math.abs(ball.y)>.33&&ball.y*aim.curve>0);
    while(ball.x<distance&&Math.hypot(ball.vx,ball.vy)>3)G.advance(ball,1/120);
    assert(Math.abs(ball.y)<.06);
  }
});

test("a motionless release leaves a sampled swiping speed intact",()=>{
  const points=[];
  for(const p of path({x:30,y:30},{x:120,y:20},125))G.append(points,p);
  const held=G.measure(points,393);
  G.append(points,{x:120,y:20,t:410});
  assert.equal(G.measure(points,393).p,held.p);
});

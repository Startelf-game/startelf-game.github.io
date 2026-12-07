const test=require("node:test");
const assert=require("node:assert/strict");
require("../match-camera.js");
require("../match-physics.js");
require("../match-pass.js");
const C=globalThis.StartelfMatchCamera;
const P=globalThis.StartelfMatchPass;
const {goal,bar}=StartelfMatchPhysics.pitch;

const ball={x:7,y:21.5};
const players=[{x:7,y:23.1,id:0,team:"home"},{x:-5,y:12,id:1,team:"home"},{x:17,y:22,id:2,team:"home"}];
const fit=(width=393,height=760,b=ball,roster=players)=>C.frame(width,height,b,roster,goal,bar);

test("ground projection reverses across the playable area with depth-dependent sizes",()=>{
  const v=fit();
  for(const p of [{x:-goal,y:0},{x:33,y:12},ball,...players]){
    const screen=C.project(v,p.x,p.y);
    const ground=C.ground(v,screen.x,screen.y);
    assert(Math.abs(ground.x-p.x)<1e-8);
    assert(Math.abs(ground.y-p.y)<1e-8);
  }
  assert(C.project(v,0,26).scale>C.project(v,0,0).scale);
  assert(C.project(v,0,0,bar).y<C.project(v,0,0).y);
});

test("the closer perspective keeps the ball, active player and goal on screen across layouts",()=>{
  const scenarios=[
    {b:ball,roster:players},
    {b:{x:-33,y:.72},roster:[{id:0,x:-33,y:2},{id:1,x:12,y:14},{id:2,x:22,y:7}]},
    {b:{x:12,y:68},roster:[{id:0,x:12,y:68.65},{id:1,x:-21,y:62},{id:2,x:22,y:75}]},
  ];
  for(const [w,h] of [[320,510],[393,760],[660,610],[600,290]]){
    for(const {b,roster} of scenarios){
      const v=fit(w,h,b,roster);
      const {x,y}=roster[0],head=C.project(v,x,y,1.77),feet=C.project(v,x,y);
      for(const p of [C.project(v,b.x,b.y),C.project(v,-goal,0,bar),C.project(v,goal,0,bar),
                      head]){
        assert(p.x>8&&p.x<w-8);
        assert(p.y>20&&p.y<h-20);
      }
      assert(v.eyeZ<6&&v.pitch<.56);
      assert(feet.y-head.y>Math.min(w,h)*.10);
    }
  }
});

test("the visible goal mouth maps back to its actual width and height",()=>{
  const v=fit(),target=C.project(v,-3.1,0,1.52),hit=C.goalPoint(v,target.x,target.y);
  assert(Math.abs(hit.x+3.1)<1e-8);
  assert(Math.abs(hit.z-1.52)<1e-8);
});

test("the pass target uses the same projected position as its on-screen player",()=>{
  const v=fit(),bounds={width:393,height:760};
  const receiver=C.project(v,players[1].x,players[1].y);
  assert.equal(P.receiverAt(players,{camera:v},{x:receiver.x,y:receiver.y-10},bounds),1);
  assert.equal(P.receiverAt(players,{camera:v},{x:6,y:6},bounds),null);
});

test("close rebounds keep the ball and controlled player clear of the HUD",()=>{
  for(const [w,h,header] of [[320,553,108],[393,760,112],[660,610,72]]){
    for(const x of [-16,0,16]){
      const b={x,y:8.5};
      const close=[
        {id:0,team:"home",x,y:10},{id:1,team:"home",x:x-10,y:11},
        {id:2,team:"home",x:x+8,y:20},{id:10,team:"away",x:x+3,y:6},
      ];
      const v=C.frame(w,h,b,close,goal,bar,header);
      const touch=C.project(v,b.x,b.y);
      assert(touch.y>h*.45&&touch.y<h*.74);
      const body=C.project(v,close[0].x,close[0].y,1.9);
      assert(body.x>10&&body.x<w-10&&body.y>header&&body.y<h*.90);
    }
  }
});

test("orbit, pan and pinch keep the camera transform invertible",()=>{
  const base=fit(),moved=C.pan(base,{x:190,y:400},{x:230,y:444});
  assert(Math.hypot(moved.x-base.x,moved.y-base.y)>1);
  const zoom=C.zoom(moved,1.7,{x:196,y:420});
  assert(zoom.distance<moved.distance);
  const a=C.ground(moved,196,420),b=C.ground(zoom,196,420);
  assert(Math.hypot(a.x-b.x,a.y-b.y)<1e-8);
  const side=C.change(zoom,{yaw:Math.PI*.78,pitch:.49});
  const q=C.project(side,ball.x,ball.y,1.12);
  const result=C.ground(side,q.x,q.y,1.12);
  assert(Math.hypot(result.x-ball.x,result.y-ball.y)<1e-8);
});

test("camera smoothing crosses the orbit seam along the shortest arc",()=>{
  const start=C.change(fit(),{yaw:Math.PI-.07}),end=C.change(start,{yaw:-Math.PI+.09,x:9});
  const mid=C.approach(start,end,1/60);
  assert(Math.abs(mid.yaw)>3);
  assert(mid.x>start.x&&mid.x<end.x);
  let rig=mid;
  for(let i=0;i<12;i++)rig=C.approach(rig,end,1/60);
  assert.equal(rig,end);
});

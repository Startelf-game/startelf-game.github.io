const test=require("node:test");
const assert=require("node:assert/strict");
require("../match-camera.js");
require("../match-pass.js");
const C=globalThis.StartelfMatchCamera;
const P=globalThis.StartelfMatchPass;

const ball={x:7,y:21.5};
const players=[{x:7,y:23.1,id:0,team:"home"},{x:-5,y:12,id:1,team:"home"},{x:17,y:22,id:2,team:"home"}];
const fit=(width=393,height=760,b=ball,roster=players)=>C.frame(width,height,b,roster,7.6,2.65);

test("ground projection reverses across the playable area with depth-dependent sizes",()=>{
  const v=fit();
  for(const p of [{x:-7.6,y:0},{x:33,y:12},ball,...players]){
    const screen=C.project(v,p.x,p.y);
    const ground=C.ground(v,screen.x,screen.y);
    assert(Math.abs(ground.x-p.x)<1e-8);
    assert(Math.abs(ground.y-p.y)<1e-8);
  }
  assert(C.project(v,0,26).scale>C.project(v,0,0).scale);
  assert(C.project(v,0,0,2.65).y<C.project(v,0,0).y);
});

test("perspective keeps the kick origin, receivers and goal on screen across layouts",()=>{
  const scenarios=[
    {b:ball,roster:players},
    {b:{x:-33,y:.72},roster:[{x:-33,y:2},{x:12,y:14},{x:22,y:7}]},
    {b:{x:12,y:68},roster:[{x:14,y:70},{x:-21,y:62},{x:22,y:75}]},
  ];
  for(const [w,h] of [[320,510],[393,760],[660,610],[600,290]]){
    for(const {b,roster} of scenarios){
      const v=fit(w,h,b,roster);
      for(const p of [C.project(v,b.x,b.y),C.project(v,-7.6,0,2.65),C.project(v,7.6,0,2.65),
                      ...roster.map(p=>C.project(v,p.x,p.y,1.75))]){
        assert(p.x>8&&p.x<w-8);
        assert(p.y>20&&p.y<h-20);
      }
    }
  }
});

test("the stroke aims forward and only its length controls power",()=>{
  const v=fit(),start=C.project(v,ball.x,ball.y),target=C.project(v,-4,0);
  const end=factor=>({x:start.x+(target.x-start.x)*factor,y:start.y+(target.y-start.y)*factor});
  const short=C.aim(v,ball,start,end(.13),393),long=C.aim(v,ball,start,end(.8),393);
  assert(short&&long);
  assert(short.p>0&&long.p>short.p);
  assert(short.ux<0&&short.uy<0);
  assert(Math.abs(short.ux-long.ux)<1e-8);
  assert(Math.abs(ball.x-ball.y*short.ux/short.uy+4)<1e-8);
  assert.equal(C.aim(v,ball,start,{x:start.x,y:start.y-6},393),null);
  assert.equal(C.aim(v,ball,start,end(10),393).p,1);
});

test("the pass target uses the same projected position as its on-screen player",()=>{
  const v=fit(),bounds={width:393,height:760};
  const receiver=C.project(v,players[1].x,players[1].y);
  const direction=C.aim(v,ball,C.project(v,ball.x,ball.y),receiver,bounds.width);
  assert.equal(P.receiverAt(players,{camera:v},{x:receiver.x,y:receiver.y-10},bounds),1);
  assert.equal(P.receiverAt(players,{camera:v},{x:6,y:6},bounds),null);
  const pass=P.aim(ball,players[1],direction);
  assert.equal(pass.target,1);
  assert.equal(pass.p,direction.p);
});

test("close rebounds keep the ball and passing options in the playable center",()=>{
  for(const [w,h,header] of [[320,553,108],[393,760,112],[660,610,72]]){
    for(const x of [-16,0,16]){
      const b={x,y:8.5};
      const close=[
        {id:0,team:"home",x,y:10},{id:1,team:"home",x:x-10,y:11},
        {id:2,team:"home",x:x+8,y:20},{id:10,team:"away",x:x+3,y:6},
      ];
      const v=C.frame(w,h,b,close,7.6,2.65,header);
      const touch=C.project(v,b.x,b.y);
      assert(touch.y>h*.45&&touch.y<h*.74);
      for(const player of close){
        const body=C.project(v,player.x,player.y,1.9);
        assert(body.x>10&&body.x<w-10&&body.y>header&&body.y<h*.90);
      }
    }
  }
});

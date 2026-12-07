const test=require("node:test");
const assert=require("node:assert/strict");
require("../match-physics.js");
const F=StartelfMatchPhysics,{pitch}=F;
const mps=(action,p,attributes)=>F.speedFor({action,p},attributes);

test("launch speed covers the expected metered range and attributes affect shots",()=>{
  const low=mps("pass",.02)*3.6,hard=mps("pass",1)*3.6;
  assert(low>=5&&low<=15);assert(hard>=55&&hard<=85.2);
  assert(mps("shot",.02)*3.6>=47);
  assert(mps("shot",.65)*3.6>96);
  assert(mps("shot",1,{power:95})*3.6<=140.1);
  assert(mps("shot",1,{power:95})-mps("shot",1,{power:55})>=1.2);
});

test("a fast ball reaches goal promptly from 5, 20 and 30 metres",()=>{
  for(const [d,limit] of [[5,.16],[20,.61],[30,.95]]){
    const aim={action:"shot",p:1,distance:d,ux:0,uy:-1,curve:.55,height:1.75,profile:"curl"};
    const b={x:0,y:d,...F.launch(aim,F.speedFor(aim))};
    const target=F.planePrediction(b,-pitch.ball,limit);
    assert(target&&target.time<limit);
    assert(Math.abs(target.x)<.14&&Math.abs(target.z+pitch.ball-1.75)<.17);
  }
});

test("near and far post and crossbar register swept collisions and angle-dependent rebounds",()=>{
  const x=pitch.goal+pitch.post;
  const high=pitch.bar+pitch.post-pitch.ball;
  for(const [pos,name] of [[{x,z:.4},"right"],[{x:-x,z:1.03},"left"],[{x:-.4,z:high},"bar"]]){
    const a={...pos,y:.32},b={...pos,y:-.10,vx:2,vy:-36,vz:3,spin:1};
    const impact=F.barHit(a,b);
    assert(impact&&impact.part===name);
    F.deflect(b,impact,.72);
    assert(b.vy>0);assert(Math.abs(b.vx)>0);
  }
});
test("the full ball crosses the clear 7.32 m by 2.44 m mouth before a goal is awarded",()=>{
  assert.equal(pitch.goal*2,7.32);assert.equal(pitch.bar,2.44);
  assert.equal(F.crossing({x:0,y:.15,z:0},{x:0,y:-.06,z:0}),null);
  assert(F.crossing({x:3.5,y:.15,z:0},{x:3.5,y:-.14,z:0}).goal);
  assert(!F.crossing({x:3.64,y:.15,z:0},{x:3.64,y:-.14,z:0}).goal);
  assert(!F.crossing({x:0,y:.15,z:2.33},{x:0,y:-.14,z:2.33}).goal);
});
test("a high net contact pushes the roof and the rear net retains different impact speeds",()=>{
  const shot=(speed,x=1)=>({x,y:-1.84,z:.18,vx:2,vy:-speed,vz:.1,spin:0});
  const fast=shot(31,2),slow=shot(13,-1),a=F.netContact(fast),b=F.netContact(slow);
  assert(a&&b&&a.speed>b.speed&&a.x!==b.x);
  assert(fast.vy>0&&fast.vy<9);
  const upper={x:0,y:-.68,z:2.25,vx:.5,vy:-3,vz:6,spin:0};
  assert.equal(F.netContact(upper).side,"roof");assert(upper.vz<0);
});

test("the offline mesh pages contain complete indexed animation frames and metre-scaled standing figures",()=>{
  const fs=require("node:fs"),path=require("node:path"),zlib=require("node:zlib");
  const directory=path.join(__dirname,"../match-art");
  const poses=JSON.parse(fs.readFileSync(path.join(directory,"mesh-motion.json"),"utf8"));
  const pages=Array.from({length:3},(_,i)=>zlib.inflateSync(fs.readFileSync(path.join(directory,`mesh-${i}.deflate`))));
  for(const [name,[group,start,indices,material,offset,count,frames]] of Object.entries(poses)){
    const bytes=pages[group];
    assert(start+2*indices<=material&&material+count<=offset&&offset+count*frames*10<=bytes.length,name);
    assert(frames>=3&&indices%3===0,name);
    for(let i=0;i<indices;i++)assert(bytes.readUInt16LE(start+i*2)<count,name);
    if(name==="idle"){
      let max=0;
      for(let i=0;i<count;i++){
        const lo=bytes[offset+count*frames*4+i],hi=bytes[offset+count*frames*5+i];
        const value=(lo|(hi<<8))<<16>>16;
        max=Math.max(max,value/8192);
      }
      assert(max>1.65&&max<1.88);
    }
  }
});

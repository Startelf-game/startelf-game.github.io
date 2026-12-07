/* Render the recorded outcome; replay never participates in match settlement. */
"use strict";
globalThis.StartelfTrainerHighlight=(()=>{
  const R=StartelfMatchRender,C=StartelfMatchCamera,F=StartelfMatchPhysics,Field=F.pitch;
  const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function play(canvas,m,entry,kits,environment,rng,done){
    const [minute,side,shooter,creator,,outcome,kind]=entry.event,r=rng(m.seed+minute*971),ctx=canvas.getContext("2d");
    const mid=R.mount(canvas),env=StartelfMatchEnvironment.at(environment,minute);
    const config=StartelfMatchEnvironment.read(),preset=StartelfMatchEnvironment.quality(config.quality);
    const shooting=kind==="penalty"?{x:0,y:11}:kind==="free"?{x:6-r()*12,y:23}:{x:5-r()*10,y:11+r()*12};
    const roster=[];
    let keeper=null,sender=null,scorer=null;
    for(let i=0;i<2;i++){
      const lineup=StartelfFootball.pitch(m.sides[i].lineup,minute);
      for(const [j,p] of lineup.entries()){
        if(p.role==="GK"){
          if(i!==side)keeper={id:99,personId:p.id,keeper:true,team:"away",x:0,y:.8,angle:Math.PI*.5,name:p.name,skin:"#d3a27c",hair:"#302223",height:191,pose:"ready",walk:0,recover:0};
          continue;
        }
        const x=(j%5-2)*5+(r()-.5)*3,y=6+(j%4)*4+(i===side?3:0)+r()*3;
        const p2={id:i===side&&p.id===shooter?0:roster.length+1,personId:p.id,
          team:i===side?"home":"away",x,y,angle:-Math.PI*.5,name:p.name,number:j+2,
          skin:["#e3b18a","#b47753","#86513e","#d6a47e"][(j+i)%4],hair:"#292229",height:171+j%17,walk:0};
        if(i===side&&p.id===shooter){Object.assign(p2,{...shooting,y:shooting.y+.55});scorer=p2;}
        if(i===side&&p.id===creator)sender=p2;
        roster.push(p2);
      }
    }
    if(!keeper)keeper={id:99,keeper:true,team:"away",x:0,y:.8,angle:Math.PI*.5,name:"Torwart",skin:"#e3bd98",height:190,pose:"ready",walk:0};
    if(!scorer&&roster.length){scorer=roster.find(p=>p.team==="home")||roster[0];Object.assign(scorer,{id:0,x:shooting.x,y:shooting.y+.55});}
    const start=sender?{x:sender.x,y:sender.y-.45}:shooting;
    const targetX=outcome==="save"?.86:outcome==="post"?(r()<.5?-1:1)*Field.goal:
      outcome==="miss"||outcome==="block"?Field.goal+2.7:(r()<.5?-1:1)*(1.6+r()*1.62);
    const targetY=outcome==="save"?.9:outcome==="post"?0:outcome==="block"?4:outcome==="miss"?-2:-1.55;
    const targetZ=kind==="penalty"?.63:.45+r()*1.19;
    const state={players:roster,gk:keeper,b:{...start,z:0,vx:0,vy:0,vz:0,spin:0},kits,preset,environment,weather:env,
      owner:null,drag:null,quiet:matchMedia("(prefers-reduced-motion: reduce)").matches,passTarget:null};
    const started=performance.now();let frame=0,t0=0,lastWidth=0,lastHeight=0,net=false;
    function run(now){
      if(!canvas.isConnected)return;
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height){frame=requestAnimationFrame(run);return;}
      if(width!==lastWidth||height!==lastHeight){
        const dpr=StartelfMatchEnvironment.pixelRatio(preset,devicePixelRatio,width,height);
        const camera=C.frame(width,height,shooting,roster,Field.goal,Field.bar,35);
        const q=C.project(camera,0,0),meter=C.project(camera,0,1);
        state.view={width,height,dpr,pixelW:Math.round(width*dpr),pixelH:Math.round(height*dpr),camera,oy:q.y,
          scale:q.scale,scaleY:meter.y-q.y,rail:clamp(camera.cy-camera.focal*camera.sin/camera.cos+12,42,height*.70)};
        lastWidth=width;lastHeight=height;
      }
      if(!t0&&(R.ready()||now-started>2300))t0=now;
      const t=t0?(now-t0)/1000:0,charge=sender?.75:.38,flight=.62,contact=charge+flight;
      const b=state.b;
      state.motion=null;
      if(t<charge){
        const p=clamp(t/Math.max(.15,charge-.17),0,1);
        Object.assign(b,{x:mix(start.x,shooting.x,p),y:mix(start.y,shooting.y,p),z:.4*Math.sin(Math.PI*p),vx:0,vy:0});
        if(scorer&&t>charge-.15)state.motion={type:"windup",id:scorer.id,time:t-charge+.15,duration:.15,pose:"kick"};
      }else if(t<contact){
        const p=(t-charge)/flight;
        Object.assign(b,{x:mix(shooting.x,targetX,p),y:mix(shooting.y,targetY,p),z:targetZ*p+.68*Math.sin(Math.PI*p),
          vx:(targetX-shooting.x)/flight,vy:(targetY-shooting.y)/flight,spin:.85});
        state.motion={type:"ball"};
        if(scorer){scorer.kick=Math.max(0,.25-(t-charge));scorer.kickPose="kick";}
        keeper.x=outcome==="save"?p*targetX:p*targetX*.22;
        if(p>.64){keeper.pose="dive";keeper.dive=Math.max(.02,.35-(p-.64)*.67);}
      }else{
        const after=t-contact,good=outcome==="goal"||outcome==="own";
        const rebound=outcome==="post"||outcome==="block";
        Object.assign(b,{x:targetX+(rebound?after*1.65:0),y:targetY+(rebound?after*4.6:good?Math.min(.6,after)*.36:0),
          z:Math.max(0,targetZ-after*1.8),vx:0,vy:0});
        if(good&&!net){state.netHit={x:targetX,z:targetZ,speed:30,at:t,side:"back"};net=true;}
        if(after<1.6&&good)state.ending={kind:"goal",at:contact,delay:1.6};
        if(!good){keeper.pose=outcome==="save"?"collect":"save";keeper.dive=0;keeper.recover=Math.max(0,.52-after);}
      }
      state.visualClock=t;
      R.draw(ctx,mid,state,width,height,t,Field);
      if(t<3.1)frame=requestAnimationFrame(run);
      else done?.();
    }
    frame=requestAnimationFrame(run);
    return ()=>cancelAnimationFrame(frame);
  }
  return {play};
})();

/* STARTELF's direct ball gesture and shared match-ball flight. */
"use strict";
globalThis.StartelfMatchGesture=(()=>{
  const C=StartelfMatchCamera,P=StartelfMatchPass;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

  function append(points,point){
    const previous=points.at(-1);
    if(previous&&Math.hypot(point.x-previous.x,point.y-previous.y)<.85)return;
    points.push({...point,t:Math.max(previous?.t??0,point.t)});
    if(points.length>192)points.splice(1,128,...points.slice(1,129).filter((_,i)=>i%2===1));
  }

  function measure(points,width){
    if(points.length<2)return null;
    const start=points[0],end=points.at(-1),dx=end.x-start.x,dy=end.y-start.y,chord=Math.hypot(dx,dy);
    if(chord<7)return null;

    // Measure the last moving part of the swipe. A brief hold before the
    // stroke or at release needn't turn a quick kick into a weak one.
    const cutoff=end.t-125;
    let travel=0,elapsed=0,arcLength=0,signedArea=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);
      const duration=Math.max(2,b.t-a.t);
      const share=clamp((b.t-cutoff)/duration,0,1);
      const movingTime=i===1&&duration>150&&length<=8&&points.length>2?45:duration;
      travel+=length*share;
      elapsed+=movingTime*share;
      arcLength+=length;
      const along=((a.x+b.x-2*start.x)*dx+(a.y+b.y-2*start.y)*dy)/(2*chord*chord);
      const across=(dx*(a.y+b.y-2*start.y)-dy*(a.x+b.x-2*start.x))/(2*chord);
      signedArea+=across*length*clamp(Math.sin(Math.PI*along),0,1);
    }
    const speed=1000*travel/Math.max(14,elapsed)/clamp(width/393,.82,1.42);
    const p=clamp((speed-75)/1375,.04,1);
    const bend=signedArea/(Math.max(arcLength,chord)*Math.max(chord,26));
    const curve=Math.sign(bend)*clamp((Math.abs(bend)-.018)*7.4,0,1);
    return {start,end,p,curve};
  }

  function unit(dx,dy){
    const length=Math.hypot(dx,dy);
    return length>.001?{ux:dx/length,uy:dy/length,distance:length}:null;
  }

  function read(scene,points,goal,bar){
    const view=scene.view,b=scene.b,stroke=measure(points,view.width);
    if(!stroke)return null;
    const {start,end,p,curve}=stroke,ball=C.project(view.camera,b.x,b.y);
    const dx=end.x-start.x,dy=end.y-start.y;
    const tip=C.ground(view.camera,ball.x+dx,ball.y+dy);
    const direction=tip&&unit(tip.x-b.x,tip.y-b.y);
    if(!direction)return null;
    const {ux,uy,distance}=direction;
    const initial=!scene.actions,penalty=initial&&scene.kind==="penalty",corner=initial&&scene.kind==="corner";
    const net=C.goalPoint(view.camera,end.x,end.y);
    const atNet=net&&Math.abs(net.x)<goal+1.1&&net.z>-.7&&net.z<bar+.65;
    const receiverId=penalty||atNet?null:P.receiverAt(scene.players,view,end,{width:view.width,height:view.height});
    const receiver=scene.players.find(other=>other.id===receiverId);
    const receiverAim=receiver&&unit(receiver.x-b.x,receiver.y-b.y);
    if(receiverAim)return {...receiverAim,p,curve,action:"pass",target:receiver.id};

    const goalX=uy<-.04?b.x-b.y*ux/uy:Infinity;
    if(atNet){
      const target=unit(net.x-b.x,-b.y)??direction;
      return {...target,p,curve,action:"shot"};
    }
    const aimedAtGoal=!corner&&(b.y<44||p>=.60)&&Math.abs(goalX)<goal+1.4;
    if(penalty||aimedAtGoal){
      return {...direction,distance:uy<-.04?b.y/-uy:distance,p,curve,action:"shot"};
    }

    let teammate=null,best=Infinity;
    for(const player of scene.players){
      if(player.team!=="home"||player.id===0)continue;
      const x=player.x-b.x,y=player.y-b.y,forward=x*ux+y*uy;
      if(forward<2||forward>46)continue;
      const cross=Math.abs(x*uy-y*ux);
      const score=cross/forward+Math.abs(forward-distance)*.0035;
      if(cross<clamp(forward*.105,1.35,3.8)&&score<best){teammate=player;best=score;}
    }
    if(teammate)return {...unit(teammate.x-b.x,teammate.y-b.y),p,curve,action:"pass",target:teammate.id};

    const open=!initial||scene.kind==="open";
    const action=open&&distance<5.4&&p<.52?"dribble":"pass";
    return {...direction,p,curve,action};
  }

  function advance(ball,dt){
    const turn=ball.spin*.095*dt,roll=Math.exp((ball.z>.1?-.15:-.85)*dt);
    const vx=(ball.vx-ball.vy*turn)*roll;
    const vy=(ball.vy+ball.vx*turn)*roll;
    ball.vx=vx;ball.vy=vy;ball.x+=vx*dt;ball.y+=vy*dt;
    ball.z+=ball.vz*dt;ball.vz-=9.81*dt;
    if(ball.z<0){ball.z=0;ball.vz=Math.abs(ball.vz)>.95?-ball.vz*.37:0;}
  }

  function bendOffset(distance,v,vz,spin){
    if(!spin||distance<.5)return 0;
    const b={x:0,y:0,z:.05,vx:v,vy:0,vz,spin},dt=1/120;
    for(let i=0;i<330&&Math.hypot(b.vx,b.vy)>.85;i++){
      const x=b.x,y=b.y,prior=Math.hypot(x,y);
      advance(b,dt);
      const reached=Math.hypot(b.x,b.y);
      if(reached>=distance){
        const share=clamp((distance-prior)/(reached-prior),0,1);
        return Math.atan2(y+(b.y-y)*share,x+(b.x-x)*share);
      }
    }
    return Math.atan2(b.y,b.x);
  }
  return {append,measure,read,advance,bendOffset};
})();

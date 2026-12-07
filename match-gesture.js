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
    if(chord<6)return null;

    const scale=clamp(width/393,.82,1.42),samples=[{t:start.t,length:0}];
    let arcLength=0,signedArea=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);
      arcLength+=length;
      samples.push({t:Math.max(samples.at(-1).t+1,b.t),length:arcLength});
      const along=((a.x+b.x-2*start.x)*dx+(a.y+b.y-2*start.y)*dy)/(2*chord*chord);
      const across=(dx*(a.y+b.y-2*start.y)-dy*(a.x+b.x-2*start.x))/(2*chord);
      signedArea+=across*length*clamp(Math.sin(Math.PI*along),0,1);
    }
    const last=samples.at(-1);
    function rate(i,window){
      const b=samples[i],target=b.t-window;
      let j=i-1;
      while(j>0&&samples[j].t>target)j--;
      const left=samples[j],right=samples[j+1];
      const time=Math.max(left.t,target);
      const distance=left.length+(right.length-left.length)*clamp((time-left.t)/(right.t-left.t),0,1);
      return clamp(1000*(b.length-distance)/Math.max(14,b.t-time)/scale,0,2900);
    }
    const average=1000*arcLength/Math.max(14,last.t-start.t)/scale;
    const final=rate(samples.length-1,46);
    let peak=final;
    for(let i=1;i<samples.length;i++){
      if(samples[i].t<last.t-230||samples[i].length<8)continue;
      peak=Math.max(peak,rate(i,42));
    }
    const speed=Math.max(final*.77+average*.11+peak*.12,peak*.81);
    const acceleration=(final-average)/Math.max(.024,(last.t-start.t)/1000);
    const p=clamp((Math.pow(1+speed/530,.79)-1)/1.62,.02,1);
    const bend=signedArea/(Math.max(arcLength,chord)*Math.max(chord,26));
    const curve=Math.sign(bend)*clamp((Math.abs(bend)-.018)*7.4,0,1);
    return {start,end,p,curve,speed,average,peak,final,acceleration};
  }

  function unit(dx,dy){
    const length=Math.hypot(dx,dy);
    return length>.001?{ux:dx/length,uy:dy/length,distance:length}:null;
  }

  function read(scene,points,goal,bar){
    const view=scene.view,b=scene.b,stroke=measure(points,view.width);
    if(!stroke)return null;
    const heightOfBall=(b.z??0)+StartelfMatchPhysics.pitch.ball;
    const {start,end,p,curve}=stroke,camera=view.camera,ball=C.project(camera,b.x,b.y,heightOfBall);
    const dx=end.x-start.x,dy=end.y-start.y;
    const initial=!scene.actions,penalty=initial&&scene.kind==="penalty",corner=initial&&scene.kind==="corner";
    const net=C.goalPoint(camera,end.x,end.y);
    const atNet=net&&Math.abs(net.x)<goal+1.25&&net.z>-.55&&net.z<bar+.82;
    const horizon=camera.cy-camera.focal*camera.sin/camera.cos;
    const tip=C.ground(camera,ball.x+dx,Math.max(horizon+camera.focal*.038,ball.y+dy),heightOfBall);
    const direction=tip&&unit(tip.x-b.x,tip.y-b.y);
    const stats={p,curve,speed:stroke.speed,average:stroke.average,peak:stroke.peak,final:stroke.final,acceleration:stroke.acceleration};
    if(atNet&&!corner){
      const target=unit(net.x-b.x,-b.y)??direction;
      if(!target)return null;
      const height=clamp(net.z,.15,bar+.44);
      const profile=p<.41&&height>1.55?"chip":Math.abs(curve)>.12?"curl":height>.6?"driven":"ground";
      return {...target,...stats,action:"shot",height,profile};
    }
    if(!direction)return null;
    const {ux,uy,distance}=direction;
    const automatic= !penalty&&!atNet&&P.receiverAt(scene.players,view,end,{width:view.width,height:view.height});
    const receiverId=penalty||atNet?null:scene.passTarget??automatic;
    const receiver=scene.players.find(other=>other.id===receiverId);
    const receiverAim=receiver&&unit(receiver.x-b.x,receiver.y-b.y);
    const flank=(corner||Math.abs(b.x)>16&&b.y<34)&&Math.abs(b.x+ux*distance)<19;
    if(receiverAim){
      const high=C.project(view.camera,receiver.x,receiver.y,(receiver.height??177)*.0085);
      const feet=C.project(view.camera,receiver.x,receiver.y);
      const headward=(feet.y-end.y)/Math.max(5,feet.y-high.y);
      const lofted=corner||flank||headward>.81&&receiverAim.distance>9;
      return {...receiverAim,...stats,action:"pass",target:receiver.id,profile:lofted?"cross":"ground",
        height:lofted?(headward>.72?1.52:1.04):.14};
    }

    const goalX=uy<-.04?b.x-b.y*ux/uy:Infinity;
    const aimedAtGoal=!corner&&(b.y<44||p>=.60)&&Math.abs(goalX)<goal+1.2;
    if(penalty||aimedAtGoal){
      const height=initial&&scene.kind==="free"?(p<.48?1.89:1.42):.19+Math.abs(curve)*.93;
      return {...direction,...stats,distance:uy<-.04?b.y/-uy:distance,action:"shot",height,
        profile:Math.abs(curve)>.12?"curl":height>.55?"driven":"ground"};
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
    if(teammate){
      const receiverDirection=unit(teammate.x-b.x,teammate.y-b.y);
      const lead=distance>receiverDirection.distance+2.6&&distance<receiverDirection.distance+13;
      const profile=corner||flank?"cross":lead?"through":"ground";
      return {...(lead?direction:receiverDirection),...stats,action:"pass",target:teammate.id,profile,
        height:profile==="cross"?1.17:.14};
    }

    const open=!initial||scene.kind==="open";
    const action=open&&distance<5.4&&p<.42?"dribble":"pass";
    const profile=corner||flank?"cross":Math.abs(curve)>.55&&p<.38&&distance>11?"lob":"ground";
    return {...direction,...stats,action,profile,height:profile==="cross"?1.13:profile==="lob"?.65:.14};
  }
  return {append,measure,read};
})();

/* Shared perspective for the pitch, touch input and grounded aiming guides. */
"use strict";
globalThis.StartelfMatchCamera=(()=>{
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function project(v,x,y,z=0){
    const dx=x-v.eyeX,dy=y-v.eyeY,up=z-v.eyeZ;
    const toward=dx*v.side-dy*v.forward,right=dx*v.forward+dy*v.side;
    const depth=toward*v.cos-up*v.sin;
    const scale=v.focal/Math.max(.5,depth);
    return {x:v.cx+right*scale,y:v.cy-(toward*v.sin+up*v.cos)*scale,scale,depth};
  }

  function ground(v,x,y,z=0){
    const vertical=(v.cy-y)/v.focal;
    const down=v.sin-vertical*v.cos;
    if(down<=.01)return null;
    const radius=(v.eyeZ-z)/down;
    const right=(x-v.cx)/v.focal*radius,toward=(v.cos+vertical*v.sin)*radius;
    return {x:v.eyeX+toward*v.side+right*v.forward,y:v.eyeY-toward*v.forward+right*v.side,scale:v.focal/radius};
  }

  function frame(width,height,ball,players,goal,bar,inset=0){
    const portrait=height>width,corner=ball.y<3&&Math.abs(ball.x)>27;
    const long=ball.y>37,close=ball.y<13&&!corner;
    const pitch=portrait?(long?.52:.47):.54;
    const nearby=players.filter(p=>p.team!=="away"&&p.id!==0&&p.y<ball.y-1&&
      Math.hypot(p.x-ball.x,p.y-ball.y)<26);
    const option=nearby.reduce((best,p)=>!best||Math.hypot(p.x-ball.x,p.y-ball.y)<
      Math.hypot(best.x-ball.x,best.y-ball.y)?p:best,null);
    const aim=long&&option?{x:option.x*.65,y:option.y*.36}:corner?{x:0,y:8}: {x:0,y:0};
    const yaw=Math.atan2(aim.x-ball.x,Math.max(-8,ball.y-aim.y))*.92+(ball.x<0?.075:-.075);
    const distance=close?8.2:long?10.7:corner?10:9.6;
    let focal=Math.min(width*(portrait?1.38:1.12),height*1.38);
    const v=orbit({x:ball.x,y:ball.y,distance,pitch,yaw,focal:1,cx:0,cy:0});
    const margin=clamp(width*.055,14,30),top=Math.max(inset+18,height*.19);
    let anchorX=width*(corner?(ball.x>0?.56:.44):.50);
    const anchorY=height*(long?.71:.73);
    const origin=project(v,ball.x,ball.y,ball.z||0);
    const subjects=[{x:-goal,y:0,z:bar},{x:goal,y:0,z:bar},{x:0,y:0,z:0}];
    if(corner)subjects.push({x:0,y:8,z:1.8});
    for(const p of subjects){
      const q=project(v,p.x,p.y,p.z);
      if(q.depth<1)continue;
      const dx=q.x-origin.x,dy=q.y-origin.y;
      focal=Math.min(focal,
        dx<-.001?(anchorX-margin)/-dx:dx>.001?(width-margin-anchorX)/dx:Infinity,
        dy<-.001?(anchorY-top)/-dy:dy>.001?(height*.94-anchorY)/dy:Infinity);
    }
    if(option&&!corner){
      const target=project(v,option.x,option.y,1.1);
      if(target.depth>3){
        const x=anchorX+(target.x-origin.x)*focal;
        const goalSpan=subjects.slice(0,2).map(p=>project(v,p.x,p.y,p.z).x*focal);
        const shift=clamp(clamp(x,margin+10,width-margin-10)-x,-width*.13,width*.13);
        anchorX=clamp(anchorX+shift,margin-Math.min(...goalSpan),width-margin-Math.max(...goalSpan));
      }
    }
    v.focal=focal;
    v.cx=anchorX-origin.x*v.focal;
    v.cy=anchorY-origin.y*v.focal;
    return v;
  }

  function orbit(rig){
    const {x,y,pitch,distance}=rig,yaw=Math.atan2(Math.sin(rig.yaw),Math.cos(rig.yaw)),sin=Math.sin(pitch),cos=Math.cos(pitch),side=Math.sin(yaw),forward=Math.cos(yaw);
    return {...rig,yaw,eyeX:x-side*distance*cos,eyeY:y+forward*distance*cos,eyeZ:distance*sin,
      sin,cos,side,forward};
  }

  function change(rig,options){
    return orbit({...rig,...options,x:clamp(options.x??rig.x,-39,39),y:clamp(options.y??rig.y,-5,108),
      pitch:clamp(options.pitch??rig.pitch,.29,1.34),distance:clamp(options.distance??rig.distance,4.2,110)});
  }

  function pan(rig,from,to){
    const a=ground(rig,from.x,from.y),b=ground(rig,to.x,to.y);
    if(a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<60)return change(rig,{x:rig.x+a.x-b.x,y:rig.y+a.y-b.y});
    const dx=(to.x-from.x)*rig.distance/rig.focal,dy=(to.y-from.y)*rig.distance/rig.focal;
    return change(rig,{x:rig.x-dx*rig.forward-dy*rig.side,y:rig.y-dx*rig.side+dy*rig.forward});
  }

  function zoom(rig,factor,point){
    const next=change(rig,{distance:rig.distance/factor});
    const before=ground(rig,point.x,point.y),after=ground(next,point.x,point.y);
    return before&&after?change(next,{x:next.x+before.x-after.x,y:next.y+before.y-after.y}):next;
  }

  function approach(rig,target,dt){
    const yaw=Math.atan2(Math.sin(target.yaw-rig.yaw),Math.cos(target.yaw-rig.yaw));
    if(Math.abs(yaw)<.002&&Math.abs(target.pitch-rig.pitch)<.002&&Math.abs(target.x-rig.x)+
      Math.abs(target.y-rig.y)+Math.abs(target.distance-rig.distance)<.055)return target;
    const blend=1-Math.exp(-dt*78);
    return change(rig,{yaw:rig.yaw+yaw*blend,pitch:rig.pitch+(target.pitch-rig.pitch)*blend,
      x:rig.x+(target.x-rig.x)*blend,y:rig.y+(target.y-rig.y)*blend,
      distance:rig.distance+(target.distance-rig.distance)*blend});
  }

  function goalPoint(v,x,y){
    const up=(v.cy-y)/v.focal,right=(x-v.cx)/v.focal;
    const toward=v.cos+up*v.sin,dy=-toward*v.forward+right*v.side;
    if(Math.abs(dy)<.005)return null;
    const radius=-v.eyeY/dy;
    if(radius<=0)return null;
    return {x:v.eyeX+(toward*v.side+right*v.forward)*radius,z:v.eyeZ+(-v.sin+up*v.cos)*radius};
  }
  return {project,ground,frame,goalPoint,change,pan,zoom,approach};
})();

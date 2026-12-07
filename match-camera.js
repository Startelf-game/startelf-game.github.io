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
    const close=ball.y<29&&Math.abs(ball.x)<26;
    const pitch=(close?.86:.77)+(height>width*1.14?.045:0);
    const sin=Math.sin(pitch),cos=Math.cos(pitch);
    // View the play diagonally from the near side and keep the goal ahead.
    const yaw=(ball.x<-12?1:-1)*(close?.37:.25);
    const side=Math.sin(yaw),forward=Math.cos(yaw);
    const y=clamp(ball.y+2,7,82),x=ball.x*.74;
    const teammates=players.filter(p=>p.team!=="away").sort((a,b)=>
      (a.id===0?-100:Math.hypot(a.x-ball.x,a.y-ball.y))-(b.id===0?-100:Math.hypot(b.x-ball.x,b.y-ball.y)));
    const nearby=players.filter(p=>p.team==="away"&&Math.hypot(p.x-ball.x,p.y-ball.y)<9);
    const subjects=[...teammates.slice(0,5),...nearby];
    const distance=Math.max((close?9.5:18)+y*.53,...subjects.map(p=>9+((p.y-y)*forward-(p.x-x)*side)*cos));
    const v=orbit({x,y,distance,pitch,yaw,focal:1,cx:0,cy:0});
    const goalPoints=[{x:-goal,y:0,z:bar},{x:goal,y:0,z:bar},{x:0,y:0,z:0}];
    const points=[...goalPoints,...subjects.flatMap(p=>[{x:p.x,y:p.y,z:1.9},p]),ball];
    const projected=points.map(p=>project(v,p.x,p.y,p.z||0));
    const minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x));
    const minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y));
    const margin=clamp(width*.06,15,28);
    const top=Math.max(inset+12,height*.18),floor=height*.88;
    const groundBall=project(v,ball.x,ball.y).y;
    const roomBelowBall=close?(floor-height*.48)/Math.max(.075,maxY-groundBall):Infinity;
    v.focal=Math.max(1,Math.min(width*1.95,height*1.45,(width-2*margin)/Math.max(.09,maxX-minX),
      (floor-top)/Math.max(.13,maxY-minY),roomBelowBall));

    // Compose around the ball, subject to keeping the goal and passing options in view.
    const atBall=project(v,ball.x,ball.y);
    const centerX=(minX+maxX)*v.focal*.5;
    v.cx=clamp(width*.50-(atBall.x*.38+centerX*.62),margin-minX*v.focal,width-margin-maxX*v.focal);
    const ballAnchor=height*(close?.59:.65);
    const sceneAnchor=(top+floor-(minY+maxY)*v.focal)*.5;
    v.cy=clamp((ballAnchor-atBall.y)*.86+sceneAnchor*.14,top-minY*v.focal,floor-maxY*v.focal);
    return v;
  }

  function orbit(rig){
    const {x,y,pitch,distance}=rig,yaw=Math.atan2(Math.sin(rig.yaw),Math.cos(rig.yaw)),sin=Math.sin(pitch),cos=Math.cos(pitch),side=Math.sin(yaw),forward=Math.cos(yaw);
    return {...rig,yaw,eyeX:x-side*distance*cos,eyeY:y+forward*distance*cos,eyeZ:distance*sin,
      sin,cos,side,forward};
  }

  function change(rig,options){
    return orbit({...rig,...options,x:clamp(options.x??rig.x,-39,39),y:clamp(options.y??rig.y,-5,108),
      pitch:clamp(options.pitch??rig.pitch,.39,1.34),distance:clamp(options.distance??rig.distance,4.2,110)});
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

  function goalPoint(v,x,y){
    const up=(v.cy-y)/v.focal,right=(x-v.cx)/v.focal;
    const toward=v.cos+up*v.sin,dy=-toward*v.forward+right*v.side;
    if(Math.abs(dy)<.005)return null;
    const radius=-v.eyeY/dy;
    if(radius<=0)return null;
    return {x:v.eyeX+(toward*v.side+right*v.forward)*radius,z:v.eyeZ+(-v.sin+up*v.cos)*radius};
  }
  return {project,ground,frame,goalPoint,change,pan,zoom};
})();

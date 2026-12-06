/* Shared perspective for the pitch, touch input and grounded aiming guides. */
"use strict";
globalThis.StartelfMatchCamera=(()=>{
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function project(v,x,y,z=0){
    const dx=x-v.eyeX,dy=y-v.eyeY,up=z*1.35-v.eyeZ;
    const toward=dx*v.side-dy*v.forward,right=dx*v.forward+dy*v.side;
    const depth=toward*v.cos-up*v.sin;
    const scale=v.focal/Math.max(.5,depth);
    return {x:v.cx+right*scale,y:v.cy-(toward*v.sin+up*v.cos)*scale,scale,depth};
  }

  function ground(v,x,y){
    const vertical=(v.cy-y)/v.focal;
    const down=v.sin-vertical*v.cos;
    if(down<=.01)return null;
    const radius=v.eyeZ/down;
    const right=(x-v.cx)/v.focal*radius,toward=(v.cos+vertical*v.sin)*radius;
    return {x:v.eyeX+toward*v.side+right*v.forward,y:v.eyeY-toward*v.forward+right*v.side,scale:v.focal/radius};
  }

  function frame(width,height,ball,players,goal,bar,inset=0){
    const close=ball.y<29&&Math.abs(ball.x)<26;
    const pitch=(close?1.00:.88)+(height>width*1.14?.045:0);
    const sin=Math.sin(pitch),cos=Math.cos(pitch);
    // View the play diagonally from the near side and keep the goal ahead.
    const yaw=(ball.x<-12?1:-1)*(close?.37:.25);
    const side=Math.sin(yaw),forward=Math.cos(yaw);
    const y=clamp(ball.y+2,7,82),x=ball.x*.74;
    const subjects=players.filter(p=>p.team!=="away"||Math.hypot(p.x-ball.x,p.y-ball.y)<22);
    const distance=Math.max((close?15:23)+y*.55,...subjects.map(p=>9+((p.y-y)*forward-(p.x-x)*side)*cos));
    const v={eyeX:x-side*distance*cos,eyeY:y+forward*distance*cos,eyeZ:distance*sin,
      sin,cos,yaw,side,forward,focal:1,cx:0,cy:0};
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

  function aim(v,ball,start,end,width){
    const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
    if(length<7)return null;
    const origin=project(v,ball.x,ball.y);
    // Screen-space distance sets strength. Back-project a small step along the
    // stroke to aim with the same perspective as the field and the guide.
    const tip=ground(v,origin.x+dx/length*8,origin.y+dy/length*8);
    if(!tip)return null;
    const wx=tip.x-ball.x,wy=tip.y-ball.y,d=Math.hypot(wx,wy);
    if(d<.001)return null;
    const full=clamp(width*.36,96,180);
    return {ux:wx/d,uy:wy/d,p:clamp((length-7)/(full-7),.025,1)};
  }
  return {project,ground,frame,aim};
})();

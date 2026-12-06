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
    const close=height>width*1.14&&ball.y>4&&ball.y<33&&Math.abs(ball.x)<23;
    const pitch=.57+clamp(ball.y/90,0,.8)*.39;
    const sin=Math.sin(pitch),cos=Math.cos(pitch),yaw=(ball.x<-12?1:-1)*(close?.19:.075);
    const side=Math.sin(yaw),forward=Math.cos(yaw);
    const y=clamp(ball.y+2,9,78),x=ball.x*.68;
    const teammates=players.filter(p=>p.team!=="away");
    const distance=Math.max((close?14:21)+y*.53,...teammates.map(p=>8+((p.y-y)*forward-(p.x-x)*side)*cos));
    const v={eyeX:x-side*distance*cos,eyeY:y+forward*distance*cos,eyeZ:distance*sin,
      sin,cos,yaw,side,forward,focal:1,cx:0,cy:0};
    const goalPoints=[{x:-goal,y:0,z:bar},{x:goal,y:0,z:bar}];
    const points=[...goalPoints,...teammates.map(p=>({x:p.x,y:p.y,z:1.75})),{x:ball.x,y:ball.y+2.6}];
    const projected=points.map(p=>project(v,p.x,p.y,p.z||0));
    const minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x));
    const minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y));
    const top=Math.max(inset+48,height*(close?.15:.19)),floor=height*.84;
    v.focal=Math.max(1,Math.min(width*1.90,height*1.23,(width-34)/Math.max(.2,maxX-minX),
      (floor-top)/Math.max(.12,maxY-minY)));
    v.cx=clamp(width*.5-(minX+maxX)*v.focal*.5,17-minX*v.focal,width-17-maxX*v.focal);
    const goalBase=project(v,0,0);
    v.cy=clamp(height*(close?.22:.27)-goalBase.y,top-minY*v.focal,floor-maxY*v.focal);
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

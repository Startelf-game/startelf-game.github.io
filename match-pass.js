/* Receiver intent and the reactions of teammates in the passing lane. */
"use strict";
globalThis.StartelfMatchPass=(()=>{
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function receiverAt(players,view,point,bounds){
    let best=null, smallest=Infinity;
    for(const p of players){
      if(p.team!=="home"||p.id===0)continue;
      const pointOnPitch=view.camera?StartelfMatchCamera.project(view.camera,p.x,p.y):{x:view.ox+p.x*view.scale,y:view.oy+p.y*view.scaleY,scale:view.scale};
      const {x,y,scale}=pointOnPitch;
      if(x<0||x>bounds.width||y<0||y>bounds.height)continue;
      const head=y-(p.figureHeight??Math.max(18,scale*4.4));
      const d=Math.hypot(point.x-x,point.y-clamp(point.y,head,y));
      const score=d+Math.abs(point.y-(head+y)*.5)*.11;
      if(d<=clamp(scale*1.55,13,22)&&score<smallest){best=p;smallest=score;}
    }
    return best?.id??null;
  }
  function aim(ball,target,fallback){
    if(!target)return fallback;
    const dx=target.x-ball.x,dy=target.y-ball.y,d=Math.hypot(dx,dy);
    return d>.5?{...fallback,ux:dx/d,uy:dy/d,target:target.id}:fallback;
  }
  function reaction(p,b,path){
    const v=Math.hypot(b.vx,b.vy);
    if(v<2)return null;
    let hit=null,best=.86;
    let a={...b,t:0};
    for(const q of path){
      if(q.t>.82)break;
      const dx=q.x-a.x,dy=q.y-a.y,dd=dx*dx+dy*dy;
      if(dd){
        const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/dd,0,1);
        const x=a.x+dx*t,y=a.y+dy*t,z=a.z+(q.z-a.z)*t;
        const d=Math.hypot(p.x-x,p.y-y),arrival=a.t+(q.t-a.t)*t;
        if(d<best&&z<1.6&&arrival>=.035){best=d;hit={x,y,z,arrival,dx,dy};}
      }
      a=q;
    }
    if(!hit)return null;
    // A close flat ball can fit between the studs, or under a short hop.
    // A rushed movement can still result in a normal accidental touch.
    const side=((p.x-hit.x)*-hit.dy+(p.y-hit.y)*hit.dx)>=0?1:-1;
    const length=Math.hypot(hit.dx,hit.dy),nx=-hit.dy/length,ny=hit.dx/length;
    const type=hit.z<.15&&best<.24&&hit.arrival>.13
      ?p.id%2===0&&hit.arrival>.23?"hop":"dummy":"step";
    return {type,x:p.x,y:p.y,tx:p.x+nx*side*1.20,ty:p.y+ny*side*1.20,
      laneX:hit.x,laneY:hit.y,nx,ny,arrival:hit.arrival};
  }
  function clears(p,b,time){
    const r=p.passReaction;
    if(!r||time<r.start+.08||time>r.end)return false;
    const dx=b.x-p.x,dy=b.y-p.y;
    if(r.type==="dummy")return b.z<.16&&Math.abs(dx*r.nx+dy*r.ny)<.28;
    if(r.type==="hop"){
      const phase=clamp((time-r.crossing+.18)/.36,0,1);
      return b.z+.08<Math.sin(Math.PI*phase)*.43;
    }
    return false;
  }
  return {receiverAt,aim,reaction,clears};
})();

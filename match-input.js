/* Pointer ownership stays with the ball or the camera for the entire gesture. */
"use strict";
globalThis.StartelfMatchInput=(()=>{
  const C=StartelfMatchCamera,G=StartelfMatchGesture,P=StartelfMatchPhysics;
  function attach(canvas,s,handlers){
    const pointers=new Map(),lifetime=new AbortController(),signal=lifetime.signal;
    let previous=null,rect=null,dirty=false;
    const on=(target,name,fn,opts={})=>target.addEventListener(name,fn,{...opts,signal});
    const point=e=>({x:e.clientX-rect.left,y:e.clientY-rect.top,t:e.timeStamp});
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const camera=()=>s.cameraTarget??s.camera??s.view.camera;
    function centroid(){
      const [a,b]=pointers.values();
      if(!b)return a?.point;
      const dx=b.point.x-a.point.x,dy=b.point.y-a.point.y;
      return {x:(b.point.x+a.point.x)*.5,y:(b.point.y+a.point.y)*.5,span:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)};
    }
    function sampleAim(e){
      const samples=e.getCoalescedEvents?.()||[];
      for(const sample of samples)G.append(s.drag.points,point(sample));
      G.append(s.drag.points,point(e));
      dirty=true;
    }
    function refreshAim(){
      if(!dirty||!s.drag)return;
      dirty=false;
      s.drag.aim=G.read(s,s.drag.points,P.pitch.goal,P.pitch.bar);
      handlers.feedback();
    }
    function refreshCamera(e,item){
      const next=centroid();
      if(previous&&next&&(item.travel>2||pointers.size===2)){
        const scale=Math.max(1,s.view.width);
        let rig=camera();
        if(next.span&&previous.span){
          const roll=Math.atan2(Math.sin(next.angle-previous.angle),Math.cos(next.angle-previous.angle));
          rig=C.change(rig,{yaw:rig.yaw-roll*.92});
          rig=C.zoom(rig,clamp(next.span/Math.max(12,previous.span),.68,1.47),previous);
          rig=C.pan(rig,previous,next);
        }else if(item.orbit||e.shiftKey){
          rig=C.change(rig,{yaw:rig.yaw-(next.x-previous.x)*2.8/scale,pitch:rig.pitch+(next.y-previous.y)*1.5/scale});
        }else if(item.type==="touch"&&item.start.y<s.view.height*.31){
          rig=C.change(rig,{yaw:rig.yaw-(next.x-previous.x)*2.55/scale,pitch:rig.pitch+(next.y-previous.y)*.80/scale});
        }else rig=C.pan(rig,previous,next);
        s.cameraTarget=rig;s.manualCameraUntil=performance.now()+270;
      }
      if(item.travel>2||pointers.size===2)previous=next;
    }
    on(canvas,"pointerdown",e=>{
      if(!s.view.camera||e.pointerType!=="touch"&&e.button!==0&&e.button!==2)return;
      if(e.pointerType!=="touch"&&pointers.size)return;
      if(pointers.size>=2)return;
      e.preventDefault();
      if(!pointers.size)rect=canvas.getBoundingClientRect();
      const p=point(e),ball=C.project(s.view.camera,s.b.x,s.b.y,s.b.z+P.pitch.ball);
      const atBall=ball.depth>.25&&Math.hypot(p.x-ball.x,p.y-ball.y)<=clamp(ball.scale*.66,23,34);
      const item={start:p,point:p,travel:0,type:e.pointerType,orbit:e.button===2,multiple:pointers.size>0};
      pointers.set(e.pointerId,item);
      try{canvas.setPointerCapture(e.pointerId);}catch{}
      if(pointers.size===2){
        for(const active of pointers.values())active.multiple=true;
        s.drag=null;dirty=false;handlers.feedback();
      }else if(atBall&&!item.orbit&&handlers.canAim()){
        s.camera=s.view.camera;s.cameraTarget=null;
        s.drag={id:e.pointerId,points:[p],aim:null};handlers.feedback();
      }
      s.cameraInput=true;
      previous=centroid();
    });
    on(window,"pointermove",e=>{
      const item=pointers.get(e.pointerId);
      if(!item)return;
      e.preventDefault();
      item.point=point(e);
      item.travel=Math.max(item.travel,Math.hypot(item.point.x-item.start.x,item.point.y-item.start.y));
      if(s.drag?.id===e.pointerId)sampleAim(e);else refreshCamera(e,item);
    },{passive:false});
    function finish(e,aborted=false){
      const item=pointers.get(e.pointerId);
      if(!item)return;
      const ownsBall=s.drag?.id===e.pointerId;
      if(ownsBall&&!aborted){
        sampleAim(e);
        s.drag.aim=G.read(s,s.drag.points,P.pitch.goal,P.pitch.bar);
      }
      const aim=ownsBall?s.drag.aim:null;
      if(ownsBall){s.drag=null;dirty=false;}
      pointers.delete(e.pointerId);
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      previous=centroid();s.cameraInput=!!pointers.size;
      if(!aborted&&aim&&handlers.canAim())handlers.shoot(aim);
      else if(!aborted&&!ownsBall&&!item.multiple&&!item.orbit&&item.travel<6&&handlers.canAim()&&handlers.canPass()){
        s.passTarget=StartelfMatchPass.receiverAt(s.players,s.view,point(e),s.view);
      }
      handlers.feedback();
    }
    on(window,"pointerup",e=>finish(e));
    on(window,"pointercancel",e=>finish(e,true));
    on(window,"blur",()=>{
      pointers.clear();s.drag=null;dirty=false;s.cameraInput=false;handlers.feedback();
    });
    on(canvas,"wheel",e=>{
      e.preventDefault();
      if(s.drag||pointers.size)return;
      rect=canvas.getBoundingClientRect();
      s.cameraTarget=C.zoom(camera(),Math.exp(-clamp(e.deltaY,-150,150)*.0025),point(e));
      s.manualCameraUntil=performance.now()+270;
    },{passive:false});
    on(canvas,"contextmenu",e=>e.preventDefault());
    return {refreshAim,dispose:()=>{if(signal.aborted)return;lifetime.abort();s.cameraInput=false;s.drag=null;}};
  }
  return {attach};
})();

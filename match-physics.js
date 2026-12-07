/* Shared match geometry and ball flight in metres and seconds. */
"use strict";
globalThis.StartelfMatchPhysics=(()=>{
  const pitch=Object.freeze({width:68,length:105,goal:3.66,bar:2.44,post:.06,ball:.11,
    boxX:20.16,boxY:16.5,sixX:9.16,sixY:5.5,penalty:11,circle:9.15});
  const DT=1/120;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

  function advance(b,dt){
    const speed=Math.hypot(b.vx,b.vy),air=b.z>.025||b.vz>.8;
    const turn=(b.spin||0)*(.064+speed*.0011)*(air?1:.52)*dt;
    const damping=air?Math.exp(-(.085+speed*.0012)*dt):Math.max(0,1-(.24+.55/Math.max(.55,speed))*dt);
    const vx=(b.vx*Math.cos(turn)-b.vy*Math.sin(turn))*damping;
    const vy=(b.vy*Math.cos(turn)+b.vx*Math.sin(turn))*damping;
    b.vx=vx;b.vy=vy;b.x+=vx*dt;b.y+=vy*dt;
    b.spin=(b.spin||0)*Math.exp((air?-.23:-.95)*dt);
    if(b.z>0||b.vz>0){
      b.z+=b.vz*dt-4.905*dt*dt;b.vz-=9.81*dt;
      if(b.z<0){
        b.z=0;
        if(b.vz<-1.35){b.vz=-b.vz*.47;b.vx*=.91;b.vy*=.91;b.spin*=.83;}
        else b.vz=0;
      }
    }
  }

  function sampleDistance(distance,horizontal,vertical,spin,initialZ=0){
    const b={x:0,y:0,z:initialZ,vx:horizontal,vy:0,vz:vertical,spin};
    for(let i=1;i<=360;i++){
      const {x,y,z}=b,previous=Math.hypot(x,y);
      advance(b,DT);
      const reached=Math.hypot(b.x,b.y);
      if(reached>=distance){
        const t=clamp((distance-previous)/Math.max(.001,reached-previous),0,1);
        return {bearing:Math.atan2(y+(b.y-y)*t,x+(b.x-x)*t),z:z+(b.z-z)*t,time:(i-1+t)*DT,reached:true};
      }
      if(b.z<.02&&Math.hypot(b.vx,b.vy)<.7)break;
    }
    return {bearing:Math.atan2(b.y,b.x),z:b.z,reached:false};
  }

  function speedFor(aim,attributes={},form=55,fitness=82,injured=false){
    const shot=aim.action==="shot",power=attributes.power??58,technique=attributes.technique??55;
    const rating=shot?power:(attributes.passing??55)*.7+technique*.3;
    const base=shot?13.75+aim.p*24.4:2.1+aim.p*21.25;
    const adjustment=.905+rating*.00138+(form-55)*.00050+(fitness-82)*.00065-(injured?.032:0);
    return clamp(base*adjustment*(aim.header?.81:1),shot?12:1.55,shot?38.9:23.65);
  }

  function launch(aim,speed,attributes={},initialZ=0){
    const technique=attributes.curve??attributes.technique??55;
    const spin=-(aim.curve||0)*(4.8+aim.p*3.4)*(.67+technique*.006);
    const d=aim.distance??16,target=Math.max(0,(aim.height??pitch.ball)-pitch.ball);
    const elevated=aim.profile==="cross"||aim.profile==="chip"||aim.profile==="lob";
    let loft=elevated?clamp(.19+d*.009,.23,.69):(aim.loft??.01);
    if(aim.height!=null&&d>.8&&(target>.05||elevated)){
      // Find the lowest descending arc that reaches the requested height.
      const ceiling=elevated?.76:.64,minArc=elevated?Math.min(loft*.70,.39):.014;
      let a=minArc,b=ceiling;
      for(let i=0;i<11;i++){
        const angle=(a+b)*.5;
        const hit=sampleDistance(d,Math.cos(angle)*speed,Math.sin(angle)*speed,spin,initialZ);
        if(hit.reached&&hit.z>=target+.055)b=angle;else a=angle;
      }
      loft=(a+b)*.5;
    }
    const vz=Math.sin(loft)*speed,horizontal=Math.cos(loft)*speed;
    const offset=spin?sampleDistance(d,horizontal,vz,spin,initialZ).bearing:0;
    const angle=Math.atan2(aim.uy,aim.ux)-offset;
    return {vx:Math.cos(angle)*horizontal,vy:Math.sin(angle)*horizontal,vz,spin,z:initialZ};
  }

  function planePrediction(ball,y,max=.95){
    const b={...ball};
    for(let i=1;i<=Math.ceil(max/DT);i++){
      const old={x:b.x,y:b.y,z:b.z};
      advance(b,DT);
      if(old.y>=y&&b.y<y){
        const t=(old.y-y)/(old.y-b.y);
        return {x:old.x+(b.x-old.x)*t,z:old.z+(b.z-old.z)*t,time:(i-1+t)*DT};
      }
      if(b.vy>=-.05)break;
    }
    return null;
  }

  function barHit(from,b){
    const radius=pitch.ball+pitch.post;
    const centers=[{part:"left",axis:"x",center:-pitch.goal-pitch.post},{part:"right",axis:"x",center:pitch.goal+pitch.post},
      {part:"bar",axis:"z",center:pitch.bar+pitch.post-pitch.ball}];
    let best=null;
    for(const {part,axis,center} of centers){
      const cross=axis==="x"?"z":"x",a=from[axis]-center,d=b[axis]-from[axis],dy=b.y-from.y;
      const A=d*d+dy*dy,B=2*(a*d+from.y*dy),C=a*a+from.y*from.y-radius*radius;
      if(A<1e-10||B>=0||B*B-4*A*C<0)continue;
      const t=Math.max(0,(-B-Math.sqrt(B*B-4*A*C))/(2*A));
      if(t>1||best&&t>=best.t)continue;
      const along=from[cross]+(b[cross]-from[cross])*t;
      if(axis==="x"?(along<-.15||along>pitch.bar+pitch.post):(Math.abs(along)>pitch.goal+pitch.post*2))continue;
      const at={x:from.x+(b.x-from.x)*t,y:from.y+dy*t,z:from.z+(b.z-from.z)*t};
      const nAxis=at[axis]-center,len=Math.hypot(nAxis,at.y)||1;
      const normal={x:0,y:at.y/len,z:0};normal[axis]=nAxis/len;
      best={t,part,...at,normal};
    }
    return best;
  }

  function deflect(ball,hit,bounce){
    const n=hit.normal,dot=ball.vx*n.x+ball.vy*n.y+ball.vz*n.z;
    ball.x=hit.x+n.x*.008;ball.y=hit.y+n.y*.008;ball.z=Math.max(0,hit.z+n.z*.008);
    if(dot>=0)return;
    const normal=(1+bounce)*dot;
    ball.vx=(ball.vx-normal*n.x)*.97;ball.vy=(ball.vy-normal*n.y)*.97;
    ball.vz=(ball.vz-normal*n.z)*.97;ball.spin*=.7;
  }

  function crossing(from,b){
    const line=-pitch.ball;
    if(from.y<line||b.y>=line)return null;
    const t=(from.y-line)/(from.y-b.y),x=from.x+(b.x-from.x)*t,z=from.z+(b.z-from.z)*t;
    return {x,y:line,z,goal:Math.abs(x)+pitch.ball<pitch.goal&&z+pitch.ball*2<pitch.bar};
  }

  const netDepth=z=>1.9-.94*clamp(z/pitch.bar,0,1);
  function netContact(b){
    const z=b.z+pitch.ball,depth=netDepth(z),mouth=pitch.goal+pitch.post;
    const speed=Math.hypot(b.vx,b.vy,b.vz);
    if(b.y<-depth+pitch.ball&&b.vy<0){
      b.y=-depth+pitch.ball;b.vy=-b.vy*.24;b.vx*=.53;b.vz*=.48;
      return {x:b.x,y:-depth,z,speed,side:"back"};
    }
    if(Math.abs(b.x)>mouth-pitch.ball&&b.x*b.vx>0){
      b.x=Math.sign(b.x)*(mouth-pitch.ball);b.vx=-b.vx*.30;b.vy*=.64;b.vz*=.6;
      return {x:b.x,y:b.y,z,speed,side:"side"};
    }
    if(z>pitch.bar-pitch.ball&&b.vz>0){
      b.z=pitch.bar-.22;b.vz=-b.vz*.37;b.vx*=.72;b.vy*=.70;
      return {x:b.x,y:b.y,z:pitch.bar,speed,side:"roof"};
    }
    return null;
  }
  return {pitch,DT,advance,sampleDistance,speedFor,launch,planePrediction,barHit,crossing,deflect,netDepth,netContact};
})();

/* Canvas presentation for the existing match coordinates and simulation clock. */
"use strict";
globalThis.StartelfMatchRender=(()=>{
  const E=StartelfMatchEnvironment;
  const tau=Math.PI*2;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function image(file){
    const bitmap=new Image();
    bitmap.decoding="async";
    bitmap.src="./match-art/"+file;
    return bitmap;
  }
  const grass=image("grass-hd.webp"),stands=image("stands.webp");
  const balls=[image("ball.webp"),image("ball-winter.webp")];
  const loaded=img=>img.complete&&img.naturalWidth>0;
  let atlas=null,layout=null;
  const frames=new Map(),palettes=new Map(),textures=new Map();
  async function decodePage(file){
    const bitmap=image(file);
    await bitmap.decode();
    const canvas=document.createElement("canvas");
    canvas.width=bitmap.naturalWidth;
    canvas.height=bitmap.naturalHeight;
    const c=canvas.getContext("2d",{willReadFrequently:true});
    c.drawImage(bitmap,0,0);
    const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
    const codes=new Uint16Array(canvas.width*canvas.height);
    for(let i=0;i<codes.length;i++){
      const n=i*4,alpha=Math.round(pixels[n+3]*7/255);
      if(alpha){
        codes[i]=pixels[n]|(Math.round(pixels[n+1]/28)<<8)|(pixels[n+2]>128?4096:0)|(alpha<<13);
      }
    }
    const width=canvas.width;
    canvas.width=canvas.height=1;
    return {width,codes};
  }
  async function loadAthletes(){
    const response=await fetch("./match-art/athletes-hd.json");
    if(!response.ok)throw Error("athlete map");
    const data=await response.json(),pages=[];
    // Load the standing and walking poses first so the opening view can paint.
    pages[0]=await decodePage(data.pages[0]);
    layout=data;atlas=pages;
    await Promise.all(data.pages.slice(1).map(async (file,i)=>{pages[i+1]=await decodePage(file);}));
  }
  loadAthletes().catch(()=>{});
  const rgb=color=>/^#[0-9a-f]{6}$/i.test(color)?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)):[220,225,222];
  function palette(kit,p,mode){
    const dark=rgb(kit.primary).reduce((a,b)=>a+b,0)<255;
    const hair=p.hairstyle==="glatze"?p.skin:p.hair||["#261a13","#62452b","#312c27","#96734e"][p.id%4];
    const colors=[kit.primary,kit.shorts,kit.socks,p.skin,hair,["#1b2527","#b1bbbf","#802523","#08969a"][p.id%4],kit.secondary,"#f0f3f5"];
    const key=colors.join("|")+String(kit.pattern)+mode;
    if(!palettes.has(key)){
      const snow=mode==="cold",night=mode==="night";
      const tint=snow?[.92,.98,1.08]:night?[.82,.91,1.04]:[1.04,1.02,.96];
      const values=colors.map(rgb);
      const table=Array.from({length:10},(_,i)=>new Uint8ClampedArray(768));
      for(let i=1;i<=9;i++){
        const color=i===9?values[6]:values[i-1];
        for(let l=0;l<256;l++)for(let k=0;k<3;k++){
          table[i][l*3+k]=color[k]*(.39+.65*l/255)*tint[k]+Math.max(0,l-148)*((i===1&&dark)?.30:.20);
        }
      }
      if(palettes.size>=96)palettes.delete(palettes.keys().next().value);
      palettes.set(key,{table,key,stripe:kit.pattern==="stripe"});
    }
    return palettes.get(key);
  }
  function sprite(region,frame,palette,limit){
    const key=frame+"|"+palette.key;
    if(frames.has(key)){
      const hit=frames.get(key);frames.delete(key);frames.set(key,hit);return hit;
    }
    const [page,x0,y0,width,height]=region;
    const {width:atlasWidth,codes}=atlas[page];
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    const c=canvas.getContext("2d"),part=c.createImageData(width,height),output=part.data;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const code=codes[(y0+y)*atlasWidth+x0+x];
      if(!code)continue;
      const i=(y*width+x)*4,material=(code>>8)&15;
      const table=palette.table[material===1&&palette.stripe&&(code&4096)?9:material];
      if(!table)continue;
      const a=(code&255)*3;
      output[i]=table[a];output[i+1]=table[a+1];output[i+2]=table[a+2];
      output[i+3]=Math.round((code>>13)*255/7);
    }
    c.putImageData(part,0,0);
    while(frames.size>=limit)frames.delete(frames.keys().next().value);
    frames.set(key,canvas);return canvas;
  }
  function pos(x,y,v,z=0){
    const depth=y<0?y*.72:y;
    return {x:v.ox+x*v.scale,y:v.oy+depth*v.scaleY-z*v.scale*1.63};
  }
  function line(c,x,y,u,v){c.moveTo(x,y);c.lineTo(u,v);}
  function ellipse(c,x,y,a,b,fill,angle=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,Math.max(.05,a),Math.max(.05,b),angle,0,tau);c.fill();
  }
  function glow(c,x,y,r,color,outer="transparent"){
    if(r<=0)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,outer);
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function gradient(c,x,y,u,v,stops){
    const g=c.createLinearGradient(x,y,u,v);
    for(const [at,color] of stops)g.addColorStop(at,color);
    return g;
  }
  function polygon(c,points,fill){
    c.beginPath();c.moveTo(points[0][0],points[0][1]);
    for(const [x,y] of points.slice(1))c.lineTo(x,y);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function texture(preset){
    if(!loaded(grass))return null;
    const size=Math.min(grass.naturalWidth,preset.texture);
    if(!textures.has(size)){
      const tile=document.createElement("canvas");tile.width=tile.height=size;
      const ctx=tile.getContext("2d");
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(grass,0,0,size,size);
      textures.set(size,tile);
    }
    return textures.get(size);
  }
  function field(c,s,env,w,h){
    const {view:v,weather,preset}=s;
    const pitchBottom=Math.max(h,v.oy+v.scaleY*90);
    c.fillStyle="#263a23";c.fillRect(0,0,w,h);
    c.save();c.beginPath();c.rect(0,v.oy-v.scaleY*3,w,pitchBottom-v.oy+v.scaleY*3);c.clip();
    const tile=texture(preset),t=v.scaleY*31;
    if(tile){
      c.imageSmoothingQuality="high";
      for(let i=-1;i<Math.ceil((h-v.oy)/t);i++){
        const y=v.oy+t*i;
        c.save();c.translate(i%2===0?0:w,y);c.scale(i%2===0?1:-1,1);
        c.drawImage(tile,0,0,w,t+1);c.restore();
      }
    }else{
      c.fillStyle="#49782b";c.fillRect(0,v.oy-t,w,h-v.oy+t);
    }
    const season=[.035,.10,.125,.17][env.season];
    const turfColor=env.season===0?"40,98,35":env.season===1?"133,99,30":env.season===2?"75,57,38":"55,73,55";
    c.fillStyle="rgba("+turfColor+","+(season+(1-env.quality)*.14)+")";c.fillRect(0,v.oy-t,w,h-v.oy+t);
    for(let i=-1;i<Math.ceil((h-v.oy)/(v.scaleY*7.5));i++){
      c.fillStyle=i%2?"#15322623":"#d4ebad19";c.fillRect(0,v.oy+v.scaleY*7.5*i,w,v.scaleY*7.5+.7);
    }
    const r=E.random(env.seed^115711);
    for(let i=0;i<14;i++){
      const x=r()*w,y=v.oy+r()*v.scaleY*61;
      if(y>h+70)continue;
      glow(c,x,y,w*(.1+r()*.24),"rgba(134,111,66,"+(.025+r()*.13*(1-env.quality))+")");
    }
    const pen=pos(0,8,v);
    c.save();c.scale(1,.70);
    glow(c,pen.x,pen.y/.70,w*.21,"rgba(115,89,52,"+(.09+(1-env.quality)*.21)+")");
    const goalmouth=pos(0,1.7,v);
    glow(c,goalmouth.x,goalmouth.y/.70,w*.14,"rgba(118,98,61,"+(.13+(1-env.quality)*.24)+")");
    c.restore();
    c.fillStyle=gradient(c,0,v.oy,w,h,[[0,"#243e342c"],[.43,"#ffffff00"],[1,"#102d2335"]]);
    c.fillRect(0,v.oy-v.scaleY*3,w,h-v.oy+v.scaleY*3);
    if(weather.cover>.01){
      c.fillStyle="rgba(226,240,240,"+(weather.cover*.57)+")";
      c.fillRect(0,v.oy-v.scaleY*3,w,h-v.oy+v.scaleY*3);
      for(let i=0;i<22;i++){
        const side=i%2===0?0:w;
        glow(c,side+(r()-.5)*w*.17,v.oy+r()*(h-v.oy),w*(.04+r()*.13),"rgba(233,246,251,"+(weather.cover*(.40+r()*.34))+")");
      }
    }
    if(weather.wet>.12){
      c.fillStyle=gradient(c,0,v.oy,w,h,[[0,"rgba(178,215,223,"+weather.wet*.18+")"],[.42,"#c9e8ff06"],[1,"#14304016"]]);
      c.fillRect(0,v.oy-25,w,h-v.oy+25);
      for(let i=0;i<5;i++){
        const x=w*(.12+r()*.77),y=v.oy+(h-v.oy)*(r()*.85);
        c.save();c.translate(x,y);c.scale(1,.25);
        glow(c,0,0,w*(.03+r()*.08),"rgba(205,226,229,"+weather.wet*.16+")");
        c.restore();
      }
    }
    if(weather.night>.04){
      c.fillStyle="rgba(6,20,37,"+weather.night*.28+")";c.fillRect(0,v.oy-25,w,h-v.oy+25);
      glow(c,w*.07,v.oy+w*.26,w*.75,"rgba(214,231,247,"+weather.night*(.11+weather.wet*.12)+")");
      glow(c,w*.94,v.oy+w*.30,w*.68,"rgba(194,220,246,"+weather.night*.13+")");
    }else{
      glow(c,w*.19,v.oy+w*.24,w*.88,weather.dusk>.16?"rgba(255,172,80,.23)":"rgba(232,246,186,"+(.18*(1-weather.cloud))+")");
    }
    c.restore();
    markings(c,v);
  }
  function markings(c,v){
    c.save();c.translate(v.ox,v.oy);c.scale(v.scale,v.scaleY);
    c.strokeStyle="#202d2582";c.lineWidth=.29;
    const lines=()=>{
      c.beginPath();c.rect(-33.8,0,67.6,90);c.rect(-20.15,0,40.3,16.5);c.rect(-9.15,0,18.3,5.5);
      const a=Math.asin(5.5/9.15);
      c.moveTo(Math.cos(a)*9.15,16.5);c.arc(0,11,9.15,a,Math.PI-a);
      line(c,-33.8,45,33.8,45);c.moveTo(9.15,45);c.arc(0,45,9.15,0,tau);
      for(const side of [-1,1]){
        const x=side*33.8;c.moveTo(x-side*1.05,0);
        c.arc(x,0,1.05,side<0?0:Math.PI,Math.PI/2,side>0);
      }
    };
    lines();c.stroke();c.strokeStyle="#f1f3e5e9";c.lineWidth=.18;c.stroke();
    ellipse(c,0,11,.16,.17,"#f1f5e3");ellipse(c,0,45,.18,.18,"#f1f5e3");
    c.restore();
  }
  function standPhoto(c,center,fraction,x,y,w,h){
    const width=stands.naturalWidth*fraction;
    const height=width*h/w;
    const top=clamp(stands.naturalHeight*center-height/2,0,Math.max(0,stands.naturalHeight-height));
    c.imageSmoothingQuality="high";
    c.drawImage(stands,(stands.naturalWidth-width)/2,top,width,Math.min(height,stands.naturalHeight),x,y,w,h);
  }
  function staticStands(c,s,env,w){
    const {view:v,weather}=s,h=Math.max(22,v.oy-v.scaleY*2.15),local=env.stadium==="local",medium=env.stadium==="medium";
    c.fillStyle=gradient(c,0,0,0,h,[[0,weather.dusk>.28?"#666054":"#162b40"],[.7,"#324b52"],[1,"#0b1720"]]);c.fillRect(0,0,w,h+1);
    if(local){
      polygon(c,[[0,h*.48],[w*.16,h*.19],[w*.33,h*.44],[w*.50,h*.11],[w*.64,h*.45],[w*.83,h*.31],[w,h*.53],[w,h],[0,h]],weather.cover>.1?"#a8b7b7":"#425552");
      polygon(c,[[0,h*.62],[w*.19,h*.43],[w*.33,h*.55],[w*.62,h*.42],[w*.85,h*.59],[w,h*.53],[w,h],[0,h]],"#2f423c");
      for(let i=0;i<17;i++){
        const x=(i+.3)*w/17,y=h*.60+(i%3)*1.5;
        ellipse(c,x,y,w*.031,h*.14,env.season===2?"#5c4c36":weather.cover>.1?"#6f827b":"#294438");
      }
      if(loaded(stands))standPhoto(c,0.85, .72,w*.23,h*.56,w*.54,h*.43);
      c.fillStyle="#293a40";c.fillRect(w*.20,h*.53,w*.6,h*.065);
    }else if(loaded(stands)){
      const center=medium?.82:env.stadium==="arena"?.21:.58;
      standPhoto(c,center,1,0,0,w,h+1);
    }
    const top=gradient(c,0,0,0,h,[[0,"rgba(4,13,25,"+(.32+weather.night*.39)+")"],[.59,"#0714211f"],[1,"#07121f61"]]);
    c.fillStyle=top;c.fillRect(0,0,w,h+1);
    if(env.occupancy<.65){
      c.fillStyle="rgba(11,28,40,"+(.70-env.occupancy)*.68+")";c.fillRect(0,h*.32,w,h*.66);
    }
    const lampCount=local?2:env.stadium==="arena"?5:4;
    for(let i=0;i<lampCount;i++){
      const x=w*(i+.33)/(lampCount-.33),y=h*(local?.45:.31);
      if(local){
        c.fillStyle="#536066";c.fillRect(x-1,y,1.5,h-y);
        c.fillStyle="#233642";c.fillRect(x-8,y-5,17,6);
      }
      if(weather.night+weather.dusk+weather.cloud>.63){
        glow(c,x,y,w*(local?.07:.105),"rgba(190,221,255,"+(.11+weather.night*.15+weather.fog*.07)+")");
        c.fillStyle="#dfebefb0";c.fillRect(x-6,y-3,13,1.6);
      }
    }
    if(weather.fog>.05){
      c.fillStyle=gradient(c,0,h*.19,0,h,[[0,"#afc9df00"],[1,"rgba(189,211,228,"+weather.fog*.33+")"]]);
      c.fillRect(0,0,w,h);
    }
    c.fillStyle="#536163";c.fillRect(0,h,w,1.6);
  }
  function stadiumLive(c,s,env,w,time){
    const {view:v,weather,preset,kits}=s,y=v.oy-v.scaleY*2.15;
    const local=env.stadium==="local",strong=env.major||env.derby;
    c.save();
    const rng=E.random(env.seed^20533);
    const count=Math.floor(preset.crowd*env.occupancy*(local?.22:1));
    const reaction=s.ending?.kind==="goal"?.9:s.ending?.kind==="miss"?.35:0;
    for(let i=0;i<count;i++){
      const x=(local?.24:0)+rng()*(local?.52:1),vY=y*(.27+rng()*.60);
      const offset=s.quiet?0:Math.sin(time*(3+reaction*5)+i*.81)*(strong?1.1:.7);
      const home=i%4!==0;
      c.globalAlpha=.25+(i%7)*.043+reaction*.1;
      c.fillStyle=i%4===0?"#c5ceda":home?kits[0].primary:kits[1].primary;
      c.fillRect(x*w,vY+offset,1.4+(i%4===0?1.8:0),strong?2.45:1.75);
    }
    c.globalAlpha=1;
    const flags=local?2:strong?8:4;
    for(let i=0;i<flags;i++){
      const x=w*(i+1)/(flags+1),top=y*(.45+(i%3)*.10);
      const flutter=s.quiet?0:Math.sin(time*5+i)*2+weather.wind*4;
      c.strokeStyle="#9fadb8af";c.lineWidth=.65;c.beginPath();line(c,x,top-5,x,top+9);c.stroke();
      polygon(c,[[x,top-6],[x+10+flutter,top-4],[x+8+flutter,top+2],[x,top]],i%4===1?kits[1].primary:kits[0].primary);
    }
    c.fillStyle=gradient(c,0,y,0,v.oy,[[0,"#233648"],[.52,"#0a1a2a"],[1,"#142527"]]);
    c.fillRect(0,y,w,v.oy-y);
    c.fillStyle="#adc3d035";c.fillRect(0,y,w,1);
    const label=strong?["STARTELF","MATCHDAY","STARTELF","FUSSBALL"]:["STARTELF","STARTELF","STARTELF","STARTELF"];
    c.textAlign="center";c.textBaseline="middle";
    c.font="italic 900 "+Math.max(5,Math.min(11,v.scaleY*1.12))+"px system-ui";
    for(let i=0;i<4;i++){
      const luminance=.43+(preset.body>1&&!s.quiet?Math.sin(time*.7+i)*.15:0);
      c.fillStyle="rgba(231,241,245,"+luminance+")";c.fillText(label[i],w*(i+.5)/4,y+(v.oy-y)*.51);
    }
    c.restore();
  }
  function flags(c,s,time){
    const {view:v,weather}=s;
    for(const side of [-1,1]){
      const f=pos(side*33.8,0,v),h=v.scaleY*2.10,dx=-side*v.scale*(.83+Math.sin(time*6+side)*.18*Math.abs(weather.wind));
      c.strokeStyle="#edf3d9";c.lineWidth=1.1;c.beginPath();line(c,f.x,f.y,f.x,f.y-h);c.stroke();
      polygon(c,[[f.x,f.y-h],[f.x+dx,f.y-h*.85],[f.x,f.y-h*.58]],"#ffce50");
    }
  }
  function goal(c,s,geom,now){
    const v=s.view,g=geom.goal,h=geom.bar;
    const ending=s.ending,hit=ending?.kind==="goal"?ending.hit:null;
    const t=hit?Math.max(0,now-ending.at):0;
    const wave=Math.max(0,t-.11);
    const pulse=hit&&t>=.11&&t<.86?Math.sin(wave*23)*Math.exp(-wave*5.2)*hit.force:0;
    const postHit=s.postHit&&now-s.postHit.at<.46?s.postHit:null;
    const point=(x,depth,z)=>{
      const close=hit?Math.exp(-((x-hit.x)**2/14+(z-hit.z)**2)):0;
      return pos(x,-depth+close*pulse,v,z);
    };
    const fl=point(-g,0,0),fr=point(g,0,0),tl=point(-g,0,h),tr=point(g,0,h);
    const bl=point(-g*.94,3.8,0),br=point(g*.94,3.8,0),btl=point(-g*.94,3.8,h*.82),btr=point(g*.94,3.8,h*.82);
    polygon(c,[[fl.x,fl.y],[fr.x,fr.y],[fr.x+v.scale*3.8,fr.y+v.scaleY*1.8],[bl.x+v.scale*2.0,bl.y+v.scaleY*3.8]],"#0c241f47");
    polygon(c,[[tl.x,tl.y],[tr.x,tr.y],[btr.x,btr.y],[btl.x,btl.y]],
      gradient(c,0,btl.y,0,tl.y,[[0,"#c6def236"],[1,"#e5f2fb12"]]));
    polygon(c,[[fl.x,fl.y],[tl.x,tl.y],[btl.x,btl.y],[bl.x,bl.y]],"#b7cde62a");
    polygon(c,[[fr.x,fr.y],[tr.x,tr.y],[btr.x,btr.y],[br.x,br.y]],"#c1d7ec1d");
    polygon(c,[[btl.x,btl.y],[btr.x,btr.y],[br.x,br.y],[bl.x,bl.y]],"#1b30304d");
    c.strokeStyle="#e0e9ed87";c.lineWidth=s.preset.body>1?.66:.52;
    const count=s.preset.body>=2?32:22;
    c.beginPath();
    for(let i=0;i<=count;i++){
      const t=i/count,x=mix(-g,g,t),a=point(x,0,h),b=point(x*.94,3.8,h*.82),d=point(x*.94,3.8,0);
      line(c,a.x,a.y,b.x,b.y);line(c,b.x,b.y,d.x,d.y);
    }
    for(let i=1;i<=8;i++){
      const f=i/8,a=point(-g*(1-f*.06),f*3.8,h*(1-f*.18)),b=point(g*(1-f*.06),f*3.8,h*(1-f*.18));
      const d=point(-g*.94,3.8,f*h*.82),e=point(g*.94,3.8,f*h*.82);
      line(c,a.x,a.y,b.x,b.y);line(c,d.x,d.y,e.x,e.y);
      for(const sign of [-1,1]){
        const p=point(sign*g,0,h*f),q=point(sign*g*.94,3.8,h*.82*f);line(c,p.x,p.y,q.x,q.y);
      }
    }
    c.stroke();
    c.lineJoin="round";c.lineCap="round";
    c.strokeStyle="#14262e";c.lineWidth=Math.max(2.9,v.scale*.61);
    c.beginPath();c.moveTo(fl.x,fl.y);c.lineTo(tl.x,tl.y);c.lineTo(tr.x,tr.y);c.lineTo(fr.x,fr.y);c.stroke();
    c.strokeStyle=gradient(c,tl.x,tl.y,fr.x,fr.y,[[0,"#ffffff"],[.56,"#f0f3f5"],[1,"#a9b5b8"]]);
    c.lineWidth=Math.max(1.8,v.scale*.405);c.stroke();
    c.strokeStyle="#d4e4eb99";c.lineWidth=Math.max(.65,v.scale*.12);
    c.beginPath();line(c,btl.x,btl.y,btr.x,btr.y);line(c,btl.x,btl.y,bl.x,bl.y);line(c,btr.x,btr.y,br.x,br.y);c.stroke();
    if(postHit)glow(c,postHit.x<0?tl.x:tr.x,postHit.z>h*.88?tl.y:mix(fl.y,tl.y,postHit.z/h),
      v.scale*2,"rgba(238,247,238,"+(.36*(1-(now-postHit.at)/.46))+")");
  }
  function pose(p,s,now){
    const mo=s.motion,react=p.passReaction,end=s.ending;
    if(end){
      const t=clamp((now-end.at)/end.delay,0,.99);
      if(end.kind==="goal")return [p.team==="home"?"celebrate":"disappointed",t];
      if(end.player===p.id)return [end.pose||"save",t];
      if(end.loser===p.id)return [t<.65?(end.fall?"fall":"stumble"):"rise",t<.65?t/.65:(t-.65)/.35];
    }
    if(p.keeper){
      if(p.pose==="dive"&&p.dive>0)return ["dive",clamp(1-p.dive/.35,0,.97)];
      if(p.pose==="jump"||p.pose==="save")return ["save",clamp(1-p.recover/.48,0,.97)];
      return (p.speed||0)>1.3?["walk",p.walk/tau]:["keeper",now*.56];
    }
    if(react&&mo?.type==="ball"&&mo.time<react.end){
      const t=clamp((mo.time-react.start)/(react.end-react.start),0,.99);
      if(react.type!=="step")return [react.type,t];
      return ["walk",p.walk/tau];
    }
    if(mo?.type==="windup"&&mo.id===p.id)return ["kick",clamp(mo.time/mo.duration*.45,0,.45)];
    if(p.kick>0)return ["kick",.46+clamp(1-p.kick/.25,0,.99)*.53];
    if(p.receive>0&&mo?.type==="think")return ["receive",clamp(mo.time/.25,0,.99)];
    if(mo?.type==="dribble"&&mo.id===p.id)return ["dribble",p.walk/tau];
    if(!mo)return ["idle",now*.51+p.id*.122];
    if(p.speed>3.7)return ["run",p.walk/tau];
    if(p.speed>.16)return ["walk",p.walk/tau];
    return ["idle",now*.51+p.id*.122];
  }
  function ring(c,x,y,u,t,color,active,quiet){
    c.save();
    const pulse=quiet?0:Math.sin(t*5)*.11;
    c.lineWidth=Math.max(1.35,u*.12);
    c.strokeStyle=color;
    c.shadowBlur=6+u*.36;c.shadowColor=color;
    c.beginPath();c.ellipse(x,y+u*.16,u*(.92+pulse),u*.48,0,0,tau);c.stroke();
    c.shadowBlur=0;c.globalAlpha=active?.18:.12;
    ellipse(c,x,y+u*.16,u*.87,u*.43,color);
    c.restore();
  }
  function model(c,p,s,kit,now,indicators){
    if(!atlas||!layout)return;
    const {view:v,weather,preset}=s;
    const pt=pos(p.x,p.y,v),physical=(p.height??177)/177;
    const scale=clamp(v.scale*.100,.39,1.2)*physical*(.94+.16*clamp(p.y/68,0,1));
    const figureW=80*scale,figureH=figureW*(.90+v.scaleY/v.scale*.10);
    p.figureHeight=figureH*.63;
    const roll=pose(p,s,now),definition=layout.poses[roll[0]];
    const progress=((roll[1]%1)+1)%1;
    const index=Math.min(definition[1]-1,Math.floor(progress*definition[1]));
    const direction=Math.round((p.angle+Math.PI/2)*layout.directions/tau+layout.directions)%layout.directions;
    let frame=(definition[0]+index)*layout.directions+direction;
    if(!atlas[layout.frames[frame][0]])frame=layout.poses[p.keeper?"keeper":"idle"][0]*layout.directions+direction;
    const region=layout.frames[frame];
    const [,,,cropW,cropH,left,top]=region;
    const tilt=p.hairstyle==="locken"?1.018:1;
    const width=figureW*(p.build??1)*tilt;
    const mode=weather.cover>.1?"cold":weather.night>.6?"night":"day";
    const person=sprite(region,frame,palette(kit,p,mode),preset.body<=1?185:270);
    const sx=width/layout.size,sy=figureH/layout.size;
    c.drawImage(person,pt.x-width*.5+left*sx,pt.y-figureH*.8125+top*sy,cropW*sx,cropH*sy);
    if(p.captain){c.fillStyle="#ffc85b";c.fillRect(pt.x-width*.16,pt.y-figureH*.39,width*.065,Math.max(1,figureH*.037));}
    if(p.number&&p.figureHeight>13&&(p.id===0||preset.body>1)&&Math.abs(direction-layout.directions/2)>1){
      c.font="800 "+Math.max(3,figureH*.12)+"px system-ui";
      c.textAlign="center";c.textBaseline="middle";
      const dark=rgb(kit.primary).reduce((a,b)=>a+b,0)<360;
      c.fillStyle=dark?"#e9edf0ee":"#16201bee";
      c.fillText(p.number,pt.x,pt.y-figureH*.425);
    }
    if(weather.cold&&!s.quiet&&Math.sin(now*1.6+p.id)>.71){
      const r=figureW*.10;
      glow(c,pt.x+Math.cos(p.angle)*r,pt.y-figureH*.63,r,"#eff8fb32");
    }
    if(indicators){
      const own=p.id===0,above=pt.y-p.figureHeight-(s.quiet?4:5+Math.sin(now*5)*1.8);
      const color=own?"#d6ff4b":"#8ae6ff",width=Math.max(3.2,v.scale*.49);
      c.save();c.shadowBlur=6;c.shadowColor=color;
      polygon(c,[[pt.x-width,above-width],[pt.x+width,above-width],[pt.x,above+width*.47]],color);
      c.restore();
    }
  }
  function shadows(c,s,players){
    const {view:v,weather,preset}=s;
    const shift=v.scale*(1.15+weather.dusk*1.8+weather.night*.85);
    for(const p of players){
      const q=pos(p.x,p.y,v),u=v.scale;
      if(preset.body>0){
        const g=gradient(c,q.x,q.y,q.x+shift*2.15,q.y+shift*.9,[[0,"#10281481"],[1,"#11231700"]]);
        polygon(c,[[q.x-u*.28,q.y],[q.x+u*.29,q.y-u*.18],[q.x+shift*2.1,q.y+shift*.84],[q.x+shift*1.62,q.y+shift*.97]],g);
      }
      ellipse(c,q.x+.45,q.y+.7,u*.64,u*.30,"#10241980");
      if(weather.night>.55&&preset.body>=2)ellipse(c,q.x-u*.57,q.y-u*.21,u*.94,u*.22,"#10211f29",.44);
    }
  }
  function surfaceTraces(c,s,players,now){
    const {view:v,weather}=s;
    if(s.quiet||(!weather.wet&&!weather.cover))return;
    if(!s.traces)s.traces=[];
    for(const p of players){
      if((p.speed||0)<.5||p.traceAt&&now-p.traceAt<.17)continue;
      p.traceAt=now;
      const side=Math.sin(p.walk)>.0?1:-1;
      s.traces.push({x:p.x+Math.cos(p.angle+side*Math.PI/2)*.21,y:p.y+Math.sin(p.angle+side*Math.PI/2)*.21,angle:p.angle,at:now,wet:weather.wet});
    }
    const ball=s.b;
    if(weather.wet>.31&&ball.z<.13&&Math.hypot(ball.vx,ball.vy)>3&&now-(s.ballTraceAt??-1)>.07){
      s.ballTraceAt=now;s.traces.push({x:ball.x,y:ball.y,at:now,wet:weather.wet,angle:Math.atan2(ball.vy,ball.vx),splash:true});
    }
    const lasting=weather.cover>.14?11:.52,max=s.preset.body>1?78:45;
    while(s.traces.length&&((now-s.traces[0].at>lasting)||s.traces.length>max))s.traces.shift();
    for(const t of s.traces){
      const q=pos(t.x,t.y,v),age=now-t.at;
      if(weather.cover>.14&&!t.splash){
        ellipse(c,q.x,q.y,v.scale*.21,v.scale*.11,"rgba(40,65,58,"+(.25*Math.max(0,1-age/11))+")",t.angle);
      }
      if(t.wet>.27&&age<.30){
        c.strokeStyle="rgba(215,237,240,"+Math.max(0,(.38-age)*t.wet)+")";c.lineWidth=.8;
        c.beginPath();
        for(const offset of [-1,0,1]){
          const a=t.angle+offset*.54,d=(.5+age*7)*v.scale*.35;
          line(c,q.x+Math.cos(a)*d,q.y+Math.sin(a)*d,q.x+Math.cos(a)*(d+2),q.y+Math.sin(a)*(d+2)-1.4);
        }
        c.stroke();
      }
    }
  }
  function football(c,s,now){
    const {view:v,b,weather}=s,q=pos(b.x,b.y,v,b.z+.13);
    const ground=pos(b.x,b.y,v),radius=Math.max(3.55,v.scale*.68);
    const img=balls[weather.winterBall?1:0];
    const state=s.ballTrail??={x:b.x,y:b.y,spin:0};
    const moved=Math.hypot(state.x-b.x,state.y-b.y);
    state.spin+=moved*.57+(b.z>0?.043:0);state.x=b.x;state.y=b.y;
    ellipse(c,ground.x+.65+b.z*.68,ground.y+.8,radius*(.74+.10*b.z),radius*.43,"rgba(7,23,11,"+Math.max(.15,.55-b.z*.04)+")");
    if(!s.motion&&!s.strike&&s.owner===0){
      c.strokeStyle="#d7ff8259";c.lineWidth=1.1;c.beginPath();c.ellipse(ground.x,ground.y,radius*1.8,radius*1.14,0,0,tau);c.stroke();
    }
    c.save();c.translate(q.x,q.y);c.rotate(Math.atan2(b.vy,b.vx)-Math.PI/2+b.spin*.12);
    const r=radius*(1+Math.min(.22,b.z*.025));
    if(loaded(img)){
      const f=Math.floor(state.spin)%16,sx=(f%4)*144,sy=Math.floor(f/4)*144;
      c.drawImage(img,sx,sy,144,144,-r,-r,r*2,r*2);
    }else ellipse(c,0,0,r,r,weather.winterBall?"#ffa023":"#f2f1e8");
    c.restore();
  }
  function particles(c,s,w,h,time){
    const {weather,preset,quiet,view:v}=s;
    if(!s.particles){
      const r=E.random(s.environment.seed^7991);
      s.particles=Array.from({length:preset.particles},()=>[r(),r(),r(),r(),r()]);
    }
    const blend=quiet?0:time;
    if(weather.cloud>.13&&weather.night<.72){
      const x=w*(.5+.7*Math.sin(blend*.095));
      glow(c,x,v.oy+(h-v.oy)*.34,w*.96,"rgba(7,24,33,"+weather.cloud*.12+")");
    }
    if(weather.heat>.12&&v.oy>20){
      c.fillStyle=gradient(c,0,v.oy-15,0,v.oy+48,[[0,"#fce5b200"],[.28,"rgba(251,227,170,"+weather.heat*(.045+.02*Math.sin(blend*1.9))+")"],[1,"#fce5b200"]]);
      c.fillRect(0,v.oy-15,w,63);
    }
    if(weather.fog>.08){
      c.fillStyle=gradient(c,0,0,0,v.oy+h*.31,[[0,"rgba(195,215,229,"+weather.fog*.29+")"],[.46,"rgba(207,222,230,"+weather.fog*.12+")"],[1,"#cfe0ef00"]]);
      c.fillRect(0,0,w,v.oy+h*.31);
    }
    const samples=s.particles;
    if(weather.rain>.025){
      c.strokeStyle="rgba(213,234,248,"+(.10+weather.rain*.22)+")";c.lineWidth=.58;c.beginPath();
      const n=Math.floor(samples.length*weather.rain);
      for(let i=0;i<n;i++){
        const [u,v0,depth]=samples[i],speed=420+depth*540;
        const yy=(v0*h+blend*speed)%(h+25)-12, drift=(blend*speed*weather.wind*.25)%(w+32);
        const xx=(u*(w+32)+drift+w+32)%(w+32)-16;
        const len=(6+depth*19)*clamp(h/720,.62,1.35);
        line(c,xx,yy,xx+weather.wind*len*.29,yy+len);
      }
      c.stroke();
    }
    if(weather.snow>.025){
      const n=Math.floor(samples.length*.75*weather.snow);
      for(let i=0;i<n;i++){
        const [u,v0,layer,freq]=samples[i];
        const dy=blend*(13+layer*52), dx=blend*weather.wind*(18+layer*43);
        const x=((u*w+dx+w*100000)%w)+Math.sin(blend*1.1+freq*11)*4;
        const y=(v0*h+dy)%(h+8)-4;
        ellipse(c,x,y,.54+layer*1.18,.54+layer*1.18,"rgba(238,247,254,"+(.25+layer*.47)+")");
      }
    }
    if(s.environment.season===2&&Math.abs(weather.wind)>.23){
      for(let i=0;i<Math.min(7,samples.length);i++){
        const [x,y,z]=samples[i],u=((x*w+blend*weather.wind*30+w*100000)%w),v0=(y*h+blend*(3+z*4))%h;
        ellipse(c,u,v0,1.8,1.05,i%2?"#b18748aa":"#9d5738ad",blend+z*6);
      }
    }
    if(weather.storm>.3&&!quiet){
      const gate=(time+.011*(s.environment.seed%500))%18.4;
      if(gate<.65&&time>2){
        glow(c,w*.74,v.oy*.31,w*.47,"rgba(172,205,252,"+(.12*Math.sin(Math.PI*gate/.65)*weather.storm)+")");
        if(!s.thunderPending){s.thunderPending=time+1.6;}
      }
      if(s.thunderPending&&time>=s.thunderPending){StartelfMatchAudio.play("thunder");s.thunderPending=0;}
    }
  }
  function draw(c,s,w,h,now,geom,guides){
    const preset=s.preset,v=s.view,env=s.environment;
    const cacheKey=[w,h,v.pixelW,v.pixelH,Math.round(v.oy*2),loaded(grass),loaded(stands)].join(":");
    if(!s.pitchCache||s.pitchCache.key!==cacheKey){
      const canvas=s.pitchCache?.canvas||document.createElement("canvas");
      canvas.width=v.pixelW;canvas.height=v.pixelH;
      const ctx=canvas.getContext("2d",{alpha:false});
      ctx.setTransform(v.pixelW/w,0,0,v.pixelH/h,0,0);
      field(ctx,s,env,w,h);staticStands(ctx,s,env,w);
      s.pitchCache={key:cacheKey,canvas};
    }
    // A one-to-one copy preserves the exact pixel grid of lines and textures.
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(s.pitchCache.canvas,0,0);
    c.setTransform(v.pixelW/w,0,0,v.pixelH/h,0,0);
    c.imageSmoothingQuality="high";
    stadiumLive(c,s,env,w,now);
    flags(c,s,now);
    const roster=[...s.players,s.gk].sort((a,b)=>a.y-b.y);
    shadows(c,s,roster);surfaceTraces(c,s,roster,now);
    goal(c,s,geom,now);
    guides?.(c,s);
    for(const p of roster){
      const marked=p.id===0||p.id===s.passTarget||p.id===s.motion?.passTarget;
      const q=pos(p.x,p.y,v);
      if(marked)ring(c,q.x,q.y,v.scale*1.22,now,p.id===0?"#d9ff55":"#80dcff",p.id===0,s.quiet);
      model(c,p,s,p.keeper?s.kits[2]:p.team==="home"?s.kits[0]:s.kits[1],now,marked);
    }
    football(c,s,now);
    particles(c,s,w,h,now);
    if(s.ending?.kind==="goal"&&(s.ending.feature||env.major||env.derby||s.ending.late)){
      const t=clamp((now-s.ending.at)/s.ending.delay,0,1);
      glow(c,w*.50,h*.30,w*.62,"rgba(234,216,124,"+(.11*Math.sin(t*Math.PI))+")");
    }
  }
  return {draw,pos,ready:()=>Boolean(atlas&&atlas.filter(Boolean).length===layout.pages.length)};
})();

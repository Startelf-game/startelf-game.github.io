/* Canvas presentation for the existing match coordinates and simulation clock. */
"use strict";
globalThis.StartelfMatchRender=(()=>{
  const E=StartelfMatchEnvironment,C=StartelfMatchCamera,F=StartelfMatchPhysics,GL=StartelfMatch3D;
  const tau=Math.PI*2;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function image(file){
    const bitmap=new Image();
    bitmap.decoding="async";
    bitmap.src="./match-art/"+file;
    return bitmap;
  }
  const grass=image("grass-hd.webp"),stands=image("stands.webp"),grandstand=image("grandstand-hd.webp");
  const balls=[image("ball.webp"),image("ball-winter.webp")];
  const loaded=img=>img.complete&&img.naturalWidth>0;
  let atlas=null,layout=null,fallbackLoad=null;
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
    const response=await fetch("./match-art/athletes-detail.json");
    if(!response.ok)throw Error("athlete map");
    const data=await response.json(),pages=[];
    // Load the standing and ready poses first. Decode other sheets in turn
    // to keep peak memory down on phones.
    pages[0]=await decodePage(data.pages[0]);
    layout=data;atlas=pages;
    for(let i=1;i<data.pages.length;i++)pages[i]=await decodePage(data.pages[i]);
  }
  const rgb=color=>/^#[0-9a-f]{6}$/i.test(color)?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)):[220,225,222];
  function palette(kit,p,mode){
    const dark=rgb(kit.primary).reduce((a,b)=>a+b,0)<255;
    const hair=p.hairstyle==="glatze"?p.skin:p.hair||["#221a17","#4c352a","#292725","#786244"][p.id%4];
    const colors=[kit.primary,kit.shorts,kit.socks,p.skin,hair,["#1b2527","#b1bbbf","#802523","#08969a"][p.id%4],kit.secondary,"#e7ebed","#15202a"];
    const key=colors.join("|")+String(kit.pattern)+mode;
    if(!palettes.has(key)){
      const snow=mode==="cold",night=mode==="night";
      const tint=snow?[.95,.99,1.04]:night?[.92,.97,1.03]:[1.04,1.02,.97];
      const values=colors.map(rgb);
      const table=Array.from({length:11},()=>new Uint8ClampedArray(768));
      for(let i=1;i<=10;i++){
        const color=i===10?values[6]:values[i-1];
        for(let l=0;l<256;l++)for(let k=0;k<3;k++){
          table[i][l*3+k]=color[k]*(.25+.84*l/255)*tint[k]+Math.max(0,l-143)*((i===1&&dark)?.34:i===4?.26:.20);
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
      const table=palette.table[material===1&&palette.stripe&&(code&4096)?10:material];
      if(!table)continue;
      const a=(code&255)*3;
      output[i]=table[a];output[i+1]=table[a+1];output[i+2]=table[a+2];
      output[i+3]=Math.round((code>>13)*255/7);
    }
    c.putImageData(part,0,0);
    while(frames.size>=limit)frames.delete(frames.keys().next().value);
    frames.set(key,canvas);return canvas;
  }
  function pos(x,y,v,z=0){return C.project(v.camera,x,y,z);}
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
      const ctx=tile.getContext("2d",{willReadFrequently:true});
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(grass,0,0,size,size);
      textures.set(size,{size,pixels:ctx.getImageData(0,0,size,size).data});
    }
    return textures.get(size);
  }
  function turf(c,v,w,h,top,tile,preset){
    // Project the HD grass onto the pitch once per camera position.
    const raster=document.createElement("canvas");
    const detail=Math.min(v.dpr,preset.body===0?1:1.75,760/w);
    const wide=raster.width=Math.max(1,Math.ceil(w*detail));
    const tall=raster.height=Math.max(1,Math.ceil((h-top)*detail));
    const ctx=raster.getContext("2d"),layer=ctx.createImageData(wide,tall);
    const pixels=layer.data,{pixels:tex,size}=tile,units=size/25,dx=v.width/wide;
    for(let i=0;i<tall;i++){
      const y=top+(i+.5)*(h-top)/tall,origin=C.ground(v.camera,dx*.5,y);
      if(!origin)continue;
      let u=origin.x*units,t=origin.y*units;
      const du=dx*v.camera.forward*units/origin.scale,dt=dx*v.camera.side*units/origin.scale;
      for(let j=0,at=i*wide*4;j<wide;j++,at+=4,u+=du,t+=dt){
        const x=Math.floor(u),row=Math.floor(t);
        const tx=(x%size+size)%size,ty=(row%size+size)%size;
        const index=(ty*size+tx)*4,band=Math.floor(t/(units*7.5))%2===0;
        const shade=band?1.06:.86;
        pixels[at]=tex[index]*shade;
        pixels[at+1]=tex[index+1]*shade;
        pixels[at+2]=tex[index+2]*shade;
        pixels[at+3]=255;
      }
    }
    ctx.putImageData(layer,0,0);
    c.drawImage(raster,0,top,w,h-top);
  }

  function field(c,s,env,w,h){
    const {view:v,weather,preset}=s,edge=v.rail;
    const tile=texture(preset);
    c.fillStyle="#446c32";c.fillRect(0,edge,w,h-edge);
    if(tile)turf(c,v,w,h,edge,tile,s.cameraInput?{...preset,body:0}:preset);
    c.fillStyle=env.season===2?"#7e623836":env.season===1?"#c5ab5527":"#7892450d";
    c.fillRect(0,edge,w,h-edge);
    c.save();c.beginPath();c.rect(0,edge,w,h-edge);c.clip();
    const night=.4+weather.night*.6;
    c.fillStyle=gradient(c,0,edge,0,h,[[0,"#172a345e"],[.38,"#1d361906"],[1,"#08181779"]]);c.fillRect(0,edge,w,h-edge);
    const wash=weather.dusk>.35?"rgba(255,208,129,.23)":"rgba(227,247,206,"+(.20+night*.10)+")";
    glow(c,w*.21,v.oy+(h-v.oy)*.31,w*.75,wash);
    glow(c,w*.93,v.oy+(h-v.oy)*.43,w*.66,"rgba(204,232,174,"+(.12+night*.12)+")");
    if(weather.wet>.12){
      c.save();c.translate(w*.27,v.oy+(h-v.oy)*.20);c.scale(1,.47);
      glow(c,0,0,w*.55,"rgba(197,218,237,"+weather.wet*.29+")");c.restore();
      const rng=E.random(env.seed^9815);
      for(let i=0;i<24;i++){
        const x=(rng()-.5)*68,y=-1.7+rng()**1.8*20,q=pos(x,y,v);
        if(q.x<0||q.x>w||q.y<edge)continue;
        c.save();c.translate(q.x,q.y);c.scale(1,.105);
        glow(c,0,0,q.scale*(.2+1.3*rng()),"rgba(211,232,248,"+(weather.wet*.19+rng()*.10)+")");c.restore();
      }
    }
    if(weather.cover>.01){
      c.fillStyle="rgba(226,240,240,"+(weather.cover*.61)+")";c.fillRect(0,edge,w,h-edge);
      const rng=E.random(env.seed^115711);
      for(let i=0;i<14;i++){
        const side=i%2===0?0:w;
        glow(c,side+(rng()-.5)*w*.17,v.oy+rng()*(h-v.oy),w*(.04+rng()*.13),"rgba(233,246,251,"+(weather.cover*(.40+rng()*.34))+")");
      }
    }
    c.restore();
  }

  function projectionSegment(v,a,b){
    let u=pos(...a.slice(0,2),v,a[2]||0),q=pos(...b.slice(0,2),v,b[2]||0);
    if(u.depth<.45&&q.depth<.45)return null;
    if(u.depth<.45){
      const t=(.45-u.depth)/(q.depth-u.depth);
      u=pos(mix(a[0],b[0],t),mix(a[1],b[1],t),v,mix(a[2]||0,b[2]||0,t));
    }else if(q.depth<.45){
      const t=(.45-q.depth)/(u.depth-q.depth);
      q=pos(mix(b[0],a[0],t),mix(b[1],a[1],t),v,mix(b[2]||0,a[2]||0,t));
    }
    return [u,q];
  }

  function markings(c,v){
    const {width,length,boxX,boxY,sixX,sixY,penalty,circle}=F.pitch,half=width/2,center=length/2;
    c.lineJoin="round";c.lineCap="butt";
    function stroke(){
      c.strokeStyle="#263b2b48";c.lineWidth=2.65;c.stroke();
      c.strokeStyle="#edf5e6f4";c.lineWidth=1.55;c.stroke();
    }
    function segment(a,b){
      const points=projectionSegment(v,a,b);
      if(points)line(c,points[0].x,points[0].y,points[1].x,points[1].y);
    }
    function arc(x,y,r,from,to){
      let connected=false;
      for(let i=0;i<=48;i++){
        const angle=mix(from,to,i/48),q=pos(x+Math.cos(angle)*r,y+Math.sin(angle)*r,v);
        if(q.depth<.45){connected=false;continue;}
        if(!connected)c.moveTo(q.x,q.y);
        else c.lineTo(q.x,q.y);
        connected=true;
      }
    }
    c.beginPath();
    for(const y of [0,center,length])segment([-half,y],[half,y]);
    for(const side of [-1,1])segment([side*half,0],[side*half,length]);
    for(const end of [0,length]){
      const inward=end===0?1:-1;
      for(const [x,y] of [[boxX,boxY],[sixX,sixY]]){
        for(const side of [-1,1])segment([x*side,end],[x*side,end+y*inward]);
        segment([-x,end+y*inward],[x,end+y*inward]);
      }
      const a=Math.asin((boxY-penalty)/circle);
      arc(0,end+inward*penalty,circle,inward>0?a:Math.PI+a,inward>0?Math.PI-a:tau-a);
      for(const side of [-1,1]){
        const start=(side<0?0:Math.PI)*(end===0?1:-1);
        arc(side*half,end,1,start,inward*Math.PI/2);
      }
    }
    arc(0,center,circle,0,tau);stroke();
    for(const y of [penalty,center,length-penalty]){
      const q=pos(0,y,v);
      if(q.depth>.5)ellipse(c,q.x,q.y,q.scale*.12,q.scale*.085,"#eff8e8");
    }
  }

  function standPhoto(c,bitmap,center,fraction,x,y,w,h){
    const width=bitmap.naturalWidth*fraction;
    const height=width*h/w;
    const top=clamp(bitmap.naturalHeight*center-height/2,0,Math.max(0,bitmap.naturalHeight-height));
    c.imageSmoothingQuality="high";
    c.drawImage(bitmap,(bitmap.naturalWidth-width)/2,top,width,Math.min(height,bitmap.naturalHeight),x,y,w,h);
  }
  function staticStands(c,s,env,w){
    const {view:v,weather}=s,h=v.rail-12,local=env.stadium==="local",medium=env.stadium==="medium";
    c.fillStyle=gradient(c,0,0,0,h,[[0,weather.dusk>.28?"#666054":"#162b40"],[.7,"#324b52"],[1,"#0b1720"]]);c.fillRect(0,0,w,h+1);
    if(local){
      polygon(c,[[0,h*.48],[w*.16,h*.19],[w*.33,h*.44],[w*.50,h*.11],[w*.64,h*.45],[w*.83,h*.31],[w,h*.53],[w,h],[0,h]],weather.cover>.1?"#a8b7b7":"#425552");
      polygon(c,[[0,h*.62],[w*.19,h*.43],[w*.33,h*.55],[w*.62,h*.42],[w*.85,h*.59],[w,h*.53],[w,h],[0,h]],"#2f423c");
      for(let i=0;i<17;i++){
        const x=(i+.3)*w/17,y=h*.60+(i%3)*1.5;
        ellipse(c,x,y,w*.031,h*.14,env.season===2?"#5c4c36":weather.cover>.1?"#6f827b":"#294438");
      }
      if(loaded(stands))standPhoto(c,stands,.85,.72,w*.23,h*.56,w*.54,h*.43);
      c.fillStyle="#293a40";c.fillRect(w*.20,h*.53,w*.6,h*.065);
    }else if(loaded(grandstand)){
      standPhoto(c,grandstand,medium?.66:.55,medium?.88:1,0,0,w,h+1);
    }else if(loaded(stands)){
      standPhoto(c,stands,medium?.82:.55,1,0,0,w,h+1);
    }
    const top=gradient(c,0,0,0,h,[[0,"rgba(4,13,25,"+(.19+weather.night*.24)+")"],[.59,"#0714211f"],[1,"#07121f61"]]);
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
      if((local||!loaded(grandstand))&&weather.night+weather.dusk+weather.cloud>.63){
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
    const {view:v,weather,preset,kits}=s,y=v.rail-12,edge=v.rail;
    const local=env.stadium==="local",strong=env.major||env.derby;
    c.save();
    const rng=E.random(env.seed^20533);
    const count=Math.floor(preset.crowd*env.occupancy*(local?.22:.72));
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
    const flags=local?2:strong?5:3;
    for(let i=0;i<flags;i++){
      const x=w*(i+1)/(flags+1),top=y*(.45+(i%3)*.10);
      const flutter=s.quiet?0:Math.sin(time*5+i)*2+weather.wind*4;
      c.strokeStyle="#9fadb8af";c.lineWidth=.65;c.beginPath();line(c,x,top-5,x,top+9);c.stroke();
      polygon(c,[[x,top-6],[x+10+flutter,top-4],[x+8+flutter,top+2],[x,top]],i%4===1?kits[1].primary:kits[0].primary);
    }
    c.fillStyle=gradient(c,0,y,0,edge,[[0,"#233648"],[.52,"#0a1a2a"],[1,"#142527"]]);
    c.fillRect(0,y,w,edge-y);
    c.fillStyle="#adc3d035";c.fillRect(0,y,w,1);
    const label=strong?["STARTELF","MATCHDAY","STARTELF","FUSSBALL"]:["STARTELF","STARTELF","STARTELF","STARTELF"];
    c.textAlign="center";c.textBaseline="middle";
    c.font="italic 900 "+Math.max(5,Math.min(11,v.scaleY*1.12))+"px system-ui";
    for(let i=0;i<4;i++){
      const luminance=.43+(preset.body>1&&!s.quiet?Math.sin(time*.7+i)*.15:0);
      c.fillStyle="rgba(231,241,245,"+luminance+")";c.fillText(label[i],w*(i+.5)/4,y+(edge-y)*.51);
    }
    c.restore();
  }
  function flags(c,s,time){
    const {view:v,weather}=s,{width,length}=F.pitch;
    for(const y of [0,length])for(const side of [-1,1]){
      const f=pos(side*width/2,y,v),tip=pos(side*width/2,y,v,1.58);
      if(f.depth<.5||tip.depth<.5)continue;
      const h=f.y-tip.y,dx=-side*f.scale*(.41+Math.sin(time*6+side)*.11*Math.abs(weather.wind));
      c.strokeStyle="#edf3d9";c.lineWidth=1.12;c.beginPath();line(c,f.x,f.y,tip.x,tip.y);c.stroke();
      polygon(c,[[tip.x,tip.y],[tip.x+dx,tip.y+h*.15],[tip.x,tip.y+h*.31]],"#ffce50");
    }
  }

  function goal(c,s,geom,now,end=0){
    const v=s.view,g=geom.goal+geom.post,h=geom.bar+geom.post,rear=end===0?-1:1;
    const hit=end===0?s.netHit:null,time=hit?now-hit.at:0;
    const active=hit&&time<.93&&!s.quiet;
    const point=(x,depth,z)=>{
      let px=x,py=end+depth*rear,pz=z;
      if(active&&depth>.10){
        const d=Math.hypot((x-hit.x)*1.12,(py-hit.y)*1.24,(z-hit.z)*1.4);
        const t=Math.max(0,time-d*.032);
        const force=clamp(hit.speed*.022,.06,.82)*Math.exp(-d*d*.93-t*6.4)*Math.sin(t*23+1.24);
        if(hit.side==="back")py-=force;
        else if(hit.side==="side")px+=Math.sign(hit.x)*force;
        else pz+=force;
      }
      return [px,py,pz];
    };
    function strand(a,b){
      const pair=projectionSegment(v,a,b);
      if(pair)line(c,pair[0].x,pair[0].y,pair[1].x,pair[1].y);
    }
    function mesh(rows,columns,pointAt){
      const size=columns+1,points=new Array((rows+1)*size);
      for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
        const [x,y,z]=pointAt(i/columns,j/rows);
        const q=pos(x,y,v,z);
        if(q.depth>.5)points[j*size+i]=q;
      }
      for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
        const n=j*size+i,q=points[n];
        if(!q)continue;
        const left=i?points[n-1]:null,above=j?points[n-size]:null;
        if(left)line(c,left.x,left.y,q.x,q.y);
        if(above)line(c,above.x,above.y,q.x,q.y);
      }
    }
    const extremes=[pos(-g-1,end,v,h+.7),pos(g+1,end,v,h+.7),pos(-g-1,end+2.1*rear,v),pos(g+1,end+2.1*rear,v)];
    if(extremes.every(p=>p.depth<.4)||extremes.every(p=>p.depth>.4)&&
      (extremes.every(p=>p.x<-28)||extremes.every(p=>p.x>v.width+28)||extremes.every(p=>p.y<-28)||extremes.every(p=>p.y>v.height+28)))return;
    const frontL=pos(-g,end,v),frontR=pos(g,end,v),backL=pos(-g+.86,end+1.9*rear+1,v),backR=pos(g+.86,end+1.9*rear+1,v);
    if([frontL,frontR,backL,backR].every(q=>q.depth>.5))polygon(c,[[frontL.x,frontL.y],[frontR.x,frontR.y],[backR.x,backR.y],[backL.x,backL.y]],"#071d2233");
    const high=s.preset.body>=2&&(s.renderScale??1)>.80;
    c.beginPath();
    const columns=high?35:25,rows=high?15:11;
    mesh(rows,columns,(u,t)=>point(mix(-g,g,u),F.netDepth(t*h),t*h));
    mesh(high?7:4,columns,(u,t)=>point(mix(-g,g,u),t*F.netDepth(h),h));
    for(const side of [-1,1])mesh(rows,high?9:6,(u,t)=>point(side*g,u*F.netDepth(t*h),t*h));
    c.strokeStyle=s.weather.night>.7?"#dcebf667":"#e0e9e97e";c.lineWidth=high?.59:.51;c.stroke();

    function tube(a,b,r,metal){
      const pair=projectionSegment(v,a,b);
      if(!pair)return;
      const [m,n]=pair,width=clamp((m.scale+n.scale)*r,.72,32);
      const dx=n.x-m.x,dy=n.y-m.y,length=Math.hypot(dx,dy)||1;
      const nx=-dy/length*width*.5,ny=dx/length*width*.5;
      const shade=gradient(c,m.x+nx,m.y+ny,m.x-nx,m.y-ny,metal?
        [[0,"#727f86"],[.38,"#e9f4f6"],[.7,"#fbfbf8"],[1,"#b5c3c6"]]:
        [[0,"#59666c"],[.55,"#a6b1b1"],[1,"#778c91"]]);
      c.beginPath();line(c,m.x,m.y,n.x,n.y);
      c.strokeStyle=shade;c.lineCap="round";c.lineWidth=width;c.stroke();
    }
    for(const side of [-1,1]){
      tube([side*g,end+1.9*rear,0],[side*g,end+F.netDepth(h)*rear,h],.022,false);
      tube([side*g,end,0],[side*g,end,h],geom.post,true);
      tube([side*g,end+1.9*rear,0],[side*g,end+1.9*rear+.18,0],.024,false);
    }
    tube([-g,end,h],[g,end,h],geom.post,true);
    if(end===0&&s.postHit&&now-s.postHit.at<.28){
      const q=pos(s.postHit.x,0,v,s.postHit.z+geom.ball);
      if(q.depth>.5)glow(c,q.x,q.y,Math.min(16,q.scale*.40),"#f3f5e359");
    }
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
      if(p.recover>0){
        const t=clamp(1-p.recover/.52,0,.99);
        return [t>.73?"recoverKeeper":p.pose==="footSave"?"footSave":p.pose==="collect"?"collect":"save",
          t>.73?(t-.73)/.27:t/.73];
      }
      return (p.speed||0)>1.3?["walk",p.walk/tau]:["keeper",now*.56];
    }
    if(react&&mo?.type==="ball"&&mo.time<react.end){
      const t=clamp((mo.time-react.start)/(react.end-react.start),0,.99);
      if(react.type!=="step")return [react.type,t];
      return ["walk",p.walk/tau];
    }
    if(mo?.type==="windup"&&mo.id===p.id)return [mo.pose||"kick",clamp(mo.time/mo.duration*.43,0,.43)];
    if(p.kick>0)return [p.kickPose||"kick",.43+clamp(1-p.kick/.25,0,.99)*.56];
    if(p.receive>0&&mo?.type==="think")return ["receive",clamp(mo.time/.25,0,.99)];
    if(mo?.type==="dribble"&&mo.id===p.id)return ["dribble",p.walk/tau];
    if(!mo&&(s.owner===p.id||p.team==="away"&&Math.hypot(s.b.x-p.x,s.b.y-p.y)<9))return ["ready",now*.62+p.id*.29];
    if(!mo&&p.speed>.16)return ["walk",p.walk/tau];
    if(!mo)return ["idle",now*.49+p.id*.233];
    if(p.turnAt&&now-p.turnAt<.20&&p.speed<3.2)return ["turn",clamp((now-p.turnAt)/.20,0,.99)];
    if(p.speed>4.65)return ["run",p.walk/tau];
    if(p.speed>2.65)return ["jog",p.walk/tau];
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
    const {view:v,weather,preset}=s;
    const pt=pos(p.x,p.y,v);
    if(pt.depth<=1)return;
    const head=pos(p.x,p.y,v,(p.height??177)/100);
    const height=Math.max(.6,Math.hypot(head.x-pt.x,head.y-pt.y));
    const figureH=height/.55,figureW=figureH*.93;
    p.figureHeight=height;
    if(!atlas||!layout){
      ellipse(c,pt.x,pt.y-p.figureHeight*.45,figureW*.12,figureH*.205,kit.primary);
      ellipse(c,pt.x,pt.y-p.figureHeight*.83,figureW*.064,figureH*.073,p.skin);
      return;
    }
    const roll=pose(p,s,now),fallback={jog:"run",pass:"kick",cross:"kick",chip:"kick",header:"hop",
      footSave:"save",collect:"save",recoverKeeper:"keeper",turn:"ready"};
    const definition=layout.poses[roll[0]]??layout.poses[fallback[roll[0]]]??layout.poses.idle;
    const progress=((roll[1]%1)+1)%1;
    const index=Math.min(definition[1]-1,Math.floor(progress*definition[1]));
    const facing=p.angle+Math.PI/2-v.camera.yaw;
    const dir=Math.round(facing*layout.directions/tau),direction=(dir%layout.directions+layout.directions)%layout.directions;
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
    if(p.number&&p.figureHeight>23&&Math.cos(facing)>.43){
      c.font="800 "+Math.max(4,figureH*.099)+"px system-ui";
      c.textAlign="center";c.textBaseline="middle";
      const dark=rgb(kit.primary).reduce((a,b)=>a+b,0)<360;
      c.fillStyle=dark?"#ecf2f6":"#13212a";
      c.fillText(p.number,pt.x+figureW*.051*Math.sin(facing),pt.y-figureH*.385);
    }
    if(weather.cold&&!s.quiet&&Math.sin(now*1.6+p.id)>.71){
      const r=figureW*.10;
      glow(c,pt.x+Math.cos(p.angle)*r,pt.y-figureH*.63,r,"#eff8fb32");
    }
    if(indicators){
      const own=p.id===0,above=pt.y-p.figureHeight-(s.quiet?4:5+Math.sin(now*5)*1.8);
      const color=own?"#d6ff4b":"#8ae6ff",width=clamp(pt.scale*.43,3.8,8.5);
      c.save();c.shadowBlur=6;c.shadowColor=color;
      polygon(c,[[pt.x-width,above-width],[pt.x+width,above-width],[pt.x,above+width*.47]],color);
      c.restore();
    }
  }
  function shadows(c,s,players){
    const {view:v,weather,preset}=s;
    for(const p of players){
      const q=p.screen,u=q.scale;
      if(q.depth<1)continue;
      const tip=pos(p.x+1.6+weather.dusk*1.42,p.y+2.6+weather.night*.72,v);
      if(preset.body>0&&tip.depth>.5){
        const g=gradient(c,q.x,q.y,tip.x,tip.y,[[0,"#0b211787"],[.58,"#10251d43"],[1,"#11231700"]]);
        polygon(c,[[q.x-u*.18,q.y],[q.x+u*.24,q.y-u*.15],[tip.x+u*.33,tip.y-u*.06],[tip.x-u*.42,tip.y+u*.12]],g);
      }
      ellipse(c,q.x+.45,q.y+.7,u*.43,u*.29,"#10241991");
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
      if(q.depth<1)continue;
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
    const {view:v,b,weather}=s,physical=F.pitch.ball,q=pos(b.x,b.y,v,b.z+physical);
    if(q.depth<.45)return;
    const ground=pos(b.x,b.y,v),radius=q.scale*physical,speed=Math.hypot(b.vx,b.vy);
    const img=balls[weather.winterBall?1:0];
    const state=s.ballTrail??={x:b.x,y:b.y,spin:0};
    const moved=Math.hypot(state.x-b.x,state.y-b.y);
    state.spin+=moved/physical*(b.z>.1?.51:1);state.x=b.x;state.y=b.y;
    if(ground.depth>.45){
      const cast=pos(b.x+b.z*.28,b.y+b.z*.39,v);
      ellipse(c,cast.x,cast.y,ground.scale*(physical+.045+b.z*.033),ground.scale*(physical*.62+b.z*.030),
        "rgba(7,23,11,"+Math.max(.15,.55-b.z*.09)+")");
    }
    if(!s.motion&&!s.ending&&s.owner===0){
      const r=Math.max(6,radius+4)+(s.quiet||s.drag?0:Math.sin(now*4)*1.2);
      c.strokeStyle=s.drag?"#defb7ce0":"#f1ffadcc";c.lineWidth=1.15;
      c.beginPath();c.arc(q.x,q.y,r,0,tau);c.stroke();
    }
    if(speed>12&&s.motion?.type==="ball"&&!s.quiet){
      const old=pos(b.x-b.vx*.028,b.y-b.vy*.028,v,Math.max(physical,b.z-b.vz*.028+physical));
      if(old.depth>.5){
        c.strokeStyle=gradient(c,old.x,old.y,q.x,q.y,[[0,"#eafff100"],[1,"#f6fff4bc"]]);
        c.lineWidth=Math.max(.95,radius*.92);c.beginPath();line(c,old.x,old.y,q.x,q.y);c.stroke();
      }
    }
    if(radius<1.6){
      glow(c,q.x,q.y,3.8,weather.winterBall?"#ffa83899":"#f3fbef85");
    }
    c.save();c.translate(q.x,q.y);c.rotate(Math.atan2(b.vy,b.vx)-Math.PI/2+b.spin*.12);
    if(loaded(img)){
      const f=Math.floor(state.spin/tau*16)%16,sx=(f%4)*144,sy=Math.floor(f/4)*144;
      c.drawImage(img,sx,sy,144,144,-radius,-radius,radius*2,radius*2);
    }else ellipse(c,0,0,radius,radius,weather.winterBall?"#ffa023":"#f2f1e8");
    c.restore();
  }

  function dress3D(c,p,s,kit,marked,now){
    const {view:v}=s,foot=p.screen,height=(p.height??177)/100,head=pos(p.x,p.y,v,height);
    if(foot.depth<.55||head.depth<.55)return;
    p.figureHeight=Math.hypot(foot.x-head.x,foot.y-head.y);
    const toward=Math.cos(p.angle)*(v.camera.eyeX-p.x)+Math.sin(p.angle)*(v.camera.eyeY-p.y);
    const fromBack=toward<-.43*Math.hypot(v.camera.eyeX-p.x,v.camera.eyeY-p.y);
    if(fromBack&&p.figureHeight>13){
      const jacket=pos(p.x-Math.cos(p.angle)*.135,p.y-Math.sin(p.angle)*.135,v,height*.69);
      c.textBaseline="middle";c.textAlign="center";
      c.fillStyle=rgb(kit.primary).reduce((a,b)=>a+b,0)<392?"#f1f5f2":"#15212a";
      c.font="850 "+Math.max(3,foot.scale*.24)+"px system-ui";
      if(p.number)c.fillText(p.number,jacket.x,jacket.y);
      if(p.figureHeight>39&&p.name){
        const size=Math.max(4,foot.scale*.105);
        c.font="750 "+size+"px system-ui";
        c.fillText(p.name.split(" ").at(-1).slice(0,11).toUpperCase(),jacket.x,jacket.y-size*1.53);
      }
    }
    if(p.captain&&p.figureHeight>14){
      const armband=pos(p.x+Math.sin(p.angle)*.217,p.y-Math.cos(p.angle)*.217,v,height*.74);
      c.fillStyle="#ffd56c";c.fillRect(armband.x-foot.scale*.028,armband.y-foot.scale*.025,
        foot.scale*.075,Math.max(.55,foot.scale*.047));
    }
    if(marked){
      const above=head.y-6,width=clamp(foot.scale*.22,3.2,7);
      const shade=p.id===0?"#d6ff4b":"#8ae6ff";
      c.save();c.shadowBlur=5;c.shadowColor=shade;
      polygon(c,[[head.x-width,above-width],[head.x+width,above-width],[head.x,above+width*.52]],shade);
      c.restore();
    }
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
      const depth=v.rail+h*.20;
      c.fillStyle=gradient(c,0,0,0,depth,[[0,"rgba(195,215,229,"+weather.fog*.21+")"],[.50,"rgba(207,222,230,"+weather.fog*.09+")"],[1,"#cfe0ef00"]]);
      c.fillRect(0,0,w,depth);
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
  function mount(canvas){
    const middle=document.createElement("canvas");
    middle.className="pitch-layer pitch-scenery";
    canvas.before(middle);
    GL.mount(canvas,middle,()=>{fallbackLoad??=loadAthletes().catch(()=>{});});
    return middle.getContext("2d");
  }
  function clear(c,w,h,pixelW,pixelH){
    const {canvas}=c;
    if(canvas.width!==pixelW||canvas.height!==pixelH){canvas.width=pixelW;canvas.height=pixelH;}
    else {c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);}
    c.setTransform(pixelW/w,0,0,pixelH/h,0,0);
  }
  function draw(c,mid,s,w,h,now,geom,guides){
    const v=s.view,env=s.environment;
    const ratio=Math.min(v.dpr,s.preset.body>=2?2.16:1.75);
    clear(c,w,h,v.pixelW,v.pixelH);
    clear(mid,w,h,Math.round(w*ratio),Math.round(h*ratio));
    const gpu=GL.ground(s,grass);
    if(!gpu&&(!s.pitchCache||s.pitchCache.view!==v||s.pitchCache.grass!==loaded(grass)||s.pitchCache.canvas.width!==v.pixelW)){
      const canvas=s.pitchCache?.canvas||document.createElement("canvas");
      canvas.width=v.pixelW;canvas.height=v.pixelH;
      const ctx=canvas.getContext("2d",{alpha:false});
      ctx.setTransform(v.pixelW/w,0,0,v.pixelH/h,0,0);
      field(ctx,s,env,w,h);
      s.pitchCache={grass:loaded(grass),view:v,canvas};
    }
    if(!gpu)mid.drawImage(s.pitchCache.canvas,0,0,w,h);
    markings(mid,v);
    staticStands(mid,s,env,w);
    stadiumLive(mid,s,env,w,now);
    flags(mid,s,now);
    const roster=[...s.players,s.gk].filter(p=>{
      const q=p.screen=pos(p.x,p.y,v);
      return q.depth>.24&&q.x>-q.scale&&q.x<w+q.scale&&q.y>-q.scale&&q.y<h+q.scale*2.7;
    }).sort((a,b)=>b.screen.depth-a.screen.depth);
    shadows(mid,s,roster);surfaceTraces(mid,s,roster,now);
    const keeperKit=p=>p.keeper?s.kits[2]:p.team==="home"?s.kits[0]:s.kits[1];
    const goalBehind=v.camera.eyeY>=0;
    if(goalBehind)goal(mid,s,geom,now);
    if(v.camera.y>57)goal(mid,s,geom,now,geom.length);
    if(!s.drag?.aim)guides?.(mid,s);
    for(const p of roster){
      const marked=p.id===0||p.id===s.passTarget||p.id===s.drag?.aim?.target||p.id===s.motion?.passTarget;
      const q=p.screen;
      if(marked&&q.depth>1)ring(mid,q.x,q.y,clamp(q.scale*.45,4,18),now,p.id===0?"#d9ff55":"#80dcff",p.id===0,s.quiet);
    }
    const volume=GL.figures(s,roster,now,pose,keeperKit);
    s.renderer=volume?"WebGL":"Canvas";
    for(const p of roster){
      const marked=p.id===0||p.id===s.passTarget||p.id===s.drag?.aim?.target||p.id===s.motion?.passTarget;
      if(volume)dress3D(c,p,s,keeperKit(p),marked,now);
      else model(c,p,s,keeperKit(p),now,marked);
    }
    if(!goalBehind)goal(c,s,geom,now);
    football(c,s,now);
    if(s.drag?.aim)guides?.(c,s);
    particles(c,s,w,h,now);
    if(s.ending?.kind==="goal"&&(s.ending.feature||env.major||env.derby||s.ending.late)){
      const t=clamp((now-s.ending.at)/s.ending.delay,0,1);
      glow(c,w*.50,h*.30,w*.62,"rgba(234,216,124,"+(.11*Math.sin(t*Math.PI))+")");
    }
  }
  return {mount,draw,pos,ready:()=>GL.ready()||Boolean(atlas&&atlas.filter(Boolean).length===layout.pages.length)};
})();

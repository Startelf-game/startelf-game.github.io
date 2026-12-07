/* Original interpolated player meshes and a perspective turf plane for WebGL. */
"use strict";
globalThis.StartelfMatch3D=(()=>{
  let context=null;
  const palette=new Map(),assets=new Map();
  const matRGB=hex=>[1,3,5].map(i=>parseInt((/^#[0-9a-f]{6}$/i.test(hex)?hex:"#abb4b9").slice(i,i+2),16)/255);
  const clip=`
    uniform vec3 eye,right,up,forward;
    uniform vec2 center,lens;
    vec4 projected(vec3 world){
      vec3 delta=world-eye;
      float d=dot(delta,forward);
      return vec4(center.x*d+lens.x*dot(delta,right),center.y*d+lens.y*dot(delta,up),
        d*1.001-.40,d);
    }
  `;
  const personVertex=`
    precision highp float;
    attribute vec3 positionA,normalA,positionB,normalB;
    attribute float material;
    uniform vec3 root,body;
    uniform vec2 facing;
    uniform float pose,haircut,faceVariant;
    varying vec3 normal,local,world;
    varying float part;
    ${clip}
    vec2 rotate(vec2 xy){return vec2(facing.y*xy.x+facing.x*xy.y,-facing.x*xy.x+facing.y*xy.y);}
    void main(){
      vec3 p=mix(positionA,positionB,pose)/8192.0;
      vec3 n=normalize(mix(normalA,normalB,pose));
      part=material;
      if(material>4.5&&material<5.5){
        p.z-=haircut*(max(0.0,p.z-1.54))*.33;
        p.x*=1.0-haircut*.057;
      }
      if((material>3.5&&material<5.5)||material>8.5){
        float head = smoothstep(1.43,1.58,p.z);
        p.x*=1.0+(faceVariant-.5)*.24*head;
        p.y+=(faceVariant-.5)*.022*head;
      }
      local=p;
      world=root+vec3(rotate(p.xy*body.xy),p.z*body.z);
      normal=normalize(vec3(rotate(n.xy),n.z));
      gl_Position=projected(world);
    }`;
  const personFragment=`
    precision highp float;
    uniform vec3 colors[9],eye;
    uniform vec4 light;
    uniform float stripe,detail;
    varying vec3 normal,local,world;
    varying float part;
    void main(){
      vec3 base=colors[0];float gloss=.26;
      if(part>8.5){base=colors[8];gloss=.18;}
      else if(part>7.5){base=colors[7];gloss=.38;}
      else if(part>6.5){base=colors[6];gloss=.30;}
      else if(part>5.5){base=colors[5];gloss=.76;}
      else if(part>4.5){base=colors[4];gloss=.57;}
      else if(part>3.5){base=colors[3];gloss=.36;}
      else if(part>2.5){base=colors[2];}
      else if(part>1.5){base=colors[1];}
      else {
        float panel=abs(local.y)>.058&&abs(local.x)<.174?1.0:0.0;
        float stripes=step(.49,fract((local.x+.18)/.095))*panel;
        base=mix(base,colors[6],stripe*stripes);
      }
      vec3 n=normalize(normal),key=normalize(vec3(-.57,-.39,.86));
      vec3 halfVector=normalize(key+normalize(eye-world));
      float diffuse=max(0.0,dot(n,key));
      float fill=max(0.0,dot(n,normalize(vec3(.71,.41,.42))));
      float spec=pow(max(0.0,dot(n,halfVector)),24.0)*gloss*(.09+light.z*.37);
      float weave=sin(local.z*177.0+local.x*121.0)*sin(local.x*139.0-local.y*105.0);
      float folds=sin(local.z*52.0+local.x*27.0+cos(local.y*35.0)*2.1);
      float seam=1.0-smoothstep(.002,.008,abs(abs(local.x)-(.164+.015*cos(local.z*16.0))));
      float knit=part<3.5?1.0+.036*folds+.026*weave*detail-.076*seam*detail:1.0+.013*weave*detail;
      float rim=pow(1.0-max(0.0,dot(n,normalize(eye-world))),3.5)*(.022+light.x*.067);
      float shade=.43+.53*diffuse+.18*fill;
      vec3 tone=base*knit*shade*mix(vec3(1.05,1.02,.98),vec3(.83,.94,1.10),light.x);
      tone=mix(tone,tone*vec3(.92,1.005,1.045),light.y);
      gl_FragColor=vec4(clamp(tone+vec3(spec*.88,spec*.94,spec)+vec3(.73,.88,1.0)*rim,0.0,1.0),1.0);
    }`;
  const turfVertex=`
    attribute vec2 corner;
    varying vec2 screen;
    void main(){screen=corner*.5+.5;gl_Position=vec4(corner,0.,1.);}
  `;
  const turfFragment=`
    precision highp float;
    varying vec2 screen;
    uniform sampler2D grass;
    uniform vec3 eye,right,up,forward;
    uniform vec2 center,lens,dimensions;
    uniform vec4 conditions;
    void main(){
      vec2 ndc=screen*2.0-1.0;
      vec3 ray=forward+right*((ndc.x-center.x)/lens.x)+up*((ndc.y-center.y)/lens.y);
      if(ray.z>=-.008){gl_FragColor=vec4(.09,.15,.18,1.);return;}
      vec2 field=eye.xy-ray.xy*eye.z/ray.z;
      vec3 color=texture2D(grass,field/18.).rgb;
      float strip=mod(floor(field.y/7.5),2.);
      color*=mix(1.065,.90,strip);
      color*=.975+.036*sin(field.x*.37+cos(field.y*.40))*sin(field.y*.31);
      float gray=dot(color,vec3(.21,.72,.07));
      color=mix(color,gray*vec3(.90,1.06,.79),.17);
      float outer=max(max(abs(field.x)-dimensions.x*.5,-field.y),field.y-dimensions.y);
      color*=mix(1.,.72,smoothstep(0.,8.,outer));
      float dark=smoothstep(.25,1.0,length((screen-vec2(.52,.52))*vec2(.74,1.0)));
      float distanceFade=smoothstep(18.,105.,length(field-eye.xy));
      color*=1.-conditions.x*.22-dark*.17;
      color+=vec3(.096,.117,.086)*exp(-dot(screen-vec2(.24,.56),screen-vec2(.24,.56))*5.2)*conditions.z;
      color=mix(color,vec3(.24,.33,.32),distanceFade*.23);
      color=mix(color,vec3(.78,.85,.86),conditions.y*.56);
      color=mix(color,color*vec3(1.12,.99,.76),conditions.w*.29);
      gl_FragColor=vec4(color,1.);
    }`;

  function compile(gl,type,source){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function program(gl,vertex,fragment,attributes,uniforms){
    const vs=compile(gl,gl.VERTEX_SHADER,vertex),fs=compile(gl,gl.FRAGMENT_SHADER,fragment),id=gl.createProgram();
    gl.attachShader(id,vs);gl.attachShader(id,fs);gl.linkProgram(id);
    gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id));
    return {id,a:Object.fromEntries(attributes.map(n=>[n,gl.getAttribLocation(id,n)])),
      u:Object.fromEntries(uniforms.map(n=>[n,gl.getUniformLocation(id,n)]))};
  }
  function buffer(gl,data,kind=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b;
  }

  async function load(state){
    const manifest=await fetch("./match-art/mesh-motion.json").then(r=>r.json());
    const {gl}=state;
    for(const page of [...new Set(Object.values(manifest).map(row=>row[0]))]){
      const response=await fetch("./match-art/mesh-"+page+".deflate");
      if(context!==state)return;
      if(!response.ok)throw Error("Player animation unavailable");
      const decoded=await new Response(response.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
      if(context!==state)return;
      for(const [name,row] of Object.entries(manifest)){
        const [file,index,count,colors,animation,vertices,frames,loop]=row;
        if(file!==page)continue;
        const positions=new Uint8Array(frames*vertices*10),packed=new Uint8Array(decoded,animation,positions.length);
        for(let byte=0;byte<10;byte++)for(let frame=0;frame<frames;frame++){
          const start=(byte*frames+frame)*vertices,dest=frame*vertices*10+byte;
          for(let i=0;i<vertices;i++){
            const to=dest+i*10;
            positions[to]=packed[start+i]^(frame?positions[to-vertices*10]:0);
          }
        }
        assets.set(name,{frames,vertices,loop,count,pose:buffer(gl,positions),
          color:buffer(gl,new Uint8Array(decoded,colors,vertices)),
          indices:buffer(gl,new Uint16Array(decoded,index,count),gl.ELEMENT_ARRAY_BUFFER)});
      }
    }
  }

  function prepare(fallback){
    if(context===false)return null;
    if(!context){
      if(typeof DecompressionStream==="undefined"){context=false;return null;}
      try{
        const canvas=document.createElement("canvas");
        canvas.className="pitch-layer pitch-players";
        const gl=canvas.getContext("webgl",{alpha:true,antialias:false,powerPreference:"high-performance",depth:true});
        if(!gl){context=false;return null;}
        const camera=["eye","right","up","forward","center","lens"];
        const person=program(gl,personVertex,personFragment,["positionA","normalA","positionB","normalB","material"],
          [...camera,"root","body","facing","pose","haircut","faceVariant","colors[0]","light","stripe","detail"]);
        context={canvas,gl,person,terrain:null};
        const turfCanvas=document.createElement("canvas");
        turfCanvas.className="pitch-layer pitch-turf";
        const gpu=turfCanvas.getContext("webgl",{alpha:false,antialias:false,depth:false,powerPreference:"high-performance"});
        if(gpu){
          const turf=program(gpu,turfVertex,turfFragment,["corner"],[...camera,"grass","dimensions","conditions"]);
          const quad=buffer(gpu,new Float32Array([-1,-1,1,-1,-1,1,1,1]));
          context.terrain={canvas:turfCanvas,gl:gpu,turf,quad,texture:gpu.createTexture(),textureKey:null,
            anisotropy:gpu.getExtension("EXT_texture_filter_anisotropic")};
          turfCanvas.addEventListener("webglcontextlost",()=>{turfCanvas.hidden=true;if(context)context.terrain=null;});
        }
        function useFallback(){
          canvas.hidden=true;assets.clear();context=false;fallback();
        }
        canvas.addEventListener("webglcontextlost",useFallback);
        load(context).catch(useFallback);
      }catch{context=false;return null;}
    }
    return context;
  }

  function resize({canvas,gl},v,ratio){
    const w=Math.max(1,Math.round(v.width*ratio)),h=Math.max(1,Math.round(v.height*ratio));
    if(canvas.width===w&&canvas.height===h)return false;
    canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);
    return true;
  }

  function mount(canvas,mid,fallback){
    const state=prepare(fallback);
    if(!state){fallback();return;}
    if(state.terrain)mid.before(state.terrain.canvas);
    canvas.before(state.canvas);
  }

  function bindCamera(gl,program,v){
    const c=v.camera,u=program.u;
    gl.uniform3f(u.eye,c.eyeX,c.eyeY,c.eyeZ);
    gl.uniform3f(u.right,c.forward,c.side,0);
    gl.uniform3f(u.up,c.side*c.sin,-c.forward*c.sin,c.cos);
    gl.uniform3f(u.forward,c.side*c.cos,-c.forward*c.cos,-c.sin);
    gl.uniform2f(u.center,2*c.cx/v.width-1,1-2*c.cy/v.height);
    gl.uniform2f(u.lens,2*c.focal/v.width,2*c.focal/v.height);
  }

  function attr(gl,where,size,type,normalized,stride=0,offset=0){
    gl.enableVertexAttribArray(where);gl.vertexAttribPointer(where,size,type,normalized,stride,offset);
  }

  function ground(s,img){
    const {view:v,weather,preset,environment:env}=s,state=context?.terrain;
    if(!state||!img.complete||!img.naturalWidth)return false;
    const detail=s.renderScale??1;
    const {gl,turf,texture,quad,anisotropy,canvas}=state;
    const changed=resize(state,v,Math.min(v.dpr,preset.body===0?1.10:preset.body>2?2.36:1.84)*detail);
    if(!changed&&!canvas.hidden&&state.view===v&&state.weather===weather)return true;
    state.view=v;state.weather=weather;
    canvas.hidden=false;
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    gl.useProgram(turf.id);bindCamera(gl,turf,v);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    const resolution=preset.body===0?512:preset.body>1?2048:1024;
    if(state.textureKey!==resolution){
      const textureCanvas=document.createElement("canvas");
      textureCanvas.width=textureCanvas.height=resolution;
      textureCanvas.getContext("2d").drawImage(img,0,0,resolution,resolution);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
      if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(preset.body>=2?8:4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.generateMipmap(gl.TEXTURE_2D);state.textureKey=resolution;
    }
    const field=StartelfMatchPhysics.pitch;
    gl.uniform1i(turf.u.grass,0);gl.uniform2f(turf.u.dimensions,field.width,field.length);
    gl.uniform4f(turf.u.conditions,weather.night,weather.cover,.48+weather.wet*.67,env.season===2?1:.2);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);attr(gl,turf.a.corner,2,gl.FLOAT,false);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(turf.a.corner);
    return true;
  }

  function colors(kit,p){
    const hair=p.hairstyle==="glatze"?p.skin:p.hair||["#211916","#4a332a","#292723","#756043"][p.id%4];
    const parts=[kit.primary,kit.shorts,kit.socks,p.skin,hair,["#1b2527","#b1bbbf","#802523","#08969a"][p.id%4],
      kit.secondary,"#eef1f1","#172129"];
    const key=parts.join();
    if(!palette.has(key)){
      if(palette.size>100)palette.clear();
      palette.set(key,new Float32Array(parts.flatMap(matRGB)));
    }
    return palette.get(key);
  }

  function figures(s,roster,now,pose,pickKit){
    if(!assets.has("idle")||!assets.has("keeper"))return false;
    const {view:v,preset,weather}=s,state=context;
    if(!state)return false;
    resize(state,v,Math.min(v.dpr,preset.body===0?1.42:preset.body===1?2.05:preset.body===2?2.55:3.1)*(s.renderScale??1));
    const {canvas,gl,person}=state,{u,a}=person;
    canvas.hidden=false;
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(person.id);bindCamera(gl,person,v);
    gl.uniform4f(u.light,weather.night,weather.cover,weather.wet,weather.dusk);
    gl.uniform1f(u.detail,preset.body>=2?1:.63);
    for(const p of roster){
      const {x,y,scale,depth}=p.screen;
      if(depth<.24||x<-scale*.95||x>v.width+scale*.95||y<-scale||y>v.height+scale*2.7)continue;
      const [name,t]=pose(p,s,now),mesh=assets.get(name)??assets.get(p.keeper?"keeper":"idle");
      const progress=mesh.loop?((t%1)+1)%1:Math.max(0,Math.min(.999,t));
      const f=progress*(mesh.loop?mesh.frames:mesh.frames-1),first=Math.floor(f),next=(first+1)%mesh.frames;
      const kit=pickKit(p),stride=mesh.vertices*10;
      const xScale=(p.build??1)*(p.height??177)/177;
      const height=(p.height??177)/177;
      // The unposed export stands 1.77 metres high.
      gl.uniform3f(u.root,p.x,p.y,0);
      gl.uniform3f(u.body,xScale,height,height);
      gl.uniform2f(u.facing,Math.cos(p.angle),Math.sin(p.angle));
      gl.uniform1f(u.pose,f-first);
      gl.uniform1f(u.haircut,p.hairstyle==="glatze"?1:p.hairstyle==="kurz"?.25:0);
      gl.uniform1f(u.faceVariant,p.face??.5);
      gl.uniform1f(u.stripe,kit.pattern==="stripe"?1:0);
      gl.uniform3fv(u["colors[0]"],colors(kit,p));
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.pose);
      attr(gl,a.positionA,3,gl.SHORT,false,10,first*stride);
      attr(gl,a.normalA,3,gl.BYTE,true,10,first*stride+6);
      attr(gl,a.positionB,3,gl.SHORT,false,10,next*stride);
      attr(gl,a.normalB,3,gl.BYTE,true,10,next*stride+6);
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.color);attr(gl,a.material,1,gl.UNSIGNED_BYTE,false);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
    }
    for(const i of Object.values(a))gl.disableVertexAttribArray(i);
    return true;
  }
  return {mount,ground,figures,ready:()=>assets.has("idle")&&assets.has("keeper")};
})();

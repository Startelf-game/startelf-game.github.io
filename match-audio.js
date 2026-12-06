/* Local Web Audio synthesis. Audio has no effect on simulation state. */
"use strict";
globalThis.StartelfMatchAudio=(()=>{
  let context,buffers,groups,sources,settings=StartelfMatchEnvironment.read(),windLevel=0,lastDribble=0;
  let nextAmbient=null;
  const rand=StartelfMatchEnvironment.random(180907);
  function sourceNoise(duration,profile){
    const sampleRate=context.sampleRate;
    const buffer=context.createBuffer(1,Math.ceil(duration*sampleRate),sampleRate),data=buffer.getChannelData(0);
    let slow=0,medium=0;
    for(let i=0;i<data.length;i++){
      const n=rand()*2-1;
      slow+=.014*(n-slow);medium+=.14*(n-medium);
      data[i]=profile(slow,medium,n,i/sampleRate);
    }
    return buffer;
  }
  function loop(buffer,node){
    const source=context.createBufferSource();
    source.buffer=buffer;source.loop=true;source.connect(node);source.start();
    return source;
  }
  function oscillator(type,frequency,end,at,duration,volume,group){
    const osc=context.createOscillator(),env=context.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(frequency,at);
    osc.frequency.exponentialRampToValueAtTime(end,at+duration);
    env.gain.setValueAtTime(.0001,at);
    env.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+.016);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(env);env.connect(groups[group]);osc.start(at);osc.stop(at+duration+.01);
  }
  function burst(type,group,volume,duration,frequency){
    const node=context.createBufferSource(),g=context.createGain(),filter=context.createBiquadFilter(),now=context.currentTime;
    node.buffer=buffers[type];filter.type="lowpass";filter.frequency.value=frequency;
    g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(volume,now+.017);
    g.gain.exponentialRampToValueAtTime(.0001,now+duration);
    node.connect(filter);filter.connect(g);g.connect(groups[group]);node.start();node.stop(now+duration+.02);
  }
  function unlock(){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio)return;
    try{
      if(!context){
        context=new Audio();
        groups=Object.fromEntries(["play","crowd","weather"].map(key=>[key,context.createGain()]));
        for(const node of Object.values(groups))node.connect(context.destination);
        const grit=sourceNoise(2.4,(s,m,n)=>m*.52+n*.36+s*.3);
        const fans=sourceNoise(3.75,(s,m,n,t)=>(.83+.14*Math.sin(t*7.7))*(s*.9+m*.21+n*.06));
        const water=sourceNoise(2.75,(s,m,n)=>(n-m)*.35+m*.24);
        buffers={grit,fans,water};
        sources={crowd:context.createGain(),rain:context.createGain(),wind:context.createGain()};
        for(const gain of Object.values(sources))gain.gain.value=0;
        sources.crowd.connect(groups.crowd);sources.rain.connect(groups.weather);sources.wind.connect(groups.weather);
        loop(fans,sources.crowd);loop(water,sources.rain);
        const breeze=context.createBiquadFilter();breeze.type="lowpass";breeze.frequency.value=310;
        loop(grit,breeze);breeze.connect(sources.wind);
        volume();
      }
      if(context.state==="suspended")context.resume()?.catch(()=>{});
      ambience(nextAmbient);
    }catch{/* Audio support is optional. */}
  }
  function volume(){
    settings=StartelfMatchEnvironment.read();
    if(!context||!groups)return;
    for(const key of Object.keys(groups))groups[key].gain.setTargetAtTime(settings[key]/100,context.currentTime,.08);
  }
  function ambience(info){
    nextAmbient=info;
    if(!context||!sources)return;
    const now=context.currentTime;
    const [crowd,rain,wind]=info?[.045+info.attendance*.34,info.rain*.18,Math.abs(info.wind)*.10]:[0,0,0];
    sources.crowd.gain.setTargetAtTime(crowd,now,.45);
    sources.rain.gain.setTargetAtTime(rain,now,.4);
    if(wind!==windLevel){sources.wind.gain.setTargetAtTime(wind,now,.5);windLevel=wind;}
  }
  function play(event,strength=1){
    if(!context||context.state!=="running"||!buffers)return;
    const now=context.currentTime;
    if(event==="shot"||event==="pass"||event==="touch"){
      if(event==="touch"&&now-lastDribble<.15)return;
      if(event==="touch")lastDribble=now;
      const shot=event==="shot",power=shot?.32:event==="pass"?.19:.09;
      burst("grit","play",power*strength,.12,shot?1140:770);
      oscillator("sine",shot?126:164,48,now,.10,power*.60*strength,"play");
    }else if(event==="post"){
      for(const frequency of [405,816,1470])oscillator("sine",frequency,frequency*.986,now,.52,.10*strength,"play");
    }else if(event==="net"){
      burst("grit","play",.21*strength,.31,2100);
    }else if(event==="goal"||event==="miss"||event==="chant"){
      burst("fans","crowd",event==="goal"?.92:event==="chant"?.43:.37,event==="chant"?2.2:1.55,1450);
      if(event==="chant")for(let i=0;i<4;i++)oscillator("triangle",164+i%2*22,150+i%2*24,now+i*.33,.56,.052,"crowd");
    }else if(event==="thunder"){
      burst("grit","weather",.19,2.1,108);
      oscillator("sine",66,27,now,1.42,.075,"weather");
    }else if(event==="whistle"){
      for(const frequency of [2440,2793])oscillator("sine",frequency,frequency*.97,now,.34,.047,"play");
    }
  }
  if(globalThis.document){
    document.addEventListener("pointerdown",unlock,{capture:true,passive:true});
    document.addEventListener("keydown",unlock,{capture:true,passive:true});
    document.addEventListener("visibilitychange",()=>{
      if(!context)return;
      if(document.hidden)context.suspend()?.catch(()=>{});
      else if(nextAmbient)unlock();
    });
  }
  return {ambience,play,volume};
})();

(function updater(){
 "use strict";
 const CURRENT=document.documentElement.dataset.startelfBuild;
 const banner=document.getElementById("update-banner"),bannerText=document.getElementById("update-banner-text"),open=document.getElementById("update-open"),modal=document.getElementById("update-modal"),dialog=modal.querySelector(".update-dialog"),now=document.getElementById("update-now"),later=document.getElementById("update-later"),versions=document.getElementById("update-versions"),notes=document.getElementById("update-notes"),status=document.getElementById("update-status");
 const valid=v=>typeof v==="string"&&/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v);
 function cmp(a,b){if(!valid(a))return -1;if(!valid(b))return 1;const x=a.split(".").map(Number),y=b.split(".").map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;}
 let registration=null,pending=null,dismissed="",applying=false,checking=false,lastFocus=null,approvedVersion=null,reloadIssued=false;
 const sw=navigator.serviceWorker;
 const context=()=>window.STARTELF_UPDATE_CONTEXT?.()||{busy:true,scene:false,creating:false};
 function hide(){
   if(modal.hidden)return;modal.hidden=true;document.body.classList.remove("update-open");
   for(const el of [document.querySelector(".shell"),document.getElementById("nav")])if(el)el.inert=false;
   if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
 }
 function show(){
   if(!pending||context().busy||applying)return;
   const alreadyOpen=!modal.hidden;
   versions.textContent="Version "+CURRENT+" → "+pending.version;
   notes.replaceChildren();for(const line of pending.notes||[]){const li=document.createElement("li");li.textContent=line;notes.appendChild(li);}
   if(alreadyOpen)return;
   status.textContent="";now.disabled=false;later.disabled=false;now.textContent="Jetzt aktualisieren";
   lastFocus=document.activeElement;modal.hidden=false;document.body.classList.add("update-open");
   for(const el of [document.querySelector(".shell"),document.getElementById("nav")])if(el)el.inert=true;
   dialog.focus({preventScroll:true});
 }
 function refresh(){
   const c=context();banner.hidden=!pending||c.scene||c.creating;
   if(!pending)return;
   bannerText.textContent=c.busy?"Version "+pending.version+" · nach dem Spiel verfügbar":"Neue Version "+pending.version+" ist bereit.";
   open.disabled=!!c.busy||applying;open.textContent=c.busy?"Nach dem Spiel":"Ansehen";
   if(c.busy&&!applying)hide();
   if(!c.busy&&!applying&&dismissed!==pending.version)show();
 }
 function offer(info){
   if(!valid(CURRENT)||!info||!valid(info.version)||cmp(info.version,CURRENT)<=0)return false;
   if(!pending||cmp(info.version,pending.version)>0){pending={version:info.version,notes:Array.isArray(info.notes)?info.notes.filter(x=>typeof x==="string").slice(0,6):[]};}
   else if(pending.version===info.version&&Array.isArray(info.notes)&&info.notes.length){pending.notes=info.notes.filter(x=>typeof x==="string").slice(0,6);}
   refresh();return true;
 }
 function workerVersion(worker){
   if(!worker)return Promise.resolve(null);
   return new Promise(resolve=>{let settled=false,channel=null,timer;
     const finish=v=>{if(settled)return;settled=true;clearTimeout(timer);channel?.port1.close();resolve(valid(v)?v:null);};
     timer=setTimeout(()=>finish(null),1800);
     try{channel=new MessageChannel();channel.port1.onmessage=e=>finish(e.data?.version);worker.postMessage({type:"STARTELF_GET_VERSION"},[channel.port2]);}catch{finish(null);}
   });
 }
 async function inspect(worker){
   const version=await workerVersion(worker);if(version)offer({version});return version;
 }
 function reload(){
   if(reloadIssued)return;reloadIssued=true;
   const u=new URL(location.href);u.searchParams.set("update",approvedVersion||pending?.version||CURRENT);
   location.replace(u.href);
 }
 function wire(reg){
   if(!reg)return;registration=reg;
   const watch=w=>{if(!w)return;w.addEventListener("statechange",()=>{if(w.state==="installed"||w.state==="activated")inspect(reg.waiting||reg.active||w);});};
   reg.addEventListener("updatefound",()=>watch(reg.installing));watch(reg.installing);
   inspect(reg.waiting);inspect(sw?.controller);
 }
 async function check(){
   if(checking)return;checking=true;
   try{
     const url=new URL("./version.json",location.href);url.searchParams.set("_",String(Date.now()));
     const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),8000);
     try{const response=await fetch(url.href,{cache:"no-store",credentials:"same-origin",signal:abort.signal});if(response.ok){const data=await response.json();offer(data);}}finally{clearTimeout(timeout);}
   }catch{/* Offline: keep the current career playable. */}
   try{
     if(registration){if(pending)await registration.update();await inspect(registration.waiting);}
     await inspect(sw?.controller);
   }catch{/* Publication may still be propagating. Retry at the next check. */}
   checking=false;refresh();
 }
 async function waitForController(target){
   const until=Date.now()+14000;
   while(Date.now()<until){if(cmp(await workerVersion(sw?.controller),target)>=0)return true;await new Promise(r=>setTimeout(r,350));}
   return false;
 }
 async function apply(){
   if(!pending||applying||context().busy)return;
   applying=true;
   if(!await window.STARTELF_PREPARE_UPDATE?.()){applying=false;status.textContent="Der Spielstand konnte nicht sicher gespeichert werden. Bitte Speicherplatz prüfen und erneut versuchen.";return;}
   approvedVersion=pending.version;now.disabled=true;later.disabled=true;open.disabled=true;now.textContent="Update wird geladen …";status.textContent="Dein Spielstand ist gesichert. Die neue Version wird vorbereitet.";
   try{
     if(!sw||(!registration&&!sw.controller)){reload();return;}
     if(!registration)registration=await sw.getRegistration();
     if(cmp(await workerVersion(sw.controller),approvedVersion)>=0){reload();return;}
     const deadline=Date.now()+17000;
     let activated=false;
     while(Date.now()<deadline){
       if(cmp(await workerVersion(sw.controller),approvedVersion)>=0){reload();return;}
       const w=registration?.waiting;
       if(w){const v=await workerVersion(w);if(v&&cmp(v,approvedVersion)>=0){approvedVersion=v;w.postMessage({type:"STARTELF_ACTIVATE",version:v});activated=true;break;}}
       if(registration){try{await registration.update();}catch{}}
       await new Promise(r=>setTimeout(r,650));
     }
     if(activated&&await waitForController(approvedVersion)){reload();return;}
     throw new Error("not ready");
   }catch{
     applying=false;approvedVersion=null;now.disabled=false;later.disabled=false;now.textContent="Jetzt aktualisieren";
     status.textContent="Die neue Version ist noch nicht vollständig erreichbar. Bitte versuche es erneut oder spiele später weiter.";refresh();
   }
 }
 open.addEventListener("click",()=>{if(!context().busy){dismissed="";show();}});
 later.addEventListener("click",()=>{if(!applying){dismissed=pending?.version||"";hide();refresh();}});
 now.addEventListener("click",apply);
 modal.addEventListener("keydown",e=>{
   if(e.key==="Escape"&&!applying){e.preventDefault();later.click();}
   if(e.key==="Tab"){const list=[now,later].filter(b=>!b.disabled);if(!list.length){e.preventDefault();return;}if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list[list.length-1].focus();}else if(!e.shiftKey&&document.activeElement===list[list.length-1]){e.preventDefault();list[0].focus();}}
 });
 window.STARTELF_UPDATE_UI={refresh};
 if(sw&&window.isSecureContext){
   sw.addEventListener("controllerchange",async()=>{const v=await inspect(sw.controller);if(applying&&approvedVersion&&v&&cmp(v,approvedVersion)>=0)reload();});
   sw.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(reg=>{wire(reg);check();}).catch(()=>check());
 }else check();
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){refresh();check();}});
 window.addEventListener("online",check);window.addEventListener("pageshow",check);
 setInterval(()=>{if(document.visibilityState!=="hidden")check();},60000);
 refresh();
})();

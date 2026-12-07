(function serviceWorker(BUILD){
 "use strict";
 const PREFIX="startelf-pwa-shell-",CACHE=PREFIX+BUILD,root=self.registration.scope;
 const url=p=>new URL(p,root).href;
 importScripts(url("trophy-data.js?v="+BUILD),url("award-art.js?v="+BUILD),url("career-life-data.js?v="+BUILD),url("career-inbox.js?v="+BUILD));
 const files=["index.html","trophy-data.js","world-data.js","world-data-extra.js","rating-data.js","football-sim.js","performance-rating.js","football-scenes.js","career-people.js","world-engine.js","competitions.js","career-storage.js","career-v2.js","pwa-update.js","career-life.css","award-art.js","career-life-data.js","career-finance.js","career-awards.js","career-life.js","career-life-ui.js","career-inbox.js","career-inbox-ui.js","career-inbox.css","career-shell.css","career-staff.js","match-environment.js","match-camera.js","match-pass.js","match-physics.js","match-gesture.js","match-input.js","match-3d.js","match-audio.js","match-render.js","match-hd.css","trainer.css","trainer-match.js","trainer-market.js","trainer-career.js","trainer-highlight.js","trainer-ui.js"].map(p=>url(p+"?v="+BUILD));
 const shell=files[0];
 const navAssets=["career","training","inbox","feed","world","more"].map(key=>url("icons/nav-"+key+".webp"));
 const moreAssets=["club","stats","archive","competitions","nations","home"].map(key=>url("icons/more-"+key+".webp"));
 const trophies=Object.values(self.STARTELF_TROPHIES).map(entry=>url("trophies/"+entry.file));
 const lifeArt=["sections","advisors"].map(n=>url("life-art/"+n+".webp")).concat(Object.values(self.STARTELF_AWARD_ART).map(x=>url("life-art/"+x.file)));
 const products=new Set([...self.StartelfLifeData.goods,...self.StartelfLifeData.facilities].map(item=>url("life-art/products/"+item.id+".webp")));
 const inboxArt=self.StartelfInbox.artGroups.flatMap(group=>[1,2].map(variant=>url("life-art/inbox/"+group+"-"+variant+".webp")));
 const matchArt=["mesh-motion.json","mesh-0.deflate","mesh-1.deflate","mesh-2.deflate","athletes-detail.json", "athletes-detail-0.webp", "athletes-detail-1.webp", "athletes-detail-2.webp", "athletes-detail-3.webp", "athletes-detail-4.webp", "athletes-detail-5.webp", "athletes-detail-6.webp","grass-hd.webp","stands.webp","grandstand-hd.webp","ball.webp","ball-winter.webp"].map(name=>url("match-art/"+name));
 const assets=new Set([...matchArt,...inboxArt,...lifeArt,...products,...trophies,...files,url("manifest.webmanifest"),url("icons/startelf-192.png"),url("icons/startelf-512.png"),...navAssets,...moreAssets]);
 self.addEventListener("install",e=>e.waitUntil((async()=>{
   const cache=await caches.open(CACHE);
   try{
     const response=await fetch(shell,{cache:"reload",credentials:"same-origin"});
     if(!response.ok||!(await response.clone().text()).includes('data-startelf-build="'+BUILD+'"'))throw new Error("STARTELF release not ready");
     await cache.put(shell,response);
     const remaining=[...assets].filter(a=>a!==shell);
     for(let i=0;i<remaining.length;i+=8){
       await Promise.all(remaining.slice(i,i+8).map(async asset=>{
         const r=await fetch(asset,{cache:"reload",credentials:"same-origin"});
         if(!r.ok)throw new Error("Asset unavailable: "+asset);
         await cache.put(asset,r);
       }));
     }
   }catch(err){await caches.delete(CACHE);throw err;}
   // Do not skip waiting automatically; the player chooses a safe moment.
 })()));
 self.addEventListener("activate",e=>e.waitUntil((async()=>{
   const own=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE);
   // Keep one previous release for tabs that still use it; never delete unrelated caches.
   for(const k of own.slice(0,-1))await caches.delete(k);
   await self.clients.claim();
 })()));
 self.addEventListener("message",e=>{
   if(e.data?.type==="STARTELF_GET_VERSION")e.ports?.[0]?.postMessage({version:BUILD});
   if(e.data?.type==="STARTELF_ACTIVATE"&&e.data.version===BUILD)e.waitUntil(self.skipWaiting());
 });
 self.addEventListener("fetch",e=>{
   const req=e.request,u=new URL(req.url);
   if(req.method!=="GET"||u.origin!==new URL(root).origin||u.pathname===new URL("version.json",root).pathname||u.pathname===new URL("sw.js",root).pathname)return;
   const isNavigation=req.mode==="navigate"&&(u.pathname===new URL(root).pathname||u.pathname===new URL("index.html",root).pathname);
   if(isNavigation){e.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(shell)||fetch(req);})());return;}
   if(assets.has(u.href)){e.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req);})());return;}
   // Old tabs can still load their own versioned assets after another tab updates.
   if(files.some(f=>new URL(f).pathname===u.pathname)&&u.searchParams.has("v")){e.respondWith((async()=>{const v=u.searchParams.get("v");if(/^\d+\.\d+\.\d+$/.test(v)){const old=await caches.open(PREFIX+v),hit=await old.match(req);if(hit)return hit;}return fetch(req);})());}
 });
})("5.0.1");

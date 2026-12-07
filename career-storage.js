/* IndexedDB keeps large saves and inactive careers outside localStorage's small quota. */
"use strict";
globalThis.StartelfCareerStorage=(()=>{
  let database;
  function open(){
    if(!database)database=new Promise((resolve,reject)=>{
      const request=indexedDB.open("startelf-saves",1);
      request.onupgradeneeded=()=>{
        request.result.createObjectStore("active");
        request.result.createObjectStore("archive",{keyPath:"id"});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error("Startelf storage is blocked"));
    }).catch(error=>{database=null;throw error;});
    return database;
  }
  async function use(store,mode,operation){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,mode);
      const request=operation(tx.objectStore(store));
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=tx.onabort=()=>reject(tx.error||request.error);
    });
  }
  let pending=Promise.resolve(true),revision=0;
  const matchKey=key=>key+"-match-progress";
  const matchIdentity=m=>m&&[m.seed,m.fixture?.day,m.club,m.kind].join(":");
  function saveMatch(key,match){
    try{localStorage.setItem(matchKey(key),JSON.stringify({id:matchIdentity(match),match}));return true;}catch{return false;}
  }
  function restoreMatch(key,career){
    if(!career?.match||career.match.done)return career;
    try{
      const latest=JSON.parse(localStorage.getItem(matchKey(key)));
      if(latest?.match&&!latest.match.done&&latest.id===matchIdentity(career.match)&&latest.id===matchIdentity(latest.match)&&latest.match.minute>=career.match.minute)
        career.match=latest.match;
    }catch{}
    return career;
  }
  function discardMatch(key){
    try{localStorage.removeItem(matchKey(key));}catch{}
  }
  function writeActive(key,state,json){
    const bytes=json??JSON.stringify(state),current=++revision;
    if(bytes.length<3800000){
      try{localStorage.setItem(key,bytes);discardMatch(key);return Promise.resolve(true);}catch{}
    }
    const snapshot=structuredClone(state);
    pending=pending.catch(()=>false).then(async()=>{
      if(current!==revision)return true;
      try{
        await use("active","readwrite",s=>s.put(snapshot,key));
        if(current!==revision)return true;
        localStorage.setItem(key,'{"startelfIndexedSave":true}');
        if(snapshot.match?.done||!snapshot.match)discardMatch(key);
        return true;
      }catch{return false;}
    });
    return pending;
  }
  async function loadActive(key){
    return use("active","readonly",s=>s.get(key)).catch(()=>null);
  }
  function saveArchive(entry){return use("archive","readwrite",s=>s.put(entry)).then(()=>true,()=>false);}
  function archives(){return use("archive","readonly",s=>s.getAll()).catch(()=>[]);}
  const trainerIndex="trainer:careers",trainerKey=id=>"trainer:career:"+id;
  async function saveTrainer(career){
    const snapshot=structuredClone(career),db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("active","readwrite"),store=tx.objectStore("active");
      const index=store.get(trainerIndex);
      index.onsuccess=()=>{
        const rows=(index.result||[]).filter(row=>row.id!==snapshot.id);
        rows.unshift({id:snapshot.id,name:snapshot.name,club:snapshot.club,nation:snapshot.nation,
          day:snapshot.world.day,retired:snapshot.retired||false,matches:snapshot.record.played,trophies:snapshot.trophies.length});
        store.put(snapshot,trainerKey(snapshot.id));
        store.put(rows,trainerIndex);
      };
      tx.oncomplete=()=>resolve(true);tx.onabort=tx.onerror=()=>reject(tx.error);
    });
  }
  const trainers=()=>use("active","readonly",s=>s.get(trainerIndex)).then(rows=>rows||[]);
  const loadTrainer=id=>loadActive(trainerKey(id));
  return {writeActive,loadActive,saveArchive,archives,saveMatch,restoreMatch,saveTrainer,trainers,loadTrainer};
})();

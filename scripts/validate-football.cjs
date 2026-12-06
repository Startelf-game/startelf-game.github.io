"use strict";

// Usage: node scripts/validate-football.cjs <repository directory> <seasons> <seed>
const fs=require("node:fs"),vm=require("node:vm");global.window=global;
const root=process.argv[2]||process.cwd(),limit=+process.argv[3]||25,seed=+process.argv[4]||73091;
for(const n of ["world-data","world-data-extra","rating-data","football-sim","performance-rating","career-people","world-engine","competitions"]){
 const p=root+"/"+n+".js";if(fs.existsSync(p))vm.runInThisContext(fs.readFileSync(p,"utf8"),{filename:n});
}
const E=StartelfWorldEngine(STARTELF_LEAGUES,STARTELF_HISTORY,[]),w=E.create(),C=StartelfCompetitionEngine(E),c=C.create(w);
w.simSeed=seed;
const metrics={n:0,g:0,invalid:0,eg:0,doubles:0,hats:0,four:0,five:0,score:{},leagues:{},compMatches:0,
 topG:null,topA:null,leagueExamples:{},gBins:{20:0,30:0,40:0,50:0},aBins:{15:0,20:0,25:0},seasonCohorts:[]};
const calendar=new Map();
function audit(f,r){
 const side=r.rows.map(list=>list.reduce((a,x)=>a+x.g,0));const assists=r.rows.map(list=>list.reduce((a,x)=>a+x.a,0));
 if(side.some((x,i)=>x+r.own[i]!==r.score[i])||assists.some((x,i)=>x>side[i]))metrics.invalid++;
 const g=r.score[0]+r.score[1],s=r.score.join(":");
 metrics.n++;metrics.g+=g;metrics.eg+=r.own[0]+r.own[1];metrics.score[s]=(metrics.score[s]||0)+1;
 const all=r.rows.flat();
 if(all.some(p=>p.g===2))metrics.doubles++;
 if(all.some(p=>p.g>=3))metrics.hats++;
 if(all.some(p=>p.g>=4))metrics.four++;
 if(all.some(p=>p.g>=5))metrics.five++;
 if(f.type==="nation")return;
 if(f.competitionId)metrics.compMatches++;
 const year=new Date(f.day*86400000).getUTCFullYear()-(new Date(f.day*86400000).getUTCMonth()<6?1:0);
 const map=calendar.get(year)||new Map();calendar.set(year,map);
 r.rows.forEach((list,i)=>{for(const p of list){if(!p.id)continue;const line=map.get(p.id)||{id:p.id,name:E.people.person(w,p.id)?.name,club:(i===0?f.home:f.away),g:0,a:0,mp:0,minutes:0};
  line.g+=p.g;line.a+=p.a;line.mp++;line.minutes+=p.minutes;map.set(p.id,line);}
 });
}
if(E.setFixtureHook){E.setFixtureHook(audit);C.setFixtureHook(audit);}
E.setArchiveHook((world,l,rolled)=>{
 if(!rolled||!l.round)return;
 const table=Object.values(l.table),sc=Object.values(l.scorers);
 const row=metrics.leagues[l.key]??={g:0,n:0,years:0,topG:[],topA:[],bestTeam:0};
 row.g+=table.reduce((n,x)=>n+x.gf,0);row.n+=table.reduce((n,x)=>n+x.mp,0)/2;row.years++;
 row.bestTeam=Math.max(row.bestTeam,...table.map(x=>x.gf));
 const topG=sc.slice().sort((a,b)=>b.g-a.g)[0],topA=sc.slice().sort((a,b)=>b.a-a.a)[0];
 row.topG.push(topG?.g||0);row.topA.push(topA?.a||0);
 if(["en.1","de.1","es.1","at.1","it.1"].includes(l.key)){
  const entry=metrics.leagueExamples[l.key]??={};
  if(!entry.g||topG?.g>entry.g.g)entry.g={...topG,team:E.teams[topG?.club]?.name,year:l.year};
  if(!entry.a||topA?.a>entry.a.a)entry.a={...topA,team:E.teams[topA?.club]?.name,year:l.year};
 }
});
let day=w.day;
for(let s=0;s<limit;s++){
 const year=2025+s,end=E.date(year+1,7,1);
 while(day<end){day=Math.min(end,day+7);C.advance(w,c,day);E.advance(w,day);}
 const rows=[...(calendar.get(year)||new Map()).values()];
 for(const x of rows){
  for(const n of Object.keys(metrics.gBins))if(x.g>+n)metrics.gBins[n]++;
  for(const n of Object.keys(metrics.aBins))if(x.a>+n)metrics.aBins[n]++;
  if(!metrics.topG||x.g>metrics.topG.g)metrics.topG={...x,year};
  if(!metrics.topA||x.a>metrics.topA.a)metrics.topA={...x,year};
 }
 if(rows.length){
  const ranked=rows.sort((a,b)=>b.g-a.g);
  metrics.seasonCohorts.push({year,leaders:ranked.slice(0,3),eliteUnder21:ranked.filter(x=>(E.people.person(w,x.id)?.age||40)<=21&&x.g>=20).length});
 }
 calendar.delete(year);
 if(s%5===4||s===limit-1)console.error("Season",year,"matches",metrics.n,"goals",metrics.g,"top",metrics.topG?.g,"assists",metrics.topA?.a,"save",JSON.stringify({w,c}).length);
}
metrics.clubCount=Object.values(w.leagues).reduce((n,l)=>n+l.members.length,0);
metrics.history=c.history.length;metrics.players=Object.keys(w.people.p).length;
const players=Object.values(w.people.p);
metrics.ratings={
  recorded:players.filter(p=>p[18]?.level!==undefined).length,
  increased:players.filter(p=>(p[18]?.level??p[4])-p[4]>=8).length,
  decreased:players.filter(p=>p[4]-(p[18]?.level??p[4])>=8).length,
  maximum:players.filter(p=>(p[18]?.level??0)>=98.5).length,
  peak:Math.max(...players.map(p=>p[18]?.peakRating??p[4])),
};
metrics.saveBytes=JSON.stringify({w,c}).length;
console.log(JSON.stringify(metrics,null,2));
if(metrics.invalid)process.exitCode=1;

const test=require("node:test");
const assert=require("node:assert/strict");
global.window=global;
for(const name of ["world-data","world-data-extra","rating-data","football-sim","performance-rating","career-people",
  "world-engine","competitions","career-inbox","trainer-match","trainer-market","trainer-career"])require("../"+name+".js");
const E=StartelfWorldEngine(STARTELF_LEAGUES,global.STARTELF_HISTORY||[],[]);
const C=StartelfCompetitionEngine(E);
const T=StartelfTrainerCareer(E,C),F=StartelfFootball,M=StartelfTrainerMatch;
function career(id="test-trainer",experience=0){
  return T.make({first:"Alex",last:"Weber",nationality:"Österreich",formation:"4-3-3",style:0,experience},id);
}
function employ(s){
  assert(s.offers.length);
  assert.equal(T.sign(s,s.offers[0].id),"Vertrag unterschrieben.");
  assert.notEqual(s.club,null);
}
function fixture(s){
  for(let i=0;i<30;i++){
    const r=T.go(s);
    if(r==="event"){T.resolve(s,T.overdue(s).key,0);continue;}
    if(r==="match")return s.match;
  }
  throw Error("No fixture");
}

test("trainer saves keep separate calendars and low qualifications gate elite clubs",()=>{
  const first=career("a"),second=career("b");
  assert(first.offers.every(x=>T.required(first,E.teams[x.club])===0&&x.rating<65));
  assert(first.offers.some(x=>x.country==="Österreich"));
  const madrid=E.teams.find(x=>x.name.startsWith("Real Madrid"));
  assert.match(T.apply(first,madrid.id),/Lizenz oder Reputation/);
  assert.equal(first.club,null);
  employ(first);
  assert.equal(second.club,null);
  assert.notEqual(first.world.simSeed,second.world.simSeed);
  assert.notStrictEqual(first.world,second.world);
  assert.equal(Object.keys(F.formations).length,10);
  first.reputation=40;assert.match(T.license(first),/begonnen/);
  assert(first.study.end>first.world.day);
});

test("lineup and live tactical decisions only affect subsequent ledger events",()=>{
  const s=career("live");employ(s);
  const m=fixture(s);assert(M.start(m));
  for(let i=0;i<25;i++)M.tick(m,E.rng);
  const before=structuredClone(m),counter=structuredClone(m),side=m.sides[m.own];
  const out=side.lineup.find(p=>p.role==="CM")||side.lineup.find(p=>p.role!=="GK");
  const sub=M.listBench(side).find(p=>p.role!=="GK");
  assert(M.substitute(m,m.own,out.id,sub.id));
  M.configure(m,{formation:"4-2-2-2",mentality:4,press:2,tempo:2,line:2});
  assert.deepEqual(m.ledger,before.ledger);
  assert.equal(out.end,25);
  assert.equal(side.lineup.find(p=>p.id===sub.id).start,25);
  M.instant(m,E.rng);M.instant(counter,E.rng);
  assert.notDeepEqual(m.ledger.slice(before.ledger.length),counter.ledger.slice(before.ledger.length));
  assert.deepEqual(m.ledger.slice(0,before.ledger.length),before.ledger);
  assert(m.speech);
  assert(T.finish(s));
  assert.deepEqual(m.summary.score,m.score);
  assert.equal(T.finish(s),false);
  assert.equal(s.record.played,1);
  assert(m.summary.rows[m.own].some(p=>p.passes>0&&p.completed<=p.passes));
});

test("recommended positions and replacements prioritize availability and position fit",()=>{
  const player=(id,role,rating,fitness=90,available=true)=>({
    id,name:id,role,rating,fitness,available,form:60,trust:60,age:25,attributes:{pace:rating,passing:rating},
  });
  const target=player("Stürmer","ST",65),keeper=player("Torwart","GK",96);
  const xi=Array(11).fill(null);xi[9]=player("Startspieler","ST",50);
  assert.equal(M.positionsFor(target,"4-3-3",xi)[0].index,9);
  assert.deepEqual(M.positionsFor(keeper,"4-3-3",xi).map(x=>x.role),["GK"]);
  const pool=[player("Gesperrt","ST",99,100,false),player("Innenverteidiger","CB",97),keeper,
    player("Müder Stürmer","ST",70,56),player("Fitter Stürmer","ST",68,99),player("Spielmacher","AM",95)];
  assert.deepEqual(M.replacements(pool,"ST").map(x=>x.player.id),
    ["Fitter Stürmer","Müder Stürmer","Spielmacher","Innenverteidiger"]);
  const locked=Array(11).fill(null);locked[4]=pool[1].id;
  assert.equal(M.order(pool,"4-3-3",locked)[4].id,pool[1].id);
  assert.equal(M.replacements(pool,"GK")[0].player.id,keeper.id);
});

test("changes from the preview reach kickoff and live recommendations exclude players already used",()=>{
  const s=career("lineup-preview");employ(s);
  const m=fixture(s),side=m.sides[m.own];
  const backup=M.listBench(side).find(p=>p.role!=="GK");
  assert(backup);
  const spot=M.positionsFor(backup,side.config.formation,side.lineup)[0];
  const preferred=side.lineup.map(p=>p.id);preferred[spot.index]=backup.id;
  M.updatePreview(m,side.config,preferred,false);
  assert.equal(m.sides[m.own].lineup[spot.index].id,backup.id);
  assert.equal(m.phase,"preview");
  assert.equal(m.sides[m.own].subs,0);
  M.start(m);
  const own=m.sides[m.own],out=own.lineup[spot.index];
  const recommended=M.liveReplacements(m,m.own,out.id);
  assert(recommended.length>0&&recommended.every(x=>x.player.role!=="GK"));
  const pick=recommended[0].player;
  assert(M.substitute(m,m.own,out.id,pick.id));
  assert.equal(own.subs,1);
  assert.equal(M.onField(own).find(p=>p.id===pick.id).role,out.role);
  assert(!M.liveReplacements(m,m.own,pick.id).some(x=>x.player.id===out.id));
  own.subs=5;
  assert.deepEqual(M.liveReplacements(m,m.own,pick.id),[]);
});

test("the cup and league record the actual managed result exactly once",()=>{
  const s=career("real-results");employ(s);
  let count=0;
  for(let i=0;i<12&&count<4;i++){
    const m=fixture(s);assert(T.instant(s));
    const f=m.fixture,r=f.tournament?s.comp.active[f.competitionId].matches.find(x=>x.round===f.round&&x.home===f.home&&x.away===f.away):
      s.world.leagues[f.key].results.find(x=>x.day===f.day&&x.home===f.home&&x.away===f.away);
    assert.deepEqual([r.g,r.h],m.score);
    if(!f.tournament)count++;
  }
  assert.equal(count,4);
  assert.equal(s.record.played,s.record.w+s.record.d+s.record.l);
  const outside=s.results[0].opponent;
  assert(outside!==s.club);
});

test("club and player agreement moves a real player, charges the budget, and survives reload",()=>{
  const s=career("transfer");employ(s);
  const k=T.market,budget=k.finances(s),club=s.club;
  const target=E.teams.find(x=>x.id!==club&&x.country==="Österreich"&&x.rating<=E.rating(s.world,club)+7);
  const p=E.people.squad(s.world,target.id).filter(x=>x.age>18).sort((a,b)=>a.market-b.market)[0];
  const starting=budget.transfer,fee=Math.ceil(p.market*1.65),wage=Math.ceil(k.wage(p)*1.6);
  assert.match(k.askClub(s,p.id,{fee,kind:"buy"}),/Einigung mit dem Verein/);
  assert.equal(k.find(s,p.id).club,target.id);
  const reloaded=JSON.parse(JSON.stringify(s));
  const outcome=k.playerOffer(reloaded,p.id,{wage,years:3,bonus:100,role:1,performance:15});
  assert.equal(outcome,"Transfer abgeschlossen.");
  assert.equal(k.find(reloaded,p.id).club,club);
  assert(!E.people.ids(reloaded.world,target.id).includes(p.id));
  assert(E.people.ids(reloaded.world,club).includes(p.id));
  assert.equal(k.finances(reloaded).transfer,starting-fee-100);
  assert.notEqual(k.playerOffer(reloaded,p.id,{wage,years:3,bonus:100}),"Transfer abgeschlossen.");
  assert.equal(k.finances(reloaded).transfer,starting-fee-100);
  assert.equal(k.windowAt("Österreich",E.date(2025,9,25)).open,false);
  assert.equal(k.windowAt("Brasilien",E.date(2025,9,1)).open,true);
});

test("academy development affects attributes and contracts keep a stable player ID",()=>{
  const s=career("academy");employ(s);
  const id=s.academy[s.club][0],p=T.market.find(s,id),k=T.market;
  assert.equal(p.club,-3);
  assert(k.estimate(s,p).max>=k.estimate(s,p).min);
  const start=p.attributes.passing;
  E.people.train(s.world,id,{day:s.world.day,attribute:"passing",development:1});
  assert(T.market.find(s,id).attributes.passing>=start);
  assert.equal(k.promote(s,id),"Profivertrag unterschrieben.");
  assert.equal(k.find(s,id).club,s.club);
  assert(!s.academy[s.club].includes(id));
  assert(E.people.ids(s.world,s.club).includes(id));
});

test("international offers use the same national calendar and retirement keeps the record",()=>{
  const s=career("national",3);
  s.reputation=77;s.license=3;
  for(let i=0;i<8&&!s.offers.some(x=>x.nation);i++)T.go(s);
  const offer=s.offers.find(x=>x.nation);
  assert(offer);
  assert.equal(T.sign(s,offer.id),"Vertrag unterschrieben.");
  const m=fixture(s);
  assert.equal(m.fixture.type,"nation");
  assert.equal(m.fixture.age,0);
  assert(T.instant(s));
  assert.equal(T.retire(s),"Trainerkarriere beendet.");
  assert(s.retired);
  assert.equal(s.record.played,1);
  assert.equal(T.go(s),"retired");
});

const assert = require("node:assert/strict");
const test = require("node:test");
for (const name of ["career-inbox","career-life-data","career-finance","career-awards","career-life","career-staff"]) require("../"+name+".js");

const E = {
  date(y,m,d){return Math.floor(Date.UTC(y,m-1,d)/86400000);},
  iso(day){return new Date(day*86400000).toISOString().slice(0,10);},
  hash:() => 5, team:()=>null, teams:[{name:"Testverein"}], specs:{},
};
const L=StartelfCareerLife(E,{map:{}});
const I=StartelfInbox;
const coach=[{minSalary:180,trainer:{price:210,boost:20}},{minSalary:260,trainer:{price:420,boost:40}},{minSalary:340,trainer:{price:690,boost:65}}];
const Staff=StartelfStaffTerms(L.F,coach,3);
function career(){
  const day=E.date(2026,1,1);
  const s={world:{day},club:0,name:"Testspieler",meta:{birth:E.date(2002,1,1)},history:[],awards:[],
    salary:800,money:3000,income:0,energy:65,trust:97,matches:65,contractEnd:day+730,staff:{}};
  L.ensure(s);return s;
}
const ctx=(extra={})=>({club:"Testverein",coach:"Trainer",skills:[],canTrain:false,sponsors:[],offers:[],...extra});

test("read messages leave the inbox unless an action is required",()=>{
  const s=career(),d=s.world.day;
  I.put(s,{id:"a",category:"team",title:"Training mit Übung",body:"Kurzer Hinweis",sender:"Trainer",created:d-1});
  I.put(s,{id:"b",category:"event",title:"Dringendes Gespräch",body:"Verbindliche Entscheidung",task:"event",priority:2,due:d+1});
  I.put(s,{id:"c",category:"training",title:"Training verfügbar",task:"training"});
  I.put(s,{id:"d",category:"event",title:"Verbindliche Entscheidung",task:"event",priority:2});
  I.put(s,{id:"e",category:"event",title:"Freiwilliger Termin",task:"event",priority:1});
  I.put(s,{id:"f",category:"contract",title:"Angebot",task:"offer",priority:2,due:d+1});
  const visible=(options)=>I.list(s,options).map(item=>item.id).sort();

  assert.equal(I.count(s),6);
  assert(I.mark(s,"a"));
  assert.deepEqual(visible(),["b","c","d","e","f"]);
  assert.deepEqual(visible({filter:"read",query:"ubung"}),["a"]);
  assert(I.mark(s,"b"));
  assert(!I.archive(s,"b"));
  assert(I.markAll(s));
  assert(!I.markAll(s));
  assert.deepEqual(visible(),["b","d"]);
  assert.deepEqual(visible({filter:"todo"}),["b","c","d","e","f"]);
  assert.equal(I.count(s),2);
  assert(I.finish(s,"b"));
  assert(I.finish(s,"d"));
  assert.equal(I.count(s),0);
  assert(I.archive(s,"b"));
  assert.deepEqual(visible({filter:"archive"}),["b"]);
  assert.deepEqual(visible({filter:"read"}),["a","c","d","e","f"]);
  assert(I.mark(s,"a",false));
  assert.deepEqual(visible(),["a"]);
});

test("obsolete sponsor and recovery messages are removed without ending or docking a sponsorship",()=>{
  const s=career(),sp=L.D.sponsors.find(x=>x.fame>=28&&x.fame<35);
  Object.assign(s.life,{fame:90,reputation:95});
  assert(L.F.signSponsor(s,sp.id,90,L.reporter(s)).ok);
  const deal=s.life.sponsors[0],from=s.world.day;
  Object.assign(deal,{posts:0,totalPosts:2,strikes:2,games:2});
  s.life.news.push({id:"sponsor-warning-legacy",kind:"sponsor",title:"Offene Sponsorenzusagen",day:from});
  for(const [id,task] of [["ad:old","ad"],["physio:old","physio"],["recovery:old","recovery"]])
    I.put(s,{id,category:"sponsor",title:id,task});
  I.put(s,{id:"news:sponsor-warning-legacy",category:"sponsor",title:"Offene Sponsorenzusagen"});
  I.state(s).returnId="ad:old";
  L.restoreSponsorship(s);
  s.world.day=deal.nextPay;
  L.F.advance(s,from,s.world.day,L.reporter(s));
  I.sync(s,ctx({physio:{id:"old",remaining:2},sponsors:[{...sp,edition:"test"}]}),L);
  assert.equal(deal.status,"active");
  assert.equal(deal.strikes,0);
  assert.equal(s.life.finance.transactions.find(t=>t.key==="sponsor-"+deal.key+"-"+s.world.day)?.n,deal.monthly);
  assert.equal(I.state(s).returnId,null);
  assert(!Object.keys(I.state(s).items).some(id=>/^(ad:|physio:|recovery:|news:sponsor-warning-)/.test(id)));
  assert(I.list(s,{filter:"todo"}).some(x=>x.task==="sponsor"));
});

test("trainer renewal holds the price and boost and joins the original end date",()=>{
  const s=career(),day=s.world.day;
  s.staff.trainer=Staff.stamp(s,{tier:1,skill:3,paid:399,remaining:2,boost:37,start:day-18,ends:day+3},"historic-1");
  const original=structuredClone(s.staff.trainer),balance=s.money;
  assert.equal(Staff.available(s).uid,"historic-1");
  s.money=100;
  assert(Staff.renew(s,"historic-1").error);
  assert.equal(s.money,100);
  s.money=balance;
  const {next}=Staff.renew(s,"historic-1");
  assert.equal(next.start,original.ends);
  assert.equal(next.duration,original.duration);
  assert.equal(next.boost,original.boost);
  assert.equal(next.paid,399);
  assert.equal(s.money,balance-399);
  assert.equal(s.staff.trainer.remaining,2);
  assert(Staff.renew(s,"historic-1").error);
  s.world.day=next.start-1;
  assert(!Staff.update(s));
  assert.equal(s.staff.trainer.uid,original.uid);
  s.world.day++;
  assert(Staff.update(s));
  assert.equal(s.staff.trainer.uid,next.uid);
  assert.equal(s.staff.trainer.remaining,3);
  assert.equal(s.staff.trainerNext,null);
  assert.equal(s.life.finance.transactions.filter(t=>t.key==="staff-renew:historic-1").length,1);
});

test("preview shows capped changes and resolved results survive a reload",()=>{
  let s=career();
  L.queueEvent(s,"criticism");
  L.queueEvent(s,"charity");
  I.sync(s,ctx(),L);
  const event=I.nextEvent(s);
  assert.equal(event.type,"criticism");
  assert.deepEqual(L.eventPreview(s,event,0).find(x=>x.label==="Trainervertrauen"),{label:"Trainervertrauen",value:"+3",tone:"positive"});
  assert(L.answerEvent(s,event.id,0));
  assert.equal(s.trust,100);
  assert.equal(event.result.changes.find(x=>x.label==="Trainervertrauen").value,"97 → 100 (+3)");
  I.sync(s,ctx(),L);
  s=JSON.parse(JSON.stringify(s));
  assert.equal(I.state(s).items["event:"+event.id].status,"done");
  assert.equal(I.state(s).items["event:"+event.id].result.choice,"Die Hinweise umsetzen");
  assert.equal(I.nextEvent(s).type,"charity");
  assert.equal(L.answerEvent(s,event.id,0),null);
  assert.equal(s.trust,100);
});

test("many seasons retain history while only available activities contribute to the badge",()=>{
  const s=career(),firstDay=s.world.day;
  s.energy=100;s.contractEnd=firstDay+26*365;
  const training=ctx({canTrain:true,skills:[{id:0,name:"Abschluss"}]});
  for(let season=0;season<25;season++){
    for(let visit=0;visit<36;visit++){
      s.world.day=firstDay+season*365+visit*9;
      s.training=false;
      I.sync(s,training,L);
      assert.equal(I.count(s),1);
      const old=I.state(s).training;
      s.training=true;
      I.sync(s,ctx(),L);
      assert.equal(I.state(s).items[old].status,"done");
      assert.equal(I.count(s),0);
    }
  }
  assert.equal(I.list(s,{filter:"done"}).length,900);
});

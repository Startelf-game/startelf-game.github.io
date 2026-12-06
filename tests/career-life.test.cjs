const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

global.window = global;
for (const name of ["world-data", "world-data-extra", "rating-data", "football-sim", "performance-rating", "career-people", "world-engine", "competitions", "career-life-data", "career-finance", "career-awards", "career-life"]) {
  const script = path.join(__dirname, "..", name + ".js");
  vm.runInThisContext(fs.readFileSync(script, "utf8"), { filename: script });
}

const E = StartelfWorldEngine(STARTELF_LEAGUES, STARTELF_HISTORY, []);
const C = StartelfCompetitionEngine(E);
const L = StartelfCareerLife(E,C);
const seniorClub = E.teams.find(t => /^Real Madrid/.test(t.name)).id;
const juniorClub = E.teams.find(t => t.tier > 1 && t.baseRating < 63).id;

function career(club = juniorClub, strength = 46) {
  const world = E.create();
  const s = {
    careerId: "test-player", club, position: 0, name: "Test Talent",
    stats: [strength, strength, strength], meta: {birth: E.date(2007,7,15)}, world,
    salary: 90, money: 300, income: 0, energy: 85, trust: 45, form: 62,
    history: [{day: world.day, club}], awards: [], matches: 0,
    goals: 0, assists: 0, caps: 0, comp: C.create(world), compParticipation: {},
    contractEnd: world.day + 730,
  };
  L.ensure(s);
  return s;
}

test("weekly salary, expenses and stable transaction identities", () => {
  const s = career(), from = s.world.day, salary = s.life.contract.terms.weekly;
  s.world.day += 45;
  L.advance(s,46);
  const transactions = s.life.finance.transactions;
  assert.equal(transactions.filter(t => t.type === "Gehalt").length, 6);
  assert.equal(s.income,6 * salary);
  assert.equal(s.money,300 + 6 * salary - 16);
  const total = s.money;
  L.advance(s,46);
  assert.equal(s.money,total);
  assert.equal(L.F.append(s,"Gehalt","Duplicate",salary,transactions[0].key),false);
  assert.equal(s.money,total);
});

test("rest follows elapsed game days and uses paid physiotherapy at most once per recovery",()=>{
  const s=career(),day=s.world.day;
  s.energy=20;s.life.fatigue=78;s.staff={physio:{tier:1,remaining:2}};
  s.world.day++;
  L.advance(s,46);
  assert.equal(s.energy,91);
  assert.equal(s.staff.physio.remaining,1);
  assert(s.life.fatigue<78);
  L.advance(s,46);
  assert.equal(s.staff.physio.remaining,1);
  s.energy=12;s.world.day=day+8;
  L.advance(s,46);
  assert.equal(s.energy,100);
  assert.equal(s.staff.physio.remaining,1);
});

test("contracts grow with league, performance, age and sponsorship eligibility", () => {
  const low = career(), high = career(seniorClub,91);
  high.matches = 124;
  Object.assign(high.life,{fame:90,reputation:93});
  assert.equal(L.hire(low,17),"Der Berater wartet auf stärkere sportliche Referenzen.");
  assert.equal(L.hire(high,17),L.D.advisors[17].name+" vertritt dich ab sofort.");
  const offer = (p,strength)=>L.F.offer(p,{id:p.club,type:"renew",years:2,salary:90},strength,24);
  const senior = offer(high,91), junior = offer(low,46);
  assert(senior.terms.weekly > junior.terms.weekly * 7);
  const result = L.F.negotiate(high,senior,{weekly:senior.terms.weekly+1,goal:senior.terms.goal+2},91,24);
  assert.equal(result.end,undefined);
  L.clubChanged(high,senior,high.club);
  assert.equal(high.life.contract.terms.weekly,senior.terms.weekly);
  const counts = high.life.finance.transactions.length;
  L.F.sign(high,senior,high.club,L.reporter(high));
  assert.equal(high.life.finance.transactions.length,counts);
  assert(L.F.eligibleSponsors(high,91).some(x => x.group === "Luxus"));
  assert.equal(L.F.eligibleSponsors(low,46).length,0);
  assert.equal(L.F.signSponsor(high,12,91,L.reporter(high)).ok,true);
  assert(L.F.signSponsor(high,13,91,L.reporter(high)).error);
  assert(!Object.hasOwn(high.life.sponsors[0],"posts"));
  const value=high.money;
  L.F.sponsorAppearance(high,90,2,"sponsored-match");
  assert(high.money>value);
  const rewarded=high.money;
  L.F.sponsorAppearance(high,90,2,"sponsored-match");
  assert.equal(high.money,rewarded);
});

test("wealth gates, resale, medical recovery, finite choices, and retirement", () => {
  const s=career();
  assert.match(L.buy(s,"villa"),/fehlen/);
  assert.match(L.buy(s,"rental"),/gekauft/);
  assert.equal(s.money,205);
  s.money=1000000;
  assert.match(L.buy(s,"sport"),/gekauft/);
  assert.match(L.sell(s,"sport"),/verkauft/);
  assert.equal(s.money,962500);
  assert.match(L.upgrade(s,"gym"),/Stufe 1/);
  assert(L.trainingBoost(s,2)>L.trainingBoost(s,0));
  const when=s.world.day;
  s.life.injury={start:when,id:"strain",name:"Muskelzerrung",severity:1,until:when+20,original:20,reduced:0};
  s.injuryUntil=when+20;
  assert(L.isInjured(s));
  assert.match(L.rehab(s,"rehab"),/Ausfallzeit/);
  assert.equal(s.life.injury.until,when+16);
  assert.match(L.rehab(s,"rehab"),/keine weitere/);
  s.world.day=when+16;
  L.advance(s,46);
  assert.equal(s.life.injury,null);
  assert.equal(s.injuryUntil,0);
  L.queueEvent(s,"charity");
  const e=s.life.events.at(-1),energy=s.energy;
  assert(L.answerEvent(s,e.id,0));
  assert.equal(s.energy,energy-12);
  assert.equal(L.answerEvent(s,e.id,0),null);
  s.matches=5;
  assert.equal(L.retire(s,46,3000).matches,5);
  assert(s.life.retired);
});

test("league honors settle once and honor ranking includes simulated opponents", () => {
  const s=career(seniorClub,94);
  const league=E.leagueFor(s.world,s.club);
  E.advance(s.world,league.rollover);
  const snapshot=E.people.people(s.world).seasons.find(x=>x.key===league.key&&x.year===league.year);
  assert(snapshot.nominees.some(p=>p.mp>15));
  s.life.performances["test-log"]={id:"player",name:s.name,club:s.club,key:league.key,edition:league.year,year:league.year,group:"league",g:75,a:16,mp:30,perf:2450,best:96,age:19,pos:"ST",rating:94,last:s.world.day-10};
  L.A.advance(s,L.reporter(s),(...args)=>L.interview(s,...args));
  const nomination=s.life.awards["scorer:"+league.key+":"+league.year];
  assert(nomination.nominations.some(x=>x.id!=="player"));
  assert.equal(nomination.settled,false);
  s.world.day+=8;
  L.A.advance(s,L.reporter(s),(...args)=>L.interview(s,...args));
  assert.equal(nomination.winners[0],"player");
  assert(s.life.personalAwards.some(x=>x.id===nomination.id));
  const awarded=s.life.personalAwards.length;
  L.A.advance(s,L.reporter(s),(...args)=>L.interview(s,...args));
  assert.equal(s.life.personalAwards.length,awarded);
});

test("25 seasons keep leagues, tournaments, coaches, and youth squads functional", () => {
  const w=E.create(), c=C.create(w);
  const clubs=E.teams.filter(x=>!x.legacy).length;
  for(let season=2025;season<2050;season++){
    for(const [year,month] of [[season,10],[season+1,1],[season+1,4],[season+1,7]]){
      const target=E.date(year,month,1);
      E.advance(w,target);
      C.advance(w,c,target);
    }
    const members=Object.values(w.leagues).flatMap(l=>l.members);
    assert.equal(new Set(members).size,clubs);
    assert.equal(Object.keys(w.people.p).length,clubs*18);
    assert(Object.values(w.people.r).every(squad=>squad.length===18));
  }
  assert(c.history.length>1000);
  assert(c.history.some(r=>r.best?.length));
  const champions=w.history.filter(x=>x.key==="en.1");
  assert.equal(champions.length,25);
  assert(new Set(champions.map(x=>x.winner)).size>=5);
  assert(Object.values(w.people.managers).some(manager=>manager.career.length>=2));
  const saved=JSON.stringify({w,c});
  C.peek(w,c,w.day+45,()=>true);
  assert.equal(JSON.stringify({w,c}),saved);
  const restored=JSON.parse(saved);
  E.advance(restored.w,E.date(2050,8,1));
  assert.equal(restored.w.day,E.date(2050,8,1));
});

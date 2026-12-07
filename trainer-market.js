/* Transfers use the same persistent player IDs and rosters as the rest of the world. */
"use strict";
globalThis.StartelfTrainerMarket=(E,M,notify)=>{
  const people=E.people;
  const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
  const now=s=>s.world.day;
  const wage=p=>p.contractWage||Math.max(100,Math.round((p.market||5000)*.00115));
  const scopes={England:[[1,1,2,2],[6,16,9,1]],Deutschland:[[1,1,2,2],[7,1,9,1]],Spanien:[[1,2,2,2],[7,1,9,1]],
    Italien:[[1,2,2,2],[7,1,9,1]],Frankreich:[[1,1,2,2],[7,1,9,1]],Österreich:[[1,1,2,6],[7,1,9,5]],
    Brasilien:[[1,3,3,3],[7,10,9,2]],Argentinien:[[1,1,2,15],[6,23,8,31]]};
  function windowAt(country,day){
    const year=+E.iso(day).slice(0,4);
    const windows=(scopes[country]||[[1,1,2,1],[7,1,9,1]]).map(([m,d,n,e])=>[E.date(year,m,d),E.date(year,n,e)]);
    const current=windows.find(([a,b])=>day>=a&&day<=b);
    return {open:!!current,start:current?.[0]??windows.find(([a])=>a>day)?.[0]??windows[0][0]+365,end:current?.[1]??null};
  }
  function finances(s,id=s.club){
    if(id==null)return null;
    if(!s.funds[id]){
      const score=E.rating(s.world,id),tier=E.specs[E.leagueFor(s.world,id)?.key]?.tier??E.teams[id].tier;
      const stadium=Math.max(5500,Math.round((4500+Math.pow(score/92,5)*87000)/(tier*.18+.82)/500)*500);
      const weekly=people.squad(s.world,id).reduce((sum,p)=>sum+wage(p),0);
      s.funds[id]={transfer:Math.round(Math.pow(score/100,6.6)*83000000/(tier*.35+.65)+Math.pow(score,2)*120),
        salary:Math.round(weekly*1.27),stadium,balance:Math.round(weekly*16),income:0,expenses:0,sold:0,bought:0,log:[],scout:1,academy:1};
    }
    return s.funds[id];
  }
  const currentWage=s=>s.club==null?0:people.squad(s.world,s.club).reduce((sum,p)=>sum+wage(p),0);
  function transaction(s,id,type,amount,text){
    const f=finances(s,id);if(!f)return;
    f.balance+=amount;if(amount<0)f.expenses-=amount;else f.income+=amount;
    f.log.unshift({day:now(s),type,amount,text});if(f.log.length>140)f.log.length=140;
  }
  const find=(s,id)=>people.person(s.world,id);
  const asset=(s,p)=>!!p&&(p.club===s.club||p.club===-3&&s.academy[s.club]?.includes(p.id));
  const windowFor=s=>windowAt(E.teams[s.club]?.country,now(s));
  function market(s,filters={}){
    if(filters.club!=null&&filters.club!=="")people.ids(s.world,+filters.club);
    const clubs=E.teams.filter(t=>!t.legacy&&(!filters.league||E.leagueFor(s.world,t.id)?.key===filters.league));
    const key=String(filters.query||"").toLocaleLowerCase("de");
    const registry=people.people(s.world);
    // Generate rosters only for leagues still untouched by the calendar.
    for(const t of clubs)if(!registry.r[t.id])people.ids(s.world,t.id);
    const allowed=new Set(clubs.map(t=>t.id)),owned=s.club,rows=[];
    for(const [id,p] of Object.entries(registry.p)){
      const from=p[1],contract=p[6],free=from===-1||contract<=now(s);
      if(from===owned||from< -1||from>=0&&!allowed.has(from)||filters.club&&from!==+filters.club||
        filters.available==="free"&&!free||filters.available==="listed"&&(free||!s.listed[id]&&E.hash(id+"listed")%9!==0))continue;
      const age=Number(E.iso(now(s)).slice(0,4))-p[2];
      if(filters.age&&age>+filters.age||filters.minAge&&age<+filters.minAge)continue;
      const value=find(s,id);
      if(!value||key&&!value.name.toLocaleLowerCase("de").includes(key)||filters.role&&value.role!==filters.role||
        filters.nation&&value.origin!==filters.nation||filters.rating&&value.rating<+filters.rating||
        filters.attribute&&value.attributes[filters.attribute]<filters.attributeFloor||
        filters.potential&&estimate(s,value).max<+filters.potential||filters.form&&value.form<+filters.form||
        filters.value&&value.market>+filters.value||filters.wage&&wage(value)>+filters.wage||
        filters.remaining&&contract-now(s)>+filters.remaining*30)continue;
      rows.push(value);
    }
    return rows.sort((a,b)=>filters.sort==="value"?a.market-b.market:filters.sort==="potential"?estimate(s,b).max-estimate(s,a).max:
      b.rating-a.rating||a.name.localeCompare(b.name)).slice(0,60);
  }
  function estimate(s,p){
    if(p.club!=null&&p.club===s.club)return {min:p.potential,max:p.potential};
    const q=s.knowledge[p.id]||0,margin=[15,9,5,2][q]||2;
    const center=bound(p.potential+(E.hash(p.id+"scout")%(margin+1)-Math.floor(margin/2)),p.rating,99);
    return {min:bound(center-margin,p.rating,99),max:bound(center+margin,p.rating,99)};
  }
  function startScout(s,criteria){
    const f=finances(s);if(!f)return "Für Scouting brauchst du einen Verein.";
    if(s.scouting.filter(x=>!x.done).length>=f.scout)return "Deine Scouts arbeiten bereits an ihren Aufträgen.";
    const cost=2500+f.scout*3400;
    if(f.transfer<cost)return "Das Scoutingbudget reicht nicht.";
    f.transfer-=cost;transaction(s,s.club,"Scouting",-cost,"Scoutingauftrag");
    const label=criteria.label||"Spielersuche",id="scout-"+now(s)+"-"+s.seq++;
    s.scouting.push({id,club:s.club,criteria,label,due:now(s)+Math.max(5,16-f.scout*3),done:false,results:[]});
    return "Scoutingauftrag erteilt.";
  }
  function scoutReports(s,day){
    for(const job of s.scouting.filter(x=>!x.done&&x.due<=day)){
      job.done=true;
      if(job.club!==s.club)continue;
      const level=finances(s).scout;
      job.results=market(s,job.criteria).slice(0,4+level).map(p=>{s.knowledge[p.id]=Math.max(s.knowledge[p.id]||0,level);return p.id;});
      notify(s,job.id,"Scoutingbericht · "+job.label,job.results.length+" passende Spieler gefunden.","contract","scout",job.id);
    }
  }
  const free=(s,p)=>p.club===-1||p.contractEnd<=now(s);
  function askClub(s,id,offer={}){
    const p=find(s,id),f=finances(s),kind=["buy","loan","option","obligation"].includes(offer.kind)?offer.kind:"buy";
    if(!p||!f||asset(s,p)||p.club< -1||s.loans.some(x=>x.id===id&&!x.done))return "Der Spieler ist aktuell nicht verhandelbar.";
    if(kind!=="buy"&&free(s,p))return "Ein vereinsloser oder vertragsfreier Spieler kann nur fest verpflichtet werden.";
    if(!windowFor(s).open&&!free(s,p)&&windowFor(s).start-now(s)>75)return "Der Verein verhandelt frühestens 75 Tage vor dem Transferfenster.";
    const league=E.leagueFor(s.world,p.club),owner=league?.scorers?.[p.id],important=(owner?.mp||0)>5&&p.rating>E.rating(s.world,p.club)+1;
    const demand=free(s,p)?0:kind==="buy"?Math.round(p.market*(important?1.27:.95)*(p.contractEnd-now(s)<380?.65:1)):Math.round(p.market*.08);
    const fee=free(s,p)?0:bound(Math.round(Number(offer.fee)||0),0,1e9);
    if(fee>f.transfer)return "Das Transferbudget reicht für dieses Angebot nicht.";
    const accepted=fee>=demand*.94;
    const buyout=(kind==="option"||kind==="obligation")?Math.max(Math.round(p.market*.86),Number(offer.buyout)||0):0;
    s.deals[id]={id,club:s.club,from:p.club,kind,fee:accepted?fee:demand,buyout,stage:accepted?"player":"counter",day:now(s)};
    return accepted?"Einigung mit dem Verein. Jetzt mit dem Spieler verhandeln.":"Der Verein fordert "+demand.toLocaleString("de-AT")+" €.";
  }
  function counter(s,id){
    const deal=s.deals[id];
    if(!deal||deal.club!==s.club||deal.stage!=="counter")return "Dieses Gegenangebot ist abgelaufen.";
    if(deal.fee>finances(s).transfer)return "Das Transferbudget reicht für das Gegenangebot nicht.";
    deal.stage="player";return "Gegenangebot angenommen. Jetzt mit dem Spieler verhandeln.";
  }
  const roles=["Talent","Rotation","Stammspieler","Schlüsselspieler"];
  function termsFrom(s,input={}){
    return {wage:bound(Math.round(+input.wage||0),100,1e7),years:bound(Math.round(+input.years||1),1,5),bonus:bound(Math.round(+input.bonus||0),0,1e9),
      role:bound(Math.round(+input.role||0),0,3),performance:bound(Math.round(+input.performance||0),0,1e7),release:bound(Math.round(+input.release||0),0,1e9)};
  }
  function checkPlayer(s,p,terms,newClub=true){
    const f=finances(s),difference=p.rating-E.rating(s.world,s.club);
    if(newClub&&difference>21&&s.reputation+8<p.rating)return {error:"Das sportliche Niveau und die Reputation des Vereins passen nicht zu seinen Ambitionen."};
    const oldWage=wage(p),satisfaction=s.moraleBy[p.id]??60;
    const target=Math.round(oldWage*(newClub?1+Math.max(0,difference)*.025:1.04+Math.max(0,58-satisfaction)*.006));
    const required=terms.role>=2?target*.90:target;
    if(terms.wage<required)return {error:"Der Spieler fordert "+target.toLocaleString("de-AT")+" € pro Woche.",required:target};
    if(terms.release&&terms.release<p.market*.62)return {error:"Die Ausstiegsklausel liegt unter dem Marktwert."};
    if(terms.wage+(newClub?0:-oldWage)+currentWage(s)>f.salary)return {error:"Das Gehaltsbudget reicht nicht."};
    if(terms.bonus>f.transfer)return {error:"Das Handgeld überschreitet das Transferbudget."};
    return {};
  }
  function execute(s,deal,p){
    const f=finances(s,deal.club),loan=deal.kind!=="buy",own=deal.club===s.club;
    if(!p||p.club!==deal.from||!free(s,p)&&!windowAt(E.teams[deal.club].country,now(s)).open)return false;
    const cost=deal.fee+deal.terms.bonus,reserved=deal.kind==="obligation"?deal.buyout:0;
    if(people.ids(s.world,deal.club).length>=28||f.transfer<cost+reserved)return false;
    const existing=p.club>=0?people.ids(s.world,p.club):[];
    if(existing.length&&existing.length<13&&p.club!==s.club&&!free(s,p))return false;
    const old={wage:wage(p),end:p.contractEnd};
    const end=now(s)+(loan?180:365*deal.terms.years),from=p.club;
    if(!people.move(s.world,p.id,deal.club,now(s),{...deal.terms,end,loanUntil:loan?end:0},deal.fee,loan?"Leihe":"Kauf"))return false;
    f.transfer-=cost+reserved;f.bought+=cost;
    transaction(s,deal.club,loan?"Leihe":"Einkauf",-cost,p.name);
    if(s.funds[from]&&deal.fee){
      s.funds[from].sold+=deal.fee;s.funds[from].transfer+=deal.fee;
      transaction(s,from,loan?"Leiheinnahme":"Verkauf",deal.fee,p.name);
    }
    if(loan)s.loans.push({id:p.id,from:deal.from,to:deal.club,until:end,old,kind:deal.kind,buyout:deal.buyout,reserved,done:false});
    if(own){s.moraleBy[p.id]=68;s.deals[p.id].stage="signed";s.reputation=bound(s.reputation+(deal.fee<p.market*.92?1:0),1,99);}
    notify(s,"transfer-"+s.seq++,p.name+" wechselt",E.teams[deal.club].name+" meldet die Verpflichtung.","contract");
    return true;
  }
  function playerOffer(s,id,input,renew=false){
    const p=find(s,id),deal=s.deals[id],terms=termsFrom(s,input);
    if(!p||s.club==null)return "Kein gültiges Vertragsziel.";
    if(renew&&p.club!==s.club||!renew&&(!deal||deal.club!==s.club||deal.stage!=="player"||deal.from!==p.club))return "Es fehlt eine gültige Einigung mit dem Verein.";
    const result=checkPlayer(s,p,terms,!renew);
    if(result.error){if(deal)deal.counterWage=result.required??null;return result.error;}
    const f=finances(s);
    if(renew){
      if(p.contractEnd>=now(s)+terms.years*365)return "Die Laufzeit muss den bestehenden Vertrag verlängern.";
      f.transfer-=terms.bonus;
      transaction(s,s.club,"Verlängerung",-terms.bonus,p.name);
      people.contract(s.world,id,{...terms,end:now(s)+terms.years*365});
      s.moraleBy[id]=bound((s.moraleBy[id]??62)+8,1,99);
      return "Vertrag verlängert.";
    }
    const money=deal.fee+terms.bonus+(deal.kind==="obligation"?deal.buyout:0);
    if(money>f.transfer)return "Ablöse, Handgeld und eine mögliche Kaufpflicht passen nicht ins Budget.";
    deal.terms=terms;
    if(!windowFor(s).open&&!free(s,p)){deal.stage="scheduled";deal.due=windowFor(s).start;return "Transfer vereinbart. Der Spieler wird zum nächsten Fenster registriert.";}
    return execute(s,deal,p)?"Transfer abgeschlossen.":"Der Transfer ist derzeit nicht durchführbar.";
  }
  function ownOffers(s,day){
    if(s.club==null)return;
    const window=windowFor(s),r=E.rng(E.hash(s.id+":bids:"+day));
    if(!window.open||r()>.33&&window.end-day>3)return;
    const players=people.squad(s.world,s.club).filter(p=>p.age>=17&&p.injuryUntil<=day&&!s.incoming[p.id]&&!s.unavailable[p.id]&&!s.loans.some(x=>x.id===p.id&&!x.done));
    const p=players.sort((a,b)=>Number(!!s.listed[b.id])-Number(!!s.listed[a.id])||b.form-a.form).slice(0,7);
    const selected=p[Math.floor(r()*p.length)];if(!selected)return;
    const candidates=E.teams.filter(t=>!t.legacy&&t.id!==s.club&&Math.abs(E.rating(s.world,t.id)-selected.rating)<12);
    const to=candidates[Math.floor(r()*candidates.length)];if(!to)return;
    const bid={id:selected.id,to:to.id,amount:Math.round(selected.market*(.79+r()*.40)),day,expires:Math.min(day+10,window.end)};
    s.incoming[selected.id]=bid;
    notify(s,"bid-"+selected.id+"-"+day,"Angebot für "+selected.name,to.name+" bietet "+bid.amount.toLocaleString("de-AT")+" €.",
      "contract","bid",selected.id);
  }
  function respond(s,id,choice){
    const p=find(s,id),offer=s.incoming[id],f=finances(s);
    if(!p||!offer||!f||p.club!==s.club||offer.expires<now(s))return "Das Angebot ist nicht mehr gültig.";
    if(choice==="counter"){
      if(offer.negotiated)return "Der Verein hat sein letztes Angebot abgegeben.";
      offer.negotiated=true;
      if(E.hash(id+offer.day)%5<3){offer.amount=Math.round(offer.amount*1.17);return "Der Verein erhöht das Angebot auf "+offer.amount.toLocaleString("de-AT")+" €.";}
      delete s.incoming[id];return "Der Verein zieht sein Angebot zurück.";
    }
    if(choice==="sell"){
      if(!windowFor(s).open||people.ids(s.world,s.club).length<14)return "Ein Verkauf ist aktuell wegen Transferfenster oder Kadergröße nicht möglich.";
      people.move(s.world,id,offer.to,now(s),{wage:Math.round(wage(p)*1.12),end:now(s)+1095},offer.amount,"Verkauf");
      f.transfer+=offer.amount;f.sold+=offer.amount;transaction(s,s.club,"Verkauf",offer.amount,p.name);
    }else{
      if(choice==="keep")s.unavailable[id]=true;
      if(E.rating(s.world,offer.to)-E.rating(s.world,s.club)>8&&p.age<30)s.moraleBy[id]=bound((s.moraleBy[id]??65)-8,1,99);
    }
    delete s.incoming[id];return choice==="sell"?"Transfer bestätigt.":"Angebot abgelehnt.";
  }
  function academy(s,day){
    if(s.club==null)return;
    const pool=s.academy[s.club]??=[];
    if(pool.length>=9)return;
    const count=Math.min(9-pool.length,2+(finances(s).academy>=2?1:0));
    const club=E.teams[s.club];
    for(let i=0;i<count;i++){
      const slot=E.hash(s.club+":"+day+":"+i)%StartelfFootball.slotRoles.length,p=people.youth(s.world,s.club,slot,day,finances(s).academy);
      pool.push(p.id);s.knowledge[p.id]=Math.min(3,finances(s).academy);
    }
    notify(s,"academy-"+s.club+"-"+day,"Neue Nachwuchstalente",club.name+" stellt "+count+" Spieler aus der Akademie vor.","team","academy",s.club);
  }
  function promote(s,id){
    const p=find(s,id),pool=s.academy[s.club]||[];
    if(!p||!pool.includes(id)||p.club!==-3||people.ids(s.world,s.club).length>=28)return "Dieser Spieler kann derzeit nicht in den Profikader.";
    const terms={wage:Math.max(120,Math.round(wage(p)*.65)),end:now(s)+1095,role:0,performance:0,release:0};
    if(currentWage(s)+terms.wage>finances(s).salary)return "Das Gehaltsbudget reicht für den Profivertrag nicht.";
    people.move(s.world,id,s.club,now(s),terms,0,"Akademie");
    s.academy[s.club]=pool.filter(x=>x!==id);s.moraleBy[id]=76;return "Profivertrag unterschrieben.";
  }
  function loanOut(s,id){
    const p=find(s,id);
    if(!p||p.club!==s.club||p.age>25||!windowFor(s).open||people.ids(s.world,s.club).length<14||s.loans.some(x=>x.id===id&&!x.done))
      return "Diese Leihe ist derzeit nicht möglich.";
    const options=E.teams.filter(t=>t.id!==s.club&&!t.legacy&&Math.abs(E.rating(s.world,t.id)-p.rating)<6)
      .sort((a,b)=>E.rating(s.world,a.id)-E.rating(s.world,b.id));
    const to=options.find(t=>people.ids(s.world,t.id).length<25);
    if(!to)return "Derzeit hat kein passender Verein einen freien Kaderplatz.";
    const until=now(s)+180,old={wage:wage(p),end:p.contractEnd};
    people.move(s.world,id,to.id,now(s),{wage:old.wage,end:until,loanUntil:until},0,"Ausleihe");
    s.loans.push({id,from:s.club,to:to.id,until,old,kind:"loan",buyout:0,done:false});
    return p.name+" wechselt auf Leihbasis zu "+to.name+".";
  }
  function exercise(s,id){
    const loan=s.loans.find(x=>x.id===id&&!x.done&&x.to===s.club&&x.kind==="option");
    const p=find(s,id),f=finances(s);
    if(!loan||p?.club!==s.club||!f||loan.buyout>f.transfer||!windowFor(s).open)return "Die Kaufoption kann derzeit nicht gezogen werden.";
    f.transfer-=loan.buyout;f.bought+=loan.buyout;transaction(s,s.club,"Kaufoption",-loan.buyout,p.name);
    people.contract(s.world,id,{wage:wage(p),end:now(s)+1095,role:1});loan.done=true;
    return "Kaufoption gezogen.";
  }
  function advance(s,from,day){
    scoutReports(s,day);
    for(const deal of Object.values(s.deals))if(deal.stage==="scheduled"&&deal.due<=day){
      const p=find(s,deal.id);deal.stage="scheduled";
      if(execute(s,deal,p))deal.stage="signed";
      else if(day-deal.due>7){deal.stage="failed";notify(s,"transfer-failed-"+deal.id,"Vereinbarter Transfer gescheitert",
        "Budget, Vertragsstatus oder Kaderplatz haben sich vor der Registrierung geändert.","contract");}
    }
    for(const loan of s.loans)if(!loan.done&&loan.until<=day){
      const p=find(s,loan.id),f=finances(s,loan.to);
      if(p?.club===loan.to){
        if(loan.kind==="obligation"){
          f.transfer-=loan.buyout-(loan.reserved||0);f.bought+=loan.buyout;transaction(s,loan.to,"Kaufpflicht",-loan.buyout,p.name);
          people.contract(s.world,loan.id,{wage:wage(p),end:day+1095,role:1});
        }else people.move(s.world,loan.id,loan.from,day,{...loan.old,end:Math.max(loan.old.end,day+180)},0,"Leihende");
      }else if(loan.reserved)f.transfer+=loan.reserved;
      loan.done=true;
    }
    for(const [id,bid] of Object.entries(s.incoming))if(bid.expires<day)delete s.incoming[id];
    if(s.club==null)return;
    const before=windowAt(E.teams[s.club].country,from),after=windowFor(s),f=finances(s);
    if(after.open&&!before.open)notify(s,"window-"+after.start,"Das Transferfenster ist geöffnet","Registrierungen sind bis "+E.iso(after.end)+" möglich.","contract","market");
    if(after.open&&after.end-day<=3)notify(s,"deadline-"+after.end,"Transferfrist läuft ab","Noch "+(after.end-day)+" Tage für Verpflichtungen und Registrierungen.","contract","market");
    if(Math.floor(day/7)>Math.floor(from/7)){
      const weeks=Math.floor(day/7)-Math.floor(from/7),fees=currentWage(s)+s.contract.salary;
      const income=Math.round(f.stadium*(9+E.rating(s.world,s.club)*.42))*weeks;
      transaction(s,s.club,"Medien & Sponsoring",income,"Wöchentliche Liga- und Sponsoringeinnahmen");
      transaction(s,s.club,"Gehälter",-fees*weeks,"Mannschaft und Trainerteam");ownOffers(s,day);
    }
  }
  return {finances,currentWage,wage,windowAt,windowFor,market,estimate,find,transaction,askClub,counter,playerOffer,respond,roles,
    startScout,academy,promote,loanOut,exercise,advance};
};

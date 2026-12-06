/* Weekly contracts, sponsorship and the common accounting ledger. */
"use strict";
globalThis.StartelfCareerFinance = function StartelfCareerFinance(E,D) {
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const monthOf=day=>E.iso(day).slice(0,7);
  const monthly=weekly=>Math.round(weekly*52/12);
  const weekly=monthlyPay=>Math.max(1,Math.round((Number(monthlyPay)||25)*12/52));
  const advisor=s=>D.advisors[s.life.advisor];
  const index=(rows,id)=>rows.find(x=>x.id===id);
  const incomeTypes=["Gehalt","Leistungsprämie","Titelprämie","Handgeld","Sponsor","Werbung","Verkauf","Erstattung"];
  const statusFields=[["weekly","Wochengehalt"],["years","Vertragsdauer"],["signing","Handgeld"],["goal","Torprämie"],["assist","Vorlagenprämie"],["appearance","Einsatzprämie"],["league","Meisterschaftsprämie"],["title","Titelprämie"],["release","Ausstiegsklausel"],["role","Vorgesehene Rolle"],["raise","Jährliche Gehaltssteigerung"],["option","Verlängerungsoption"]];
  const costs={
    rent:"Immobilie",goods:"Besitztum",facility:"Trainingszentrum",trainer:"Personal Trainer",physio:"Physiotherapie",
    rehab:"Medizin",insurance:"Versicherung",living:"Lebenshaltung",upkeep:"Unterhalt",commission:"Spielerberater",
  };
  function append(s,type,label,amount,key,day=s.world.day){
    const l=s.life, f=l.finance, n=Math.round(amount);
    if(!Number.isSafeInteger(n)||!n||f.keys[key])return false;
    f.keys[key]=day;
    s.money=Math.round(Number(s.money)||0)+n;
    if(n>0&&incomeTypes.includes(type)&&type!=="Erstattung")s.income=Math.round(Number(s.income)||0)+n;
    const month=monthOf(day),row=f.months[month]??={incoming:0,outgoing:0,last:s.money,net:null};
    if(n>0)row.incoming+=n;else row.outgoing-=n;
    row.last=s.money;
    f.transactions.push({key,day,type,label,n});
    globalThis.StartelfInbox?.finance(s,{key,day,type,label,n});
    return true;
  }
  function purchase(s,group,label,price,key){
    if(s.life.retired||!Number.isSafeInteger(price)||price<0||s.money<price||s.life.finance.keys[key])return false;
    return !price||append(s,costs[group]||group,label,-price,key);
  }
  function assetValue(s){
    const l=s.life;
    return Object.entries(l.properties).reduce((n,[id,owned])=>{
      const g=index(D.goods,id);
      return n+(g?.resell?Math.round(owned.paid*.7):0);
    },0)+Object.entries(l.facilities).reduce((n,[id,lvl])=>{
      const item=index(D.facilities,id);
      return n+(item?Math.round(item.price*(lvl+.78*lvl*(lvl-1)/2)*.55):0);
    },0);
  }
  const net=s=>Math.round(s.money)+assetValue(s);
  function contract(s){
    const l=s.life;
    if(!Object.hasOwn(l,"contract")){
      l.contract=s.freeAgent?null:{
        id:"existing-"+s.club+"-"+s.world.day,club:s.club,start:s.world.day,end:Math.max(s.world.day,Number(s.contractEnd)||s.world.day+730),
        nextPay:s.world.day+7,nextRaise:s.world.day+365,active:true,terms:{
          weekly:weekly(s.salary),years:Math.max(1,Math.ceil(((s.contractEnd||s.world.day+730)-s.world.day)/365)),signing:0,goal:0,assist:0,appearance:0,league:0,title:0,release:0,role:0,raise:0,option:0,
        },
      };
    }
    return l.contract;
  }
  function hasContract(s,day=s.world.day){
    const c=contract(s);
    return Boolean(c?.active&&day>=c.start&&day<c.end&&!s.freeAgent&&!s.life.retired);
  }
  function payCommission(s,amount,key,day){
    const employee=advisor(s),n=employee?Math.round(amount*employee.fee/100):0;
    if(n>0)append(s,costs.commission,employee.name,-n,"commission:"+key,day);
  }
  function netWorthAtEnd(s,day){
    const date=new Date(day*86400000);
    if(date.getUTCDate()!==1)return;
    const prevMonth=monthOf(day-1),previous=s.life.finance.months[prevMonth]??={incoming:0,outgoing:0,last:s.money,net:null};
    previous.net=net(s);
  }
  function advance(s,from,to,emit){
    const l=s.life,c=contract(s);
    for(let day=from+1;day<=to;day++){
      netWorthAtEnd(s,day);
      if(c?.active&&c.terms.raise>0&&day===c.nextRaise&&day<c.end){
        c.terms.weekly=Math.round(c.terms.weekly*(1+c.terms.raise/100));
        c.nextRaise+=365;
        s.salary=monthly(c.terms.weekly);
        emit("club","Vertragliche Gehaltssteigerung","Dein Wochengehalt steigt wie vereinbart auf "+c.terms.weekly+" €.",day,"raise-"+c.id+"-"+day);
      }
      if(c?.active&&day===c.nextPay){
        if(day<=c.end&&!s.freeAgent&&!l.retired){
          const key="salary-"+c.id+"-"+day;
          if(append(s,"Gehalt","Wochengehalt",c.terms.weekly,key,day))payCommission(s,c.terms.weekly,key,day);
        }
        c.nextPay+=7;
      }
      if(c?.active&&day>=c.end)c.active=false;
      const date=new Date(day*86400000);
      if(date.getUTCDate()===1&&!l.retired){
        const m=monthOf(day);
        append(s,costs.living,"Monatliche Lebenshaltung",-Math.max(16,Math.min(560,Math.round(s.salary*.12))),"living-"+m,day);
        if(l.insurance)append(s,costs.insurance,"Spielerzusatzversicherung",-29,"insurance-"+m,day);
        for(const [id,item] of Object.entries(l.properties)){
          const good=index(D.goods,id);
          if(good?.upkeep&&item.since<day)append(s,costs.upkeep,good.name,-good.upkeep,"property-"+id+"-"+m,day);
        }
        for(const [id,level] of Object.entries(l.facilities)){
          const facility=index(D.facilities,id);
          if(facility)append(s,costs.upkeep,facility.name,-facility.upkeep*level,"facility-"+id+"-"+m,day);
        }
      }
      for(const deal of l.sponsors){
        if(deal.status!=="active")continue;
        const sponsor=index(D.sponsors,deal.id);
        if(!sponsor){deal.status="expired";continue;}
        if(day>=deal.nextPay&&day<=deal.end){
          const shortage=Math.max(0,sponsor.posts-deal.posts), weak=deal.games<1&&sponsor.fame>=28;
          const bad=l.discipline<35;
          deal.strikes=(shortage||weak||bad)?deal.strikes+1:Math.max(0,deal.strikes-1);
          if(deal.strikes>=3){
            deal.status="cancelled";
            emit("sponsor","Sponsor beendet die Zusammenarbeit",sponsor.name+" kündigt den Vertrag nach wiederholt verfehlten Verpflichtungen.",day,"sponsor-cancel-"+deal.key);
          }else{
            const value=Math.round(deal.monthly*((shortage||bad)?.7:1)),key="sponsor-"+deal.key+"-"+day;
            if(append(s,"Sponsor",sponsor.name,value,key,day))payCommission(s,value,key,day);
          }
          if(shortage)emit("sponsor","Offene Sponsorenzusagen",sponsor.name+" meldet "+shortage+" fehlende Werbeaktivitäten. Verwarnungen "+deal.strikes+"/3.",day,"sponsor-warning-"+deal.key+"-"+day,sponsor.name);
          deal.posts=0;deal.games=0;deal.nextPay=addMonths(deal.nextPay,1);
        }
        if(day>=deal.end&&deal.status==="active"){
          deal.status=deal.strikes<2&&l.fame>=sponsor.fame?"renewal":"expired";
          emit("sponsor",deal.status==="renewal"?"Verlängerung angeboten":"Sponsoring ausgelaufen",sponsor.name+(deal.status==="renewal"?" möchte die Zusammenarbeit fortsetzen.":" hat den vereinbarten Zeitraum abgeschlossen."),day,"sponsor-end-"+deal.key);
        }
      }
    }
  }
  function addMonths(day,count){
    const d=new Date(day*86400000),y=d.getUTCFullYear(),m=d.getUTCMonth()+count;
    const max=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    return Math.floor(Date.UTC(y,m,Math.min(max,d.getUTCDate()))/86400000);
  }
  function clubBudget(s,club){
    const rating=E.rating(s.world,club),spec=E.specs[E.leagueFor(s.world,club)?.key],league=spec?.base||45;
    return Math.round(32+Math.pow(Math.max(0,rating-30),2.52)*(.03+league/1400)*(spec?.tier===1?1:.44));
  }
  function offer(s,o,overall,age){
    if(!o)return null;
    const day=s.world.day;
    if(o.terms)return o;
    const club=o.id,budget=clubBudget(s,club),profile=s.life,agent=advisor(s);
    const r=E.rng(E.hash("terms:"+club+":"+day+":"+s.name+":"+o.type));
    const quality=E.rating(s.world,club);
    const league=E.specs[E.leagueFor(s.world,club)?.key];
    const transferValue=Math.max(100,Math.pow(overall/100,5)*42100000);
    const perf=clamp(s.form,0,100),valueFactor=Math.min(.11,Math.log10(transferValue)/85);
    const domestic=E.teams[club]?.country===E.teams[s.club]?.country;
    const reach=domestic?agent?.domestic:agent?.international;
    const ability=clamp((overall-41)/58,0,.94);
    const share=age<18 ? .018+ability*.12 : .035+ability*.38+profile.fame*.0031+profile.reputation*.0012+valueFactor+perf*.00085;
    const suggested=weekly(o.salary);
    const amount=Math.max(weekly(o.salary),Math.round(Math.min(budget,budget*share*(.9+r()*.16)*(1+(agent?.contracts||0)/900+(reach||0)/1100))));
    const money=Math.max(suggested,age<18?Math.min(amount,42+Math.round(ability*155)):amount);
    const role=overall>quality+4?4:overall>=quality-7?3:age<18?0:overall>=quality-17?2:1;
    const years=o.type==="loan"?1:clamp(o.years||2,1,5);
    o.terms={
      weekly:money,years,signing:o.type==="loan"?0:Math.round(money*(1+r()*2)),goal:Math.round(money*.13),
      assist:Math.round(money*.07),appearance:Math.round(money*.10),league:Math.round(money*1.65),title:Math.round(money*.82),
      release:o.type==="loan"?0:Math.round(Math.max(money*95,transferValue*(.32+r()*.25))),role,
      raise:age<18?3:3+Math.floor(r()*6),option:o.type==="loan"?0:(quality>=66||league?.tier===1?1:0),
    };
    o.original={...o.terms};
    o.salary=monthly(money);
    o.negotiations=0;
    o.key="contract-"+club+"-"+day+"-"+o.type+"-"+E.hash(s.name);
    o.expires=o.expires??day+24;
    return o;
  }
  function negotiate(s,o,change,overall,age){
    const day=s.world.day;
    if(!o?.terms||day>o.expires)return {end:true,message:"Das Angebot ist abgelaufen."};
    const budget=clubBudget(s,o.id),quality=E.rating(s.world,o.id),agent=advisor(s);
    const round=(o.negotiations||0)+1;
    const r=E.rng(E.hash(o.key+":"+round));
    const t={...o.terms};
    for(const [key] of statusFields){
      if(!(key in change)||!Number.isFinite(change[key]))continue;
      const cap={years:5,role:8,raise:20,option:2,release:500000000}[key]??Math.max(1,20*budget);
      t[key]=clamp(Math.round(change[key]),key==="weekly"||key==="years"?1:0,cap);
    }
    const original=o.original||o.terms;
    const wageCost=t.weekly/original.weekly;
    const incentive=(t.signing+t.goal*14+t.assist*8+t.appearance*30+t.league+t.title*2)/(original.weekly*52);
    const norm=(t.signing-original.signing)/Math.max(original.weekly*9,1);
    const leverage=(overall-quality+18)*.012+s.life.reputation*.002+s.form*.002+(agent?.negotiation||0)*.002;
    const draftPressure=Math.max(0,t.role-original.role)*.09+Math.max(0,t.years-original.years)*.05+Math.max(0,t.raise-original.raise)*.025+Math.max(0,t.option-original.option)*.07+(t.release>0&&t.release<original.release*.6?.16:0);
    const pressure=wageCost+Math.max(0,incentive-.18)*.85+norm*.11+draftPressure;
    const willingness=1.07+leverage+(r()-.5)*.23-(round-1)*.063+(age>=19&&age<=31?.06:0);
    o.negotiations=round;
    if(round>=5||(pressure>willingness+.60&&r()<.72)||t.weekly>budget*2.15){
      return {end:true,message:"Der Verein beendet die Verhandlungen und zieht sein Angebot zurück."};
    }
    if(t.weekly<=budget&&pressure<=willingness){
      o.terms=t;o.salary=monthly(t.weekly);o.reply="Der Verein akzeptiert dein Gegenangebot.";
      return {message:o.reply};
    }
    const changed=[];
    for(const [key,label] of statusFields){
      if(t[key]===o.terms[key])continue;
      if(["weekly","goal","assist","appearance","signing","league","title"].includes(key)&&t[key]>o.terms[key]&&pressure<willingness+.35){
        const caps=key==="weekly"?budget:Math.round(o.terms.weekly*8);
        const closer=Math.max(o.terms[key],Math.min(caps,Math.round(o.terms[key]+(t[key]-o.terms[key])*.37)));
        if(closer!==o.terms[key]){o.terms[key]=closer;continue;}
      }
      changed.push(label);
    }
    if(!changed.length&&wageCost<=1.03&&r()<.52)o.terms.weekly=Math.max(o.terms.weekly,Math.min(budget,Math.round(o.terms.weekly*1.04)));
    o.salary=monthly(o.terms.weekly);
    o.reply=changed.length?"Der Verein legt ein Gegenangebot vor. Abgelehnt wurden "+changed.join(", ")+".":"Der Verein verbessert sein Angebot.";
    return {message:o.reply};
  }
  function sign(s,o,oldClub,emit){
    const l=s.life,day=s.world.day,previous=contract(s),terms={...o.terms};
    const end=o.type==="loan"?Math.max(day+7,Math.min(s.loan?.until||day+182,previous?.end||day+365)):day+terms.years*365;
    if(o.type==="loan"&&s.loan)s.loan.parentContract=previous;
    l.contract={id:o.key,club:s.club,start:day,end,active:true,nextPay:day+7,nextRaise:day+365,terms};
    s.contractEnd=end;s.salary=monthly(terms.weekly);
    if(terms.signing>0){
      const key="signing-"+o.key;
      if(append(s,"Handgeld","Vertragsunterschrift",terms.signing,key))payCommission(s,terms.signing,key,day);
    }
    emit("club",o.type==="renew"?"Vertragsverlängerung":"Vertrag unterschrieben",s.name+" unterschreibt bei "+E.teams[s.club].name+" für "+terms.weekly+" € pro Woche.",day,"signed-"+o.key);
    if(oldClub!==s.club)l.clubSince=day;
  }
  function endLoan(s,loan){
    const day=s.world.day;
    const prev=loan.parentContract;
    if(!prev){
      delete s.life.contract;
      s.contractEnd=Math.max(s.contractEnd,day+91);
      contract(s);return;
    }
    prev.nextPay=day+7;
    s.life.contract=prev;
    s.contractEnd=prev.end;s.salary=monthly(prev.terms.weekly);
  }
  function matchBonus(s,m,key){
    const c=contract(s), f=m.fixture,minutes=m.minutes??0,day=f?.day??s.world.day;
    if(!c||!hasContract(s,day)||!minutes||f?.type==="nation"||m.kind==="youth")return;
    const value=c.terms.appearance+c.terms.goal*(m.goals||0)+c.terms.assist*(m.assists||0);
    if(append(s,"Leistungsprämie","Einsatz, Tore und Vorlagen",value,"match-pay-"+key,day))payCommission(s,value,key,day);
  }
  function titleBonus(s,key,league){
    const c=contract(s),day=s.world.day;
    if(hasContract(s,day)){
      const value=league?c.terms.league:c.terms.title,id="title-pay-"+key;
      if(append(s,"Titelprämie","Vereinstrophäe",value,id,day))payCommission(s,value,id,day);
    }
  }
  function eligibleSponsors(s,overall){
    const l=s.life, agent=advisor(s);
    return D.sponsors.filter(x=>{
      if(l.sponsors.some(d=>d.id===x.id&&["active","renewal"].includes(d.status)))return false;
      if(x.group==="Luxus"&&(l.fame<x.fame||overall<76))return false;
      return l.fame>=x.fame-(agent?Math.floor(agent.sponsor/19):0)&&l.reputation>=x.reputation&&(s.matches||0)>=x.games;
    });
  }
  function sponsorBlock(s,sp,overall,renewal){
    const active=s.life.sponsors.filter(d=>d.status==="active");
    if(s.life.retired)return "Deine aktive Karriere ist beendet.";
    if(active.length>=4)return "Deine vier Sponsorenplätze sind belegt.";
    if(active.some(d=>{const x=index(D.sponsors,d.id);return x&&x.group===sp.group&&(x.exclusive||sp.exclusive);}))return "In dieser Kategorie gilt eine Exklusivvereinbarung.";
    if(!renewal&&!eligibleSponsors(s,overall).some(x=>x.id===sp.id))return "Die sportlichen Voraussetzungen fehlen.";
    return "";
  }
  function signSponsor(s,id,overall,emit,renewal=false){
    const l=s.life,sp=index(D.sponsors,id),day=s.world.day;
    if(!sp)return {error:"Sponsor nicht gefunden."};
    const previous=l.sponsors.find(x=>x.id===id&&x.status==="renewal");
    if(renewal&&!previous)return {error:"Die Verlängerung ist nicht verfügbar."};
    const error=sponsorBlock(s,sp,overall,renewal);
    if(error)return {error};
    const pay=Math.round(sp.month*(1+(advisor(s)?.sponsor||0)/390+(renewal?.13:0)));
    const key="sponsor-contract-"+id+"-"+day;
    if(previous)previous.status="renewed";
    l.sponsors.push({id,key,start:day,end:addMonths(day,sp.months),nextPay:addMonths(day,1),monthly:pay,games:0,posts:0,strikes:0,status:"active",totalPosts:0,postedDay:null});
    if(l.sponsors.length>120)l.sponsors=l.sponsors.filter(x=>["active","renewal"].includes(x.status)).concat(l.sponsors.filter(x=>!["active","renewal"].includes(x.status)).slice(-90));
    const signing=Math.round(sp.signing*(renewal?1.13:1));
    if(append(s,"Sponsor","Vertragszahlung von "+sp.name,signing,key))payCommission(s,signing,key,day);
    emit("sponsor",renewal?"Sponsoring verlängert":"Neuer Sponsorenvertrag",sp.name+" und "+s.name+" vereinbaren "+sp.months+" Monate Zusammenarbeit.",day,key);
    return {ok:true};
  }
  function sponsorAppearance(s,minutes,goals,key){
    if(minutes<1)return;
    for(const deal of s.life.sponsors.filter(x=>x.status==="active")){
      const sp=index(D.sponsors,deal.id);if(!sp)continue;
      deal.games++;
      if(goals>0){
        const pk="sponsor-goals-"+deal.key+key,value=sp.goal*goals;
        if(append(s,"Sponsor","Torprämie von "+sp.name,value,pk))payCommission(s,value,pk,s.world.day);
      }
    }
  }
  function sponsorTitle(s,key){
    for(const deal of s.life.sponsors.filter(x=>x.status==="active")){
      const sp=index(D.sponsors,deal.id);if(!sp)continue;
      const value=sp.title||0,pk="sponsor-title-"+deal.key+key;
      if(append(s,"Sponsor","Titelprämie von "+sp.name,value,pk))payCommission(s,value,pk,s.world.day);
    }
  }
  function publishAd(s,id,emit,creative="support"){
    const deal=s.life.sponsors.find(x=>x.id===id&&x.status==="active"),day=s.world.day,sp=index(D.sponsors,id);
    if(!deal||!sp||day>=deal.nextPay||day>deal.end)return "Diese Sponsorenzusage ist abgelaufen.";
    if(deal.postedDay===day)return "Heute hast du bereits einen Beitrag für diesen Sponsor veröffentlicht.";
    if(deal.posts>=Math.max(1,sp.posts))return "Alle Beiträge für diesen Abrechnungsmonat sind erledigt.";
    const value=Math.round(sp.month*.08),key="ad-"+deal.key+"-"+day;
    if(value>0&&!append(s,"Werbung","Beitrag für "+sp.name,value,key))return "Dieser Beitrag wurde bereits abgerechnet.";
    deal.postedDay=day;deal.posts++;deal.totalPosts++;
    if(value>0)payCommission(s,value,key,day);
    const posts={training:" zeigt eine Trainingseinheit mit ",stadium:" blickt gemeinsam mit seinem Partner auf den nächsten Spieltag. Partner ist ",product:" stellt die aktuelle Kampagne vor. Partner ist "};
    const body=posts[creative]?s.name+posts[creative]+sp.name+".":s.name+" teilt einen Beitrag zur laufenden Zusammenarbeit.";
    emit("sponsor","Partnerschaft mit "+sp.name,body,day,key);
    return "Werbebeitrag veröffentlicht.";
  }

  return {append,purchase,assetValue,net,contract,hasContract,advance,offer,negotiate,sign,endLoan,matchBonus,titleBonus,
    eligibleSponsors,sponsorBlock,signSponsor,sponsorAppearance,sponsorTitle,publishAd,clubBudget,weekly,monthly,statusFields,addMonths};
};

/* Trainer terms extend the existing three-session staff packages. */
"use strict";
globalThis.StartelfStaffTerms=function StartelfStaffTerms(F,tiers,sessions){
  const duration=21;
  const day=s=>s.world.day;
  const plan=t=>tiers[t.tier].trainer;
  const valid=t=>Number.isInteger(t?.tier)&&tiers[t.tier]&&Number.isInteger(t.skill)&&t.skill>=0&&t.skill<=6;
  function stamp(s,t,uid){
    return {...t,uid:t.uid||uid,start:Number.isInteger(t.start)?t.start:day(s),duration:Number.isInteger(t.duration)?t.duration:duration,
      ends:Number.isInteger(t.ends)?t.ends:day(s)+duration,boost:t.boost??plan(t).boost,sessions:t.sessions??sessions};
  }
  function restore(s){
    const p=s.staff;
    if(valid(p.trainer))p.trainer=stamp(s,p.trainer,"legacy:"+p.trainer.tier+":"+p.trainer.skill+":"+day(s));
    if(p.physio&&!p.physio.uid)p.physio.uid="legacy-physio:"+day(s)+":"+p.physio.tier;
    if(!valid(p.trainerNext))p.trainerNext=null;
    if(!valid(p.trainerLast))p.trainerLast=null;
  }
  function refund(s,t,reason){
    const amount=Math.round(t.paid*t.remaining/t.sessions);
    if(amount>0&&F.append(s,"Erstattung",reason,amount,"trainer-refund:"+t.uid))return amount;
    return 0;
  }
  function update(s){
    const p=s.staff,t=p.trainer,next=p.trainerNext,now=day(s);
    let changed=false;
    if(t&&(t.remaining<=0||t.ends<=now)){
      refund(s,t,"Nicht genutzte Personal-Trainer-Einheiten");
      p.trainerLast={...t,closed:Math.min(now,t.ends)};p.trainer=null;
      changed=true;
    }
    if(!p.trainer&&next&&now>=next.start){
      p.trainer=next;p.trainerNext=null;changed=true;
      if(p.trainer.ends<=now)return update(s)||changed;
    }
    return changed;
  }
  function available(s){
    const p=s.staff,t=p.trainer;
    if(p.trainerNext)return null;
    const source=t&&t.ends-day(s)<=5?t:!t?p.trainerLast:null;
    return source&&!source.waived&&!source.renewed?source:null;
  }
  function block(s,t){
    if(!t||s.life.retired||s.match)return "Dieses Angebot steht aktuell nicht zur Verfügung.";
    if(!F.hasContract(s))return "Du brauchst einen aktiven Spielervertrag.";
    if(s.salary<tiers[t.tier].minSalary)return "Dein Monatsgehalt liegt derzeit unter der Paketanforderung.";
    if(s.money<t.paid)return "Dein Guthaben reicht für die Verlängerung nicht aus.";
    return "";
  }
  function renew(s,id){
    const t=available(s),reason=block(s,t);
    if(reason||t.uid!==id)return {error:reason||"Dieses Angebot ist bereits abgeschlossen."};
    const p=s.staff,start=p.trainer===t?t.ends:day(s),uid="trainer:"+t.tier+":"+t.skill+":"+start+":"+(s.life.serial||0);
    const next={tier:t.tier,skill:t.skill,remaining:t.sessions,paid:t.paid,sessions:t.sessions,
      duration:t.duration,boost:t.boost,start,ends:start+t.duration,uid};
    if(!F.purchase(s,"trainer","Personal Trainer · Verlängerung",t.paid,"staff-renew:"+id))return {error:"Die Verlängerung konnte nicht gebucht werden."};
    t.renewed=true;
    if(start>day(s))p.trainerNext=next;else p.trainer=next;
    return {next};
  }
  function waive(s,id){
    const t=available(s);
    if(!t||t.uid!==id)return false;
    t.waived=true;return true;
  }
  function capped(s,predicate){
    const p=s.staff;
    let amount=0;
    for(const slot of ["trainer","trainerNext"]){
      const t=p[slot];
      if(t&&predicate(t.skill)){amount+=refund(s,t,"Ungenutztes Trainerpaket");p[slot]=null;}
    }
    if(p.trainerLast&&predicate(p.trainerLast.skill))p.trainerLast=null;
    return amount;
  }
  return {duration,stamp,restore,update,available,block,renew,waive,capped};
};

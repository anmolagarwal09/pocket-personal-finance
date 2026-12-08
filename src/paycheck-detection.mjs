const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function validReceivedPay(records){return records===undefined||Array.isArray(records)&&records.length<=600&&new Set(records.map(r=>r?.id)).size===records.length&&records.every(r=>r&&typeof r.id==='string'&&r.id.length>0&&r.id.length<=300&&dateOK(r.date)&&dateOK(r.payday)&&Number.isFinite(r.amount)&&r.amount>0&&r.amount<=1e12&&typeof r.description==='string'&&r.description.length<=200&&typeof r.currency==='string'&&r.currency.length===3&&typeof r.accountId==='string'&&typeof r.itemId==='string'&&typeof r.confirmed==='boolean');}
export const isPaycheckDeposit=t=>!t.pending&&Number.isFinite(t.amount)&&t.amount<0&&!t.transfer&&(/INCOME_WAGES|INCOME_SALARY/.test(t.detail||'')||/\b(PAYROLL|SALARY|PAYCHECK|PAYCHEQUE)\b/i.test(t.description||''));
export const bankDeposit=(t,wallet)=>!t.pending&&t.amount<0&&wallet.banks.some(b=>b.plaidAccountId===t.accountId&&b.plaidItemId===t.itemId);
export const receivedOn=(p,date)=>(p.payReceived||[]).filter(r=>r.payday===date);
export function matchPayday(t,profile,datesFor){const candidates=[];const day=new Date(t.date+'T12:00:00Z');for(const offset of [-1,0,1]){const month=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+offset,1)).toISOString().slice(0,7);candidates.push(...datesFor({...profile,payReceived:[]},month));}return candidates.map(date=>({date,gap:Math.abs(Date.parse(date)-Date.parse(t.date))})).filter(x=>x.gap<=4*86400000).sort((a,b)=>a.gap-b.gap||a.date.localeCompare(b.date))[0]?.date||t.date;}
export function reconcilePaychecks(wallet,rows,{month,since,currency,datesFor,complete=true,confirmId=null}={}){
 const p=wallet.profile,old=p.payReceived||[],ignored=new Set(p.payIgnored||[]),eligible=rows.filter(t=>t.currency===currency&&bankDeposit(t,wallet)),byId=new Map(eligible.map(t=>[t.id,t])),allIds=new Set(rows.map(t=>t.id));
 const kept=old.filter(r=>!(complete&&r.currency===currency&&(month?r.date.startsWith(month):since&&r.date>=since)&&!allIds.has(r.id))).filter(r=>!allIds.has(r.id)||byId.has(r.id));
 const map=new Map(kept.map(r=>[r.id,r]));
 for(const t of eligible){const prior=map.get(t.id);if(ignored.has(t.id)||!(prior?.confirmed||t.id===confirmId||isPaycheckDeposit(t))){map.delete(t.id);continue;}
  map.set(t.id,{id:t.id,date:t.date,payday:prior?.payday||matchPayday(t,p,datesFor),amount:Math.round(-t.amount*100)/100,description:t.description.slice(0,200),currency:t.currency,accountId:t.accountId,itemId:t.itemId,confirmed:prior?.confirmed||t.id===confirmId});
 }
 const next=[...map.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,600);
 if(JSON.stringify(next)===JSON.stringify(old))return false;p.payReceived=next;return true;
}

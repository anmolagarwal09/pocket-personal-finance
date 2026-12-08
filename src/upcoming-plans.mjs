const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function validUpcomingPlans(rows){return rows===undefined||Array.isArray(rows)&&rows.length<=200&&new Set(rows.map(r=>r?.id)).size===rows.length&&rows.every(r=>r&&typeof r.id==='string'&&r.id.length>0&&r.id.length<=100&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=60&&validDate(r.date)&&Number.isFinite(r.amount)&&r.amount>0&&r.amount<=1e9&&Math.abs(r.amount*100-Math.round(r.amount*100))<.00001&&['income','expense','card'].includes(r.type)&&(r.type!=='card'||typeof r.cardId==='string'&&r.cardId.length>0&&r.cardId.length<=100));}
const cents=n=>Math.round(n*100);
export function projectPayoff(wallet,events,today,basis='interest'){
 const dueFor=c=>events.find(e=>e.kind==='card'&&e.id===c.id)?.amount;const payable=c=>basis==='balance'?c.balance:dueFor(c);
 const banks=wallet.banks.filter(b=>Number.isFinite(b.balance)),cards=wallet.cards.filter(c=>Number.isFinite(payable(c))&&payable(c)>0),opening=banks.reduce((s,b)=>s+cents(b.balance),0),future=events.filter(e=>e.date>=today),plans=future.filter(e=>e.kind==='custom'),cardPlans=plans.filter(e=>e.customType==='card'),end=future.map(e=>e.date).sort().at(-1)||today;
 const incoming=future.filter(e=>(e.kind==='pay'&&e.estimated)||(e.kind==='custom'&&e.incoming)),bills=future.filter(e=>e.kind==='bill'),other=plans.filter(e=>e.customType==='expense');
 const ledger=[...incoming.map(e=>({date:e.date,delta:cents(e.amount||0)})),...bills.concat(other).map(e=>({date:e.date,delta:-cents(e.amount||0)}))];
 let cardTotal=0;
 for(const card of cards){const portions=cardPlans.filter(e=>e.cardId===card.id),planned=portions.reduce((s,e)=>s+cents(e.amount),0),balance=cents(payable(card));cardTotal+=Math.max(balance,planned);for(const e of portions)ledger.push({date:e.date,delta:-cents(e.amount)});const remainder=Math.max(0,balance-planned),due=future.find(e=>e.kind==='card'&&e.id===card.id)?.date||end;if(remainder)ledger.push({date:portions.length?end:due,delta:-remainder});}
 // Preserve explicit plans for a card with no known positive balance as additional obligations.
 for(const e of cardPlans.filter(e=>!cards.some(c=>c.id===e.cardId))){cardTotal+=cents(e.amount);ledger.push({date:e.date,delta:-cents(e.amount)});}
 const daily=new Map();for(const e of ledger)daily.set(e.date,(daily.get(e.date)||0)+e.delta);
 let cash=opening,min=opening,shortBy=null;for(const [date,delta]of [...daily].sort(([a],[b])=>a.localeCompare(b))){cash+=delta;if(cash<min){min=cash;shortBy=date;}}
 const income=incoming.reduce((s,e)=>s+cents(e.amount||0),0),billTotal=bills.reduce((s,e)=>s+cents(e.amount||0),0),otherTotal=other.reduce((s,e)=>s+cents(e.amount||0),0);
 return {opening:opening/100,income:income/100,bills:billTotal/100,other:otherTotal/100,cards:cardTotal/100,additionalNeeded:Math.max(0,cardTotal+billTotal+otherTotal-opening-income)/100,timingGap:Math.max(0,-min)/100,shortBy,missingBanks:wallet.banks.length-banks.length,missingCards:wallet.cards.filter(c=>basis==='balance'?!Number.isFinite(c.balance):c.balance!==0&&!Number.isFinite(dueFor(c))).length,noBankBalances:!banks.length,end};
}

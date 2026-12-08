import {validCurrency} from './regions.mjs';
// Keep the original six required rates so old snapshots remain compatible.
export const fxCodes=['USD','INR','GBP','CAD','EUR','AED'];
const dayMs=86400000;
export function validRate(code,rate,date,now=Date.now()){
 if(!validCurrency(code)||!Number.isFinite(rate)||rate<=0||rate>=1e12)return false;
 if(code==='USD')return rate===1;
 return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date&&Date.parse(date)<=now+dayMs&&Date.parse(date)>=now-8*dayMs;
}
export function validFxSnapshot(s,now=Date.now()){
 return !!(s&&s.base==='USD'&&s.rates?.USD===1&&s.asOf&&Number.isFinite(Date.parse(s.fetchedAt))&&fxCodes.every(c=>Object.hasOwn(s.rates,c))&&Object.entries(s.rates).every(([code,rate])=>validRate(code,rate,s.asOf[code],now)));
}
export function convertAmount(value,from,to,snapshot,now=Date.now()){
 if(!Number.isFinite(value)||!validCurrency(from)||!validCurrency(to))return null;
 if(from===to)return value;
 if(!validFxSnapshot(snapshot,now)||!validRate(from,snapshot.rates[from],snapshot.asOf[from],now)||!validRate(to,snapshot.rates[to],snapshot.asOf[to],now))return null;
 const converted=value/snapshot.rates[from]*snapshot.rates[to];return Number.isFinite(converted)?converted:null;
}

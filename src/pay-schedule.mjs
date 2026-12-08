import {validReceivedPay,receivedOn} from './paycheck-detection.mjs';
const dayMs=86400000;
export const payFrequencies={none:'No regular paycheck',weekly:'Weekly',biweekly:'Every 2 weeks',semimonthly:'Twice a month',monthly:'Monthly',custom:'Choose specific dates'};
export const payFrequency=profile=>profile.payFrequency??'biweekly';
export const validPayDate=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function validPaySchedule(p){
 if(!p||!validReceivedPay(p.payReceived)||(p.payIgnored!==undefined&&(!Array.isArray(p.payIgnored)||p.payIgnored.length>1000||!p.payIgnored.every(id=>typeof id==='string'&&id.length<=300))))return false;
 if(!Object.hasOwn(payFrequencies,payFrequency(p)))return false;
 const f=payFrequency(p),days=p.payMonthDays;
 if(p.payAmounts!==undefined&&(!p.payAmounts||typeof p.payAmounts!=='object'||Array.isArray(p.payAmounts)||Object.keys(p.payAmounts).length>600||!Object.entries(p.payAmounts).every(([date,amount])=>validPayDate(date)&&Number.isFinite(amount)&&amount>=0&&amount<=1e12&&Math.abs(amount*100-Math.round(amount*100))<.00001)))return false;
 if(p.payFrequency!==undefined&&(!Number.isFinite(p.payAmount)||p.payAmount<0||p.payAmount>1e12))return false;
 if(['weekly','biweekly'].includes(f)&&!validPayDate(p.payAnchor))return false;
 if(['monthly','semimonthly'].includes(f)&&(!Array.isArray(days)||days.length!==(f==='monthly'?1:2)||!days.every(d=>Number.isInteger(d)&&d>=1&&d<=31)||(f==='semimonthly'&&(days[0]>=days[1]||days[0]>27))))return false;
 if(f==='custom'&&(!Array.isArray(p.payCustomDates)||p.payCustomDates.length>120||!p.payCustomDates.every(validPayDate)||new Set(p.payCustomDates).size!==p.payCustomDates.length))return false;
 return true;
}
const key=d=>d.toISOString().slice(0,10);
const monthDate=(month,day)=>{const [y,m]=month.split('-').map(Number);return `${month}-${String(Math.min(day,new Date(Date.UTC(y,m,0)).getUTCDate())).padStart(2,'0')}`;};
function scheduledDates(profile,month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!validPaySchedule(profile))return [];
 const frequency=payFrequency(profile);
 if(frequency==='none')return [];
 if(frequency==='custom')return [...profile.payCustomDates].filter(d=>d.slice(0,7)===month).sort();
 if(['monthly','semimonthly'].includes(frequency))return profile.payMonthDays.map(d=>monthDate(month,d));
 const start=Date.parse(month+'-01T00:00:00Z'),anchor=Date.parse(profile.payAnchor+'T00:00:00Z'),interval=(frequency==='weekly'?7:14)*dayMs,out=[];
 let day=anchor+Math.ceil((start-anchor)/interval)*interval;
 for(let n=0;n<5;n++,day+=interval){const date=key(new Date(day));if(date.slice(0,7)!==month)break;out.push(date);}
 return out;
}
export function nextPay(profile,today){
 if(!validPayDate(today)||!validPaySchedule(profile))return null;
 if(payFrequency(profile)==='custom')return [...profile.payCustomDates].filter(d=>d>=today&&!receivedOn(profile,d).length).sort()[0]||null;
 const date=new Date(today+'T00:00:00Z');for(let n=0;n<2;n++){const month=key(new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+n,1))).slice(0,7),next=payDates(profile,month).find(d=>d>=today&&!receivedOn(profile,d).length);if(next)return next;}return null;
}
export function paySummary(profile,money){const f=payFrequency(profile);return f==='none'?'Set up your paychecks':`${Object.keys(profile.payAmounts||{}).length?'Variable pay · default '+money(profile.payAmount||0):money(profile.payAmount||0)} ${({weekly:'every week',biweekly:'every 2 weeks',semimonthly:'twice a month',monthly:'each month',custom:'per selected payday'})[f]||''}`;}

export const payAmountFor=(profile,date)=>receivedOn(profile,date).length?receivedOn(profile,date).reduce((sum,r)=>sum+Math.round(r.amount*100),0)/100:Object.hasOwn(profile.payAmounts||{},date)?profile.payAmounts[date]:(profile.payAmount??0);
export const payTotal=(profile,month)=>payDates(profile,month).reduce((sum,date)=>sum+Math.round(payAmountFor(profile,date)*100),0)/100;

export function payDates(profile,month){if(!validPaySchedule(profile))return [];return [...new Set([...scheduledDates(profile,month),...(profile.payReceived||[]).filter(r=>r.payday.startsWith(month)).map(r=>r.payday)])].sort();}

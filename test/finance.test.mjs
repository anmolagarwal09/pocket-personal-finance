import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validUpcomingPlans,projectPayoff} from '../src/upcoming-plans.mjs';
import {payDates} from '../src/pay-schedule.mjs';
import {convertAmount,validFxSnapshot} from '../src/fx-model.mjs';
test('plans reject invalid dates, fractions of a cent, and duplicate identifiers',()=>{
 const p={id:'demo',name:'Example payment',type:'expense',date:'2026-12-10',amount:125.50};assert(validUpcomingPlans([p]));
 for(const bad of [{date:'2026-02-30'},{amount:1.001},{amount:-1}])assert(!validUpcomingPlans([{...p,...bad}]));assert(!validUpcomingPlans([p,p]));
});
test('forecast catches a cash shortfall before later income arrives',()=>{
 const w={banks:[{balance:100}],cards:[{id:'demo',balance:300}]};
 const events=[{kind:'card',id:'demo',date:'2026-12-05',amount:300},{kind:'pay',date:'2026-12-10',amount:500,estimated:true}];
 const r=projectPayoff(w,events,'2026-12-01','balance');assert.equal(r.timingGap,200);assert.equal(r.additionalNeeded,0);assert.equal(r.shortBy,'2026-12-05');
});
test('monthly schedules handle leap years and month end',()=>{
 assert.deepEqual(payDates({payFrequency:'monthly',payAmount:1000,payMonthDays:[31]},'2028-02'),['2028-02-29']);
 assert.deepEqual(payDates({payFrequency:'semimonthly',payAmount:1000,payMonthDays:[15,31]},'2027-02'),['2027-02-15','2027-02-28']);
});
test('FX leaves native inputs unchanged and rejects stale rates',()=>{
 const now=Date.parse('2026-12-01T12:00:00Z'),rates={USD:1,INR:90,GBP:.8,CAD:1.4,EUR:.9,AED:3.6725};
 const s={base:'USD',rates,asOf:Object.fromEntries(Object.keys(rates).map(c=>[c,'2026-12-01'])),fetchedAt:'2026-12-01T12:00:00Z'},copy=structuredClone(s);
 assert(validFxSnapshot(s,now));assert.equal(convertAmount(100,'USD','INR',s,now),9000);assert.deepEqual(s,copy);assert.equal(convertAmount(100,'USD','INR',s,now+10*86400000),null);
});

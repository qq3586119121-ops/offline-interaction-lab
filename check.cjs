'use strict';
const B=require('./bakery.js'),assert=require('node:assert/strict');
let n=0;
function check(label,actual,expected){
  assert.deepEqual(actual,expected,label);
  console.log('ok '+(++n)+'  '+label);
}
const uniform={mode:'uniform'},opt=B.solve(uniform),s=B.replay(opt.plan,uniform),days=s.rows;
check('day 1 affordability',B.cap(B.START_CASH),5);
check('optimal terminal cash and deterministic plan',[opt.value,opt.plan],[182,[5,7,12,12,7]]);
check('nonterminal states in uniform mode',opt.states,176);
check('greedy cash and plan',B.greedy(uniform),{value:178,plan:[5,6,12,12,7]});
check('no storage',B.solve({...uniform,carryMax:0}).value,178);
check('feasible production sequences',opt.paths,130417);
days.forEach((r,i)=>check('day '+(i+1)+' closing cash',r.cash,[30,52,106,154,182][i]));
check('sales',days.map(s=>s.sold),[5,6,13,12,7]);
check('day two prep',[days[1].q,days[1].carry],[7,1]);
check('day three FIFO',[days[2].oldSold,days[2].freshSold],[1,12]);
check('zero discard',days.map(s=>s.waste),[0,0,0,0,0]);
check('final inventory',[s.stock,s.value],[0,182]);
check('five idle days',B.replay([0,0,0,0,0]).value,10);
console.log(n+' checks passed | uniform baseline');
const a=B.solve(),p=B.replay(a.plan);
check('half-price plan and state count',[a.value,a.plan,a.states,a.paths,a.bestCount],[179,opt.plan,293,130417,1]);
check('daily cash after 50% discount',p.rows.map(r=>r.cash),[30,52,103,151,179]);
check('revenue from twelve fresh and one old',p.rows[2].revenue,75);
check('20 tied optima under uniform prices',opt.bestCount,20);
check('cash overrun is blocked',(()=>{assert.throws(()=>B.replay([6]),RangeError);return true})(),true);
for(const v of [-1,.5,13,NaN,'2']){
  assert.throws(()=>B.step(60,0,v,6),RangeError);n++;
}
check('last day clears stock',B.step(24,4,12,7,{last:true}).waste,9);
check('expired stock cannot be carried again',B.step(10,4,1,2).expired,2);
check('capacity overflow',B.step(30,0,12,6).waste,2);
check('remaining choices restore after undo',B.solve({},[5,7]).value,179);
check('day two missed opportunity cannot be recovered',B.solve({},[5,6]).value,178);
console.log(n+' checks passed | total with boundaries');

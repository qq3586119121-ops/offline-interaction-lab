'use strict';
// A day is a pure transition. Money is in whole yuan and bread in whole pieces.
(function(root){
const INPUT=Object.freeze({
  startCash:10,price:6,cost:2,carryPrice:3,capacity:12,coldStorage:4,shelfLife:1,horizon:5
});
const DEMAND=Object.freeze([8,6,13,12,7]);
const DAYS=Object.freeze(['试营业','赶集前夜','街区节庆','周末早市','收官日']);
const {startCash:START_CASH,price:PRICE,cost:COST,carryPrice:CARRY_PRICE,capacity:CAP,coldStorage:CARRY_MAX}=INPUT;
const integer=(v,upper=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=upper;
const cap=c=>Math.min(CAP,Math.floor(c/COST));
function options({mode='half',carryMax=CARRY_MAX,demand=DEMAND}={}){
  if(!['half','uniform'].includes(mode)||!integer(carryMax,CARRY_MAX)||!Array.isArray(demand)||
    !demand.length||demand.length>5||!demand.every(n=>integer(n,500)))throw RangeError('参数不在题设范围内');
  return {mode,carryMax,demand,oldPrice:mode==='half'?CARRY_PRICE:PRICE};
}
function advance(cash,stock,q,target,rules,last){
  if(!integer(cash)||!integer(stock,rules.carryMax)||!integer(q,cap(cash))||!integer(target))throw RangeError('现金、产能、需求或库存越界');
  const oldSold=Math.min(stock,target);
  const freshSold=Math.min(q,target-oldSold);
  const sold=oldSold+freshSold;
  const cost=COST*q,revenue=oldSold*rules.oldPrice+freshSold*PRICE;
  const carry=last?0:Math.min(q-freshSold,rules.carryMax);
  const expired=stock-oldSold,discard=q-freshSold-carry;
  return {start:cash,stock,q,target,sold,oldSold,freshSold,cost,revenue,
    cash:cash-cost+revenue,carry,expired,discard,waste:expired+discard,missed:target-sold};
}
function step(cash,stock,q,target,opt={}){
  return advance(cash,stock,q,target,options(opt),Boolean(opt.last));
}
function replay(plan,opt={}){
  const rules=options(opt),rows=[];
  if(!Array.isArray(plan)||plan.length>rules.demand.length)throw RangeError('超出排产天数');
  let cash=START_CASH,stock=0;
  for(let d=0;d<plan.length;d++){
    const row=advance(cash,stock,plan[d],rules.demand[d],rules,d===rules.demand.length-1);
    rows.push(row);cash=row.cash;stock=row.carry;
  }
  return {rows,value:cash,stock};
}
// Value function with an optimal suffix and a count of ALL feasible paths.
// The empty suffix has one completion. Ties favor the smaller first differing choice.
function solve(opt={},prefix=[]){
  const rules=options(opt),memo=new Map();
  const start=replay(prefix,rules);
  function dp(day,cash,stock){
    if(day===rules.demand.length)return {value:cash,plan:[],paths:1,bestCount:1};
    const key=day+'|'+cash+'|'+stock;
    if(memo.has(key))return memo.get(key);
    let result={value:-1,plan:[],paths:0,bestCount:0};
    for(let q=0;q<=cap(cash);q++){
      const s=advance(cash,stock,q,rules.demand[day],rules,day===rules.demand.length-1);
      const next=dp(day+1,s.cash,s.carry);
      result.paths+=next.paths;
      if(next.value>result.value){
        result.value=next.value;result.plan=[q,...next.plan];result.bestCount=next.bestCount;
      }else if(next.value===result.value)result.bestCount+=next.bestCount;
    }
    memo.set(key,result);return result;
  }
  const best=dp(prefix.length,start.value,start.stock);
  return {...best,plan:[...prefix,...best.plan],states:memo.size};
}
function greedy(opt={}){
  const rules=options(opt),plan=[];
  let cash=START_CASH,stock=0;
  for(let d=0;d<rules.demand.length;d++){
    const target=rules.demand[d];
    const q=Math.min(cap(cash),Math.max(0,target-stock));
    plan.push(q);
    const s=advance(cash,stock,q,target,rules,d===rules.demand.length-1);
    cash=s.cash;stock=s.carry;
  }
  return {value:cash,plan};
}
const api=Object.freeze({INPUT,DEMAND,DAYS,START_CASH,CARRY_PRICE,PRICE,COST,CAP,CARRY_MAX,cap,step,solve,greedy,replay,countPlans:opt=>solve(opt).paths});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Bakery=api;
})(this);

'use strict';
// Independent forward enumeration from the two CSV files. No engine decisions inside the search.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const csv=file=>fs.readFileSync(path.join(__dirname,file),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n').map(line=>line.split(','));
const [dh,...ds]=csv('demand.csv'),[ph,...ps]=csv('params.csv');
assert.deepEqual(dh,['day','demand','label']);assert.deepEqual(ph,['key','value','unit']);
assert.deepEqual(ds,[['1','8','试营业'],['2','6','赶集前夜'],['3','13','街区节庆'],['4','12','周末早市'],['5','7','收官日']],'demand.csv differs from agreed baseline');
const units=['CNY','CNY/item','CNY/item','CNY/item','item/day','item','night','day'];
assert.deepEqual(ps.map(r=>r[2]),units);
assert(ps.every(r=>r.length===3&&/^[1-9]\d*$/.test(r[1])));
const p=Object.fromEntries(ps.map(([k,v])=>[k,Number(v)]));
const orders=ds.map(r=>Number(r[1]));
assert.deepEqual(p,{startCash:10,price:6,cost:2,carryPrice:3,capacity:12,coldStorage:4,shelfLife:1,horizon:5});
const engine=require('./bakery.js');
assert.deepEqual(p,engine.INPUT);assert.deepEqual(orders,engine.DEMAND);assert.deepEqual(ds.map(r=>r[2]),engine.DAYS);
function enumerate(oldPrice,storage){
  const states=new Set(),moves=[];
  let feasible=0,value=-1,bestCount=0,plan=null,transitions=0;
  function search(day,money,left){
    if(day===orders.length){
      feasible++;
      if(money>value){value=money;plan=moves.slice();bestCount=1}
      else if(money===value)bestCount++;
      return;
    }
    states.add([day,money,left].join('/'));
    for(let bake=0;bake<=p.capacity;bake++){
      const spend=bake*p.cost;
      if(spend>money)break;
      let buyer=orders[day],old=left,fresh=bake,cash=money-spend;
      while(buyer>0&&(old||fresh)){
        if(old>0){cash+=oldPrice;old--}
        else{cash+=p.price;fresh--}
        buyer--;
      }
      const kept=day+1===orders.length?0:Math.min(storage,fresh);
      transitions++;
      moves.push(bake);
      search(day+1,cash,kept);
      moves.pop();
    }
  }
  search(0,p.startCash,0);
  return {feasible,value,bestCount,plan,states:states.size,transitions};
}
for(const mode of ['half','uniform']){
  for(const carryMax of [p.coldStorage,0]){
    const result=enumerate(mode==='half'?p.carryPrice:p.price,carryMax);
    const expected=engine.solve({mode,carryMax});
    assert.deepEqual([result.feasible,result.value,result.bestCount,result.plan,result.states],
      [expected.paths,expected.value,expected.bestCount,expected.plan,expected.states]);
    assert.equal(result.value,!carryMax?178:mode==='half'?179:182);
    console.log(mode+' storage='+carryMax+' '+JSON.stringify(result));
  }
}
// Independent per-item FIFO oracle for every local state touched by the UI or a reduced cold store.
let local=0;
for(const mode of ['half','uniform'])for(const carryMax of [0,1,2,3,4])
for(const last of [true,false])for(let stock=0;stock<=carryMax;stock++)
for(let q=0;q<=12;q++)for(let need=0;need<=16;need++){
 const pieces=Array(stock).fill('old').concat(Array(q).fill('fresh'));
 const sold=pieces.splice(0,need);
 const receipts=sold.reduce((v,t)=>v+(mode==='uniform'||t==='fresh'?p.price:p.carryPrice),0);
 const next=last?0:Math.min(pieces.filter(t=>t==='fresh').length,carryMax);
 const e=engine.step(30,stock,q,need,{mode,carryMax,last});
 assert.deepEqual([e.cash,e.sold,e.oldSold,e.carry,e.waste,e.missed],[30-q*p.cost+receipts,sold.length,sold.filter(t=>t==='old').length,next,pieces.length-next,need-sold.length]);
 local++;
}
console.log('PASS independent CSV reconstruction and '+local+' local FIFO checks');

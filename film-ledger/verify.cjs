const A=require('node:assert/strict'),L=require('./ledger.js'),full=L.report()
A.equal(full.rows.length,8)
A.deepEqual(full.valid.map(r=>r.id),['S01','S02','S03','S04','S05','S08'])
A.deepEqual([full.net,full.mean,full.duration],[1305000,800000,90])
const [a,b,c,d,e,f,h]=full.rows
A.equal(a.turns,2.5);A.equal(a.days,36);A.equal(b.turns,0.1);A.equal(d.turns,0);A.equal(d.days,null)
A.equal(f.issue,'缺快照');A.equal(f.mean,null);A.equal(h.issue,'零库存')
const ab=L.report(0,'全部','全部',L.catalog.slice(0,2))
A.equal(ab.turns,1);A.equal(ab.days,90);A.equal((a.turns+b.turns)/2,1.3)
const fx=x=>[{...L.catalog[0],records:[x]}]
A.equal(L.report(1,'全部','全部',fx([3,1,2,0])).rows[0].issue,'净退货')
for(const v of [-1,1.2,Infinity,'10',undefined])A.throws(()=>L.report(1,'全部','全部',fx([v,1,1,0])))
A.throws(()=>L.report(0,'全部','全部',[L.catalog[0],L.catalog[0]]))
A.throws(()=>L.report(4))
let count=0
for(let n=0;n<4;n++)for(let s of ['全部','东仓','西仓'])for(let g of ['全部','胶片','相纸','药液']){
 const f=L.report(n,s,g),known=f.valid
 const net=known.reduce((a,b)=>a+b.net,0),value=known.reduce((a,b)=>a+b.mean,0)
 A.equal(f.net,net)
 if(!known.length)A.deepEqual([f.turns,f.days,f.mean],[null,null,null])
 else{
  A.ok(Math.abs(f.mean-value)<1e-8)
  A.ok(Math.abs(f.turns-net/value)<1e-8)
  if(f.days)A.ok(Math.abs(f.days*f.turns-[90,31,28,31][n])<1e-8)
 }
 count++
}
console.log('PASS | '+count+' views | 6 of 8 in Q1 | net '+full.net/100+' / average '+full.mean/100+' = '+full.turns+' | days '+full.days.toFixed(2))
console.log('S01 + S02 | 4800 / 4800 = '+ab.turns+' | days '+ab.days+' | arithmetic mean rejected')

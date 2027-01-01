const A=require('node:assert/strict')
const {initial,act,quote,totals,remaining}=require('./pledge.js')
const root=initial(),opts=[]
for(let id=0;id<=2;id++)for(let region=0;region<3;region++)for(let print of [false,true]){
 const x={id,region,print}
 if(!id&&(region||print))A.throws(()=>quote(root,x))
 else opts.push(x)
}
const apply=(s,x)=>act(s,{...quote(s,x),type:'confirm'})
let cases=0
for(const a of opts)for(const b of opts){
 const first=apply(root,a)
 const second=apply(first,b)
 for(const [s,op] of [[first,a],[second,b]]){
  const base=[3900,12800,20800][op.id],add=op.print?1600:0,ship=op.region*1200
  A.equal(s.mine.total,base+add+ship)
  A.equal(totals(s).raised,1979200+base+add)
  A.equal(totals(s).people,147)
  A.equal(remaining(s,2),op.id===2?0:1)
  A.equal(remaining(s,1),op.id===1?85:86)
 }
 const cancel=act(second,{type:'cancel',version:2})
 A.deepEqual(totals(cancel),totals(root));A.equal(remaining(cancel,2),1)
 A.throws(()=>act(cancel,{...second.mine,type:'confirm'}))
 const end=act(second,{type:'end',version:2})
 A.throws(()=>quote(end,a));A.throws(()=>act(end,{type:'cancel',version:3}))
 cases++
}
const last={id:2,region:1,print:true}
const snapshot=quote(root,last),mine=apply(root,last)
A.deepEqual([mine.mine.total,totals(mine).raised,totals(mine).pct],[23600,2001600,100.08])
A.throws(()=>act(mine,{type:'rival',version:1}))
A.throws(()=>act(mine,{type:'confirm',...snapshot}))
A.throws(()=>quote(root,{...last,id:3}))
A.throws(()=>quote(root,{...last,region:3}))
A.throws(()=>quote(root,{...last,id:-1}))
A.throws(()=>quote(root,{...last,print:1}))
const after=act(root,{type:'rival',version:0})
A.throws(()=>act(after,{type:'confirm',...snapshot}))
A.throws(()=>quote(after,last))
A.deepEqual([totals(after).raised,totals(after).people,remaining(after,2)],[2000000,147,0])
A.deepEqual(root,initial())
console.log('PASS | '+opts.length+' options | '+cases+' change and cancel paths | no double count')
console.log('book 208 + print 16 + shipping 12 = 236 | funded 20016 / 20000 | 100.08%')
console.log('last copy | stale submit rejected | 20000 | 147 readers | 0 left')

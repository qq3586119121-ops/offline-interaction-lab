'use strict'
const assert=require('node:assert/strict'),P=require('./port.js')
let n=0
for(let i=0;i<16;i++){
 const a=P.path[i],b=P.path[(i+1)%16]
 assert.equal(Math.abs((a%4)-(b%4))+Math.abs((a>>2)-(b>>2)),1)
}
assert.equal(new Set(P.path).size,16)
for(let seed=1;seed<=9999;seed++){
 const x=P.fresh(seed)
 assert.deepEqual(x,P.fresh(seed));assert.equal(new Set(x.deck).size,16)
}
function run(seed,strategy){
 let s=P.advance(P.fresh(seed),'start'),prev
 while(s.phase==='play'){
  const ids=Array.from({length:16},(_,k)=>k).filter(k=>!P.marked(s,k))
  const i=ids[0],hit=strategy(s.log.length),j=ids.slice(1).find(k=>(s.deck[k]%8===s.deck[i]%8)===hit)
  assert.ok(Number.isInteger(j))
  prev=s
  for(const k of [-1,16,3.5,'file','start',NaN,null])assert.equal(P.advance(s,k),s)
  s=P.advance(s,i)
  assert.equal(P.advance(s,i),s)
  s=P.advance(s,j)
  assert.equal(s.phase,'check');assert.equal(P.same(s),hit)
  for(let k=0;k<16;k++)assert.equal(P.advance(s,k),s)
  s=P.advance(s,'file')
  assert.equal(P.advance(s,'file'),s)
  assert.equal(s.miss+s.found,s.log.length)
  assert.equal(new Set(s.deck).size,16)
  assert.equal(s.locked.toString(2).split('1').length-1,s.found*2)
  const rotate=!hit&&s.miss%2===0&&s.log.length<20
  for(let k=0;k<16;k++){
   if(P.marked(s,k))assert.equal(P.advance(s,k),s)
   if(!rotate||P.marked(s,k)){assert.equal(s.deck[k],prev.deck[k]);continue}
   let z=P.path.indexOf(k)
   do{z=(z+15)%16}while(P.marked(s,P.path[z]))
   assert.equal(s.deck[k],prev.deck[P.path[z]])
  }
  n++
 }
 assert.deepEqual(P.replay(seed,s.log).at(-1),s)
 for(const a of ['start','file',0,8,15])assert.equal(P.advance(s,a),s)
 return s
}
for(let k=1;k<=256;k++){
 const w=run(k,()=>true);assert.equal(w.phase,'won');assert.equal(w.log.length,8)
 const last=run(k,t=>t>=12);assert.equal(last.phase,'won');assert.equal(last.log.length,20)
 const fail=run(k,()=>false);assert.equal(fail.phase,'lost');assert.equal(fail.tide,9)
 const mid=run(k,t=>t%3===0||t>=12);assert.equal(mid.phase,'won')
}
const ref=run(428,t=>t%3===0||t>=12)
assert.throws(()=>P.replay(428,[[0,0,1,1]]))
assert.throws(()=>P.replay(428,[[0,1,99,99]]))
console.log('PASS 9999 deterministic decks | 256 x 4 finishes | '+n+' turn checks incl. replay fixture')
console.log('seed 0428',P.fresh().deck.map(v=>v%8).join(''))
console.log('fixture',ref.phase,ref.log.length,ref.tide,JSON.stringify(ref.log.slice(0,3)))
const trace=[[1,11],[2,3],[2,3],[2,13],[3,7],[4,14],[6,8],[5,10],[12,15],[9,16]]
let route=P.advance(P.fresh(428),'start')
for(const [a,b] of trace)route=P.advance(P.advance(P.advance(route,a-1),b-1),'file')
const frames=P.replay(428,route.log)
assert.deepEqual([route.phase,route.log.length,route.found,route.tide],['won',10,8,1])
assert.deepEqual(frames.at(-1),route)
assert.deepEqual(frames.map(s=>s.tide),[0,0,0,1,1,1,1,1,1,1,1])
assert.ok(frames.slice(1).every(s=>P.marked(s,0)&&P.marked(s,10)))
console.log('screen trace 0428 | 10 turns, 8 pairs, 1 tide on turn 3 | '+route.phase)


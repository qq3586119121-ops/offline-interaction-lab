(function(host){
'use strict'
const path=Object.freeze([0,1,2,3,7,11,15,14,10,6,5,9,13,12,8,4])
const limit=20
function fresh(seed=428){
 if(!Number.isSafeInteger(seed)||seed<1||seed>9999)throw RangeError('seed')
 let x=seed
 const deck=Array.from({length:16},(_,i)=>i)
 for(let i=15;i>0;i--){
  x=(1664525*x+1013904223)>>>0
  const j=Math.floor(x/4294967296*(i+1))
  ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 return {seed,deck,phase:'study',found:0,locked:0,miss:0,tide:0,pick:[],log:[],moved:[]}
}
const marked=(s,i)=>!!(s.locked&(1<<i))
const same=s=>(s.deck[s.pick[0]]%8)===(s.deck[s.pick[1]]%8)
const visible=(s,i)=>s.phase==='study'||marked(s,i)||s.pick.includes(i)
function advance(s,a){
 if(a==='start'&&s.phase==='study')return {...s,phase:'play'}
 if(a==='file'&&s.phase==='check'){
  const [i,j]=s.pick,hit=same(s),miss=s.miss+Number(!hit)
  const found=s.found+Number(hit),locked=hit?s.locked|(1<<i)|(1<<j):s.locked
  const log=s.log.concat([[i,j,s.deck[i]%8,s.deck[j]%8]])
  const phase=found===8?'won':log.length===limit?'lost':'play'
  const moved=[],deck=s.deck.slice()
  if(!hit&&!(miss%2)&&phase==='play'){
   const free=path.filter(k=>!marked(s,k))
   free.forEach((k,p)=>{
    const dest=free[(p+1)%free.length]
    moved.push([k,dest]);deck[dest]=s.deck[k]
   })
  }
  return {...s,phase,deck,locked,found,miss,log,tide:s.tide+Number(!!moved.length),pick:[],moved}
 }
 if(s.phase!=='play'||!Number.isInteger(a)||a<0||a>15||marked(s,a)||s.pick.includes(a))return s
 const pick=s.pick.concat(a)
 return {...s,pick,phase:pick.length===2?'check':'play',moved:[]}
}
function replay(seed,log){
 let s=advance(fresh(seed),'start')
 const states=[s]
 for(const turn of log){
  if(!Array.isArray(turn)||turn.length!==4)throw Error('turn')
  const [i,j,u,v]=turn
  if(![i,j,u,v].every(Number.isInteger))throw Error('index')
  s=advance(advance(s,i),j)
  if(s.phase!=='check'||s.deck[i]%8!==u||s.deck[j]%8!==v)throw Error('inconsistent turn')
  s=advance(s,'file');states.push(s)
 }
 return states
}
const api={path,limit,fresh,advance,marked,same,visible,replay}
if(typeof module==='object'&&module.exports)module.exports=api
else host.Port=api
})(this)


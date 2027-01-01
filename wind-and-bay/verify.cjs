'use strict'
const A=require('node:assert/strict'),fs=require('node:fs'),cuts=require('./cuts.js')
let prev=-1
for(let i=0;i<200;i++){
 const p=cuts.factor(i)
 A.ok(p>=prev&&p>=0&&p<=1)
 A.equal(cuts.factor(i,true)+p,1)
 for(let k=0;k<12;k++)A.ok(cuts.inset(p,k)>=0&&cuts.inset(p,k)<=1)
 prev=p
}
for(const i of [-1,200,1.5,NaN])A.throws(()=>cuts.factor(i))
A.deepEqual([0,50,100,150,199].map(i=>cuts.factor(i)),[0,0,.5,1,1])
for(let k=0;k<12;k++){A.equal(cuts.inset(0,k),0);A.equal(cuts.inset(1,k),1)}
for(let i=0;i<540;i++){
 A.ok(cuts.waveAt(i,0)<0&&cuts.waveAt(i,1)>960)
 let x=-Infinity
 for(let j=0;j<=100;j++){
  const q=cuts.waveAt(i,j/100);A.ok(q>x);x=q
 }
}
console.log('PASS timeline | frame 0..199 | t50=0 t100=0.5 t150=1 | 12 shutters | 540 wave traces')
function scan(b){
 function vint(at,identifier){
  let bit=128,n=1
  A.ok(b[at])
  while(!(b[at]&bit)){n++;bit>>=1}
  A.ok(n<=4)
  let result=identifier?b[at]:b[at]&(bit-1)
  for(let i=1;i<n;i++)result=result*256+b[at+i]
  return [result,n]
 }
 function kids(start=0,end=b.length){
  const out=[]
  while(start<end){
   const [key,n]=vint(start,true),[len,m]=vint(start+n,false)
   const pos=start+n+m,last=pos+len
   A.ok(last<=end)
   out.push({key,start,pos,last,len})
   start=last
  }
  A.equal(start,end);return out
 }
 const inner=r=>kids(r.pos,r.last)
 function one(a,key){const matches=a.filter(r=>r.key===key);A.equal(matches.length,1);return matches[0]}
 function number(a,key){const r=one(a,key);return b.readUIntBE(r.pos,r.len)}
 const base=kids(),seg=one(base,0x18538067),top=inner(seg)
 A.equal(base[0].key,0x1a45dfa3)
 const info=inner(one(top,0x1549a966)),tracks=inner(one(top,0x1654ae6b))
 A.equal(number(info,0x2ad7b1),1000000)
 A.equal(b.readDoubleBE(one(info,0x4489).pos),8000)
 const t=inner(one(tracks,0xae)),v=inner(one(t,0xe0)),id=one(t,0x86)
 A.equal(number(t,0x83),1);A.equal(number(t,0x23e383),40000000)
 A.equal(b.toString('ascii',id.pos,id.last),'V_VP8')
 A.deepEqual([number(v,0xb0),number(v,0xba)],[960,540])
 const blobs=top.filter(v=>v.key===0x1f43b675),refs=inner(one(top,0x1c53bb6b))
 A.equal(refs.length,8);A.equal(blobs.length,8)
 let f=0
 for(const [i,block]of blobs.entries()){
  const entries=inner(block),ts=number(entries,0xe7),cue=inner(refs[i])
  A.equal(number(cue,0xb3),ts)
  A.equal(number(inner(one(cue,0xb7)),0xf1),block.start-seg.pos)
  const frames=entries.filter(x=>x.key===0xa3);A.equal(frames.length,25)
  for(const {pos:k}of frames){
   A.equal(b[k],129);A.equal(b[k+3],128)
   A.equal(b.readInt16BE(k+1)+ts,f*40)
   A.equal(b[k+4]&1,0)
   A.equal(b.readUIntBE(k+7,3),0x9d012a)
   A.equal(b.readUInt16LE(k+10)&16383,960)
   A.equal(b.readUInt16LE(k+12)&16383,540)
   f++
  }
 }
 A.equal(f,200)
 console.log('PASS WebM | 960x540 VP8 | 200 frames | 8 cues | 0..7960 ms at 40 ms | 8000 ms | '+b.length+' bytes')
}
const files=process.argv.slice(2)
if(!files.length&&fs.existsSync(__dirname+'/tide.webm'))files.push(__dirname+'/tide.webm')
for(const file of files)scan(fs.readFileSync(file))

'use strict'
const A=require('node:assert/strict'),{pose,mesh,parts}=require('./spindle.js')
const expected=[[-84,-44],[-39,-35],[-28,-21],[-11,11],[21,28],[35,39],[46,51]]
const dims=[],counts=[]
for(const p of parts){
 const m=mesh(p.id)
 A.equal(m.length%30,0)
 A.ok(m.every(Number.isFinite))
 let min=Infinity,max=-Infinity,rmin=Infinity,rmax=-Infinity
 for(let j=0;j<m.length;j+=10){
  min=Math.min(min,m[j]);max=Math.max(max,m[j])
  const radius=Math.hypot(m[j+1],m[j+2])
  rmin=Math.min(rmin,radius);rmax=Math.max(rmax,radius)
  A.ok(Math.abs(Math.hypot(...m.subarray(j+3,j+6))-1)<1e-5)
  if(j%30===0){
   const x=m[j+10]-m[j],y=m[j+11]-m[j+1],z=m[j+12]-m[j+2],u=m[j+20]-m[j],v=m[j+21]-m[j+1],w=m[j+22]-m[j+2]
   const tangent=[y*w-z*v,z*u-x*w,x*v-y*u]
   A.ok(Math.hypot(...tangent)>1e-7)
   A.ok(tangent.reduce((s,a,i)=>s+a*m[j+3+i],0)>0)
  }
 }
 A.deepEqual([min,max],[p.x0,p.x1])
 dims.push([min,max,+rmin.toFixed(4),+rmax.toFixed(4)])
 counts.push(m.length/30)
}
A.deepEqual(pose(1).map(p=>[p.min,p.max]),expected)
A.deepEqual(pose(.5).map(p=>p.offset),[-32,-12,-8.5,0,8.5,12,15.5])
for(const k of [-1,1.001,null,NaN,Infinity])A.throws(()=>pose(k))
for(let t=0;t<=100;t++){
 const f=pose(t/100)
 A.equal(f[3].offset,0)
 const [ax,l,b,hub,c,r,n]=f
 A.ok((ax.min+5)<=l.min&&l.max<=b.min&&b.max<=-4&&c.min>=4&&c.max<=r.min&&r.max<=n.min)
 for(let k=0;k<7;k++)A.ok(Math.abs((f[k].max-f[k].min)-(dims[k][1]-dims[k][0]))<1e-8)
}
A.deepEqual(pose(0),pose(1).map((p,i)=>({id:p.id,offset:0*parts[i].dx,min:dims[i][0],max:dims[i][1]})))
A.deepEqual(dims[2],[-11,-4,4,11]);A.deepEqual(dims[4],[4,11,4,11]);A.equal(dims[3][3],26)
const gaps=expected.slice(1).map((p,i)=>p[0]-expected[i][1])
A.deepEqual(gaps,[5,7,10,10,7,7])
console.log('PASS | 7 parts | '+counts.reduce((a,b)=>a+b)+' triangles | 101 axial poses')
console.log('bounds [minX,maxX,minR,maxR] '+JSON.stringify(dims))
console.log('full spread 135 mm | clear gaps '+gaps.join('/')+' mm | reference span 40 mm')

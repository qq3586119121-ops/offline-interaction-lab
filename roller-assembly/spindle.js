(function(g){
'use strict'
// x runs along the common axle. Each profile is a closed sequence of [x, radius] stations.
const parts=[
 ['穿轴','钢 · 发黑','贯穿两侧内圈，左端轴肩限定起始面。',-64,-20,20],
 ['左隔套','阳极铝','隔开轴肩和左轴承，端面贴靠内圈。',-24,-15,-11],
 ['左轴承','轴承组件','外圈落入左侧座孔，内圈朝向左隔套。',-17,-11,-4],
 ['导向轮','聚合物轮体','轮体保持原点不动，左右座孔分别容纳一个轴承。',0,-11,11],
 ['右轴承','轴承组件','与左轴承同轴，靠在轮体右侧台阶。',17,4,11],
 ['右隔套','阳极铝','将端部锁紧件与右轴承外圈隔开。',24,11,15],
 ['端螺母','不锈钢','位于右端，六角外形便于辨认装配方向。',31,15,20]
].map(([name,material,note,dx,x0,x1],i)=>({id:i+1,name,material,note,dx,x0,x1}))
function pose(u){
 if(!Number.isFinite(u)||u<0||u>1)throw RangeError('explode')
 return parts.map(p=>({id:p.id,offset:p.dx*u,min:p.x0+p.dx*u,max:p.x1+p.dx*u}))
}
function mesh(part){
 const vertices=[]
 const steel=[.71,.77,.80,.91],iron=[.25,.31,.37,.74],brass=[.87,.57,.20,.79],seal=[.062,.088,.106,.08]
 const amber=[.98,.365,.084,.17],rust=[.76,.169,.042,.24],hub=[.22,.28,.32,.62]
 // Independent normals at profile corners keep both machined edges and smooth circular arcs.
 function lathe(line,colour,count=96,hex=false){
  const twopi=2*Math.PI
  function point(j,k){
   const [x,r,face]=line[j],a=twopi*k/count
   const radius=hex&&face?r*Math.cos(Math.PI/6)/Math.cos(((a+twopi)% (Math.PI/3))-Math.PI/6):r
   return [x,radius*Math.cos(a),radius*Math.sin(a)]
  }
  for(let j=0;j<line.length;j++){
   const v=(j+1)%line.length
   const dx=line[v][0]-line[j][0],dr=line[v][1]-line[j][1]
   const len=Math.hypot(dx,dr)
   if(!len)throw Error('repeated station')
   for(let k=0;k<count;k++){
    const normal=f=>{
     const a=hex&&line[j][2]&&line[v][2]?(Math.floor(k*6/count)+.5)*Math.PI/3:twopi*f/count
     return [-dr/len,dx*Math.cos(a)/len,dx*Math.sin(a)/len]
    }
    const a=point(j,k),b=point(j,k+1),c=point(v,k),d=point(v,k+1)
    const na=normal(k),nb=normal(k+1)
    const push=(p,n)=>vertices.push(...p,...n,...colour)
    if(line[j][1]>0){push(a,na);push(b,nb);push(c,na)}
    if(line[v][1]>0){push(b,nb);push(d,nb);push(c,na)}
   }
  }
 }
 function ring(lo,hi,inside,out,c,edge=.25){
  const e=Math.min(edge,(out-inside)*.24,(hi-lo)*.24)
  lathe([[lo,out-e],[lo+e,out],[hi-e,out],[hi,out-e],[hi,inside+e],[hi-e,inside],[lo+e,inside],[lo,inside+e]],c)
 }
 if(part===1){
  const shaft=[[-20,6.5,1],[-19.45,7.1,1],[-15.35,7.1,1],[-15,6.6,1],[-15,3.85],[14.8,3.85]]
  for(let i=0;i<6;i++)shaft.push([15+i*.75,3.46],[15.30+i*.75,3.85],[15.5+i*.75,3.85])
  shaft.push([19.6,3.78],[20,3.34],[20,0],[-20,0])
  lathe(shaft,iron,72,true)
 }else if(part===2||part===6){
  const [lo,hi]=part===2?[-15,-11]:[11,15]
  ring(lo,hi,4.12,5.92,brass,.25)
 }else if(part===3||part===5){
  const [lo,hi]=part===3?[-11,-4]:[4,11]
  ring(lo,hi,9.34,11,steel)
  ring(lo,hi,4,6.18,steel)
  ring(lo+.24,hi-.24,6.21,9.3,seal,.16)
  ring(lo+.14,lo+.23,7.07,7.34,hub,.02)
  ring(hi-.23,hi-.14,7.07,7.34,hub,.02)
 }else if(part===4){
  lathe([[-11,16],[-10.5,17],[10.5,17],[11,16],[11,11.08],[4,11.08],[4,9.6],[-4,9.6],[-4,11.08],[-11,11.08]],hub,128)
  const rim=[[-10,24.6],[-9.65,25.45],[-9.1,25.88],[-8.45,26],[-6.8,26],[-6.5,25.55]]
  for(let i=0;i<=20;i++){const x=-6+i*.6;rim.push([x,22.5+2.5*x*x/36])}
  rim.push([6.5,25.55],[6.8,26],[8.45,26],[9.1,25.88],[9.65,25.45],[10,24.6],[10,17.57],[9.45,17.03],[-9.45,17.03],[-10,17.57])
  lathe(rim,amber,128)
  for(const x of [-10,10]){
   ring(x<0?-10.14:10.01,x<0?-10.01:10.14,22.6,23.08,rust,.06)
   ring(x<0?-10.14:10.01,x<0?-10.01:10.14,19.1,19.36,rust,.06)
  }
 }else if(part===7){
  lathe([[15,6.5,1],[15.5,7.5,1],[19.5,7.5,1],[20,6.5,1],[20,4.5],[19.6,4.05],[15.4,4.05],[15,4.5]],steel,72,true)
 }else throw RangeError('part')
 return new Float32Array(vertices)
}
const api={parts,pose,mesh}
if(typeof module==='object'&&module.exports)module.exports=api
else g.Spindle=api
})(this)

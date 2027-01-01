(function(g){
'use strict'
const clamp=n=>Math.min(1,Math.max(0,n))
const smooth=x=>x*x*(3-2*x)
const W=960,H=540
function factor(f,back=false){
 if(!Number.isInteger(f)||f<0||f>=200)throw RangeError('frame')
 const p=smooth(clamp((f-50)/100))
 return back?1-p:p
}
function waveAt(y,p){
 const a=p*1160-100
 return a+Math.sin(y/123+p*5.1)*76+Math.sin(y/47-p*4)*18
}
const inset=(p,i)=>smooth(clamp((p-.38*(i/11))/.62))
function boundary(type,p){
 if(type==='tide'){
  const v=new Path2D();v.moveTo(-120,-35)
  for(let y=-35;y<=575;y+=2)v.lineTo(waveAt(y,p),y)
  v.lineTo(-120,575);v.closePath();return v
 }
 if(type==='iris'){
  const v=new Path2D()
  v.arc(222,148,860*p,0,Math.PI*2)
  return v
 }
 throw RangeError('cut')
}
function render(c,frame,type,back=false){
 const p=factor(frame,back)
 if(!['tide','iris','slat'].includes(type))throw RangeError('cut')
 const {dunes,sound,grit}=Landscape
 c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0)
 if(p<1)dunes(c,frame)
 if(p===1)sound(c,frame)
 else if(p>0){
  const path=type==='slat'?new Path2D():boundary(type,p)
  if(type==='slat'){
   for(let i=0;i<12;i++){
    const length=Math.round(H*inset(p,i))
    path.rect(i*80,i%2===0?0:H-length,80,length)
   }
  }
  c.save();c.clip(path);sound(c,frame);c.restore()
  const weight=Math.min(1,p*12,(1-p)*12)
  c.lineCap='butt'
  if(type==='slat'){
   c.fillStyle='#ffe2a0'
   for(let i=0;i<12;i++){
    const h=inset(p,i)
    if(h>0&&h<1)c.fillRect(i*80,(i%2===0?h:1-h)*H-3,80,6*weight)
   }
  }else{
   for(const [w,col] of [[28,'#f24831'],[19,'#ffbf66'],[11,'#fff4cf'],[4,'#89d4cc']]){
    c.strokeStyle=col;c.lineWidth=w*weight;c.stroke(path)
   }
  }
 }
 grit(c)
 c.restore()
}
const api={render,factor,inset,waveAt}
if(typeof module==='object'&&module.exports)module.exports=api
else g.Cuts=api
})(this)

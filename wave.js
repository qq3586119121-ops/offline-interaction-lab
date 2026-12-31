'use strict';
(function(root){
const gauss=(x,x0,sigma)=>Math.exp(-.5*((x-x0)/sigma)**2);
const records={
 fixed:[1,400,.30,.04,2,2,null,.6,.4],
 free:[1,400,.30,.04,2,2,null,.6,.4],
 interface:[4,1600,1.5,.05,2,1,2,.5,.4]
};
function simulate(mode='fixed',speed=1){
 if(!Object.hasOwn(records,mode)||![1,2,4].includes(speed))throw RangeError('unsupported parameters');
 const [L,N,x0,sigma,c1,,xi,duration,cfl]=records[mode];
 const two=mode==='interface',free=mode==='free',c2=two?speed:c1;
 const dx=L/N,dt=cfl*dx/Math.max(c1,c2),count=Math.round(duration/dt);
 const coeff=Float64Array.from({length:N+1},(_,i)=>((two&&i*dx>=xi?c2:c1)*dt/dx)**2);
 const u=Float64Array.from(coeff,(_,i)=>gauss(i*dx,x0,sigma));
 if(!free)u[0]=u[N]=0;
 function correction(a,i){
  if(i===0)return free?2*coeff[i]*(a[1]-a[0]):0;
  if(i===N)return free?2*coeff[i]*(a[N-1]-a[N]):0;
  return coeff[i]*(a[i-1]+a[i+1]-2*a[i]);
 }
 // Half-step invariant. Edge segments use the product of gradients at adjacent times.
 function energy(a,b){
  let e=0;
  for(let i=0;i<=N;i++){
   e+=((free&&(i===0||i===N))?.5:1)*(a[i]-b[i])**2/coeff[i];
   if(i)e+=(a[i]-a[i-1])*(b[i]-b[i-1]);
  }
  return e/(2*dx);
 }
 let old=Float64Array.from(u,(v,i)=>two?gauss(i*dx+c1*dt,x0,sigma):v+.5*correction(u,i));
 if(!free)old[0]=old[N]=0;
 const start=energy(u,old),frames=[u],ratios=[1];
 for(let n=0;n<count;n++){
  const now=frames[n],next=new Float64Array(N+1);
  for(let i=0;i<=N;i++)next[i]=2*now[i]-old[i]+correction(now,i);
  ratios.push(energy(next,now)/start);
  frames.push(next);old=now;
 }
 const at=t=>Math.max(0,Math.min(count,Math.round(t/dt)));
 const snaps=new Map([0,.05,.10,.15,.2,.25,.35,.4,.5,.6].filter(t=>t<=duration)
    .map(t=>[t,{u:frames[at(t)],e:ratios[at(t)]}]));
 return {mode,L,N,x0,sigma,c1,c2,xi,duration,DX:dx,DT:dt,count,frames,ratios,at,snaps,u:frames.at(-1)};
}
function peakNear(u,dx,x0,radius=.1){
 let i0=Math.round(x0/dx);
 for(let i=0;i<u.length;i++)if(Math.abs(i*dx-x0)<=radius&&Math.abs(u[i])>Math.abs(u[i0]))i0=i;
 return {value:+u[i0].toFixed(4),at:+(i0*dx).toFixed(4)};
}
const api={simulate,records,gauss,peakNear,
 runUniform:({freeEnds=false}={})=>simulate(freeEnds?'free':'fixed'),
 runInterface:({C2=1}={})=>simulate('interface',C2)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Wave=api;
})(this);

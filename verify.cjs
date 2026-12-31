'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('./wave.js');
function read(name,expected){
 const lines=fs.readFileSync(path.join(__dirname,name),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
 A.equal(lines.shift(),expected,'CSV header');
 return lines.map(s=>{const c=s.split(',');A.equal(c.length,expected.split(',').length);
   return [c[0],...c.slice(1).map(k=>k===''?null:Number(k))]});
}
const params=read('params.csv','case,length_m,intervals,x0_m,sigma_m,c1_mps,c2_mps,interface_m,stop_s,cfl');
const probes=read('probes.csv','case,time_s,x_m,expected_displacement,tolerance');
A.deepEqual(params.map(r=>r[0]),['fixed','free','interface']);
A.deepEqual(probes,[
 ['fixed',.05,.2,.5,.005],['fixed',.05,.4,.5,.005],['fixed',.2,.1,-.5,.005],
 ['fixed',.5,.7,-1,.005],['fixed',.6,.9,-.5,.005],['fixed',.6,.5,-.5,.005],
 ['free',.2,.1,.5,.005],['interface',.5,1.5,-.333333333333,.005],['interface',.5,2.25,.666666666667,.005]
]);
for(const [k,...p] of params)A.deepEqual(W.records[k],p,k+' CSV disagrees with baked input');
// A separate velocity-Verlet integration. Nodal mass = dx/c² at unit tension.
// Free end nodes carry half the interior mass. A travelling initial state uses u(-dt).
function run(row,speed){
 const [mode,L,N,x0,s,c1,,xi,end,cfl]=row;
 const joint=mode==='interface',free=mode==='free';
 const dx=L/N,dt=cfl*dx/Math.max(c1,speed),steps=Math.round(end/dt);
 const pulse=x=>Math.exp(-.5*Math.pow((x-x0)/s,2));
 const mass=Float64Array.from({length:N+1},(_,i)=>(free&&(i===0||i===N)?.5:1)*dx/(joint&&i*dx>=xi?speed:c1)**2);
 const lo=free?0:1,hi=free?N:N-1;
 const y=Float64Array.from(mass,(_,i)=>pulse(i*dx)),v=new Float64Array(N+1);
 if(!free)y[0]=y[N]=0;
 const acc=i=>((i>0?y[i-1]-y[i]:0)+(i<N?y[i+1]-y[i]:0))/(dx*mass[i]);
 for(let i=lo;i<=hi;i++)v[i]=joint?(y[i]-pulse(i*dx+c1*dt))/dt+.5*dt*acc(i):0;
 const ref=W.simulate(mode,speed);
 A.equal(ref.count,steps);A.equal(ref.DX,dx);A.equal(ref.DT,dt);
 A(Math.max(c1,speed)*dt/dx<=.400000001);
 let drift=0,err=0,eFirst=null,energyDiff=0;
 const field=new Float64Array(N+1);
 for(let n=0;n<=steps;n++){
   if(n){
    field.set(y);
    for(let i=lo;i<=hi;i++)v[i]+=.5*dt*acc(i);
    for(let i=lo;i<=hi;i++)y[i]+=dt*v[i];
    for(let i=lo;i<=hi;i++)v[i]+=.5*dt*acc(i);
    let kin=0,pot=0;
    for(let i=0;i<=N;i++){
     kin+=.5*mass[i]*((y[i]-field[i])/dt)**2;
     if(i>0)pot+=(y[i]-y[i-1])*(field[i]-field[i-1])/(2*dx);
    }
    const energy=kin+pot;
    if(n===1)eFirst=energy;
    energyDiff=Math.max(energyDiff,Math.abs(1-energy/eFirst));
   }
   drift=Math.max(drift,Math.abs(1-ref.ratios[n]));
   for(let i=0;i<=N;i++)err=Math.max(err,Math.abs(y[i]-ref.frames[n][i]));
   if(!free)A(ref.frames[n][0]===0&&ref.frames[n][N]===0);
   if(!joint&&n%10===0){
     // Independent image method for an even (free) or odd (fixed) extension.
     const image=(x,t)=>{
       let z=0;
       for(let m=-2;m<=2;m++)for(const dir of [-1,1]){
          const arg=x+dir*t*c1-2*m*L;
          z+=.5*(pulse(arg)+(free?1:-1)*pulse(-arg));
       }
       return z;
     };
     for(let j=0;j<=N;j+=3)A(Math.abs(image(j*dx,n*dt)-y[j])<.008,'image solution');
   }
   for(const [m,t,x,target,tol] of probes){
     if(mode!==m||Math.round(t/dt)!==n||joint&&speed!==1)continue;
     const i=Math.round(x/dx);
     A(Math.abs(y[i]-target)<tol,mode+' amplitude at '+t+' / '+x);
     let p=i;
     for(let j=Math.max(0,i-10);j<=Math.min(i+10,N);j++)if(Math.abs(y[j])>Math.abs(y[p]))p=j;
     A(Math.abs(x-p*dx)<=2*dx+1e-12,'location');
     console.log(mode+' t='+t+' x='+x+' u='+y[i].toFixed(6)+' peakX='+(p*dx).toFixed(4));
   }
 }
 A(drift<.002&&energyDiff<.002&&err<1e-8,'energy or displacement outside tolerance');
 if(joint){
   function largest(x){
     let z=0;
     for(let i=0;i<=N;i++)if(Math.abs(dx*i-x)<.1&&Math.abs(y[i])>Math.abs(z))z=y[i];
     return Math.abs(z)<1e-10?0:z;
   }
   const R=largest(1.5),T=largest(2+speed*.25),Q=R*R+c1/speed*T*T;
   A(Math.abs(R-(speed-c1)/(speed+c1))<.005);
   A(Math.abs(T-2*speed/(speed+c1))<.005);
   A(Math.abs(1-Q)<.002);
   console.log('interface c2='+speed+' peak R='+R.toFixed(4)+' T='+T.toFixed(4)+' weighted power='+Q.toFixed(6));
 }
 console.log(mode+' frames='+(steps+1)+' maxDeltaU='+err.toExponential(3)+' maxDrift='+drift.toExponential(3)+' independentDrift='+energyDiff.toExponential(3));
 return steps+1;
}
let samples=0;
for(const row of params)for(const speed of row[0]==='interface'?[1,2,4]:[2])samples+=run(row,speed);
console.log('PASS CSVs, 9 probes, 5 settings, '+samples+' time levels, invariant and analytic checks');

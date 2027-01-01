'use strict';
const assert=require('node:assert/strict');
const D=require('./pieces.js'),F=require('./mesh.js');
const expected=[['青岚瓶',318,214,88,7],['赭砂罐',218,270,146,10],['玄羽觚',346,196,196,6]];
assert.equal(D.length,3);
let triangleCount=0;
function audit(name,mesh){
  const {v,i}=mesh;
  assert(v.length%8===0&&i.length%3===0&&v.every(Number.isFinite));
  const pos=new Map(),edges=new Map();
  const remap=[];
  for(let j=0;j<v.length;j+=8){
    assert(Math.abs(Math.hypot(v[j+3],v[j+4],v[j+5])-1)<1e-5,'invalid normal');
    const text=[v[j],v[j+1],v[j+2]].map(x=>Math.round(x*10000)).join('/');
    if(!pos.has(text))pos.set(text,pos.size);
    remap.push(pos.get(text));
  }
  const edge=(a,b)=>{
    const key=a<b?a+'_'+b:b+'_'+a;
    const entry=edges.get(key)||[0,0]; entry[0]++;entry[1]+=a<b?1:-1;
    edges.set(key,entry);
  };
  for(let j=0;j<i.length;j+=3){
    const [a,b,c]=[i[j],i[j+1],i[j+2]];
    assert(Math.max(a,b,c)<remap.length);
    const [A,B,C]=[remap[a],remap[b],remap[c]];
    assert(A!==B&&B!==C&&A!==C);
    const [x,y,z]=[0,1,2].map(n=>v[b*8+n]-v[a*8+n]);
    const [s,t,u]=[0,1,2].map(n=>v[c*8+n]-v[a*8+n]);
    assert(Math.hypot(y*u-z*t,z*s-x*u,x*t-y*s)>1e-7,'zero area');
    edge(A,B);edge(B,C);edge(C,A);
  }
  const bad=[...edges.values()].filter(([count,dir])=>count!==2||dir!==0);
  assert.equal(bad.length,0,name+' open or inconsistent edges');
  assert.equal(pos.size-edges.size+i.length/3,2,'Euler characteristic');
  triangleCount+=i.length/3;
  console.log(name+' | welded vertices '+pos.size+' | triangles '+i.length/3+' | edge faults 0 | Euler 2');
}
D.forEach((d,k)=>{
  for(let i=1;i<d.profile.length;i++)assert(d.profile[i][0]>d.profile[i-1][0]);
  const {outer,inner}=F.sections(d);
  assert.deepEqual([d.name,d.height,d.diameter,d.mouth,d.wall],expected[k]);
  assert.deepEqual([d.name,outer.at(-1)[0],2*Math.max(...outer.map(p=>p[1])),2*outer.at(-1)[1],outer.at(-1)[1]-inner.at(-1)[1]],expected[k]);
  assert(inner[0][0]>=18&&inner.every(p=>p[1]>0));
  for(let a=0;a<360;a++)assert(Math.abs(F.band(d,a*Math.PI/180,d.height)[0]-1)<1e-8);
  console.log(expected[k].join(' ')+' mm (height diameter mouth lip)');
  audit(d.mark+' full',F.mesh(d));
  audit(d.mark+' section',F.mesh(d,true));
});
audit('pedestal',F.mesh(F.stand,false,108,true));
console.log('PASS | 3 records, 7 meshes, '+triangleCount+' triangles. Manual presentation checks are separate.');

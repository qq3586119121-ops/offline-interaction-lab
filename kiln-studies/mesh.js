(function(root){
'use strict';
const pi=Math.PI, tau=pi*2;
function sections(d,steps=4){
  // Monotone Hermite profile in vertical millimetres. Extremes stay on the specified rings.
  const P=d.profile,n=P.length;
  const sec=P.slice(1).map(([h,r],i)=>(r-P[i][1])/(h-P[i][0]));
  const m=P.map((_,i)=>{
    if(!i)return sec[0]; if(i===n-1)return sec[n-2];
    const a=sec[i-1],b=sec[i];return a*b<=0?0:2*a*b/(a+b);
  });
  const outer=[];
  for(let i=0;i<n-1;i++){
    const [h0,r0]=P[i],[h1,r1]=P[i+1],dh=h1-h0;
    for(let j=0;j<steps;j++){
      const t=j/steps,u=1-t;
      outer.push([h0+t*dh,r0*(1+2*t)*u*u+r1*t*t*(3-2*t)+dh*(m[i]*t*u*u-m[i+1]*t*t*u)]);
    }
  }
  outer.push(P[n-1]);
  // The top profile is turned back toward its axis, with a horizontal lip and closed bottom.
  const inner=outer.filter(([h])=>h>=18).map(([h,r])=>[h,r-d.wall]);
  return {outer,inner};
}
function band(d,angle,h){
  const a=d.amplitude*Math.sin(pi*h/d.height);
  return [1+a*Math.cos(d.flutes*angle),-a*d.flutes*Math.sin(d.flutes*angle)];
}
function mesh(d,cut=false,res=144,plinth=false){
  const V=[],I=[],end=cut?res/2:res;
  let {outer,inner}=sections(d,plinth?1:4);
  const vertex=(x,y,z,nx,ny,nz,u,layer)=>{
    const l=Math.hypot(nx,ny,nz)||1;
    V.push(x,y,z,nx/l,ny/l,nz/l,u,layer);
    return V.length/8-1;
  };
  function surface(P,layer){
    const base=V.length/8;
    P.forEach(([h,r],i)=>{
      const last=P[Math.max(i-1,0)],next=P[Math.min(i+1,P.length-1)];
      const dr=next[1]-last[1],dh=next[0]-last[0];
      for(let j=0;j<=end;j++){
        const a=tau*j/res+(cut?pi:0),x=Math.cos(a),z=Math.sin(a),[b,t]=band(d,a,h);
        const fy=pi/d.height*d.amplitude*Math.cos(pi*h/d.height)*Math.cos(d.flutes*a);
        vertex(r*b*x,h,r*b*z,dh*(b*x+t*z),-(dr*b+dh*r*fy)*b,dh*(b*z-t*x),a,layer);
        if(i&&j){
          const k=base+i*(end+1)+j;
          const a0=k-end-2,b0=k-1,c0=k,d0=k-end-1;
          if(P[i][1]>0)I.push(a0,b0,c0);
          if(P[i-1][1]>0)I.push(a0,c0,d0);
        }
      }
    });
  }
  const top=outer.at(-1);
  surface(outer,0);
  surface([[0,0],outer[0]],1);
  if(plinth){
    surface([top,[d.height,0]],1);
  }else{
    surface([top,inner.at(-1)],1);
    surface(inner.slice().reverse(),2);
    surface([inner[0],[inner[0][0],0]],2);
  }
  if(cut&&!plinth){
    // Close each freshly cut wall, including the solid clay under the cavity.
    const min=inner[0][0];
    for(const side of [0,pi]){
      let last;
      for(let i=0;i<outer.length;i++){
        const [h,r]=outer[i],b=band(d,side,h)[0]*Math.cos(side);
        const outside=vertex(r*b,h,0,0,0,1,side,3);
        const inside=vertex((h>=min?r-d.wall:0)*b,h,0,0,0,1,side,3);
        if(last){
          const foot=h===min?vertex(0,h,0,0,0,1,side,3):inside;
          const tri=(a,b,c)=>side===0?I.push(a,c,b):I.push(a,b,c);
          tri(last[0],last[1],foot);
          // Split the top of the plug at the inner wall, so both faces share the same edges.
          if(h===min)tri(last[0],foot,inside);
          tri(last[0],inside,outside);
        }
        last=[outside,inside];
      }
    }
  }
  return {v:new Float32Array(V),i:new Uint32Array(I),outer,inner};
}
const stand={height:162,flutes:0,amplitude:0,wall:0,profile:[[0,156],[8,156],[10,151],[135,151],[136,148],[140,148],[141,152],[157,152],[160,151],[162,148]]};
const f={mesh,sections,stand,band};
if(typeof module!=='undefined')module.exports=f;else root.FORMS=f;
})(this);

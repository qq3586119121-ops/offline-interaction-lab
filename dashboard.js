'use strict';
(()=>{
const $=id=>document.getElementById(id),W=Wave;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const signed=(n,k=4)=>Math.abs(n)<.5*10**(-k)?(0).toFixed(k):(n>0?'+':'−')+Math.abs(n).toFixed(k);
const modes=['fixed','free','interface'];
const dep={fixed:'固定端',free:'自由端',interface:'介质界面'};
const colors={ink:'#e8f0f6',muted:'#a6becd',grid:'#294451',mint:'#61f2cc',orange:'#ffae65',blue:'#93bfff',rose:'#ff97ba'};
let sim,idx=0,probe=0,running=false,animation=0,moments=[],fieldBox,timeBox,drag=null;
function stop(){
 running=false;cancelAnimationFrame(animation);animation=0;
 $('state').textContent='已暂停';$('play').textContent=idx===sim?.count?'重播':'播放';
 $('state').parentElement.classList.remove('running');
}
function play(){
 if(running){stop();return}
 if(idx===sim.count)idx=0;
 running=true;$('state').textContent='演示中';$('play').textContent='暂停';
 $('state').parentElement.classList.add('running');
 const zero=performance.now(),start=idx;
 function advance(now){
  if(!running)return;
  const next=clamp(start+Math.round((now-zero)*.00005/sim.DT),0,sim.count);
  if(next!==idx){idx=next;render()}
  if(idx>=sim.count){stop();return}
  animation=requestAnimationFrame(advance);
 }
 render();animation=requestAnimationFrame(advance);
}
function seek(k){
 stop();idx=clamp(Math.round(k),0,sim.count);render();
}
function locate(i,write=true){
 probe=clamp(Math.round(i),0,sim.N);if(write)$('x').value=(probe*sim.DX).toFixed(4);
 $('node').textContent='x = '+(probe*sim.DX).toFixed(4)+' m';
 drawHistory();render();
}
function metric(title,value){return '<div class="meter"><span>'+title+'</span><b>'+value+'</b></div>'}
function setup(m,reset=false){
 stop();
 const same=m===sim?.mode,uniform=m!=='interface',wasUniform=sim&&sim.mode!=='interface';
 const t=reset?.20:same||uniform&&wasUniform?idx*sim.DT:uniform?.20:.50;
 const x=reset?.10:same||uniform&&wasUniform?probe*sim.DX:uniform?.10:1.5;
 sim=W.simulate(m,+$('ratio').value);idx=sim.at(t);probe=Math.round(x/sim.DX);
 if(reset)$('analytic').checked=true;
 $('ratioBlock').hidden=uniform;$('passKey').hidden=uniform;
 modes.forEach(k=>$(k).setAttribute('aria-pressed',String(k===m)));
 $('time').max=sim.count;$('x').max=sim.L;$('x').step=sim.DX;
 $('duration').textContent=sim.duration.toFixed(2)+' s';
 $('spec').textContent=uniform?'L = 1 m　 c = 2 m/s　 静止释放':'L = 4 m　 c₁ = 2 m/s　 c₂ = '+sim.c2+' m/s';
 $('grid').textContent='Δx = '+sim.DX.toFixed(4)+' m';
 $('steps').textContent='Δt = '+sim.DT.toFixed(5)+' s　 CFL = 0.40';
 const e=sim.ratios.reduce((d,v)=>Math.max(d,Math.abs(v-1)),0);
 $('err').textContent='全程最大能量相对偏差 '+e.toExponential(2);
 $('moments').replaceChildren();
 moments=(uniform?[.05,.20,.50,.60]:[.00,.15,.25,.50]).map(t=>{
   const b=document.createElement('button');b.textContent=t.toFixed(2)+' s';
   b.onclick=()=>seek(sim.at(t));$('moments').append(b);
   return {b,k:sim.at(t)};
 });
 drawAxes();locate(probe);
}
function line(x1,y1,x2,y2,color,width=1,dash=''){
 return '<line x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+(dash||'none')+'"/>';
}
function text(x,y,s,color=colors.muted,anchor='middle',size=12){
 return '<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'" font-size="'+size+'" font-family="Consolas, monospace">'+s+'</text>';
}
function path(d,col,width,dash=''){
 return '<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+(dash||'none')+'"/>';
}
function point(x,y,c){return '<circle cx="'+x+'" cy="'+y+'" r="5" stroke="#07191f" stroke-width="2" fill="'+c+'"/>'}
function axes(svg,spatial){
 const w=Math.max(svg.clientWidth,190),h=svg.clientHeight,compact=w<520;
 const max=spatial?sim.L:sim.duration;
 const l=compact?34:45,r=w-(compact?13:20),a=spatial?30:13,b=h-29;
 const limit=sim.mode==='interface'&&sim.c2===4?1.5:1.10;
 const mid=(a+b)*.5;
 const X=v=>l+(r-l)*v/max,Y=v=>mid-v*(b-a)/2/limit;
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 let net='',n=spatial?(sim.L===1?5:4):Math.round(10*sim.duration);
 for(let j=0;j<=n;j++){
   const x=X(j/n*max);
   net+=line(x,a,x,b,colors.grid);
   net+=text(x,b+18,(j/n*max).toFixed(spatial&&sim.L>1?0:1),colors.muted,'middle',compact?11:12);
   if(!compact&&j<n)for(let i=1;i<=4;i++){
     const x2=X((j+i/5)/n*max);
     net+=line(x2,a,x2,b,'#1a313d',.8,'2 5');
   }
 }
 for(const v of spatial&&limit>1.4?[-1.5,-1,-.5,0,.5,1,1.5]:spatial?[-1,-.5,0,.5,1]:[-1,0,1]){
  const y=Y(v);
  net+=line(l,y,r,y,v?'#294451':'#60828e',v?.9:1.4)+text(l-8,y+4,String(v),colors.muted,'end',compact?10:12);
 }
 if(spatial){
   if(sim.mode==='interface'){
    net+='<rect x="'+X(sim.xi)+'" y="'+a+'" width="'+(r-X(sim.xi))+'" height="'+(b-a)+'" fill="#b58aff" opacity=".06"/>';
    net+=line(X(sim.xi),a,X(sim.xi),b,colors.rose,1.3,'5 4')+text(X(sim.xi),a-10,'界面 2 m',colors.rose);
   }
   net+=text(l,a-10,'x / m',colors.muted,'start',11);
   if(sim.mode!=='interface'){
    for(const x of [l,r]){
     net+=line(x,a,x,b,'#7692a0',3);
     if(sim.mode==='fixed')net+='<rect x="'+(x-4)+'" y="'+(mid-4)+'" width="8" height="8" fill="#f3e6c3"/>';
    }
   }
 }else net+=text(r-2,a+11,'t / s',colors.muted,'end',11);
 svg.innerHTML='<g>'+net+'</g><g class="lines"></g><g class="cursor"></g>';
 return {w,h,X,Y,l,r,a,b,max,limit,spatial,svg};
}
function drawAxes(){
 fieldBox=axes($('field'),true);timeBox=axes($('history'),false);
}
function curve(B,values){
 let d='',length=values.length-1;const {X,Y,max}=B;
 for(let i=0;i<=length;i++)d+=(i?'L':'M')+X(i*max/length).toFixed(2)+' '+Y(values[i]).toFixed(2);
 return d;
}
function drawHistory(){
 const trace=sim.frames.map(f=>f[probe]);
 $('history').querySelector('.lines').innerHTML=path(curve(timeBox,trace),colors.mint,2.25);
}
function drawComponents(t){
 const {x0,sigma,xi,c1,c2,mode,N,DX,L}=sim;
 const inc=[],ref=[],trans=[];
 const pulse=v=>W.gauss(v,x0,sigma);
 const c=(c2-c1)/(c2+c1);
 for(let i=0;i<=N;i++){
  const x=i*DX;
  if(mode==='interface'){
   inc.push(x<=xi?pulse(x-c1*t):0);
   ref.push(x<=xi?c*pulse(2*xi-x-c1*t):0);
   trans.push(x>=xi?(1+c)*pulse(xi+(x-xi)*c1/c2-c1*t):0);
  }else{
   let a=0,b=0;
   for(const v of [x-c1*t,x+c1*t]){
    const segment=Math.floor(v/L),u=v-segment*L;
    const odd=Math.abs(segment%2)===1;
    const signal=.5*pulse(odd?L-u:u);
    if(segment===0)a+=signal;else b+=odd&&mode==='fixed'?-signal:signal;
   }
   inc.push(a);ref.push(b);
  }
 }
 // Clip the interface components to their respective media. No artificial drop to zero at the junction.
 const part=(arr,start,stop,col,dash)=>{
  let str='';
  for(let i=start;i<=stop;i++)str+=(i===start?'M':'L')+fieldBox.X(i*DX).toFixed(2)+' '+fieldBox.Y(arr[i]).toFixed(2);
  return path(str,col,2.3,dash);
 };
 const k=xi==null?N:Math.round(xi/DX);
 return part(inc,0,k,colors.blue,'9 6')+part(ref,0,k,colors.orange,'1 6')+
  (trans.length?part(trans,k,N,colors.rose,'10 4 2 4'):'');
}
function cursor(B,v,u){
 const {X,Y,l,r,a,b,svg}=B,tx=X(v),ty=Y(u);
 svg.querySelector('.cursor').innerHTML=line(tx,a,tx,b,colors.orange,1.5,'4 3')+
  line(l,ty,tx,ty,'#8bb8c8',1,'3 5')+point(tx,ty,colors.orange);
}
function render(){
 const {DT,DX,c1,c2,mode,frames,ratios}=sim,t=idx*DT,x=probe*DX,u=frames[idx][probe];
 const d=curve(fieldBox,frames[idx]);
 $('field').querySelector('.lines').innerHTML=path(d,colors.mint,3.7)+($('analytic').checked?drawComponents(t):'')+
  (mode==='free'?point(fieldBox.l,fieldBox.Y(frames[idx][0]),colors.ink)+point(fieldBox.r,fieldBox.Y(frames[idx][sim.N]),colors.ink):'');
 cursor(fieldBox,x,u);cursor(timeBox,t,u);
 $('height').textContent=signed(u);$('clock').textContent=t.toFixed(5)+' s';
 $('time').value=idx;$('time').setAttribute('aria-valuetext',t.toFixed(5)+' 秒');
 $('before').disabled=idx===0;$('after').disabled=idx===sim.count;
 if(!running)$('play').textContent=idx===sim.count?'重播':'播放';
 for(const item of moments)item.b.setAttribute('aria-pressed',String(item.k===idx));
 const iface=mode==='interface';
 let m=metric('能量比',ratios[idx].toFixed(6));
 if(iface){
   const R=(c2-c1)/(c1+c2),T=1+R;
   m+=metric('理论 R',signed(R))+metric('理论 T',signed(T));
   $('insight').textContent=c1===c2?'等速时，反射消失':c1>c2?'由快入慢，反射反相':'由慢入快，反射同相';
   $('why').textContent=t<.16?'初始右行脉冲向界面传播，峰值将在 0.25 秒抵达。':t<.34?'入射波与反射波在左侧叠加。切到 0.50 秒，能分开看反射峰和透射峰。':'透射幅比不是能量占比。按阻抗比加权，R² + (c₁/c₂)T² = '+(R*R+c1/c2*T*T).toFixed(4)+'。';
 }else{
   m+=metric('边界',dep[mode])+metric('反射幅比',mode==='fixed'?'−1.0000':'+1.0000');
   $('insight').textContent=t<.12?'静止释放，脉冲一分为二':Math.abs(t-.5)<.05?'两列脉冲再次相遇':mode==='free'?'自由端反射不反相':'固定端反射会反相';
   $('why').textContent=t<.12?'初始速度为零。两半脉冲分别向左、向右传播，速度大小都是 2 m/s。':Math.abs(t-.5)<.05?'在 0.50 秒、0.70 米处，两列反射脉冲叠加。再向前看，它们会穿过彼此。':mode==='fixed'?'固定端位移保持为零。反射波与入射波符号相反，在端点相互抵消。':'自由端的斜率为零，入射与反射同号。端点可以跟着脉冲上下移动。';
 }
 $('measured').innerHTML=m;
}
function bindPlot(svg,position){
 function act(e){
  const B=position?fieldBox:timeBox;
  const rect=svg.getBoundingClientRect();
  const p=clamp(((e.clientX-rect.left)*B.w/rect.width-B.l)/(B.r-B.l),0,1);
  if(position)locate(p*sim.N);else seek(p*sim.count);
 }
 svg.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  stop();drag=e.pointerId;svg.setPointerCapture(drag);act(e);
 });
 svg.addEventListener('pointermove',e=>{if(e.pointerId===drag&&svg.hasPointerCapture(e.pointerId))act(e)});
 svg.addEventListener('lostpointercapture',()=>{drag=null});
}
// Compose a portable experiment record from the two displayed SVG charts.
$('export').onclick=()=>{
 stop();
 const small=timeBox.w<740,pad=small?14:30,Wd=Math.ceil(timeBox.w)+2*pad;
 const H=fieldBox.h+timeBox.h+(small?399:307);
 const X=pad,top=small?188:149,below=top+fieldBox.h+(small?126:67);
 const col=colors;
 function words(x,y,str,size=15,fill=col.ink,weight=400){
   return '<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" font-weight="'+weight+'" font-family="Microsoft YaHei, sans-serif">'+str+'</text>';
 }
 function chart(obj,x,y){
   const clone=obj.svg.cloneNode(true);clone.removeAttribute('id');
   for(const [k,v] of Object.entries({x,y,width:obj.w,height:obj.h}))clone.setAttribute(k,v);
   return clone.outerHTML;
 }
 const data=['t = '+$('clock').textContent,$('node').textContent,'u = '+$('height').textContent,'E / E₀ = '+sim.ratios[idx].toFixed(6)];
 const y=small?116:92;
 let out='<rect width="100%" height="100%" fill="#0d202b"/><rect width="100%" height="5" fill="'+col.mint+'"/>';
 out+=words(X,small?34:45,'澄江波动实验台',small?19:26,col.mint,700);
 out+=words(small?X:Wd-336,small?61:43,dep[sim.mode]+'   /   '+$('spec').textContent,small?12:14,col.muted);
 data.forEach((v,i)=>{out+=words(X+(i%(small?2:4))*(Wd-2*pad)/(small?2:4),small?88+Math.floor(i/2)*22:88,v,small?13:18,i===0?col.orange:col.ink,600)});
 out+=line(X,y+9,Wd-X,y+9,col.grid);
 out+=words(X,top-(small?35:15),'空间波形  u(x,t)',small?14:17,col.ink,600);
 const legends=[['数值场',col.mint,'']];
 if($('analytic').checked){
   legends.push(['入射',col.blue,'9 6'],['反射',col.orange,'1 5']);
   if(sim.mode==='interface')legends.push(['透射',col.rose,'10 4 2 4']);
 }
 legends.forEach(([v,c,d],i)=>{
   const px=X+(small?0:205)+i*(small?(Wd-2*X)/4:100),py=top-(small?14:20);
   out+=line(px,py,px+18,py,c,2,d)+words(px+22,py+4,v,small?11:14,c);
 });
 out+=chart(fieldBox,X,top);
 const a=small?X:X+fieldBox.w+31,b=small?top+fieldBox.h+25:top+31;
 const coeffs=sim.mode==='interface'?'R = '+signed((sim.c2-sim.c1)/(sim.c2+sim.c1))+'    T = '+signed(2*sim.c2/(sim.c2+sim.c1)):'R = '+(sim.mode==='fixed'?'−1.0000':'+1.0000')+'    c = 2 m/s';
 out+=words(a,b,$('insight').textContent,small?15:18,col.mint,700);
 out+=words(a,b+(small?24:38),coeffs,small?13:15,col.ink);
 if(!small){
   out+=words(a,b+78,'数值网格',14,col.muted);
   out+=words(a,b+107,'Δx = '+sim.DX.toFixed(4)+' m',15);
   out+=words(a,b+134,'Δt = '+sim.DT.toFixed(5)+' s',15);
   out+=words(a,b+161,'CFL = 0.40',15);
   out+=words(a,b+197,'全程最大能量相对偏差',13,col.muted);
   out+=words(a,b+222,$('err').textContent.split(' ').at(-1),15,col.ink,600);
 }else out+=words(X,b+23+21,'Δx = 0.0025 m    Δt = '+sim.DT.toFixed(5)+' s    CFL = 0.40',12,col.muted);
 out+=line(X,below-47,Wd-X,below-47,col.grid)+words(X,below-17,'探针时程  u(t)',small?14:17,col.ink,600);
 out+=chart(timeBox,X,below);
 out+=words(X,H-19,'位移已归一化    /    一维恒张力弦数值实验',small?11:13,col.muted);
 const sheet=document.createElementNS($('field').namespaceURI,'svg');
 sheet.setAttribute('viewBox','0 0 '+Wd+' '+H);
 sheet.setAttribute('width',Wd);sheet.setAttribute('height',H);sheet.setAttribute('aria-label','澄江波动实验图');sheet.innerHTML=out;
 const xml=new XMLSerializer().serializeToString(sheet);
 const dataUrl='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
 $('saveSvg').href=dataUrl;$('saveJpg').hidden=true;
 const preview=new Image();preview.alt='澄江波动实验图';
 $('exportFrame').replaceChildren(sheet);$('exportStatus').textContent='可保存矢量图。';
 $('printout').showModal();
 const image=new Image();
 image.onload=()=>{
   if(!sheet.isConnected)return;
   const canvas=document.createElement('canvas');canvas.width=Wd*2;canvas.height=H*2;
   const g=canvas.getContext('2d');g.scale(2,2);g.drawImage(image,0,0,Wd,H);
   const jpeg=canvas.toDataURL('image/jpeg',.96);
   $('saveJpg').href=jpeg;$('saveJpg').hidden=false;
   $('exportStatus').textContent='已记录当前时间、探针与曲线。JPG 尺寸为 '+canvas.width+' × '+canvas.height+' 像素。';
   preview.src=jpeg;
   sheet.replaceWith(preview);
 };
 image.src=dataUrl;
};

bindPlot($('field'),true);bindPlot($('history'),false);
for(const mode of modes)$(mode).onclick=()=>setup(mode);
$('time').oninput=e=>seek(Number(e.target.value));
function enterPosition(commit){
 stop();
 const value=$('x').valueAsNumber;
 if(!commit&&(!Number.isFinite(value)||value<0||value>sim.L))return;
 locate(Number.isFinite(value)?value/sim.DX:probe,commit);
}
$('x').oninput=()=>enterPosition(false);
$('x').onchange=$('x').onblur=()=>enterPosition(true);
$('x').onkeydown=e=>{if(e.key==='Enter')enterPosition(true)};
$('before').onclick=()=>seek(idx-1);$('after').onclick=()=>seek(idx+1);
$('play').onclick=play;$('ratio').onchange=()=>setup('interface');
$('analytic').onchange=render;
$('instructions').onclick=()=>{stop();$('manual').showModal()};
$('reset').onclick=()=>{$('ratio').value='1';setup('fixed',true)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
setup('fixed',true);
new ResizeObserver(()=>{drawAxes();drawHistory();render()}).observe($('field'));
})();

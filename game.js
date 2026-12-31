'use strict';
(()=>{
const $=id=>document.getElementById(id),B=Bakery;
const money=n=>'¥'+n,labels=['第一天','第二天','第三天','第四天','第五天'];
const game={mode:'half',plan:[],q:5,view:'history',curve:'best'};
const models={};
for(const mode of ['uniform','half']){
  const best=B.solve({mode}),greed=B.greedy({mode});
  models[mode]={best:{...best,...B.replay(best.plan,{mode})},greed:{...greed,...B.replay(greed.plan,{mode})}};
}
function pair(label,value){return '<div><span>'+label+'</span><b>'+value+'</b></div>'}
function listing(rows){
  return '<div class="records">'+B.DEMAND.map((n,i)=>{
    const row=rows[i];
    if(!row)return '<div class="entry pending">'+labels[i]+' · 未营业</div>';
    return '<article class="entry"><h3>'+labels[i]+' · '+row.target+' 单</h3>'+
      pair('期初现金',money(row.start))+pair('隔夜入库',row.stock+' 个')+pair('出炉',row.q+' 个')+
      pair('卖出',row.sold+' 个')+pair('含隔夜',row.oldSold+' 个')+pair('缺货',row.missed+' 个')+
      pair('留到明天',row.carry+' 个')+pair('报废',row.waste+' 个')+
      pair('成本','−'+money(row.cost))+pair('进账','+'+money(row.revenue))+pair('打烊',money(row.cash))+'</article>';
  }).join('')+'</div>';
}
function comparison(){
  const {best,greed}=models[game.mode],active=game.curve==='best';
  $('difference').textContent='最优 '+money(best.value)+'，贪心 '+money(greed.value)+'。提前多烤 1 个，五天多赚 '+money(best.value-greed.value)+'。';
  $('best').setAttribute('aria-pressed',String(active));$('greed').setAttribute('aria-pressed',String(!active));
  const small=matchMedia('(max-width:620px)').matches,w=small?340:860,h=small?216:236;
  const top=16,base=h-33;
  const X=i=>39+(w-74)*i/5,Y=n=>base-(base-top)*n/200;
  let svg='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="最优和贪心两种策略的打烊现金。实线方点代表最优，虚线圆点代表贪心。货币单位为元。" font-family="Arial,Microsoft YaHei,sans-serif" font-size="'+(small?12:15)+'" fill="#654638">';
  for(const v of [0,50,100,150,200]){
    svg+='<text x="30" y="'+(Y(v)+5)+'" text-anchor="end">'+v+'</text><path stroke="#e6d9c4" d="M35 '+Y(v)+'H'+(w-12)+'"/>';
  }
  for(let i=0;i<=5;i++)svg+='<text x="'+X(i)+'" y="'+(h-8)+'" text-anchor="middle">'+(i?'第'+i+'天':'开局')+'</text>';
  const line=(data,isBest)=>{
    const col=isBest?'#14675b':'#af3d21',vals=[B.START_CASH,...data.rows.map(r=>r.cash)];
    let s='<polyline points="'+vals.map((v,i)=>X(i)+','+Y(v)).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="'+(isBest?4:2.5)+'" '+(isBest?'':'stroke-dasharray="6 5"')+'/>';
    vals.forEach((v,i)=>{
      const x=X(i),y=Y(v);
      s+=isBest?'<rect fill="#14675b" x="'+(x-5)+'" y="'+(y-5)+'" width="10" height="10"/>':'<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="#fff8ee" stroke="#af3d21" stroke-width="2"/>';
      if(!i&&!isBest)return;
      const dy=isBest?-12:20;
      s+='<text font-weight="bold" x="'+x+'" y="'+(y+dy)+'" fill="'+col+'" text-anchor="middle">'+v+'</text>';
    });
    return s;
  };
  const daily=best.rows.map((r,i)=>r.cash-greed.rows[i].cash);
  $('chart').innerHTML=svg+line(best,true)+line(greed,false)+'</svg>'+
    '<div class="deltas"><span>最优减贪心</span>'+daily.map((n,i)=>'<span>第'+(i+1)+'天 <b>'+(n>0?'+':'')+n+'</b></span>').join('')+'</div>';
  const chosen=active?best:greed;
  $('detail').innerHTML='<p><b>'+(active?'最优 · 实线方点':'贪心 · 虚线圆点')+'</b>　每天烤 '+chosen.plan.join('、')+' 个。'+(active?'从 '+best.paths.toLocaleString('en-US')+' 种可行排产中选出。':'当天需要多少就做多少，受现金和烤炉上限约束。')+'</p>'+listing(chosen.rows)+
    '<p class="muted">'+(game.mode==='half'?'半价经营中，隔夜面包卖 3 元。额外成本 2 元，所以比贪心多赚 1 元。':'统一售价对照中，隔夜也卖 6 元。额外成本 2 元，所以比贪心多赚 4 元。')+' 图中相同的点会重合，点上方是最优值，下方是贪心值。</p>';
}
function showView(view){
  game.view=view;
  const comp=view==='compare';
  $('compare').hidden=!comp;$('journal').hidden=comp;
  $('showHistory').setAttribute('aria-pressed',String(!comp));$('showCompare').setAttribute('aria-pressed',String(comp));
  if(comp)comparison();
}
function showBatch(){
  const {plan,mode,q}=game,k=plan.length,a=B.replay(plan,{mode}),cap=B.cap(a.value);
  if(k>=5)return;
  $('batch').max=cap;$('batch').value=q;$('batch').setAttribute('aria-valuetext',q+' 个面包，最多 '+cap+' 个');
  $('amount').innerHTML=q+'<span>个</span>';
  $('less').disabled=q<=0;$('more').disabled=q>=cap;$('max').textContent=cap+' 个';
  const s=B.step(a.value,a.stock,q,B.DEMAND[k],{mode,last:k===4});
  $('calc').innerHTML=pair('成本 '+money(s.cost)+' · 预计收入 '+money(s.revenue),'预计现金 '+money(s.cash))+
    pair('卖出 '+s.sold+' · 缺货 '+s.missed,'隔夜 '+s.carry+' · 报废 '+s.waste);
  $('breadTray').innerHTML=Array.from({length:q},(_,i)=>'<use href="#loaf" x="'+(161+i*35)+'" y="'+(239-3*(i%2))+'" width="36" height="31"/>').join('');
}
function present(note){
  const {plan,mode}=game,k=plan.length,a=B.replay(plan,{mode}),done=k===5,best=models[mode].best;
  $('days').innerHTML=B.DEMAND.map((v,i)=>'<li class="'+(i===2?'party ':'')+(i<k?'done':'')+'"'+(k===i?' aria-current="step"':'')+'><b>'+(i<k?'✓ ':'')+(i===2?'节庆':labels[i])+'</b><strong>'+v+'<small>个</small></strong>'+(i===2?'<em>第 3 天</em>':'')+'</li>').join('');
  $('cash').textContent=money(a.value);$('old').textContent=a.stock+' 个';
  $('discard').textContent=a.rows.reduce((v,r)=>v+r.waste,0)+' 个';
  $('progress').textContent=done?'五日收官':'第 '+(k+1)+' / 5 天 · '+B.DAYS[k];
  $('mode').textContent=mode==='half'?'隔夜半价 ⇄':'统一售价 ⇄';
  $('undo').disabled=!k;
  $('planner').hidden=done;$('finish').hidden=!done;
  $('shopTime').textContent=done?'CLOSE':'04:00';
  if(!done){
    const cap=B.cap(a.value);
    $('headline').textContent='今天要卖 '+B.DEMAND[k]+' 个，烤多少？';
    $('limit').textContent='成本 2 元，售价 6 元。'+(cap<B.CAP?'最多烤 '+cap+' 个。':k===4?'余货将报废。':'隔夜优先卖。');
    game.q=Math.min(game.q,cap);showBatch();
  }else{
    $('breadTray').innerHTML='';
    const gap=best.value-a.value;

    $('headline').textContent=!gap?'达成最佳经营！':'五天打烊，清点收银箱';
    $('finish').innerHTML='<strong>'+money(a.value)+'</strong><p>净赚 '+money(a.value-B.START_CASH)+'，卖出 '+a.rows.reduce((v,s)=>v+s.sold,0)+' 个。'+
      (gap?'距最优差 '+money(gap)+'。':'你达到了这个定价下的最高现金。')+'</p><p>本局产量　'+plan.join(' / ')+'</p><button class="major" id="again">再开一家店</button>';
    $('again').onclick=()=>restart(game.mode);
  }
  $('live').textContent=note||'小提示　明天卖剩的面包，可以赶上第三天的节庆。';
  if(k===5){
    const gap=B.solve({mode}).value-a.value;
    if(gap>0){
      const earliest=plan.findIndex((_,i)=>B.solve({mode},plan.slice(0,i+1)).value<best.value);
      const choice=B.solve({mode},plan.slice(0,earliest)).plan[earliest];
      $('finish').querySelector('p').textContent='净赚 '+money(a.value-B.START_CASH)+'，差 '+money(gap)+' 到最优。可回到'+labels[earliest]+'试烤 '+choice+' 个，之前的账不变。';
      const b=document.createElement('button');b.textContent='从'+labels[earliest]+'重试';
      b.className='redo';b.onclick=()=>{game.plan=plan.slice(0,earliest);game.q=choice;game.view='history';present('已恢复当天开炉前的现金和库存。可试烤 '+choice+' 个。');$('batch').focus({preventScroll:true})};
      $('finish').append(b);
    }
  }
  $('journal').innerHTML=k?listing(a.rows):'<p class="muted">营业后，这里会记下每天的销售、成本、库存与打烊现金。</p>';
  showView(game.view);
}
function restart(mode){
  Object.assign(game,{mode,plan:[],q:5,curve:'best',view:'history'});
  present();$('batch').focus({preventScroll:true});
}
function settle(){
  if(game.plan.length>=5)return;
  game.plan.push(game.q);
  const a=B.replay(game.plan,game),last=a.rows.at(-1),k=game.plan.length;
  game.q=Math.min(B.cap(a.value),Math.max(0,(B.DEMAND[k]||0)-a.stock));
  game.view='history';
  present(labels[k-1]+'售出 '+last.sold+' 个（含隔夜 '+last.oldSold+' 个），进账 '+money(last.revenue)+'，留存 '+last.carry+' 个，报废 '+last.waste+' 个。');
  if(k===5)$('again').focus({preventScroll:true});else $('batch').focus({preventScroll:true});
}
function undo(){
  if(!game.plan.length)return;
  game.q=game.plan.pop();game.view='history';present('已撤回这一日，现金和库存恢复至开炉前。');
  $('batch').focus({preventScroll:true});
}
function popup(heading,html){
  $('modalTitle').textContent=heading;$('contents').innerHTML=html;$('modal').showModal();
}
function confirmReset(mode){
  $('modal').close();
  if(!game.plan.length||game.plan.length===5){restart(mode);return}
  popup('重新开始五天？','<p>重开会清空这一局的排产和现金流水。关掉窗口可以继续经营。</p><button id="yes" class="major">确认重开</button>');
  $('yes').onclick=()=>{$('modal').close();restart(mode)};
}
$('rules').onclick=()=>popup('五天，挣到最多的现金','<p>带着 10 元出发。街区每天的预订量已经贴在上方，第三天是节庆。</p><ul><li>拖动滑杆或按加减决定产量。先付每个 2 元的成本，每天烤炉最多出 12 个。按「开炉营业」推进一天。</li><li>先卖隔夜，再卖新鲜。新鲜每个 6 元，隔夜按所选规则卖 3 元或 6 元。没有卖出的需求直接流失。</li><li>只留当天新鲜面包，最多 4 个。余下的、到期的和第五天库存一律报废。</li><li>日历上打勾表示已结算。随时可撤回上一天，或展开策略对照。最优按期末现金计算。</li></ul><p>用 Tab 选择控件，方向键调滑杆，Enter 或空格按按钮，Esc 关窗口。刷新会重新开局。</p>');
$('mode').onclick=()=>{
  popup('隔夜面包卖多少？','<p>两局的需求、成本、库存和产能完全相同。切换规则后从第一天开始。</p><button class="choice" id="half">半价经营 · 隔夜 3 元</button><p>隔夜按半价，提前备货的利润很薄。</p><button class="choice" id="uniform">统一售价对照 · 隔夜 6 元</button><p>复现统一售价的基准，单独观察库存价值。</p>');
  for(const mode of ['half','uniform'])$(mode).onclick=()=>mode===game.mode?$('modal').close():confirmReset(mode);
};
$('reset').onclick=()=>confirmReset(game.mode);$('undo').onclick=undo;
$('batch').oninput=e=>{game.q=Number(e.target.value);showBatch()};
$('more').onclick=()=>{game.q=Math.min(game.q+1,Number($('batch').max));showBatch()};
$('less').onclick=()=>{game.q=Math.max(0,game.q-1);showBatch()};
$('settle').onclick=settle;$('showCompare').onclick=()=>showView('compare');
$('showHistory').onclick=()=>showView('history');
for(const curve of ['best','greed'])$(curve).onclick=()=>{game.curve=curve;comparison()};
matchMedia('(max-width:620px)').addEventListener('change',()=>{if(game.view==='compare')comparison()});
present();
})();

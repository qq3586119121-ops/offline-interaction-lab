'use strict';
(()=>{
const $=k=>document.getElementById(k),S=Sla;
const label={created:'客户进线',reply:'回复',customer_msg:'客户补充',solved:'解决',cancelled:'客户撤销',reopen:'客户重开'};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const short=t=>t.slice(5).replace('-','/');
const icon=k=>'<i aria-hidden="true" class="swatch '+k+'"></i>';
let when=S.OBSERVE,late=false,current,trigger;
const buttons=S.TIMES.map(t=>{
 const b=document.createElement('button');
 const [date,time]=short(t).split(' ');b.innerHTML=date+'<small>'+time+'</small>';
 b.setAttribute('aria-label',date+' '+time);b.onclick=()=>{when=t;render()};
 $('times').append(b);return b;
});
function conclusion(row){
 if(!row.ok)return ['fail','danger',!row.frOk&&!row.resOk?'两项超时':!row.frOk?'首响超时':'解决超时'];
 if(!row.solved||!row.replied)return ['hold','wait','计时中'];
 return ['pass','safe','达标'];
}
function metric(row,isFirst){
 const met=isFirst?row.frOk:row.resOk;
 const mins=isFirst?row.frMin:row.resMin,limit=isFirst?240:480;
 const open=isFirst?!row.replied:!row.solved;
 const level=!met?'fail':open?'hold':'pass';
 const type=isFirst?'首次响应':'最终解决';
 const status=open?(isFirst?'未响应':row.reopen?'重开中':'未解决'):(met?'达标':'超 '+(mins-limit)+' 分');
 return '<td class="metricCell" data-label="'+type+' ≤ '+limit+' 分"><button class="metric '+level+'" data-id="'+esc(row.id)+'" data-for="'+(isFirst?'first':'final')+'" aria-label="'+esc(row.id)+' '+type+' '+mins+' 分钟，'+status+'，查看时间线"><span class="tick">'+icon(!met?'danger':open?'wait':'safe')+mins+'</span><small>'+status+'</small></button></td>';
}
function updateList(){
 const {rows,denom,excluded}=current;
 $('all').setAttribute('aria-pressed',String(!late));$('late').setAttribute('aria-pressed',String(late));
 const visible=rows.filter(r=>!late||!r.ok);
 visible.sort((a,b)=>Number(a.ok)-Number(b.ok)||a.id.localeCompare(b.id));
 $('shown').textContent='· '+visible.length+' 张';
 $('tableBody').innerHTML=visible.map(r=>{
   const [kind,pattern,outcome]=conclusion(r);
   return '<tr><th scope="row"><button data-id="'+esc(r.id)+'" data-for="'+(r.frOk?'final':'first')+'">'+esc(r.id)+'<small>'+short(r.created_at)+'</small></button></th>'+
    ['channel','priority','agent'].map((key,i)=>'<td data-label="'+['渠道','优先级','负责人'][i]+'">'+esc(r[key])+'</td>').join('')+
    metric(r,true)+metric(r,false)+'<td><span class="badge '+kind+'">'+icon(pattern)+outcome+'</span></td></tr>';
 }).join('');
 $('empty').hidden=visible.length>0;
 $('empty').textContent=!denom?'此时点与筛选条件下没有有效工单，调整时间或筛选即可。':'没有超时工单，选择“全部”查看当前工单。';
 $('audit').textContent='按事件编号去重，撤销单不进分母。'+(excluded.length?'本次排除 '+excluded.map(r=>r.id).join('、')+'。':'')+' 明细范围仅影响表格。';
 $('announce').textContent='时点 '+when+'，有效 '+denom+' 张，超时 '+(denom-current.ok)+' 张，当前列表 '+visible.length+' 张。';
}
function render(){
 try{
  current=S.report(when,{channel:$('channel').value,priority:$('priority').value});
  $('error').hidden=true;$('results').hidden=false;
 }catch(err){$('error').textContent='统计已停止。'+err.message;$('error').hidden=false;$('results').hidden=true;return}
 const {denom,ok,complete,pending,lateReply,lateSolve,rate,excluded}=current;
 const lateCount=denom-ok;
 $('context').textContent='截至 '+when+'　·　以营业分钟计时';
 $('custom').value=when.replace(' ','T');
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(S.TIMES[i]===when)));
 $('rate').textContent=rate===null?'—':(rate*100).toFixed(1)+'%';
 $('fraction').textContent=denom?ok+' / '+denom:'—';
 $('arc').setAttribute('stroke-dasharray',String((rate||0)*100)+' 100');
 $('rateLabel').textContent=pending?'SLA 未超时占比':'SLA 达标率';
 $('sample').textContent=!denom?'样本为空，比例不计算':pending?'含 '+pending+' 张计时中，已达标 '+complete+' 张':'两项时限均满足的工单占比';
 $('count').textContent=String(denom);
 $('cancel').textContent='排除 '+excluded.length+' 张已撤销';
 const buckets=[['safe','达标',complete],['danger','超时',lateCount],['wait','计时中',pending]];
 $('segments').innerHTML=buckets.filter(q=>q[2]).map(([k,,n])=>'<i class="'+k+'" style="flex:'+n+'"></i>').join('');
 $('legend').innerHTML=buckets.map(([k,t,n])=>'<span>'+icon(k)+t+' '+n+'</span>').join('');
 $('miss').innerHTML=[['首次响应',lateReply],['最终解决',lateSolve]].map(([t,n])=>'<div class="missRow"><span>'+t+'</span><div class="barTrack"><i class="danger" style="width:'+100*n/(denom||1)+'%"></i></div><b>'+n+' 张</b></div>').join('');
 $('overlap').textContent='两项都超时 '+(lateReply+lateSolve-lateCount)+' 张，去重后共 '+lateCount+' 张超时。';
 updateList();
}
function modal(title,body,opener){
 trigger=opener;$('drawerTitle').textContent=title;
 $('content').innerHTML=body;$('drawer').showModal();$('drawer').scrollTop=0;$('close').focus();
}
$('drawer').addEventListener('close',()=>{if(trigger&&trigger.isConnected)trigger.focus({preventScroll:true});trigger=null});
function inspect(row,first,opener){
 const end=first?row.replyAt:row.solvedAt;
 const elapsed=first?row.frMin:row.resMin,limit=first?240:480;
 const done=first?row.replied:row.solved;
 const from=S.parse(row.created_at),to=S.parse(end),chunks=S.segments(from,to);
 const gross=(to-from)/60000;
 const title=first?'首次响应':'最终解决';
 const delta=elapsed-limit;
 const verdict=delta>0?'超时 '+delta+' 分钟':done?'达标':'计时中，尚未超时';
 const milestones=row.history.map(e=>'<li><div class="recordTitle"><b>'+label[e.type]+'</b><time>'+short(e.at)+'</time></div><p>'+esc(e.event_id)+' · '+(e.actor==='agent'?'客服':'客户')+
  (e.type==='solved'&&row.history.some(x=>x.type==='reopen'&&x.at>e.at)?' · 后续重开，本次解决失效':'')+'</p></li>').join('');
 const periods=chunks.map(s=>'<div class="split"><span>'+short(s.from)+' – '+s.to.slice(-5)+'</span><b>'+s.minutes+' 分</b></div>').join('');
 const explanation=first?'只认客服的第一条回复，客户补充不算响应。':'重开使上次解决失效。重开前的已解决区间不暂停计时，仍从进线算到最后一次有效解决。';
 const lead=done?'计至 '+title+' '+short(end):'截至 '+short(end)+' 仍'+(first?'未响应。':'未解决。');
 modal(row.id+' · '+title,'<div class="hero '+(delta>0?'fail':'')+'"><div class="recordTitle"><strong>'+elapsed+' 分</strong><b>'+verdict+'</b></div><p>上限 '+limit+' 分钟。'+lead+'</p></div>'+
  '<h3>计时拆分</h3><p>自然时间 '+gross+' 分 − 非营业 '+(gross-elapsed)+' 分 = 营业 '+elapsed+' 分</p>'+ (periods||'<p>尚无营业时间重叠。</p>')+
  '<h3>事件时间线</h3><p>'+explanation+'</p><ol>'+milestones+'</ol><p>只显示截至 '+when+' 已发生的事件。相同编号与内容只记一次。</p>',opener);
}
$('tableBody').addEventListener('click',e=>{
  const b=e.target.closest('button[data-id]');if(!b)return;
  const row=current.rows.find(r=>r.id===b.dataset.id);
  if(row)inspect(row,b.dataset.for==='first',b);
});
$('guide').onclick=()=>modal('怎样计算时限','<h3>只算营业分钟</h3><p>按北京时间，周一至周六 09:00 至 12:00 和 13:00 至 18:00。周日全天休息。按区间交集求和，包含开始分钟，不包含结束分钟。</p><h3>两项都要满足</h3><p>从进线起，客服首次回复须在 240 分钟内，最终解决须在 480 分钟内。正好达到阈值仍计入时限内。客户留言不构成回复。客户重开使先前解决失效，解决时钟仍从进线起算。</p><h3>观察时点与统计分母</h3><p>先按事件编号核对全表，内容冲突时停止统计。重复的相同记录只留一条。只重放观察时点及以前的事件，撤销单排除。未完成项计到当前观察时点。</p><p>若还有未超时的未完成单，标题显示“未超时占比”，分子包括计时中的单。已超时的未完单计入超时。没有有效工单时比例留空。</p><h3>键盘操作</h3><p>按 Tab 移动，Enter 打开分钟明细。Esc 关闭并返回触发按钮。日期和时间可以按分钟调整。</p>',$('guide'));
$('custom').onchange=()=>{
 if(!$('custom').value||!$('custom').checkValidity()){$('custom').value=when.replace(' ','T');return}
 when=$('custom').value.replace('T',' ');render();
};
$('channel').onchange=render;$('priority').onchange=render;
$('late').onclick=()=>{late=true;updateList()};$('all').onclick=()=>{late=false;updateList()};
$('reset').onclick=()=>{when=S.OBSERVE;late=false;$('channel').value='';$('priority').value='';render()};
render();
})();

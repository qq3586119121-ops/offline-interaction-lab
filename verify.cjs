'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),S=require('./sla.js');
function records(file,fields){
  const [head,...lines]=fs.readFileSync(path.join(__dirname,file),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
  A.equal(head,fields);const keys=fields.split(',');
  return lines.map(l=>{const r=l.split(',');A.equal(r.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,r[i]]))});
}
const tickets=records('tickets.csv','ticket_id,created_at,channel,priority,agent');
const events=records('events.csv','event_id,ticket_id,type,at,actor');
A.deepEqual(events,S.events,'events.csv mismatch');A.deepEqual(tickets,S.tickets,'tickets.csv mismatch');
const times=['03-02 18:00','03-03 18:00','03-04 15:30','03-06 12:00','03-07 18:00','03-09 18:00'].map(s=>'2026-'+s);
A.deepEqual(S.TIMES,times);
// Calendar oracle: a minute-by-minute prefix sum. March 1, 2026 is Sunday in the local business calendar.
const index=t=>(Number(t.slice(8,10))-1)*1440+Number(t.slice(11,13))*60+Number(t.slice(14));
const sum=[0];
for(let i=0;i<11*1440;i++){
  const m=i%1440,workday=Math.floor(i/1440)%7!==0;
  const on=workday&&((540<=m&&m<720)||(780<=m&&m<1080));
  sum.push(sum[i]+Number(on));
}
const seen=new Map();
for(const e of events){
 if(seen.has(e.event_id))A.deepEqual(seen.get(e.event_id),e);
 seen.set(e.event_id,e);
}
function oracle(now){
  const active=[],cancelled=[];
  for(const t of tickets){
    const id=t.ticket_id;if(t.created_at>now)continue;
    const hist=[...seen.values()].filter(e=>e.ticket_id===id&&e.at<=now).sort((a,b)=>a.at.localeCompare(b.at));
    if(hist.find(e=>e.type==='cancelled')){cancelled.push(id);continue}
    const first=hist.find(e=>e.actor==='agent'&&e.type==='reply');
    const reason=hist.filter(e=>e.type==='reopen'||e.type==='solved').at(-1);
    const last=reason?.type==='solved'?reason:null;
    const mins=e=>sum[index(e?e.at:now)]-sum[index(t.created_at)];
    const x=mins(first),y=mins(last);
    active.push({id,channel:t.channel,priority:t.priority,fr:x,res:y,
      replied:!!first,solved:!!last,reopen:hist.filter(e=>e.type==='reopen').length,
      history:hist.map(e=>e.event_id),ok:x<=240&&y<=480});
  }
  return {active,cancelled};
}
let runs=0;
function compare(when){
 const o=oracle(when);
 for(const channel of ['','在线','电话','邮件'])for(const priority of ['','高','中','低']){
   const fits=r=>(!channel||channel===r.channel)&&(!priority||priority===r.priority);
   const a=o.active.filter(fits),r=S.report(when,{channel,priority});
   A.deepEqual(r.rows.map(t=>({id:t.id,channel:t.channel,priority:t.priority,fr:t.frMin,res:t.resMin,replied:t.replied,solved:t.solved,reopen:t.reopen,history:t.history.map(e=>e.event_id),ok:t.ok})),a);
   const n=a.filter(x=>x.ok).length,l=a.filter(x=>x.fr>240).length,g=a.filter(x=>x.res>480).length;
   A.deepEqual([r.denom,r.ok,r.complete,r.rate,r.lateReply,r.lateSolve],[a.length,n,a.filter(x=>x.ok&&x.replied&&x.solved).length,a.length?n/a.length:null,l,g]);
   A.deepEqual(r.excluded.map(x=>x.id),tickets.filter(t=>o.cancelled.includes(t.ticket_id)&&fits(t)).map(t=>t.ticket_id));
   runs++;
 }
}
const targets=[[1,1,0],[1,2,0],[2,3,1],[2,4,1],[3,6,1],[3,6,0]];
times.forEach((t,i)=>{
 compare(t);const r=S.report(t);
 A.deepEqual([r.ok,r.denom,r.pending],targets[i]);
 console.log(t+' within='+r.ok+'/'+r.denom+' running='+r.pending+' '+r.rows.map(x=>x.id+'='+x.frMin+'/'+x.resMin).join(' '));
});
const additional=new Set(['2026-03-01 09:00','2026-03-06 13:00','2026-03-06 13:01','2026-03-08 12:00','2026-03-10 18:00']);
for(const e of events){
  const ms=Date.parse(e.at.replace(' ','T')+'Z');
  for(const d of [-1,0,1])additional.add(new Date(ms+d*60000).toISOString().slice(0,16).replace('T',' '));
}
for(const t of additional)compare(t);
A.throws(()=>S.report(S.OBSERVE,{}, {tickets,events:[...events,{...events[1],at:'2026-03-02 14:11'}]}),/事件冲突/);
A.throws(()=>S.parse('2026-02-30 09:00'));
A.equal(S.report('2026-03-04 14:59').rows.find(r=>r.id==='T-105').solved,true);
A.equal(S.report('2026-03-04 15:00').rows.find(r=>r.id==='T-105').solved,false);
A.equal(S.report('2026-03-06 13:01').rows.find(r=>r.id==='T-107').frOk,false);
console.log('PASS independent minute-grid oracle | '+runs+' time/filter checks | conflict, invalid date, reopening and cutoff tests');

const chart=fs.readFileSync(path.join(__dirname,'calendar.md'),'utf8').split(/\r?\n/).filter(line=>line.startsWith('|03-'));
A.equal(chart.length,6);
for(const [n,t] of times.entries()){
  const v=S.report(t);
  A.deepEqual(chart[n].split('|').slice(1,-1),[t.slice(5),v.ok+' / '+v.denom,String(v.complete),String(v.pending),String(v.lateReply),String(v.lateSolve),String(v.denom-v.ok)]);
}
console.log('PASS all six documented snapshots checked against the report');

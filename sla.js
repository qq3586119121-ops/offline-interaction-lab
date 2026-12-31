'use strict';
(function(root){
const MINUTE=60000,DAY=1440*MINUTE,TZ=480*MINUTE;
const SHIFTS=[[540,720],[780,1080]];
const TIMES=['03-02 18:00','03-03 18:00','03-04 15:30','03-06 12:00','03-07 18:00','03-09 18:00'].map(t=>'2026-'+t);
const OBSERVE=TIMES.at(-1);
const tickets=[
{"ticket_id":"T-101","created_at":"2026-03-02 09:30","channel":"电话","priority":"高","agent":"林岚"},
{"ticket_id":"T-102","created_at":"2026-03-06 17:30","channel":"在线","priority":"中","agent":"周野"},
{"ticket_id":"T-103","created_at":"2026-03-07 17:50","channel":"邮件","priority":"低","agent":"林岚"},
{"ticket_id":"T-104","created_at":"2026-03-03 11:30","channel":"在线","priority":"高","agent":"周野"},
{"ticket_id":"T-105","created_at":"2026-03-04 10:00","channel":"电话","priority":"中","agent":"林岚"},
{"ticket_id":"T-106","created_at":"2026-03-04 11:00","channel":"在线","priority":"低","agent":"周野"},
{"ticket_id":"T-107","created_at":"2026-03-05 17:00","channel":"电话","priority":"高","agent":"林岚"}
];
const events=[
{"event_id":"E-001","ticket_id":"T-101","type":"created","at":"2026-03-02 09:30","actor":"customer"},
{"event_id":"E-002","ticket_id":"T-101","type":"reply","at":"2026-03-02 14:10","actor":"agent"},
{"event_id":"E-002","ticket_id":"T-101","type":"reply","at":"2026-03-02 14:10","actor":"agent"},
{"event_id":"E-003","ticket_id":"T-101","type":"solved","at":"2026-03-02 15:00","actor":"agent"},
{"event_id":"E-010","ticket_id":"T-102","type":"created","at":"2026-03-06 17:30","actor":"customer"},
{"event_id":"E-011","ticket_id":"T-102","type":"customer_msg","at":"2026-03-06 17:45","actor":"customer"},
{"event_id":"E-012","ticket_id":"T-102","type":"reply","at":"2026-03-07 10:15","actor":"agent"},
{"event_id":"E-013","ticket_id":"T-102","type":"solved","at":"2026-03-07 11:00","actor":"agent"},
{"event_id":"E-020","ticket_id":"T-103","type":"created","at":"2026-03-07 17:50","actor":"customer"},
{"event_id":"E-021","ticket_id":"T-103","type":"reply","at":"2026-03-09 09:20","actor":"agent"},
{"event_id":"E-022","ticket_id":"T-103","type":"solved","at":"2026-03-09 10:00","actor":"agent"},
{"event_id":"E-030","ticket_id":"T-104","type":"created","at":"2026-03-03 11:30","actor":"customer"},
{"event_id":"E-031","ticket_id":"T-104","type":"reply","at":"2026-03-03 16:40","actor":"agent"},
{"event_id":"E-032","ticket_id":"T-104","type":"solved","at":"2026-03-03 16:50","actor":"agent"},
{"event_id":"E-040","ticket_id":"T-105","type":"created","at":"2026-03-04 10:00","actor":"customer"},
{"event_id":"E-041","ticket_id":"T-105","type":"reply","at":"2026-03-04 10:20","actor":"agent"},
{"event_id":"E-042","ticket_id":"T-105","type":"solved","at":"2026-03-04 11:00","actor":"agent"},
{"event_id":"E-043","ticket_id":"T-105","type":"reopen","at":"2026-03-04 15:00","actor":"customer"},
{"event_id":"E-044","ticket_id":"T-105","type":"solved","at":"2026-03-05 10:10","actor":"agent"},
{"event_id":"E-050","ticket_id":"T-106","type":"created","at":"2026-03-04 11:00","actor":"customer"},
{"event_id":"E-051","ticket_id":"T-106","type":"cancelled","at":"2026-03-04 11:30","actor":"customer"},
{"event_id":"E-060","ticket_id":"T-107","type":"created","at":"2026-03-05 17:00","actor":"customer"},
{"event_id":"E-061","ticket_id":"T-107","type":"customer_msg","at":"2026-03-05 17:20","actor":"customer"},
{"event_id":"E-062","ticket_id":"T-107","type":"reply","at":"2026-03-10 09:05","actor":"agent"}
];
function fmt(t){return new Date(t+TZ).toISOString().slice(0,16).replace('T',' ')}
function parse(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s))throw Error('时间格式错误');
  const ms=Date.parse(s.replace(' ','T')+':00+08:00');
  if(!Number.isFinite(ms)||fmt(ms)!==s)throw Error('日期或分钟越界');
  return ms;
}
function segments(start,end){
  if(!Number.isFinite(start)||!Number.isFinite(end)||end-start>366*DAY)throw RangeError('计时范围无效');
  const result=[];
  for(let d=Math.floor((start+TZ)/DAY)*DAY-TZ;d<end;d+=DAY){
    if(!new Date(d+TZ).getUTCDay())continue;
    for(const [from,to] of SHIFTS){
      const a=Math.max(start,d+from*MINUTE),b=Math.min(end,d+to*MINUTE);
      if(b>a)result.push({from:fmt(a),to:fmt(b),minutes:(b-a)/MINUTE});
    }
  }
  return result;
}
function businessMinutes(start,end){return segments(start,end).reduce((n,s)=>n+s.minutes,0)}
function dedupeEvents(input){
  const map=new Map();
  for(const e of input){
    if(!e.event_id)throw Error('缺少事件编号');
    const prev=map.get(e.event_id);
    if(prev&&['ticket_id','type','at','actor'].some(k=>prev[k]!==e[k]))throw Error('事件冲突 '+e.event_id);
    if(!prev)map.set(e.event_id,e);
  }
  return [...map.values()];
}
function report(when=OBSERVE,filter={},source={tickets,events}){
  const observed=parse(when);
  const all=new Map(source.tickets.map(t=>[t.ticket_id,t]));
  if(all.size!==source.tickets.length)throw Error('重复工单编号');
  const unique=dedupeEvents(source.events);
  const matches=t=>(!filter.channel||t.channel===filter.channel)&&(!filter.priority||t.priority===filter.priority);
  const by=new Map();
  for(const e of unique){
    const t=all.get(e.ticket_id);
    if(!t||!['created','customer_msg','reply','solved','reopen','cancelled'].includes(e.type)||!['customer','agent'].includes(e.actor))throw Error('事件引用无效 '+e.event_id);
    const ms=parse(e.at);
    if(ms<parse(t.created_at))throw Error('事件发生在进线前 '+e.event_id);
    if(ms>observed)continue;
    if(!by.has(e.ticket_id))by.set(e.ticket_id,[]);
    by.get(e.ticket_id).push(e);
  }
  const rows=[],excluded=[];
  for(const t of all.values()){
    const start=parse(t.created_at);
    if(start>observed||!matches(t))continue;
    const history=(by.get(t.ticket_id)||[]).slice().sort((x,y)=>parse(x.at)-parse(y.at)||x.event_id.localeCompare(y.event_id));
    if(history.some(e=>e.type==='cancelled')){
      excluded.push({...t,id:t.ticket_id,history});continue;
    }
    let first=null,final=null,reopen=0;
    for(const e of history){
      if(e.type==='reply'&&e.actor==='agent'&&!first)first=e;
      if(e.type==='solved'&&e.actor==='agent')final=e;
      if(e.type==='reopen'){reopen++;final=null}
    }
    const replyAt=first?first.at:when,solvedAt=final?final.at:when;
    const frMin=businessMinutes(start,parse(replyAt)),resMin=businessMinutes(start,parse(solvedAt));
    const frOk=frMin<=240,resOk=resMin<=480;
    rows.push({...t,id:t.ticket_id,replied:!!first,solved:!!final,reopen,replyAt,solvedAt,
      frMin,resMin,frOk,resOk,ok:frOk&&resOk,history});
  }
  const denom=rows.length,ok=rows.filter(r=>r.ok).length;
  const complete=rows.filter(r=>r.ok&&r.replied&&r.solved).length;
  const lateReply=rows.filter(r=>!r.frOk).length,lateSolve=rows.filter(r=>!r.resOk).length;
  return {when,rows,excluded,denom,ok,complete,pending:ok-complete,rate:denom?ok/denom:null,lateReply,lateSolve};
}
const api={TIMES,OBSERVE,tickets,events,fmt,parse,segments,businessMinutes,dedupeEvents,report};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Sla=api;
})(this);

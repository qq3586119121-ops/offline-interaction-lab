(function(g){
'use strict'
// 金额自录入起均为分。四列依次为月末余额、出库销售成本、退货冲回金额、调拨成本。
const months=[31,28,31]
const catalog=[
 ['S01','东仓','F21','暖砂 200 彩卷','胶片',[[200000,100000,0,10000],[180000,158000,8000,0],[160000,200000,0,0]]],
 ['S02','东仓','P05','绒面相纸 5×7','相纸',[[320000,20000,0,0],[300000,10000,0,0],[280000,0,0,0]]],
 ['S03','西仓','F21','暖砂 200 彩卷','胶片',[[110000,140000,0,0],[120000,90000,0,0],[100000,104000,4000,10000]]],
 ['S04','西仓','P05','绒面相纸 5×7','相纸',[[65000,0,0,0],[65000,0,0,0],[65000,0,0,0]]],
 ['S05','东仓','C14','彩色显影套液','药液',[[65000,105000,0,0],[55000,88000,0,0],[60000,92000,0,0]]],
 ['S06','西仓','C14','彩色显影套液','药液',[[55000,32000,0,0],[null,65000,0,0],[50000,60000,0,0]]],
 ['S07','西仓','F88','夜行 800 彩卷','胶片',[[0,40000,0,0],[0,30000,0,0],[0,15000,0,0]]],
 ['S08','东仓','F88','夜行 800 彩卷','胶片',[[90000,65000,3000,0],[80000,68000,0,0],[85000,80000,0,0]]]
].map(([id,site,sku,name,group,records])=>({id,site,sku,name,group,records}))
const indices=key=>{if(!Number.isInteger(key)||key<0||key>3)throw RangeError('month');return key?[key-1]:[0,1,2]}
const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0)
function measure(closeSum,net,count,days,issue){
 const turns=issue?null:net*count/closeSum
 return {turns,days:turns>0?days/turns:null,net,mean:closeSum==null?null:closeSum/count,issue}
}
function read(row,ids){
 const input=ids.map(i=>row.records[i])
 if(!input.every(r=>Array.isArray(r)&&r.length===4&&r.every((v,i)=>(!i&&v===null)||(Number.isSafeInteger(v)&&v>=0&&v<=1e10))))throw RangeError('bad record')
 const missing=input.some(r=>r[0]===null)
 const close=missing?null:sum(input,r=>r[0])
 const net=sum(input,r=>r[1]-r[2])
 const issue=missing?'缺快照':close===0?'零库存':net<0?'净退货':''
 return {...row,input,close,...measure(close,net,ids.length,sum(ids,i=>months[i]),issue)}
}
function report(period=0,site='全部',group='全部',src=catalog){
 const ids=indices(period),duration=sum(ids,i=>months[i])
 const rows=src.filter(r=>(site==='全部'||site===r.site)&&(group==='全部'||group===r.group)).map(r=>read(r,ids))
 if(new Set(rows.map(r=>r.site+'~'+r.sku)).size!==rows.length)throw Error('duplicate site/sku')
 const valid=rows.filter(r=>!r.issue)
 const totals=ids.map((i,k)=>[sum(valid,r=>r.input[k][0]),sum(valid,r=>r.input[k][1]-r.input[k][2])])
 return {ids,duration,rows,valid,totals,...measure(valid.length?sum(totals,t=>t[0]):null,sum(totals,t=>t[1]),ids.length,duration,valid.length?'':'无可比记录')}
}
const api={catalog,indices,read,report}
if(typeof module==='object'&&module.exports)module.exports=api
else g.Lab=api
})(this)

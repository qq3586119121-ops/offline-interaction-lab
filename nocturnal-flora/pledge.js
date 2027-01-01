(function(g){
'use strict'
const levels=Object.freeze([
 {label:'电子版',fee:3900,stock:null,extra:'PDF 阅读版 · 在线取得'},
 {label:'布面精装',fee:12800,stock:86,extra:'精装图鉴 × 1 · 书签 × 1'},
 {label:'限量编号本',fee:20800,stock:1,extra:'精装图鉴 × 1 · 编号藏书票 × 1'},
 {label:'典藏套装',fee:35800,stock:0,extra:'编号本 × 1 · 装裱版画 × 1'}
].map(Object.freeze))
const target=2000000
const initial=()=>({outside:1979200,count:146,taken:0,mine:null,version:0,closed:false})
const valid=i=>Number.isInteger(i)&&i>=0&&i<levels.length
function remaining(s,id,edit=false){
 if(!valid(id))throw RangeError('档位无效')
 const left=levels[id].stock
 return left===null?null:left-Number(s.mine?.id===id&&!edit)-(id===2?s.taken:0)
}
function quote(s,opt){
 if(s.closed)throw Error('项目已截止')
 if(!opt||!valid(opt.id))throw Error('请选择档位')
 const {id,region,print}=opt
 if(remaining(s,id,true)===0)throw Error('余量已变动，请重新选档')
 if(typeof print!=='boolean'||!Number.isInteger(region)||region<0||region>2)throw Error('选项无效')
 if(!id&&(print||region!==0))throw Error('电子版无需配送或加购')
 const base=levels[id].fee,add=print?1600:0,ship=[0,1200,2400][region]
 return Object.freeze({id,region,print,base,add,ship,eligible:base+add,total:base+add+ship,version:s.version})
}
function act(s,a){
 if(!a||s.closed||s.version!==a.version)throw Error(s.closed?'项目已截止':'信息已更新，请复核后重新确认')
 const next={...s,version:s.version+1}
 if(a.type==='confirm')return {...next,mine:quote(s,a)}
 if(a.type==='cancel'&&s.mine)return {...next,mine:null}
 if(a.type==='rival'&&remaining(s,2)>0)return {...next,taken:s.taken+1,outside:s.outside+levels[2].fee,count:s.count+1}
 if(a.type==='end')return {...next,closed:true}
 throw Error('当前操作不可用')
}
function totals(s){
 const raised=s.outside+(s.mine?.eligible||0)
 return {raised,people:s.count+Number(!!s.mine),met:raised>=target,pct:raised*100/target,need:Math.max(0,target-raised)}
}
const api={levels,target,initial,quote,act,totals,remaining}
if(typeof module==='object'&&module.exports)module.exports=api
else g.Atlas=api
})(this)

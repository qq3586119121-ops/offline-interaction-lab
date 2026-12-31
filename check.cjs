'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parse, businessMinutes, dedupeEvents, report } = require('./sla.js');

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; console.log('ok', n, msg); };

// 1. 营业分钟：午休不计时
ok(businessMinutes(parse('2026-03-02 09:30'), parse('2026-03-02 14:10')) === 220, 'T-101 首次响应 220 分钟（09:30-12:00 + 13:00-14:10）');
ok(businessMinutes(parse('2026-03-02 09:30'), parse('2026-03-02 14:10')) !== 280, '不能按自然时间算成 280');
// 2. 跨日与周日
ok(businessMinutes(parse('2026-03-06 17:30'), parse('2026-03-07 10:15')) === 105, '周五 17:30 到周六 10:15 = 105');
ok(businessMinutes(parse('2026-03-07 17:50'), parse('2026-03-09 09:20')) === 30, '周六 17:50 跨周日到周一 09:20 = 30');
// 3. 阈值边界
ok(businessMinutes(parse('2026-03-03 11:30'), parse('2026-03-03 16:40')) === 250, 'T-104 首次响应 250 超过 240');
// 4. 重开取最后一次解决
ok(businessMinutes(parse('2026-03-04 10:00'), parse('2026-03-05 10:10')) === 490, 'T-105 最终解决 490 超过 480');
// 5. 观察时点之后的事件不计入
ok(businessMinutes(parse('2026-03-05 17:00'), parse('2026-03-09 18:00')) === 1500, 'T-107 截至观察时点已消耗 1500 分钟');
// 6. 去重
const raw = fs.readFileSync(path.join(__dirname, 'events.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
const head = 'event_id,ticket_id,type,at,actor'.split(',');
const evs = raw.map(l => { const c = l.split(','); const o = {}; head.forEach((h, i) => o[h] = c[i]); return o; });
ok(raw.length === 24 && dedupeEvents(evs).length === 23, "24 行事件去重后 23 条（E-002 重复导入）");
// 7. 冲突阻断
const conflict = evs.concat([{ event_id: 'E-002', ticket_id: 'T-101', type: 'reply', at: '2026-03-02 14:11', actor: 'agent' }]);
let threw = false; try { dedupeEvents(conflict); } catch (e) { threw = /事件冲突/.test(e.message); }
ok(threw, '同编号不同内容必须报错阻断');
// 8. 汇总
const r = report();
const byId = Object.fromEntries(r.rows.map(x => [x.id, x]));
ok(r.denom === 6 && !('T-106' in byId), '撤销工单 T-106 不进分母，分母 6');
ok(byId['T-101'].frMin === 220 && byId['T-101'].resMin === 270 && byId['T-101'].ok, 'T-101 达标');
ok(byId['T-102'].frMin === 105 && byId['T-102'].ok, 'T-102 达标');
ok(byId['T-103'].frMin === 30 && byId['T-103'].ok, 'T-103 达标');
ok(byId['T-104'].frMin === 250 && !byId['T-104'].frOk && byId['T-104'].resOk, 'T-104 仅首次响应逾期');
ok(byId['T-105'].frMin === 20 && byId['T-105'].resMin === 490 && byId['T-105'].reopen === 1 && !byId['T-105'].ok, 'T-105 重开后解决逾期');
ok(byId['T-107'].replied === false && byId['T-107'].frMin === 1500 && !byId['T-107'].ok, 'T-107 未响应，次日回复不得计入');
ok(r.ok === 3 && Math.abs(r.rate - 0.5) < 1e-9, 'SLA 达标 3/6 = 50.0%');
// 9. 观察时点提前到 03-06 12:00：未来进线的 T-103 不得出现，T-107 恰在 240 分钟阈值上
const early = report('2026-03-06 12:00');
const earlyIds = early.rows.map(x => x.id);
const early107 = early.rows.find(x => x.id === 'T-107');
ok(!earlyIds.includes('T-103') && early107.frMin === 240 && early107.frOk, '观察时点 03-06 12:00：T-103 不出现，T-107 恰为 240 分钟仍达标');
console.log(n + ' checks passed');

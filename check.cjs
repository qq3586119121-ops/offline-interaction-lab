'use strict';
const assert = require('assert');
const { runUniform, runInterface, peakNear } = require('./wave.js');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok', n, m); };
const near = (a, b, eps = 0.005) => Math.abs(a - b) <= eps;
const fold = (s) => { let m = ((s % 2) + 2) % 2; return m <= 1 ? m : 2 - m; };

const A = runUniform({ freeEnds: false });
const at = (t) => A.snaps.get(t);
let s = at(0.05);
ok(near(peakNear(s.u, A.DX, 0.2).value, 0.5) && near(peakNear(s.u, A.DX, 0.4).value, 0.5), 'A t=0.05 静止高斯分成两个半幅脉冲 +0.5 在 x=0.2、+0.5 在 x=0.4');
s = at(0.20);
ok(near(peakNear(s.u, A.DX, 0.1).value, -0.5) && near(peakNear(s.u, A.DX, 0.7).value, 0.5), 'A t=0.20 左脉冲在固定端反相为 -0.5 在 x=0.1，右脉冲仍 +0.5 在 x=0.7');
s = at(0.50);
ok(near(peakNear(s.u, A.DX, 0.7).value, -1.0), 'A t=0.50 两个反相脉冲在 x=0.7 叠加为 -1.0');
s = at(0.60);
ok(near(peakNear(s.u, A.DX, 0.9).value, -0.5) && near(peakNear(s.u, A.DX, 0.5).value, -0.5), 'A t=0.60 叠加后分开：-0.5 在 x=0.9 与 -0.5 在 x=0.5');
for (const t of [0.05, 0.10, 0.15, 0.20, 0.35, 0.40, 0.50, 0.60]) ok(Math.abs(at(t).e - 1) < 1e-3, `A t=${t} 离散能量比 ${at(t).e.toFixed(6)} 在 1±0.002 内`);

const B = runUniform({ freeEnds: true });
const b = B.snaps.get(0.20);
ok(near(peakNear(b.u, B.DX, 0.1).value, 0.5), 'B 自由端 t=0.20 反射脉冲不反相：+0.5 在 x=0.1');
ok(Math.abs(b.e - 1) < 2e-3, `B 自由端能量比 ${b.e.toFixed(6)} 在 1±0.002 内`);

const C = runInterface();
const R = peakNear(C.u, C.DX, 1.5), T = peakNear(C.u, C.DX, 2.25);
ok(near(R.value, -1 / 3, 0.005), `C 界面反射幅 ${R.value} ≈ -1/3`);
ok(near(T.value, 2 / 3, 0.005), `C 界面透射幅 ${T.value} ≈ 2/3`);
// 同张力下 Z=T/c，Z2/Z1=c1/c2=2；能量守恒 1 = R² + (Z2/Z1)T²
ok(Math.abs((1 / 9) + 2 * (4 / 9) - 1) < 1e-12, '解析能量：R² + (Z2/Z1)T² = 1/9 + 8/9 = 1');
ok(near(R.value ** 2 + 2 * T.value ** 2, 1, 0.01), `数值能量核对：R²+2T² = ${(R.value ** 2 + 2 * T.value ** 2).toFixed(4)} ≈ 1`);
console.log(n + ' checks passed');

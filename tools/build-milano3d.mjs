// Costruisce il modello 3D del tracciato "Milano Monumentale" (data/milano3d.glb).
// Asse stradale e palazzi: OpenStreetMap (ODbL), dai pezzi di mappa di Milano Rush. Monumenti: low-poly di Milano Rush.
// Dislivelli, curve sopraelevate, larghezza della pista e interno della Galleria sono progettati qui per il gioco.
// Uso: node tools/build-milano3d.mjs <racing-game/public/map> <out.glb>
// Assi: x = est, y = alto, z = sud, metri, origine in piazza del Duomo.
// Attributi extra per il gioco: _ANCHOR = (campione, 0|1), _BUILD = indice oggetto rigido, -1 = rigido fisso, -2 = striscia che segue la strada.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const THREE = createRequire(import.meta.url)('../three.min.js');
const [,, MAP, OUT] = process.argv;
const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180;

// ---------- 1. asse: [x, z, quota] sulle strade vere ----------
const W = 12, CLEAR = 8.7;
const GAL = { z0: -65, z1: -247, x: 0, zc: -157, hw: 7.4, ap: 18 };           // Galleria: bracci e ottagono misurati sull'impronta OSM
const CTRL = [[0, -62, 0], [0, -110, 0], [0, -157, 0], [0, -205, 0], [0, -250, 0], [-1, -300, 0], [0, -345, 1], [-18, -385, 3], [-58, -425, 7], [-98, -468, 10], [-122, -510, 10],
  [-150, -549, 8], [-205, -546, 3], [-260, -540, 2], [-315, -533, 6], [-365, -521, 9], [-430, -511, 7], [-500, -499, 2], [-548, -487, 1], [-578, -462, 1], [-578, -428, 2],
  [-545, -391, 7], [-505, -348, 11], [-462, -300, 8], [-415, -243, 2], [-374, -201, 0], [-338, -176, 1], [-285, -149, 5], [-225, -116, 6], [-165, -82, 2], [-126, -52, 0], [-104, -10, 0], [-76, 32, 0], [-30, 44, 0], [2, 20, 0], [2, -22, 0]];
const cr = (a, b, c, d, t) => a.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
function resample(p, n) { const m = p.length, cum = [0]; for (let i = 0; i < m; i++) { const a = p[i], b = p[(i + 1) % m]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = cum[m], out = []; n = n || Math.round(L); let j = 0; for (let k = 0; k < n; k++) { const s = k * L / n; while (cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = p[j], b = p[(j + 1) % m]; out.push(a.map((v, q) => v + (b[q] - v) * f)); } out.L = L; return out; }
function gauss(p, sg, ks) { const n = p.length, r = Math.ceil(sg * 3), w = []; for (let i = -r; i <= r; i++) w.push(Math.exp(-i * i / 2 / sg / sg)); const S = w.reduce((a, b) => a + b); return p.map((q, i) => q.map((v, k) => { if (!ks.includes(k)) return v; let a = 0; for (let d = -r; d <= r; d++) a += w[d + r] * p[(i + d + n) % n][k]; return a / S; })); }
let line = []; for (let i = 0, n = CTRL.length; i < n; i++) for (let t = 0; t < 1; t += .05) line.push(cr(CTRL[(i - 1 + n) % n], CTRL[i], CTRL[(i + 1) % n], CTRL[(i + 2) % n], t));
line = gauss(resample(line), 6, [0, 1]); line = gauss(resample(line), 14, [2]);
const N = Math.round(resample(line).L / 4); line = resample(line, N); const STEP = line.L / N;
const P = line.map(q => V(q[0], q[2], q[1])), at = i => ((i % N) + N) % N;
const head = P.map((p, i) => { const a = P[at(i - 1)], b = P[at(i + 1)]; return Math.atan2(-(b.x - a.x), -(b.z - a.z)); });
let curv = head.map((h, i) => { let d = head[at(i + 1)] - head[at(i - 1)]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d / 2 / STEP; });
const smooth1 = (a, k) => { for (let q = 0; q < k; q++) a = a.map((v, i) => (a[at(i - 1)] + 2 * v + a[at(i + 1)]) / 4); return a; };
const inGal = i => P[i].z < GAL.z0 + 6 && P[i].z > GAL.z1 - 6 && Math.abs(P[i].x) < 6;
const bank = smooth1(curv.map((c, i) => inGal(i) ? 0 : Math.max(-.2, Math.min(.2, c * 7))), 10);
const Q = P.map((p, i) => { const a = P[at(i - 1)], b = P[at(i + 1)], pitch = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)); return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, head[i], bank[i], 'YXZ')); });
const gy = P.map((p, i) => p.y), lift = bank.map(b => Math.abs(Math.sin(b)) * (W / 2 + .7) + .05);
P.forEach((p, i) => p.y += lift[i]);                                            // il lato basso della curva resta a terra
const right = head.map(h => V(Math.cos(h), 0, -Math.sin(h)));
const near = (x, z) => { let b = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } return [b, Math.sqrt(bd)]; };

// ---------- 2. raccoglitore di geometria ----------
const TY = { plain: 255, facade: 230, road: 205, ground: 180, roof: 155, gal: 130, marble: 105, glow: 80, glass: 55 };
const SUN = V(-.55, .62, .4).normalize(), layers = {}; let nBuild = 0;
const layer = n => layers[n] || (layers[n] = { pos: [], col: [], uv: [], anc: [], bld: [], idx: [] });
const col = new THREE.Color(), e1 = V(), e2 = V(), nn = V();
// v: 3 o 4 vertici [Vector3], uv: [[u,v]...], anc: [[seg,off]...]
function face(L, v, color, ty, uv, anc, bld, lit = 1) {
  nn.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0])); if (nn.lengthSq() < 1e-9 && v[3]) nn.crossVectors(e1.subVectors(v[2], v[0]), e2.subVectors(v[3], v[0])); nn.normalize();
  const sh = lit ? .5 + .5 * Math.max(0, nn.dot(SUN)) + .12 * nn.y : 1; col.setHex(color); const o = L.pos.length / 3;
  v.forEach((p, i) => { L.pos.push(p.x, p.y, p.z); L.col.push(...[col.r, col.g, col.b].map(c => Math.max(0, Math.min(255, Math.round(c * sh * 255)))), TY[ty]); L.uv.push(...(uv ? uv[i] : [0, 0])); L.anc.push(...(Array.isArray(anc) ? anc[i] : [anc, 0])); L.bld.push(bld); });
  L.idx.push(o, o + 1, o + 2); if (v[3]) L.idx.push(o, o + 2, o + 3);
}
const S = (i, lat, up) => V(lat, up, 0).applyQuaternion(Q[at(i)]).add(P[at(i)]);
const H = (i, lat, y) => { const p = P[at(i)].clone().addScaledVector(right[at(i)], lat); p.y = y; return p; };
const SA = i => [[i, 0], [i, 0], [i, 1], [i, 1]];
// quadrilatero fra il campione i e i+1, da lato a a lato b (a a sinistra di b = faccia in su)
const strip = (L, i, f, a, b, color, ty, ua, ub, lit) => { const s0 = i * STEP, s1 = (i + 1) * STEP; face(L, [f(i, ...a), f(i, ...b), f(i + 1, ...b), f(i + 1, ...a)], color, ty, [[ua, s0], [ub, s0], [ub, s1], [ua, s1]], SA(i), -2, lit); };

// ---------- 3. strada, cordoli, barriere, terreno ----------
const hwAt = z => { const d = Math.abs(z - GAL.zc); return d < GAL.hw ? GAL.ap : Math.max(GAL.hw, GAL.ap - (d - GAL.hw)); };
const galSeg = i => inGal(i) && inGal(at(i + 1)) && P[i].z <= GAL.z0 + 1 && P[at(i + 1)].z >= GAL.z1 - 1;
const ext = [-1, 1].map(sd => P.map((p, i) => { if (inGal(i) && p.z <= GAL.z0 + 1 && p.z >= GAL.z1 - 1) return hwAt(p.z); const far = sd < 0 ? 210 : 130; let d = W / 2 + .7; const rc = curv[i] * -sd > .002 ? 1 / Math.abs(curv[i]) : 1e9; for (; d < far && d < rc * .95; d += 2) { const [k] = near(p.x + right[i].x * sd * d, p.z + right[i].z * sd * d); const g = Math.min(at(k - i), at(i - k)); if (g > 4 + d * .12) break; } return Math.min(d + 3, rc * .98); }));
const R = layer('Strada'), T = layer('Terreno');
for (let i = 0; i < N; i++) {
  const g = galSeg(i), k = i % 4 < 2;
  strip(R, i, S, [-W / 2, 0], [W / 2, 0], g ? 0xb9a58c : 0x4a4b54, g ? 'marble' : 'road', -W / 2, W / 2);
  for (const sd of [-1, 1]) {
    const lo = W / 2 * sd, hi = (W / 2 + .7) * sd, kc = k ? 0xd8322c : 0xf2efe8;
    sd < 0 ? strip(R, i, S, [hi, .12], [lo, .02], kc, 'plain', 0, 1) : strip(R, i, S, [lo, .02], [hi, .12], kc, 'plain', 0, 1);
    strip(R, i, S, [hi, .12], [hi, .85], 0x8d93a3, 'plain', 0, 1); strip(R, i, S, [hi, .85], [hi, 1.05], sd < 0 ? 0x35e6ff : 0xff4fa8, 'glow', 0, 1, 0);
    // fianco della sopraelevata e terreno fino alla linea di mezzo fra due strade
    const y = j => gy[at(j)] - .02, a0 = ext[sd < 0 ? 0 : 1], a = g ? a0 : a0.map((v, q) => v < 19 && (q === i || q === at(i + 1)) ? Math.max(a0[i], a0[at(i + 1)]) : v), q0 = H(i, hi, y(i)), q1 = H(i + 1, hi, y(i + 1));
    face(R, [S(i, hi, .12), q0, q1, S(i + 1, hi, .12)], 0x6d6a72, 'plain', null, SA(i).map((_, z) => [i, z < 2 ? 0 : 1]), -2);
    const o0 = H(i, sd * a[i], y(i) - (g ? 0 : .3)), o1 = H(i + 1, sd * a[at(i + 1)], y(i + 1) - (g ? 0 : .3)), v = sd < 0 ? [o0, q0, q1, o1] : [q0, o0, o1, q1];
    const an = sd < 0 ? [[i, 0], [i, 0], [i, 1], [i, 1]] : [[i, 0], [i, 0], [i, 1], [i, 1]];
    face(T, v, g ? 0xcbb89c : 0x8b8480, g ? 'marble' : 'ground', v.map(p => [p.x, p.z]), an, -2);
  }
}

// ---------- 4. Galleria Vittorio Emanuele II (segue la strada anche quando si piega) ----------
const G = layer('Galleria'), GL = layer('Vetri'), HV = 21, NV = 8;
const galI = []; for (let i = 0; i < N; i++) if (galSeg(i)) galI.push(i);
const vault = (i, u) => { const r = hwAt(P[at(i)].z), a = Math.PI * u / NV; return S(i, -Math.cos(a) * r, HV + Math.sin(a) * (GAL.hw + (r - GAL.hw) * .75)); };
for (const i of galI) {
  const h0 = hwAt(P[i].z), h1 = hwAt(P[at(i + 1)].z), open = h0 > 17 && h1 > 17;
  for (const sd of [-1, 1]) { const y0 = open ? 15 : 0, s0 = i * STEP, s1 = s0 + STEP; face(G, [S(i, sd * h0, y0), S(i + 1, sd * h1, y0), S(i + 1, sd * h1, HV), S(i, sd * h0, HV)], 0xf0dcb4, 'gal', [[s0, y0], [s1, y0], [s1, HV], [s0, HV]], [[i, 0], [i, 1], [i, 1], [i, 0]], -2); }
  for (let u = 0; u < NV; u++) face(GL, [vault(i, u), vault(i, u + 1), vault(i + 1, u + 1), vault(i + 1, u)], 0xbfe0f2, 'glass', [[u, i], [u + 1, i], [u + 1, i + 1], [u, i + 1]], [[i, 0], [i, 0], [i, 1], [i, 1]], -2, 0);
}

// ---------- 5. oggetti rigidi: kit da Milano Rush ----------
const kit = (L, x, y, z, ry, anchor, bld) => {
  const m0 = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const k = { bld, put(geo, color, px, py, pz, r = 0, ty = 'plain', rx = 0, rz = 0) { const g = geo.index ? geo.toNonIndexed() : geo; q.setFromEuler(e.set(rx, r, rz)); m.compose(V(px, py, pz), q, V(1, 1, 1)).premultiply(m0); g.applyMatrix4(m); const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) { const t = [0, 3, 6].map(o => V(a[i + o], a[i + o + 1], a[i + o + 2])); let uv = null, tt = ty; if (ty === 'facade') { const n = V().crossVectors(V().subVectors(t[1], t[0]), V().subVectors(t[2], t[0])).normalize(); if (Math.abs(n.y) > .5) tt = 'plain'; else uv = t.map(p => [Math.abs(n.x) > Math.abs(n.z) ? p.z : p.x, p.y - y]); } face(L, t, color, tt, uv, anchor, bld, ty !== 'glow' && ty !== 'glass'); } },
    box(a, y0, b, w, h, d, c, r = 0, ty) { k.put(new THREE.BoxGeometry(w, h, d), c, a, y0 + h / 2, b, r, ty); }, cyl(a, y0, b, rt, rb, h, sg, c, r = 0) { k.put(new THREE.CylinderGeometry(rt, rb, h, sg), c, a, y0 + h / 2, b, r); }, cone(a, y0, b, r, h, sg, c, ry2 = 0) { k.put(new THREE.ConeGeometry(r, h, sg), c, a, y0 + h / 2, b, ry2); },
    dome(a, y0, b, r, sg, c, sy = 1, ty) { const g = new THREE.SphereGeometry(r, sg, Math.max(3, sg >> 1), 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, sy, 1); k.put(g, c, a, y0, b, 0, ty); },
    gable(a, y0, b, len, w, h, c, r = 0) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); k.put(g, c, a, y0, b, r); } }; return k; };
const MARBLE = 0xf0e6dc, MARBLE2 = 0xe2d6c8, BRICK = 0xb0603c, BRICK2 = 0x9a5233, STONE = 0xcfc2ab, ROOF = 0x7c6a5c, CREAM = 0xeadfc6, DARK = 0x3a3a3a;
// arconi d'ingresso, ottagono e bracci laterali
for (const [z, s, big] of [[GAL.z0 + 1, 1, 1], [GAL.z1 - 1, -1, 0]]) { const a = near(0, z)[0], k = kit(G, 0, 0, z, 0, a, nBuild++); for (const x of [-1, 1]) { k.box(x * 13, 0, 0, 10.6, big ? 32 : 26, 4, CREAM); for (const c of [9, 13, 17]) k.box(x * c, 0, s * 2.4, 1.1, 21, 1, MARBLE2); } k.box(0, 21.5, 0, 16, big ? 10.5 : 4.5, 4, CREAM); k.box(0, big ? 32 : 26, 0, 38, 2, 4.6, MARBLE2); k.box(0, 20.6, s * 2.1, 15, .5, .4, 0xffd27a, 0, 'glow'); }
{ const a = near(0, GAL.zc)[0], id = nBuild++, k = kit(G, 0, 0, GAL.zc, 0, a, id), kg = kit(GL, 0, 0, GAL.zc, 0, a, id);
  k.cyl(0, 36.5, 0, 1.6, 2.6, 4, 8, DARK); for (let q = 0; q < 8; q++) { const r = q * Math.PI / 4 + Math.PI / 8; k.box(Math.cos(r) * 17.5, HV - 2, Math.sin(r) * 17.5, 1.4, 5, 1.4, MARBLE2, -r); }
  for (const s of [-1, 1]) { for (const t of [-1, 1]) { k.box(s * 35, 0, t * (GAL.hw + .5), 34, HV, 1, 0xe6d2aa); for (let x = 20; x < 52; x += 6) k.box(s * x, 0, t * (GAL.hw - .2), .8, HV, .5, MARBLE2); } k.box(s * 35, -.02, 0, 34, .04, 14.8, 0xcbb89c); k.box(s * 52, 13, 0, 1, HV - 13, 15, CREAM); k.box(s * 51.5, 12.4, 0, .4, .5, 13, 0xffd27a, 0, 'glow'); const g = new THREE.CylinderGeometry(GAL.hw, GAL.hw, 34, 10, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); kg.put(g, 0xbfe0f2, s * 35, HV, 0, 0, 'glass'); } }
// corpi esterni della Galleria, a tratti di ~20 m così accompagnano le pieghe
for (const s of [-1, 1]) for (const [za, zb] of [[-69, -88], [-88, -107], [-107, -126], [-126, -138], [-176, -195], [-195, -214], [-214, -232], [-232, -245]]) { const z = (za + zb) / 2, k = kit(G, 0, 0, z, 0, near(0, z)[0], nBuild++); k.box(s * 31, 0, 0, 43, 23, za - zb, 0xe6cf9f, 0, 'facade'); k.box(s * 31, 23, 0, 44, 1, za - zb, MARBLE2); k.box(s * 31, 24, 0, 30, 2.5, za - zb - 1, ROOF); }

const M = layer('Monumenti'), LM = [];
const mark = (x, z, ang, ex, make) => { const a = near(x, z)[0]; make(kit(M, x, gy[a], z, -ang * D2R, a, nBuild++)); LM.push({ x, z, c: Math.cos(ang * D2R), s: Math.sin(ang * D2R), ex }); };
mark(126, 2, 0, [170, 95], k => { const L = 156, w = 62, h = 30;
  k.box(0, 0, 0, L - 20, h, w, MARBLE); k.box(16, 0, 0, 30, h, 89, MARBLE); k.cyl(L / 2 - 12, 0, 0, 22, 24, h, 10, MARBLE); k.gable(-4, h, 0, L - 26, w * .55, 13, MARBLE2); k.gable(16, h, 0, 89, 26, 12, MARBLE2, Math.PI / 2);
  k.box(-L / 2 + 8, 0, 0, 4, 44, w, MARBLE); for (let i = -3; i <= 3; i++) { const zz = i * w / 6.2, hh = 44 + (3 - Math.abs(i)) * 6; k.box(-L / 2 + 7, 0, zz, 4.5, hh, 3, MARBLE2); k.cone(-L / 2 + 7, hh, zz, 1.6, 10, 5, MARBLE); }
  for (const zz of [-19, -9, 0, 9, 19]) { k.box(-L / 2 + 5.8, 0, zz, 1.2, zz ? 12 : 16, zz ? 5 : 7, 0x5a4a3e); k.box(-L / 2 + 5.7, 18, zz, 1.2, zz ? 7 : 12, 4, 0xffcf80, 0, 'glow'); }
  for (let x = -L / 2 + 14; x <= L / 2 - 16; x += 7.5) for (const s of [-1, 1]) for (const r of [.5, .78]) { const zz = s * w * r / 2 + (r > .6 ? s * 2 : 0), y = r > .6 ? h : h + 4; k.box(x, y, zz, 1.4, 6, 1.4, MARBLE2); k.cone(x, y + 6, zz, .9, 7, 4, MARBLE); }
  k.cyl(16, h, 0, 10, 11, 22, 8, MARBLE); k.cyl(16, h + 22, 0, 6, 8, 16, 8, MARBLE2); k.cone(16, h + 38, 0, 5, 34, 8, MARBLE); k.box(16, h + 73, 0, 1.2, 4, .9, 0xffc531, 0, 'glow');
  for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { k.box(16 + dx, h + 12, dz, 1.6, 10, 1.6, MARBLE2); k.cone(16 + dx, h + 22, dz, 1.1, 10, 4, MARBLE); } });
mark(-75, -371, 43, [112, 82], k => { const L = 100, w = 74; k.box(0, 0, 0, L, 20, w, CREAM, 0, 'facade'); k.box(-L / 2 + 22, 0, 0, 40, 38, 48, 0xd8cdb6); k.gable(-L / 2 + 22, 38, 0, 40, 48, 5, ROOF); k.box(L / 2 - 2, 20, 0, 4, 6, 40, CREAM); k.gable(L / 2 - 2, 26, 0, 4, 40, 4, CREAM);
  for (let z = -33; z <= 33; z += 6) { k.box(L / 2 + .6, 11, z, 1, 9, 1.2, MARBLE2); k.box(L / 2 + .4, 3, z + 3, .6, 3.4, 2, 0xffd89a, 0, 'glow'); } k.box(0, 20, 0, L - 6, 1.2, w - 6, ROOF); });
mark(-810, -681, 47, [216, 216], k => { const Sz = 200, t = 14, h = 20, hf = 100; for (const s of [-1, 1]) { k.box(s * (hf - 7), 0, -52, t, h, 95, BRICK); k.box(s * (hf - 7), 0, 52, t, h, 95, BRICK); k.box(0, 0, s * (hf - 7), Sz - 2 * t, h, t, BRICK); k.cyl(hf - 6, 0, s * (hf - 6), 13, 14, 32, 14, STONE); k.cyl(hf - 6, 32, s * (hf - 6), 14, 13, 3, 14, STONE); k.box(-hf + 8, 0, s * (hf - 8), 18, 30, 18, BRICK); }
  for (let z = -92; z <= 92; z += 5) k.box(hf - 1, h, z, 1.2, 1.8, 2.4, BRICK2); const fx = hf - 4; k.box(fx, 0, -9, 16, 34, 6, BRICK); k.box(fx, 0, 9, 16, 34, 6, BRICK); k.box(fx, 14, 0, 16, 20, 12, BRICK); k.box(fx, 34, 0, 13, 12, 13, BRICK); k.box(fx, 46, 0, 10, 8, 10, CREAM); k.cyl(fx, 54, 0, 4.5, 5, 7, 8, CREAM); k.dome(fx, 61, 0, 4.5, 8, ROOF, 1.1); k.box(fx + 6.7, 38, 0, .3, 4.4, 4.4, 0xfff0c8, 0, 'glow'); });
mark(-58, 0, 0, [18, 18], k => { k.box(0, 0, 0, 14, 1.2, 14, STONE); k.box(0, 1.2, 0, 9, 6, 5, MARBLE2); k.box(0, 7.2, 0, 6, .6, 3, STONE); k.box(0, 9, 0, 5, 2, 1.6, 0x4f6b55); k.box(2.8, 10.4, 0, 1.2, 2.6, 1, 0x4f6b55); for (const x of [-1.8, 1.8]) for (const z of [-.5, .5]) k.box(x, 7.6, z, .5, 1.8, .4, 0x4f6b55); k.box(0, 11, 0, 1, 2.6, 1, 0x4f6b55); });   // Vittorio Emanuele II a cavallo

// ---------- 6. palazzi reali ----------
const inRect = (x, z, L) => { const dx = x - L.x, dz = z - L.z, u = dx * L.c + dz * L.s, v = -dx * L.s + dz * L.c; return Math.abs(u) < L.ex[0] / 2 && Math.abs(v) < L.ex[1] / 2; };
const E = layer('Edifici'), WALL = [0xe2b866, 0xd9a55a, 0xe8c98a, 0xcfae86, 0xd8c7a8, 0xc9bfae, 0xb9a893, 0xcf8f62, 0xdedad0, 0xa99c94], RF = [0x8e4a34, 0x9c5840, 0x7d4636, 0x6e5a52, 0x77706c];
const st = { letti: 0, usati: 0, spostati: 0, scartati: 0, maxSpost: 0 }, polys = [];
const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(ax + dx * t - px, az + dz * t - pz), ax + dx * t, az + dz * t]; };
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function gap(p, cut) { let b = [1e9]; for (let i = 0; i < N; i++) { const x = P[i].x, z = P[i].z; if (Math.hypot(p[0][0] - x, p[0][1] - z) > cut + 250) continue; if (inside(x, z, p)) return [-1, i, x, z]; for (let k = 0; k < p.length; k++) { const q = p[(k + 1) % p.length], d = segD(x, z, p[k][0], p[k][1], q[0], q[1]); if (d[0] < b[0]) b = [d[0], i, d[1], d[2]]; } } return b; }
for (let cx = -3; cx <= 1; cx++) for (let cz = -3; cz <= 1; cz++) { const f = `${MAP}/chunks/${cx}_${cz}.json`; if (!existsSync(f)) continue;
  for (const b of JSON.parse(readFileSync(f)).b) { st.letti++; let p = []; for (let i = 3; i < b.length; i += 2) { const l = p[p.length - 1]; if (!l || Math.hypot(l[0] - b[i], l[1] - b[i + 1]) > 1.2) p.push([b[i], b[i + 1]]); }
    p = p.filter((q, i) => { const a = p[(i - 1 + p.length) % p.length], c = p[(i + 1) % p.length]; return Math.abs((q[0] - a[0]) * (c[1] - a[1]) - (q[1] - a[1]) * (c[0] - a[0])) / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1) > .35; });
    if (p.length < 3) continue; let ar = 0; p.forEach((q, i) => { const c = p[(i + 1) % p.length]; ar += q[0] * c[1] - c[0] * q[1]; }); if (Math.abs(ar) / 2 < 14) continue; if (ar < 0) p.reverse();
    const mx = p.reduce((a, q) => a + q[0], 0) / p.length, mz = p.reduce((a, q) => a + q[1], 0) / p.length;
    if (LM.some(L => inRect(mx, mz, L)) || (Math.abs(mx) < 54 && mz < -60 && mz > -262)) continue;             // sostituiti dai monumenti e dalla Galleria
    let g = gap(p, 100); if (g[0] > 130) continue; let sx = 0, sz = 0;
    for (let it = 0; it < 6 && g[0] >= 0 && g[0] < CLEAR; it++) { const c = P[g[1]], l = g[0] || 1, m = CLEAR + .15 - g[0], ux = (g[2] - c.x) / l * m, uz = (g[3] - c.z) / l * m; p = p.map(q => [q[0] + ux, q[1] + uz]); sx += ux; sz += uz; g = gap(p, 100); }
    const sp = Math.hypot(sx, sz); if (g[0] < CLEAR - .3 || sp > 14) { st.scartati++; continue; } if (sp > .01) { st.spostati++; st.maxSpost = Math.max(st.maxSpost, sp); }
    st.usati++; polys.push(p); const a = g[1], id = nBuild++, y0 = gy[a] + (b[1] > 0 ? b[1] : -5), y1 = gy[a] + b[0], hs = Math.abs((b[2] * 2654435761) | 0), wc = WALL[hs % WALL.length], v0 = b[1] > 0 ? b[1] : -5; let u = hs % 97;
    p.forEach((q, i) => { const c = p[(i + 1) % p.length], l = Math.hypot(c[0] - q[0], c[1] - q[1]); face(E, [V(c[0], y0, c[1]), V(q[0], y0, q[1]), V(q[0], y1, q[1]), V(c[0], y1, c[1])], wc, 'facade', [[u + l, v0], [u, v0], [u, b[0]], [u + l, b[0]]], a, id); u += l; });
    const tri = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), []); for (const t of tri) face(E, [t[2], t[1], t[0]].map(i => V(p[i][0], y1, p[i][1])), RF[hs % RF.length], 'roof', [t[2], t[1], t[0]].map(i => p[i]), a, id);
  } }

// ---------- 7. lampioni, alberi, portale di partenza ----------
const A = layer('Arredi'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const free = (x, z, r) => !polys.some(p => inside(x, z, p) || p.some((q, i) => segD(x, z, q[0], q[1], p[(i + 1) % p.length][0], p[(i + 1) % p.length][1])[0] < r)) && !LM.some(L => inRect(x, z, L)) && !(Math.abs(x) < 54 && z < -60 && z > -262);
let lamps = 0, trees = 0;
for (let i = 3; i < N; i += 7) { if (inGal(i)) continue; const sd = (i / 7 | 0) % 2 ? 1 : -1, p = H(i, sd * 7.7, 0); if (!free(p.x, p.z, .4)) continue; const k = kit(A, p.x, gy[i], p.z, head[i], i, -1); k.box(0, 0, 0, .22, 7.5, .22, 0x2f3a36); k.box(-sd * 1, 7.4, 0, 2.2, .14, .14, 0x2f3a36); k.box(-sd * 1.9, 7, 0, .7, .4, .7, 0xffdf9e, 0, 'glow'); lamps++; }
for (let t = 0; t < 9000 && trees < 230; t++) { const i = Math.floor(rnd() * N), sd = rnd() < .5 ? -1 : 1, d = 11 + rnd() * 70, p = H(i, sd * d, 0); if (inGal(i) || d > ext[sd < 0 ? 0 : 1][i] - 3) continue; const pz = p.x > -130 && p.x < 60 && p.z > -62 && p.z < 70; if (pz && !(p.x < -84)) continue; if (!free(p.x, p.z, 3.5) || near(p.x, p.z)[1] < 10.5) continue;
  const h = 5 + rnd() * 4, k = kit(A, p.x, gy[i], p.z, rnd() * 6, i, -1); k.box(0, 0, 0, .35, h * .6, .35, 0x5a4230); if (pz) { for (let q = 0; q < 6; q++) k.box(Math.cos(q) * 1.2, h * .6, Math.sin(q) * 1.2, 2.6, .15, .5, 0x4c9a4a, -q); } else k.put(new THREE.IcosahedronGeometry(1.6 + rnd() * 1.2, 0), rnd() < .5 ? 0x5a8a45 : 0x6b9a4a, 0, h * .8, 0); trees++; }
{ const i = 0, k = kit(A, P[i].x, P[i].y, P[i].z, head[i], i, -1); for (let q = 0; q < 12; q++) for (let r = 0; r < 2; r++) k.box(-5.5 + q, .02, r - .5, 1, .02, 1, (q + r) % 2 ? 0x111111 : 0xffffff); }

// ---------- 8. scrittura GLB ----------
const bin = []; let off = 0; const views = [], acc = [], push = (ta, comp, type, target, norm, mm) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - b.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); bin.push(b, Buffer.alloc(pad)); off += b.length + pad; const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type]; acc.push({ bufferView: views.length - 1, componentType: comp, count: ta.length / n, type, ...(norm ? { normalized: true } : {}), ...(mm || {}) }); return acc.length - 1; };
const nodes = [], meshes = []; let nv = 0, nt = 0;
for (const [name, L] of Object.entries(layers)) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const ps = new Float32Array(L.pos); for (let i = 0; i < ps.length; i++) { lo[i % 3] = Math.min(lo[i % 3], ps[i]); hi[i % 3] = Math.max(hi[i % 3], ps[i]); } if (!L.pos.every(Number.isFinite)) throw new Error('NaN in ' + name);
  nv += ps.length / 3; nt += L.idx.length / 3;
  meshes.push({ name, primitives: [{ attributes: { POSITION: push(ps, 5126, 'VEC3', 34962, 0, { min: lo, max: hi }), COLOR_0: push(new Uint8Array(L.col), 5121, 'VEC4', 34962, 1), TEXCOORD_0: push(new Float32Array(L.uv), 5126, 'VEC2', 34962), _ANCHOR: push(new Float32Array(L.anc), 5126, 'VEC2', 34962), _BUILD: push(new Float32Array(L.bld), 5126, 'SCALAR', 34962) }, indices: push(new Uint32Array(L.idx), 5125, 'SCALAR', 34963), material: name === 'Vetri' ? 1 : 0 }] }); nodes.push({ name, mesh: meshes.length - 1 }); }
const pts = push(new Float32Array(P.flatMap(p => [p.x, p.y, p.z])), 5126, 'VEC3'), rot = push(new Float32Array(Q.flatMap(q => [q.x, q.y, q.z, q.w])), 5126, 'VEC4');
const pads = [[-20, -265], [-205, -546], [-450, -508], [-530, -375], [-440, -272], [-200, -102]].map(([x, z], i) => [near(x, z)[0], [-2.6, 2.6, 0][i % 3]]);
const json = { asset: { version: '2.0', generator: 'fold-worlds build-milano3d', copyright: 'Mappa © OpenStreetMap contributors (ODbL)' }, extensionsUsed: ['KHR_materials_unlit'], scene: 0, scenes: [{ name: 'Milano Monumentale', nodes: nodes.map((_, i) => i) }], nodes, meshes,
  materials: [{ name: 'Opaco', doubleSided: true, extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { metallicFactor: 0 } }, { name: 'Vetro', doubleSided: true, alphaMode: 'BLEND', extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { metallicFactor: 0 } }],
  accessors: acc, bufferViews: views, buffers: [{ byteLength: off }], extras: { track: { n: N, step: STEP, width: W, points: pts, rotations: rot, builds: nBuild, pads, types: TY } } };
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const B = Buffer.concat(bin), hd = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8);
hd.writeUInt32LE(0x46546C67, 0); hd.writeUInt32LE(2, 4); hd.writeUInt32LE(28 + js.length + B.length, 8); c1.writeUInt32LE(js.length, 0); c1.writeUInt32LE(0x4E4F534A, 4); c2.writeUInt32LE(B.length, 0); c2.writeUInt32LE(0x004E4942, 4);
writeFileSync(OUT, Buffer.concat([hd, c1, js, c2, B]));
const grades = P.map((p, i) => Math.abs(gy[at(i + 1)] - gy[i]) / STEP);
console.log({ N, STEP, km: line.L / 1000, raggioMin: 1 / Math.max(...curv.map(Math.abs)), pendenzaMax: Math.max(...grades), quote: [Math.min(...gy), Math.max(...gy)], bankMaxGradi: Math.max(...bank.map(Math.abs)) / D2R, edifici: st, lamps, trees, nBuild, galSegs: galI.length, pads, vertici: nv, triangoli: nt, MB: (28 + js.length + B.length) / 1e6 });

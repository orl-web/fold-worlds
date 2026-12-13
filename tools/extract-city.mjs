// Estrae un quartiere dal grafo stradale reale di Milano (OpenStreetMap, dal progetto Milano Rush) in un JSON piccolo.
// Uso: node tools/extract-city.mjs <graph.bin> <signals.json> <cx> <cz> <raggio> <classeMax> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
const [,, gbin, sjson, cx, cz, R, cmax, out] = process.argv;
const buf = readFileSync(gbin); const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const h = new Int32Array(ab, 0, 4); const nN = h[1], nE = h[2], nP = h[3];
let o = 16; const nodes = new Float32Array(ab, o, nN * 2); o += nN * 8;
const edges = new Int32Array(ab, o, nE * 5); o += nE * 20;
const lens = new Float32Array(ab, o, nE); o += nE * 4;
const geom = new Float32Array(ab, o, nP * 2);
const X = +cx, Z = +cz, RR = +R, CM = +cmax;
const inside = (x, z) => Math.hypot(x - X, z - Z) <= RR;
const keepE = [];
for (let i = 0; i < nE; i++) {
  const a = edges[i*5], b = edges[i*5+1], fl = edges[i*5+2], cls = fl >> 8, f = fl & 255;
  if (!(f & 1)) continue; if (cls > CM) continue; if (f & 64) continue;
  if (!inside(nodes[a*2], nodes[a*2+1]) || !inside(nodes[b*2], nodes[b*2+1])) continue;
  keepE.push(i);
}
// componente connessa più grande
const adj = new Map(); for (const i of keepE) { const a = edges[i*5], b = edges[i*5+1]; (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); }
const comp = new Map(); let best = [], cid = 0;
for (const s of adj.keys()) { if (comp.has(s)) continue; const st = [s], mem = []; comp.set(s, cid); while (st.length) { const u = st.pop(); mem.push(u); for (const v of adj.get(u)) if (!comp.has(v)) { comp.set(v, cid); st.push(v); } } if (mem.length > best.length) best = mem; cid++; }
const bestSet = new Set(best);
const remap = new Map(); const N = [];
for (const n of best) { remap.set(n, N.length); N.push([Math.round((nodes[n*2]-X)*10)/10, Math.round((nodes[n*2+1]-Z)*10)/10]); }
const E = [];
for (const i of keepE) {
  const a = edges[i*5], b = edges[i*5+1]; if (!bestSet.has(a) || !bestSet.has(b)) continue;
  const off = edges[i*5+3], len = edges[i*5+4], pts = [];
  for (let k = 0; k < len; k++) pts.push(Math.round((geom[(off+k)*2]-X)*10)/10, Math.round((geom[(off+k)*2+1]-Z)*10)/10);
  E.push([remap.get(a), remap.get(b), (edges[i*5+2] >> 8), (edges[i*5+2] & 4) ? 1 : 0, pts]);
}
const deg = new Array(N.length).fill(0); for (const e of E) { deg[e[0]]++; deg[e[1]]++; }
const sig = JSON.parse(readFileSync(sjson, 'utf8')).s; const S = [];
for (let i = 0; i < sig.length; i += 2) { const x = sig[i]-X, z = sig[i+1]-Z; if (Math.hypot(x, z) <= RR) S.push([Math.round(x), Math.round(z)]); }
const hist = {}; for (const d of deg) hist[d] = (hist[d]||0)+1;
const cls = {}; for (const e of E) cls[e[2]] = (cls[e[2]]||0)+1;
writeFileSync(out, JSON.stringify({ origin: 'Milano, Duomo ±', center: [X, Z], radius: RR, nodes: N, edges: E, signals: S }));
console.log({ nodes: N.length, edges: E.length, signals: S.length, deg: hist, classes: cls, bytes: JSON.stringify({nodes:N,edges:E}).length });

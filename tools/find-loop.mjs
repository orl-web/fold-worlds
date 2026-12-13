// Cerca nel grafo reale di Milano (data/milano.json) un anello chiuso di lunghezza ~1,3-2 km e forma compatta.
// Uso: node tools/find-loop.mjs data/milano.json 1300 2000 > data/milano-loop.json
import { readFileSync } from 'node:fs';
const [,, file, lmin, lmax] = process.argv; const G = JSON.parse(readFileSync(file, 'utf8'));
const LMIN = +lmin, LMAX = +lmax;
const len = (p) => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i-2], p[i+1] - p[i-1]); return L; };
const adj = G.nodes.map(() => []);
G.edges.forEach((e, i) => { const L = len(e[4]); adj[e[0]].push([e[1], i, 0, L]); adj[e[1]].push([e[0], i, 1, L]); });
let best = null, bestScore = 0, seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
function area(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; }
for (let trial = 0; trial < 25000; trial++) {
  const start = Math.floor(rnd() * G.nodes.length); if (adj[start].length < 3) continue;
  const path = [start], used = new Set(), edgesU = []; let L = 0, cur = start, ok = false;
  for (let step = 0; step < 220; step++) {
    const opts = adj[cur].filter(([n, e]) => !used.has(e) && (n === start ? L > LMIN * .6 : !path.includes(n)));
    if (!opts.length) break;
    // preferisci svoltare sempre dalla stessa parte (anello compatto)
    const o = opts[Math.floor(rnd() * opts.length)];
    used.add(o[1]); edgesU.push([o[1], o[2]]); L += o[3]; cur = o[0];
    if (cur === start) { ok = L >= LMIN && L <= LMAX; break; }
    path.push(cur); if (L > LMAX) break;
  }
  if (!ok) continue;
  const poly = path.map((n) => G.nodes[n]); const sc = area(poly) / (L * L);
  if (sc > bestScore) { bestScore = sc; best = { edgesU, L }; }
}
if (!best) { console.error('nessun anello'); process.exit(1); }
const pts = [];
for (const [ei, dir] of best.edgesU) { const p = G.edges[ei][4]; const arr = []; for (let i = 0; i < p.length; i += 2) arr.push([p[i], p[i+1]]); if (dir) arr.reverse(); for (const q of arr) { const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 8) pts.push(q); } }
console.log(JSON.stringify({ km: Math.round(best.L / 100) / 10, score: bestScore, pts: pts.map((q) => [Math.round(q[0]), Math.round(q[1])]) }));

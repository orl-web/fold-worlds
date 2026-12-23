// node tools/test-villa.mjs : controlla geometria, raggiungibilità delle stanze e camminata sulle scale.
import {createRequire} from 'module';import assert from 'assert';
const req=createRequire(import.meta.url),A=req('../arena-core.js'),V=req('../villa.js'),{K}=A;
let t=performance.now();const lap=n=>{const x=performance.now();console.log(n.padEnd(22),Math.round(x-t)+' ms');t=x};
const v=V.build(A);lap('modello');const W=v.world;
let tri=0;for(const m of Object.values(v.meshes)){tri+=m.idx.length/3;assert(m.pos.every(Number.isFinite),'vertici non validi')}
console.log('scatole',v.solids.length,'vetri',v.glass.length,'materiali',Object.keys(v.meshes).length,'triangoli',tri);
for(const s of v.solids)for(let a=0;a<3;a++)assert(s.x[a]>s.n[a],'scatola rovesciata '+JSON.stringify(s));
const N=W.buildNav({range:16});lap('percorsi');console.log('celle',N.p.length,'archi',N.T.length,'cambi gravità',N.D.filter(x=>x).length);
const up={x:0,y:1,z:0},start=W.nodeAt({x:0,y:v.levels[0],z:7},up);assert(start>=0);
const f=W.field(start);lap('campo distanze');
// solo a piedi, gravità normale
const walk=new Int32Array(N.p.length).fill(-1);{const q=[start];walk[start]=0;for(let i=0;i<q.length;i++)for(let e=N.out.st[q[i]];e<N.out.st[q[i]+1];e++){const x=N.out.li[e];if(N.D[x]||walk[N.T[x]]>=0)continue;walk[N.T[x]]=walk[q[i]]+1;q.push(N.T[x])}}
let bad=0;
for(const r of v.rooms){let n=0,wk=0,gr=0;N.p.forEach((p,i)=>{if(N.o[i]!==2)return;if(p.x>r.n[0]&&p.x<r.x[0]&&p.y>=r.n[1]&&p.y<r.n[1]+.3&&p.z>r.n[2]&&p.z<r.x[2]){n++;if(walk[i]>=0)wk++;if(f[i]<1e9)gr++}});
 const ok=gr>0&&wk>0;if(!ok)bad++;console.log((ok?'ok ':'NO ')+r.name.padEnd(18),'celle',n,'a piedi',wk,'verso ingresso',gr)}
const unreach=N.p.filter((p,i)=>f[i]>=1e9).length;console.log('celle da cui non si torna',unreach,'su',N.p.length);
// un corpo reale segue i percorsi da ogni stanza a ogni altra, con la fisica del gioco
function travel(from,to,max=60){const fl=W.field(to),b={p:{...N.p[from]},v:{x:0,y:0,z:0},u:{...N.ORI[N.o[from]]},grounded:true,air:1},dt=1/60;let T=0,sw=0;const wish={x:0,y:0,z:0};
 for(;T<max;T+=dt){const j=W.follow(b,fl,wish,dt);if(b.node===to)return{T,sw};
  if(j){const r=W.turn(b,j,16);if(r){Object.assign(b.p,r.p);b.u={...r.u};b.v={x:0,y:0,z:0};b.grounded=false;sw++}}
  W.step(b,dt,wish,6);for(const q of K)assert(Number.isFinite(b.p[q]))
  if(b.grounded&&W.onBound(b.p,b.u)){const r=W.turn(b,{x:0,y:-1,z:0});if(r){Object.assign(b.p,r.p);b.u={...r.u};b.v={x:0,y:0,z:0};b.grounded=b.hold=false}}   // come nel gioco
  if(!W.bodyFree(b.p,b.u))return{fail:'compenetrazione',p:b.p,u:b.u,T}}
 return{fail:'tempo',p:b.p,u:b.u}}
let runs=0,fails=0,sws=0;const pick=[];for(const r of v.rooms){const c=N.p.map((p,i)=>i).filter(i=>N.o[i]===2&&N.p[i].x>r.n[0]&&N.p[i].x<r.x[0]&&N.p[i].y>=r.n[1]&&N.p[i].y<r.n[1]+.3&&N.p[i].z>r.n[2]&&N.p[i].z<r.x[2]&&f[i]<1e9);if(c.length)pick.push([r.name,c[c.length>>1]])}
for(const [a,i] of pick)for(const [b,j] of pick){if(i===j)continue;runs++;const r=travel(i,j);sws+=r.sw||0;if(r.fail){fails++;if(fails<8)console.log('  ',a,'->',b,r)}}
lap('viaggi');console.log('viaggi',runs,'falliti',fails,'cambi gravità usati',sws);
// scala a piedi: spinge contro la prima rampa e sale di un piano
{const b={p:{x:4,y:v.levels[0],z:-7.6},v:{x:0,y:0,z:0},u:up,grounded:true};for(let i=0;i<150;i++)W.step(b,1/60,{x:-1,y:0,z:0},6);console.log('rampa 1: quota',(b.p.y-v.OY).toFixed(2),'x',b.p.x.toFixed(2));assert(Math.abs(b.p.y-v.levels[1])<.01)}
{const b={p:{x:-4,y:v.levels[1],z:-5.3},v:{x:0,y:0,z:0},u:up,grounded:true};for(let i=0;i<150;i++)W.step(b,1/60,{x:1,y:0,z:0},6);console.log('rampa 2: quota',(b.p.y-v.OY).toFixed(2));assert(Math.abs(b.p.y-v.levels[2])<.01)}
{// scala mobile: in ogni stato si sale dal lato k del primo piano al lato opposto del secondo
 const M=v.mover,D=[[-1,0],[0,1],[1,0],[0,-1]],nm=['ovest','sud','est','nord'];for(let k=0;k<4;k++){M.states.forEach((q,i)=>q.forEach(s=>s.off=i!==k));M.gates[0].forEach((s,i)=>s.off=i===k);M.gates[1].forEach((s,i)=>s.off=i===(k+2)%4);
  const [x,z]=D[k],b={p:{x:M.c[0]+x*4,y:v.levels[1],z:M.c[1]+z*4},v:{x:0,y:0,z:0},u:up,grounded:true};for(let i=0;i<78;i++)W.step(b,1/60,{x:-x,y:0,z:-z},6);
  console.log('scala mobile',nm[k],'->',nm[(k+2)%4],'quota',(b.p.y-v.OY).toFixed(2));assert(Math.abs(b.p.y-v.levels[2])<.02&&W.bodyFree(b.p,b.u))}}
assert(!bad,'stanze non raggiungibili');assert(fails===0,'viaggi falliti');console.log('TUTTO OK');

// node tools/test-stairs.mjs : controlla le cinque mappe a scale, con le due regole di gravità.
import {createRequire} from 'module';import assert from 'assert';
const req=createRequire(import.meta.url),A=req('../arena-core.js'),S=req('../stair-maps.js'),{K}=A;let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let tot=0;
for(const name of S.NAMES)for(const walk of [false,true]){
 const m=S.build(A,name),W=m.world;for(const s of m.solids)for(let a=0;a<3;a++)assert(s.x[a]>s.n[a]&&s.n[a]>=-W.H[a]-1e-6&&s.x[a]<=W.H[a]+1e-6,'scatola non valida '+JSON.stringify(s));
 assert(m.mesh.pos.every(Number.isFinite)&&m.mesh.col.every(Number.isFinite));
 const N=W.buildNav({range:40,maxDrop:6,walk,jumpCost:walk?90:14}),n=N.p.length;
 // celle raggiungibili soltanto camminando (con la regola "ricarica": anche salendo sui muri)
 const reach=(ok)=>{let best=0,set=null;const seen=new Uint8Array(n);for(let i=0;i<n;i++){if(seen[i])continue;const v=new Uint8Array(n),q=[i];v[i]=seen[i]=1;for(let k=0;k<q.length;k++)for(let e=N.out.st[q[k]];e<N.out.st[q[k]+1];e++){const x=N.out.li[e],t=N.T[x];if(ok(N.D[x])&&!v[t]){v[t]=seen[t]=1;q.push(t)}}if(q.length>best){best=q.length;set=v}}return[best,set]};
 const [w,ws]=reach(d=>d===0||d===7),[all]=reach(()=>true);const faces=new Set();ws.forEach((v,i)=>v&&faces.add(N.o[i]));
 let start=0;while(!ws[start])start++;const f=W.field(start);const back=f.filter(v=>v<1e9).length;
 // un corpo vero segue i percorsi con la fisica del gioco
 const ids=[...Array(n).keys()].filter(i=>f[i]<1e9),bad={},R=40;let ok=0,wr=0,jp=0;
 for(let r=0;r<R;r++){const from=ids[rnd()*ids.length|0],to=ids[rnd()*ids.length|0],fl=W.field(to);if(fl[from]>=1e9){ok++;continue}
  const b={p:{...N.p[from]},v:{x:0,y:0,z:0},u:{...N.ORI[N.o[from]]},grounded:true},wish={x:0,y:0,z:0};let ch=0,T=0,why='tempo';
  for(;T<150;T+=1/60){ch-=1/60;const j=W.follow(b,fl,wish,1/60);if(b.node===to){why='';break}
   if(j&&b.grounded&&(!walk||ch<=0)){const t=W.turn(b,j,40);if(t){Object.assign(b.p,t.p);b.u={...t.u};b.v={x:0,y:0,z:0};b.grounded=false;jp++;ch=10}}
   W.step(b,1/60,wish,6);if(walk&&b.wrap){const t=W.wrap(b,wish);if(t){b.p={...t.p};b.u={...t.u};b.v={x:0,y:0,z:0};wr++}}
   if(!W.bodyFree(b.p,b.u)){why='compenetrazione '+JSON.stringify(b.p);break}}
  if(why){bad[why]=(bad[why]||0)+1}else ok++}
 tot+=R-ok;console.log(name.padEnd(11),walk?'ricarica':'classica','celle',n,'camminando',(w/n*100).toFixed(0)+'% su',faces.size,'gravità | con cambi',(all/n*100).toFixed(0)+'% | viaggi',ok+'/'+R,'muri',wr,'salti',jp,JSON.stringify(bad))}
console.log(tot?'VIAGGI FALLITI '+tot:'TUTTO OK');process.exit(tot?1:0);

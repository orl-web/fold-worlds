// FOLD ARENA - motore senza grafica: collisioni, raggi e percorsi con gravità su 6 direzioni.
// Funziona nel browser (globale ARENA) e in Node (require). I vettori sono oggetti {x,y,z} (vale THREE.Vector3).
(function(root){
const K=['x','y','z'],R=.35,BH=1.8,STEP=.48,G=32,CELL=2;
const axisOf=u=>Math.abs(u.x)>.5?0:Math.abs(u.y)>.5?1:2;

class World{
 // H: semi-dimensioni dell'arena (centrata in 0). solids: [{n:[x,y,z],x:[x,y,z],glass,soft,off}]
 constructor(H,solids){
  this.H=[H.x,H.y,H.z];this.solids=solids;this.stamp=0;
  this.nx=Math.ceil(2*H.x/CELL);this.nz=Math.ceil(2*H.z/CELL);
  this.grid=Array.from({length:this.nx*this.nz},()=>[]);
  for(const s of solids){s.q=0;this._cells(s.n,s.x,c=>c.push(s))}
  this.tmp=[];
 }
 _cells(lo,hi,f){const cl=(v,m)=>Math.max(0,Math.min(m-1,v)),H=this.H;
  const x0=cl(Math.floor((lo[0]+H[0])/CELL),this.nx),x1=cl(Math.floor((hi[0]+H[0])/CELL),this.nx);
  const z0=cl(Math.floor((lo[2]+H[2])/CELL),this.nz),z1=cl(Math.floor((hi[2]+H[2])/CELL),this.nz);
  for(let i=x0;i<=x1;i++)for(let k=z0;k<=z1;k++)f(this.grid[i*this.nz+k])}
 query(lo,hi,out=this.tmp){out.length=0;const st=++this.stamp;
  this._cells(lo,hi,c=>{for(const s of c){if(s.q===st||s.off)continue;s.q=st;
   if(s.n[0]<hi[0]&&s.x[0]>lo[0]&&s.n[1]<hi[1]&&s.x[1]>lo[1]&&s.n[2]<hi[2]&&s.x[2]>lo[2])out.push(s)}});return out}
 box(p,u,lo,hi){const a=axisOf(u),s=u[K[a]]>0;for(let i=0;i<3;i++){const c=p[K[i]];
  if(i===a){lo[i]=s?c:c-BH;hi[i]=s?c+BH:c}else{lo[i]=c-R;hi[i]=c+R}}}
 free(lo,hi,e=.004){for(let i=0;i<3;i++)if(lo[i]<-this.H[i]-e||hi[i]>this.H[i]+e)return false;
  return this.query([lo[0]+e,lo[1]+e,lo[2]+e],[hi[0]-e,hi[1]-e,hi[2]-e]).length===0}
 // true se p poggia sul confine invisibile (solo con noBound: mappe in cui il confine non è un pavimento)
 onBound(p,u){const a=axisOf(u);return !!this.noBound&&this.H[a]+p[K[a]]*Math.sign(u[K[a]])<.02}
 bodyFree(p,u){const lo=[0,0,0],hi=[0,0,0];this.box(p,u,lo,hi);return this.free(lo,hi)}
 inside(x,y,z){return this.query([x-1e-4,y-1e-4,z-1e-4],[x+1e-4,y+1e-4,z+1e-4]).some(s=>!s.glass&&!s.soft)}
 // quanto si può muovere la scatola lungo l'asse a (d con segno); restituisce lo spostamento permesso
 sweep(lo,hi,a,d){const e=.002,ql=[0,0,0],qh=[0,0,0];
  for(let i=0;i<3;i++){if(i===a){ql[i]=d>0?hi[i]-.01:lo[i]+d;qh[i]=d>0?hi[i]+d:lo[i]+.01}else{ql[i]=lo[i]+e;qh[i]=hi[i]-e}}
  let m=d>0?Math.min(d,Math.max(0,this.H[a]-hi[a])):Math.max(d,Math.min(0,-this.H[a]-lo[a]));
  for(const s of this.query(ql,qh)){
   if(d>0){if(s.n[a]>=hi[a]-.01)m=Math.min(m,Math.max(0,s.n[a]-hi[a]))}
   else if(s.x[a]<=lo[a]+.01)m=Math.max(m,Math.min(0,s.x[a]-lo[a]))}
  return m}
 _move(b,a,d){const lo=[0,0,0],hi=[0,0,0];this.box(b.p,b.u,lo,hi);const m=this.sweep(lo,hi,a,d);b.p[K[a]]+=m;return m}

 // un passo di simulazione. b: {p,v,u,grounded}; wish: direzione orizzontale voluta (norma <=1)
 step(b,dt,wish,spd){
  const ai=axisOf(b.u),ka=K[ai],su=b.u[ka]>0?1:-1,was=b.grounded,k=1-Math.exp(-(was?14:2.5)*dt);
  let vn=Math.max(-45,b.v[ka]*su-G*dt);const impact=vn;b.dy=0;b.hit=null;
  for(let a=0;a<3;a++){if(a===ai)continue;const q=K[a];b.v[q]+=(wish[q]*spd-b.v[q])*k;
   const d=b.v[q]*dt;if(Math.abs(d)<1e-7)continue;
   const m=this._move(b,a,d),rest=d-m;
   if(Math.abs(rest)>1e-6){let ok=false;
    if(was&&vn<=0){                                   // gradino: alza, avanza, riabbassa
     const old=b.p[ka],oq=b.p[q],up=this._move(b,ai,STEP*su),f=this._move(b,a,rest);
     if(Math.abs(f)>1e-5){this._move(b,ai,-up);b.dy+=(b.p[ka]-old)*su;ok=true}else{b.p[ka]=old;b.p[q]=oq}}
    if(!ok){b.v[q]=0;if(!b.hit||Math.abs(wish[q])>Math.abs(wish[K[b.hit[0]]]))b.hit=[a,Math.sign(d)]}}}
  const d=vn*su*dt,m=this._move(b,ai,d);b.landed=0;
  if(vn<=0){
   if(Math.abs(m)<Math.abs(d)-1e-7){if(!was)b.landed=-impact;b.grounded=true;b.air=1;vn=0}
   else if(was){const old=b.p[ka],s=this._move(b,ai,-STEP*su);      // resta attaccato scendendo le scale
    if(Math.abs(s)<STEP-1e-4){b.grounded=true;b.dy+=(b.p[ka]-old)*su;vn=0}else{b.p[ka]=old;b.grounded=false}}
   else b.grounded=false;
  }else{b.grounded=false;if(Math.abs(m)<Math.abs(d)-1e-7)vn=0}
  b.v[ka]=vn*su}

 // camminata continua: se b spinge contro un muro (b.hit) restituisce {p,u}, i piedi sul muro nello stesso punto. Oppure null
 wrap(b,wish){if(!b.grounded||!b.hit)return null;const [a,s]=b.hit,ai=axisOf(b.u),ka=K[a],ki=K[ai],l=Math.hypot(wish.x,wish.y,wish.z);if(a===ai||l<.2||wish[ka]*s<.6*l)return null;
  const su=Math.sign(b.u[ki]),u={x:0,y:0,z:0};u[ka]=-s;const w=b.p[ka]+s*R;
  // il muro deve essere pieno da terra fino a 1,5 m: gradini, parapetti e stipiti non contano
  for(const h of [.2,.6,1.05,1.5]){const q={x:b.p.x,y:b.p.y,z:b.p.z};q[ka]=w+s*.05;q[ki]+=su*h;if(Math.abs(q[ki])>this.H[ai])return null;
   if(Math.abs(q[ka])>=this.H[a]){if(this.noBound)return null}else if(!this.inside(q.x,q.y,q.z))return null}
  for(const h of [.01,.2,.4]){const p={x:b.p.x,y:b.p.y,z:b.p.z};p[ka]=w;p[ki]+=su*(R+h);if(this.bodyFree(p,u))return{p,u}}
  return null}

 // direzione dominante di dir come versore d'asse, escluso "giù"
 dominant(u,dir,noUp){const ai=axisOf(u);let best=-1,bv=1e-4;
  for(let a=0;a<3;a++){let c=Math.abs(dir[K[a]]);if(a===ai){if(noUp||dir[K[a]]*u[K[a]]<=0)continue}if(c>bv){bv=c;best=a}}
  if(best<0)return null;const o={x:0,y:0,z:0};o[K[best]]=dir[K[best]]>0?1:-1;return o}
 // prova a girare la gravità verso d (versore d'asse). Restituisce {p,u,dist} oppure null
 turn(b,d,range=1e9){
  const u={x:-d.x,y:-d.y,z:-d.z},c={};for(const q of K)c[q]=b.p[q]+b.u[q]*BH/2-u[q]*BH/2;
  const lo=[0,0,0],hi=[0,0,0];let ok=null;
  const third=K.find(q=>Math.abs(u[q])<.5&&Math.abs(b.u[q])<.5);
  const same=axisOf(u)===axisOf(b.u);
  search:for(let r=0;r<=.95;r+=.19)for(const [q,s] of r===0?[['x',0]]:[[K[axisOf(u)],1],[K[axisOf(u)],-1],...(same?[]:[[K[axisOf(b.u)],1],[K[axisOf(b.u)],-1]]),...(third?[[third,1],[third,-1]]:[])]){
   const p={x:c.x,y:c.y,z:c.z};p[q]+=s*r;this.box(p,u,lo,hi);if(this.free(lo,hi)){ok=p;break search}}
  if(!ok)return null;const a=axisOf(u);this.box(ok,u,lo,hi);const far=Math.min(range+.01,2*this.H[a]+1);
  const m=Math.abs(this.sweep(lo,hi,a,-u[K[a]]*far));if(m>range)return null;const e={x:ok.x-u.x*m,y:ok.y-u.y*m,z:ok.z-u.z*m};if(this.onBound(e,u))return null;return{p:ok,u,dist:m}}

 // raggio: primo ostacolo pieno; i vetri attraversati finiscono in glass
 ray(o,d,max,glass){let best=max,hit=null;const O=[o.x,o.y,o.z],D=[d.x,d.y,d.z],gl=[];
  for(let a=0;a<3;a++)if(Math.abs(D[a])>1e-9){const t=((D[a]>0?this.H[a]:-this.H[a])-O[a])/D[a];if(t>=0&&t<best){best=t;hit={bound:true}}}
  for(const s of this.solids){if(s.off||s.soft)continue;const t=slab(O,D,s.n,s.x);if(t<0||t>=max)continue;if(s.glass){gl.push([t,s]);continue}if(t<best){best=t;hit=s}}
  if(glass)for(const [t,s] of gl)if(t<best)glass.push(s);
  return{t:best,hit}}
 los(a,b){const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},l=Math.hypot(d.x,d.y,d.z)||1;d.x/=l;d.y/=l;d.z/=l;return this.ray(a,d,l).t>=l-1e-6}

 // ---- percorsi: celle da 1 m su ogni superficie calpestabile, per ciascuna delle 6 gravità ----
 buildNav({range=16,maxDrop=5,walk=false,jumpCost=14}={}){
  const H=this.H,N=this.nav={o:[],p:[],cols:[],range,cost:D=>D===0?2:D===7?3:jumpCost},ORI=[];
  for(let a=0;a<3;a++)for(const s of [1,-1]){const u={x:0,y:0,z:0};u[K[a]]=s;ORI.push(u)}
  N.ORI=ORI;const lo=[0,0,0],hi=[0,0,0];
  ORI.forEach((u,oi)=>{const a=axisOf(u),s=u[K[a]],b=(a+1)%3,c=(a+2)%3,m=new Map();N.cols.push(m);
   for(let i=0;i<Math.floor(2*H[b]);i++)for(let j=0;j<Math.floor(2*H[c]);j++){
    const pb=-H[b]+i+.5,pc=-H[c]+j+.5;lo[a]=-H[a];hi[a]=H[a];lo[b]=hi[b]=pb;lo[c]=hi[c]=pc;lo[b]-=1e-4;hi[b]+=1e-4;lo[c]-=1e-4;hi[c]+=1e-4;
    const hs=new Set([-s*H[a]]);for(const q of this.query(lo,hi,[]))if(!q.glass&&!q.soft)hs.add(s>0?q.x[a]:q.n[a]);
    for(const h of hs){const p={x:0,y:0,z:0};p[K[a]]=h;p[K[b]]=pb;p[K[c]]=pc;
     if(this.onBound(p,u))continue;
     if(!this.bodyFree(p,u)){p[K[a]]+=s*STEP;if(!this.bodyFree(p,u))continue;       // sui gradini il corpo poggia sulla pedata più alta
      const l=[0,0,0],e=[0,0,0];this.box(p,u,l,e);p[K[a]]+=this.sweep(l,e,a,-s*STEP)}
     if((m.get(i*1000+j)||[]).some(q=>Math.abs(N.p[q][K[a]]-p[K[a]])<.05))continue;
     const id=N.p.length,key=i*1000+j;N.p.push(p);N.o.push(oi);if(m.has(key))m.get(key).push(id);else m.set(key,[id])}}});
  const F=[],T=[],D=[];const add=(f,t,d)=>{if(t>=0&&t!==f){F.push(f);T.push(t);D.push(d)}};
  for(let id=0;id<N.p.length;id++){const u=ORI[N.o[id]],a=axisOf(u),s=u[K[a]],p=N.p[id];
   for(const x of [(a+1)%3,(a+2)%3])for(const g of [1,-1]){
    const b={p:{...p},u};let ok=true,drop=0;
    for(let k=0;k<5&&ok;k++){
     let m=this._move(b,x,.2*g);
     if(Math.abs(m)<.199){const up=this._move(b,a,STEP*s);const f=this._move(b,x,.2*g-m);if(Math.abs(m+f)<.199){ok=false;break}this._move(b,a,-up)}
     const l=[0,0,0],h=[0,0,0];this.box(b.p,u,l,h);const d=Math.abs(this.sweep(l,h,a,-s*(maxDrop+1)));b.p[K[a]]-=s*d;if(d>STEP)drop+=d;if(drop>maxDrop)ok=false}
    if(ok)add(id,this.nodeAt(b.p,u,.35,.4),0);
    else if(walk){const q={p:{...p},u,grounded:true,hit:[x,g]},w={x:0,y:0,z:0};w[K[x]]=g;if(Math.abs(this._move(q,x,g))<.99){const t=this.wrap(q,w);if(t)add(id,this.nodeAt(t.p,t.u,.3,.75),7)}}}
   for(const d of ORI){if(d[K[a]]*s<0)continue;const t=this.turn({p,u},d,range);if(!t)continue;
    const q={...t.p};const ta=axisOf(t.u);q[K[ta]]-=t.u[K[ta]]*t.dist;add(id,this.nodeAt(q,t.u,.35,.75),1+ORI.indexOf(d))}}
  const n=N.p.length,mk=(A)=>{const st=new Int32Array(n+1);for(const v of A)st[v+1]++;for(let i=0;i<n;i++)st[i+1]+=st[i];const at=st.slice(),li=new Int32Array(A.length);A.forEach((v,i)=>li[at[v]++]=i);return{st,li}};
  N.F=Int32Array.from(F);N.T=Int32Array.from(T);N.D=Uint8Array.from(D);N.out=mk(F);N.in=mk(T);return N}
 nodeAt(p,u,maxH=3,maxR=9){const N=this.nav,oi=N.ORI.findIndex(o=>o.x*u.x+o.y*u.y+o.z*u.z>.5),a=axisOf(u),b=(a+1)%3,c=(a+2)%3,m=N.cols[oi];
  const i=Math.floor(p[K[b]]+this.H[b]),j=Math.floor(p[K[c]]+this.H[c]);let best=-1,bd=1e9;
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){const l=m.get((i+x)*1000+j+y);if(!l)continue;for(const id of l){const q=N.p[id],h=Math.abs(q[K[a]]-p[K[a]]);if(h>maxH)continue;
   const r=Math.hypot(q[K[b]]-p[K[b]],q[K[c]]-p[K[c]]),d=r+h*1.5;if(r<=maxR&&d<bd){bd=d;best=id}}}return best}
 // distanza di ogni cella dal bersaglio (Dijkstra a secchi): camminare 2, cambiare gravità 14
 field(target,out){const N=this.nav,n=N.p.length;const f=out||new Int32Array(n);f.fill(1e9);if(target<0)return f;f[target]=0;const B=[[target]];
  for(let d=0;d<B.length;d++){const l=B[d];if(!l)continue;for(let i=0;i<l.length;i++){const v=l[i];if(f[v]!==d)continue;
   for(let e=N.in.st[v];e<N.in.st[v+1];e++){const ed=N.in.li[e],w=N.F[ed],nd=d+N.cost(N.D[ed]);if(nd<f[w]){f[w]=nd;(B[nd]||(B[nd]=[])).push(w)}}}}return f}
 // guida un corpo lungo il campo f: scrive la direzione in wish, restituisce il cambio di gravità da fare (o null)
 follow(b,f,wish,dt){const N=this.nav;b.wrap=false;wish.x=wish.y=wish.z=0;const ai=axisOf(b.u);
  if(b.hold){if(!b.grounded)return null;b.hold=false}          // in volo dopo un cambio di gravità non sterza
  let n=this.nodeAt(b.p,b.u,1.2);
  const to=q=>{let l=0;for(let a=0;a<3;a++)if(a!==ai){wish[K[a]]=q[K[a]]-b.p[K[a]];l+=wish[K[a]]**2}l=Math.sqrt(l);const k=Math.max(l,.25);for(const c of K)wish[c]/=k;return l};
  b.node=n;b.lost=b.lost||0;
  const esc=()=>{b.lost=0;let best=null,bv=1e9;for(const d of N.ORI){const t=this.turn(b,d,N.range);if(!t||d[K[ai]]*b.u[K[ai]]<0)continue;const q={...t.p},k=K[axisOf(t.u)];q[k]-=t.u[k]*t.dist;const m=this.nodeAt(q,t.u,.4);if(m<0)continue;const c=f[m]*(b.esc>1?Math.random():1);if(c<bv){bv=c;best=d}}b.esc=(b.esc||0)+1;return best};
  const roam=()=>{b.roam=(b.roam||0)+dt;const q=Math.floor(b.roam/2)%4;wish[K[(ai+1+(q&1))%3]]=q<2?1:-1};
  if(n<0){b.lost+=dt;if(!b.grounded||b.lost<=.25)return null;const j=b.roam>0&&b.roam%2<1.9?null:esc();if(!j)roam();return j}
  if(f[n]<1e9)b.roam=0;
  if(f[n]===0){to(N.p[n]);b.lost=0;return null}
  const e=this.next(n,f);
  // sacca senza uscita (es. sopra la pergola): cammina dritto, cambiando lato ogni 2 s, finché ritrova una strada
  if(!e){roam();return null}
  // se non si avvicina più al bersaglio, esce dall'incastro cambiando piano
  if(b.bestF===undefined||b.fRef!==f||f[n]<b.bestF){b.bestF=f[n];b.fRef=f;b.lost=0;b.esc=Math.max(0,(b.esc||0)-.05)}else if((b.lost+=dt)>2.5&&b.grounded){b.bestF=undefined;return esc()}
  b.wrap=e.wrap;
  if(e.wrap){const u=N.ORI[N.o[e.to]];for(const c of K){const o=Math.abs(b.u[c])>.5?0:N.p[n][c]-b.p[c];wish[c]=Math.abs(u[c])>.5?-u[c]:Math.max(-.6,Math.min(.6,o*3))}return null}
  if(!e.jump){to(N.p[e.to]);return null}
  if(to(N.p[n])<.1&&b.grounded){b.hold=true;return e.jump}return null}   // ben centrato, o urta gli stipiti
 next(node,f){const N=this.nav;let best=1e9,r=null;for(let e=N.out.st[node];e<N.out.st[node+1];e++){const ed=N.out.li[e],c=f[N.T[ed]]+N.cost(N.D[ed]);if(c<best){best=c;r=ed}}
  return r===null||best>=1e9?null:{to:N.T[r],wrap:N.D[r]===7,jump:N.D[r]&&N.D[r]<7?N.ORI[N.D[r]-1]:null}}
}
// ingresso del raggio in una scatola, -1 se non la tocca (0 se parte da dentro)
function slab(O,D,n,x){let a=0,b=1e9;for(let i=0;i<3;i++){if(Math.abs(D[i])<1e-9){if(O[i]<n[i]||O[i]>x[i])return -1;continue}
 let t0=(n[i]-O[i])/D[i],t1=(x[i]-O[i])/D[i];if(t0>t1){const t=t0;t0=t1;t1=t}if(t0>a)a=t0;if(t1<b)b=t1;if(a>b)return -1}return a}
const api={World,slab,axisOf,K,R,BH,STEP,G};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ARENA=api;
})(typeof globalThis!=='undefined'?globalThis:this);

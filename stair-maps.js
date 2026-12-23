// FOLD ARENA - cinque mappe a scale impossibili. Solo geometria: funziona nel browser (globale STAIRS) e in Node.
// Ogni struttura è scritta per la gravità normale (y in alto) e poi girata con una trasformazione "tf" per le altre gravità.
(function(root){
const RISE=.3,RUN=.45,PAR=.85;                                    // alzata, pedata, altezza dei parapetti
const cyc=([x,y,z])=>[z,x,y],inv=p=>p.map(v=>-v),spin=([x,y,z])=>[-z,y,x],id=p=>p;
const pow=(f,n)=>p=>{for(let i=0;i<n;i++)p=f(p);return p},mix=(f,g)=>p=>f(g(p));
const hex=c=>[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});   // sRGB -> lineare
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const INFO={
 relativita:{name:'Relatività',desc:'Bianco e nero, scale in sei direzioni attorno a un cubo sospeso.'},
 muralla:{name:'Muraglia rossa',desc:'Terrazze e scale rosse tra quattro torri. Attorno, mare e cielo su cui si cammina.'},
 cubo:{name:'Cubo notturno',desc:'Una torre centrale e due rampe: una sale dal pavimento, l’altra scende dal soffitto.'},
 pastello:{name:'Labirinto pastello',desc:'Pozzo alto 30 m con scale rosa, azzurre e gialle che si incrociano.'},
 penrose:{name:'Penrose',desc:'Tre scale ad anello: salgono sempre e ti riportano al punto di partenza.'}};

function build(A,name){
 const solids=[],decos=[],lamps=[],plants=[];let tf=id,H,bound,style={};
 const dir=d=>{const a=tf([0,0,0]);return tf(d).map((v,i)=>Math.round(v-a[i])+0)};
 const at=(f,g)=>{const o=tf;tf=f;g();tf=o};
 // scatola piena; top = colore della faccia superiore (pedata)
 const box=(a,b,c,top)=>{const p=tf(a),q=tf(b),n=[0,1,2].map(i=>Math.min(p[i],q[i])),x=[0,1,2].map(i=>Math.max(p[i],q[i]));const s={n,x,c,top:top||c,up:dir([0,1,0])};solids.push(s);return s};
 // scatola con fori: toglie ogni foro dividendo in scatole più piccole
 const carve=(a,b,holes,c,top)=>{let l=[[a,b]];for(const [n,x] of holes){const o=[];for(const [p,q] of l){if([0,1,2].some(i=>n[i]>=q[i]-1e-6||x[i]<=p[i]+1e-6)){o.push([p,q]);continue}
   const lo=[...p],hi=[...q];for(const i of [1,0,2]){if(n[i]>lo[i]+1e-6){const h=[...hi];h[i]=n[i];o.push([[...lo],h]);lo[i]=n[i]}if(x[i]<hi[i]-1e-6){const m=[...lo];m[i]=x[i];o.push([m,[...hi]]);hi[i]=x[i]}}}l=o}l.forEach(([p,q])=>box(p,q,c,top))};
 const D={'x+':[1,0],'x-':[-1,0],'z+':[0,1],'z-':[0,-1]};
 // rampa: parte dal centro del lato basso (x,y,z) e sale in direzione d per n gradini
 const stair=(x,y,z,d,n,w,{c,t,p=c,th=.75,base=-1e9})=>{const [dx,dz]=D[d];
  for(let i=0;i<n;i++){const y1=y+(i+1)*RISE,y0=Math.max(base,y1-th),f=(u,v,h)=>[x+dx*u-dz*v,h,z+dz*u+dx*v];
   box(f(i*RUN,-w/2+.18,y0),f((i+1)*RUN,w/2-.18,y1),c,t);
   for(const s of [-1,1])box(f(i*RUN,s*w/2,y0),f((i+1)*RUN,s*(w/2-.18),y1+PAR),p)}
  return[x+dx*n*RUN,y+n*RISE,z+dz*n*RUN]};
 const slab=(x0,z0,x1,z1,y,c,t,th=.5)=>box([x0,y-th,z0],[x1,y,z1],c,t);
 const rail=(x0,z0,x1,z1,y,c)=>box([x0,y,z0],[x1,y+PAR,z1],c);
 // porta o finestra dipinta su un muro: p = centro in basso, n = verso di chi guarda
 const door=(p,n,w,h,f,k,o={})=>decos.push({p:tf(p),n:dir(n),u:dir([0,1,0]),w,h,f:hex(f),k:hex(k),arch:!o.sq,o});
 const lamp=(p,n,c='#fff1d0')=>{const q=p.map((v,i)=>v+n[i]*.14);lamps.push({p:tf(q),n:dir(n),c:hex(c)})};

 const MAPS={
 relativita(){H=[13,13,13];const L='#d9d6cf',M='#a9a69f',T='#f4f2ec',K='#26241f';style={hatch:1,bg:'#8d8a84'};
  bound=(a,s,p)=>{const c=[0,1,2].filter(i=>i!==a),q=(Math.floor((p[c[0]]+13)/6.5)+Math.floor((p[c[1]]+13)/6.5))&1;return q?'#cfccc4':'#bab7af'};
  const y=-13,z=-11.7,o={c:M,t:T,p:L};
  const front=(x0,x1,h)=>{const m=(x0+x1)/2;carve([x0,y,-10.8],[x1,h,-10.4],[[[m-1.3,y,-11],[m+1.3,h-.5,-10]]],L);door([m,y,-10.4],[0,0,1],2.7,h-y-.1,L,K,{frame:1})};
  const A1=()=>{stair(-8.8,y,z,'x+',11,2.6,{...o,base:y});slab(-3.85,-13,2.2,-10.4,y+3.3,M,T);rail(-3.85,-10.6,2.2,-10.4,y+3.3,L);front(-3.85,2.2,y+2.8);
   stair(2.2,y+3.3,z,'x+',11,2.6,o);slab(7.15,-13,9.3,-10.4,y+6.6,M,T);rail(7.15,-10.6,9.3,-10.4,y+6.6,L);rail(9.1,-13,9.3,-10.6,y+6.6,L);
   door([-.8,y+3.3,-13],[0,0,1],1.7,2.7,L,K);door([8.2,y+6.6,-13],[0,0,1],1.5,2.5,L,K);for(const x of [-6.5,4.6])door([x,y+7.4,-13],[0,0,1],1.6,2.4,L,'#e9e6de')};
  const B1=()=>{stair(-8.8,y,z,'x+',11,2.6,{...o,base:y});slab(-3.85,-13,3.85,-10.4,y+3.3,M,T);rail(-3.85,-10.6,3.85,-10.4,y+3.3,L);front(-3.85,3.85,y+2.8);stair(8.8,y,z,'x-',11,2.6,{...o,base:y});
   for(const x of [-2,2])door([x,y+3.3,-13],[0,0,1],1.6,2.7,L,K);for(const x of [-7,0,7])door([x,y+8,-13],[0,0,1],1.6,2.3,L,'#e9e6de')};
  const mz=([a,b,c])=>[a,b,-c];
  for(let k=0;k<3;k++)for(const v of [id,inv]){at(mix(v,pow(cyc,k)),A1);at(mix(v,mix(pow(cyc,k),mz)),B1)}
  box([-2.5,-2.5,-2.5],[2.5,2.5,2.5],L,T);
  for(let k=0;k<3;k++)at(pow(cyc,k),()=>{for(const s of [-1,1]){box([-1,s*2.5,-1],[1,s*13,1],M);for(const [n,q] of [[[0,0,s],[0,-2.4,s*2.5]]])door(q,n,2.2,3.6,M,K)}})},

 muralla(){H=[15,11,15];const R='#c93f4b',P='#e8707a',W='#dfe0e6',B='#7d2030',Q='#a92f40',y=-11,o={c:R,t:W,p:P,th:.6};style={bg:'#9fd3e8',sun:1};
  bound=(a,s,p)=>{if(a===1)return s<0?((Math.floor(p[0]/2)+Math.floor(p[2]/2))&1?'#d9d5d6':'#cdc8cc'):'#8ec9ea';const h=p[1]+11;if(h<1)return'#e6cfa6';
   const g=(l,t)=>{const k=Math.min(l.length-1.001,Math.max(0,t*(l.length-1))),i=k|0;return'#'+[1,3,5].map(o=>{const v=q=>parseInt(q.slice(o,o+2),16);return Math.round(v(l[i])+(v(l[i+1])-v(l[i]))*(k-i)).toString(16).padStart(2,'0')}).join('')};
   if(h<11){const w=(Math.floor(h)*5+Math.floor(p[a?0:2]/2)*3)%7===0?.12:0;return g(['#5fd0c4','#2bb0b8','#1f8fb0','#1b6f9c'],(h-1)/10-w)}return g(['#e3f1ee','#bfe2ef','#9fd0ec','#8ec9ea'],(h-11)/11)};
  const T=[[-12,-12,-4,-3,9],[4,-12,12,-3,12],[-12,4,-4,12,6],[4,4,12,12,9]];
  T.forEach(([a,b,c,d,h],i)=>{const m=(b+d)/2,n=(a+c)/2;
   carve([a,y,b],[c,y+h,d],[[[a-1,y,m-1.3],[c+1,y+2.7,m+1.3]],[[n-1.3,y,b-1],[n+1.3,y+2.7,d+1]]],i&1?R:'#d64a55',W);
   for(const [px,pz,nx,nz] of [[a,m,-1,0],[c,m,1,0],[n,b,0,-1],[n,d,0,1]]){door([px,y,pz],[nx,0,nz],2.7,2.8,P,B,{frame:1});
    for(let k=4;k<h-1.5;k+=3)for(const e of [-2.4,2.4])door([px+(nz?e:0),y+k,pz+(nx?e:0)],[nx,0,nz],1.2,1.5,P,'#8a4a22',{sq:1})}
   // merli e parapetti alti, come sulle terrazze di Calpe
   const f=(x0,z0,x1,z1,g)=>box([x0,y+h,z0],[x1,y+h+g,z1],Q,P);
   f(a,b,a+.35,b+2.2,2.4);f(a+.35,b,a+2,b+.35,2.4);f(c-.35,b,c,b+2,1.9);f(c-2,b,c-.35,b+.35,1.9);f(a,d-2,a+.35,d,1.7);f(a+.35,d-.35,a+1.7,d,1.7);f(n-.9,m-.6,n+.9,m+.1,1.3);
   plants.push([[n+2,y+h,m+1.5],i%2?1.7:1]);plants.push([[a+1.2,y+h,m],.9])});
  // canyon nord: quattro rampe a zigzag fino al tetto più alto
  stair(-2.8,y,-4,'z-',10,2.4,{...o,base:y});slab(-4,-11.5,4,-8.5,y+3,R,W);rail(-4,-11.5,4,-11.3,y+3,P);
  stair(2.8,y+3,-8.5,'z+',10,2.4,o);slab(-4,-4,4,-1.5,y+6,R,W);rail(-1.6,-4,1.6,-3.8,y+6,P);
  stair(-2.8,y+6,-4,'z-',10,2.4,o);slab(-4,-11.5,4,-8.5,y+9,R,W);rail(-4,-11.5,4,-11.3,y+9,P);
  stair(2.8,y+9,-8.5,'z+',10,2.4,o);slab(1.6,-4,4,-3,y+12,R,W);rail(1.6,-3.2,4,-3,y+12,P);
  // ponte verso la terrazza bassa e rampa fino alla torre sud-est
  slab(-4,-1.5,-1.6,7,y+6,R,W);rail(-1.8,-1.5,-1.6,7,y+6,P);rail(-4,-1.5,-3.8,4,y+6,P);rail(-1.6,-1.7,4,-1.5,y+6,P);
  slab(-4,8.8,-2.25,11.2,y+6,R,W);stair(-2.25,y+6,10,'x+',10,2.4,o);slab(2.25,8.8,4,11.2,y+9,R,W);
  for(const [x,z] of [[-13.4,0],[13.4,1],[0,13.4]])plants.push([[x,y,z],1.9]);
  // due scale "del mare": gravità laterale
  const sea=()=>{for(const [x,d] of [[-7,'x+'],[7,'x-']])stair(x,-15,0,d,12,2.6,{...o,base:-15});slab(-1.6,-1.3,1.6,1.3,-15+3.6,R,W);for(const z of [-1.3,1.12])rail(-1.6,z,1.6,z+.18,-15+3.6,P)};
  at(p=>[p[1],p[0]+2,p[2]],sea);at(p=>[-p[1],p[0]+2,p[2]],sea)},

 cubo(){H=[13,13,13];const V='#a65aa8',G='#a9c4a0',Y='#e8c81f',C='#2fc4bb',F='#d92a86',E='#8a4a9c',K='#0f5a66',y=-13;style={bg:'#141a24',night:1};
  bound=(a,s,p)=>{const q=[0,1,2].filter(i=>i!==a),i=Math.floor((p[q[0]]+13)/5.2),j=Math.floor((p[q[1]]+13)/6.5);if(a===1)return['#b9d2b0','#a65aa8','#c9b6d6'][(i+2*j)%3];return[V,G,Y,E,G,V,'#c77fc0'][(i*3+j*2+a*2+(s>0?1:0))%7]};
  const holes=[4.2,8.4,12.6,26-6.6,26-10.8].flatMap(h=>[[[-1.2,y+h,-3],[1.2,y+h+2.4,3]],[[-3,y+h,-1.2],[3,y+h+2.4,1.2]]]);
  carve([-2.5,-13,-2.5],[2.5,13,2.5],holes,'#c04aa0','#d987c4');
  const coil=()=>{for(let k=0;k<3;k++)at(mix(tf0,pow(spin,k)),()=>{const h=y+4.2*k,h2=h+4.2,o={c:[V,'#b56ab5',G][k],t:C,p:[E,V,'#8fb08a'][k]},z=-11.8;
    if(k){slab(-10.6,-13,-9.5,-10.6,h,o.c,o.c);rail(-10.6,-10.8,-9.5,-10.6,h,o.p)}
    stair(-9.5,h,z,'x+',14,2.4,k?o:{...o,base:y});slab(-3.2,-13,13,-10.6,h2,o.c,'#cdb4d6');rail(-3.2,-10.8,-1.2,-10.6,h2,o.p);rail(1.2,-10.8,10.6,-10.6,h2,o.p);if(k===2)rail(12.8,-10.6,13,-10.4,h2,o.p);
    slab(-1.2,-10.6,1.2,-2.5,h2,o.c,'#cdb4d6');for(const s of [-1,1])rail(s*1.2,-10.6,s*1.02,-2.5,h2,o.p);
    for(const [x,f] of [[-1.8,F],[4.5,Y],[8.6,F]]){door([x,h2,-13],[0,0,1],1.7,2.8,f,K);lamp([x,h2+3.05,-13],[0,0,1])}
    door([0,h2,-2.5],[0,0,-1],2.5,2.5,F,K,{frame:1});lamp([0,h2+2.75,-2.5],[0,0,-1]);
    for(const x of [-8.5,-6.2])door([x,h2+1.6,-13],[0,0,1],1.1,1.7,C,K,{sq:1})})};
  let tf0=id;coil();tf0=inv;coil();
  for(const v of [id,inv])at(v,()=>{for(let k=0;k<4;k++)at(mix(v,pow(spin,k)),()=>{carve([5,y,3.6],[8.4,y+3,4.4],[[[5.7,y,3],[7.7,y+2.3,5]]],Y,G);for(const n of [1,-1])door([6.7,y,n>0?4.4:3.6],[0,0,n],2.1,2.4,F,K,{frame:1});lamp([6.7,y+2.72,3.6],[0,0,-1])})})},

 pastello(){H=[11,15,11];const Pk='#f29bb8',Bl='#7cc3e0',Ye='#f7d774',Mi='#a5dcc0',La='#c9b0e6',Or='#f6a878',C=[Pk,Bl,Ye,Mi,La,Or],LI='#fff3e6',y=-15;style={bg:'#f7c9d4'};
  bound=(a,s,p)=>{if(a===1)return s<0?((Math.floor((p[0]+11)/2)+Math.floor((p[2]+11)/2))&1?'#fbe3b0':'#f5a9c0'):'#a9dbee';const q=a?0:2,i=Math.floor((p[q]+11)/5.5),j=Math.floor((p[1]+15)/6);return[Pk,Ye,Bl,Pk,Mi,'#f7b7cc',La][(i*2+j*3+a+(s>0?2:0))%7]};
  const lattice=(seed,max)=>{const r=rng(seed),P=[-7,0,7],nodes=new Map(),E=new Map(),k3=(i,j,l)=>i+','+j+','+l,list=[];
   const add=(i,j,l)=>{const k=k3(i,j,l);if(nodes.has(k))return;nodes.set(k,{i,j,l,open:new Set()});list.push(k)};
   for(const [i,j] of [[0,0],[2,1],[1,2],[1,0]])add(i,j,0);let made=0;
   for(let tr=0;tr<6000&&made<max;tr++){const a=nodes.get(list[r()*list.length|0]),d=r()*4|0,di=[1,-1,0,0][d],dj=[0,0,1,-1][d],i=a.i+di,j=a.j+dj,up=a.l===0||r()<.72?1:0,l=a.l+up;if(i<0||i>2||j<0||j>2||l>4)continue;
    const s=di+dj,ek=Math.min(a.i,i)+','+Math.min(a.j,j)+','+(di?'x':'z')+',',g=(m)=>E.get(ek+m);
    if(up){if(g(a.l)||g(l)==='f'||g(l)===-s||g(a.l-1)===-s)continue;E.set(ek+a.l,s)}else{if(g(l)||[1,-1].includes(g(l-1)))continue;E.set(ek+l,'f')}
    add(i,j,l);a.open.add(di?(di>0?'x+':'x-'):dj>0?'z+':'z-');nodes.get(k3(i,j,l)).open.add(di?(di>0?'x-':'x+'):dj>0?'z-':'z+');made++;
    const c=C[r()*6|0],o={c,t:LI,p:C[r()*6|0],th:.6},X=P[a.i]+di*1.3,Z=P[a.j]+dj*1.3,Y=y+a.l*3,dd=(di?'x':'z')+(s>0?'+':'-');
    if(up){const n=10,e=stair(X,Y,Z,dd,n,2.2,a.l?o:{...o,base:y})}                          // 10 gradini da 0,45 = 4,5 m, 0,1 m entra nel pianerottolo
    else{const x1=P[i]-di*1.3,z1=P[j]-dj*1.3;if(di){slab(Math.min(X,x1),Z-1.1,Math.max(X,x1),Z+1.1,Y,c,LI);for(const q of [-1,1])rail(X,Z+q*1.1,x1,Z+q*.92,Y,o.p)}else{slab(X-1.1,Math.min(Z,z1),X+1.1,Math.max(Z,z1),Y,c,LI);for(const q of [-1,1])rail(X+q*1.1,Z,X+q*.92,z1,Y,o.p)}}}
   for(const n of nodes.values()){if(!n.l)continue;const Y=y+n.l*3,e=.1,x0=n.i===0?-11:P[n.i]-1.3,x1=n.i===2?11:P[n.i]+1.3,z0=n.j===0?-11:P[n.j]-1.3,z1=n.j===2?11:P[n.j]+1.3,c=C[r()*6|0],p=C[r()*6|0];
    // i lati dove arriva una rampa si accorciano di 0,1 m per combaciare con l'ultimo gradino
    slab(x0,z0,x1,z1,Y,c,LI);const X=P[n.i],Z=P[n.j];
    const side=(k,ax,v,a,b,m,wall)=>{if(wall)return;const R=(q,w)=>{if(w-q>.02)ax?rail(q,v,w,v+(k.endsWith('+')?-.18:.18),Y,p):rail(v,q,v+(k.endsWith('+')?-.18:.18),w,Y,p)};if(n.open.has(k)){R(a,m-1.1);R(m+1.1,b)}else R(a,b)};
    side('x+',0,x1,z0,z1,Z,n.i===2);side('x-',0,x0,z0,z1,Z,n.i===0);side('z+',1,z1,x0,x1,X,n.j===2);side('z-',1,z0,x0,x1,X,n.j===0);
    if(![...Array(n.l).keys()].some(l=>l>0&&nodes.has(k3(n.i,n.j,l)))&&r()<.75)box([X-.5,y,Z-.5],[X+.5,Y-.5,Z+.5],p);
    const f=C[r()*6|0],K=['#e0567f','#2f7fa8','#d9962a','#4aa37c'][r()*4|0];
    if(n.i!==1){const s=n.i?1:-1;door([s*11,Y,Z],[-s,0,0],1.6,2.3,f,K);lamp([s*11,Y+2.5,Z+1.15],[-s,0,0])}if(n.j!==1){const s=n.j?1:-1;door([X,Y,s*11],[0,0,-s],1.6,2.3,f,K,{sq:r()<.4})}}};
  lattice(41,27);at(inv,()=>lattice(97,27));
  for(const v of [id,inv])at(v,()=>{for(const [x,z] of [[-3.5,-3.5],[3.5,3.5],[-3.5,3.5]]){carve([x-1.6,y,z-.35],[x+1.6,y+2.9,z+.35],[[[x-1,y,z-1],[x+1,y+2.2,z+1]]],Bl,Ye);for(const n of [1,-1])door([x,y,z+n*.35],[0,0,n],2.1,2.3,Pk,'#2f7fa8',{frame:1})}})},

 penrose(){H=[14,14,14];const I='#eef0f4',S='#5b7fb5',N='#2f4a7c',C='#f08a5d',G='#f2c14e',y=-14;style={bg:'#dfe7f2'};
  bound=(a,s,p)=>{const q=[0,1,2].filter(i=>i!==a),i=Math.floor((p[q[0]]+14)/4),j=Math.floor((p[q[1]]+14)/4);return(i+j)&1?['#f3e3d3','#dbe6f3','#e6e0f0'][a]:['#ecd5bf','#c9d9ec','#d8cfe8'][a]};
  const turn=([a,b,c])=>[-b,a,c],col=[[S,C],[C,N],[N,G]];
  // un anello: su ogni faccia una rampa sale di 3 m fino al muro, che diventa il pavimento della rampa dopo
  for(let k=0;k<3;k++)for(let q=0;q<4;q++)at(mix(pow(cyc,k),pow(turn,q)),()=>{const [c,t]=col[k],o={c,t,p:I};stair(-4,y,-6.5,'x+',10,3,{...o,base:y});slab(.5,-8,14,-5,y+3,c,t,.5);for(const z of [-8,-5])rail(.5,z,12.4,z+(z<-6?.18:-.18),y+3,I);
    carve([.5,y,-7],[14,y+2.5,-6],[[[1.6,y,-8],[4,y+2.1,-5]],[[5.6,y,-8],[8,y+2.1,-5]],[[9.6,y,-8],[12,y+2.1,-5]]],c);for(const x of [2.8,6.8,10.8])for(const n of [-1,1])door([x,y,-6.5+n*.5],[0,0,n],2.5,2.2,I,N,{frame:1})});
  for(let k=0;k<3;k++)at(pow(cyc,k),()=>{for(const a of [-3.5,3.5])for(const b of [-3.5,3.5])box([a-.6,-14,b-.6],[a+.6,14,b+.6],['#e9edf5',S,'#f3c9a8'][k])});
  for(let k=0;k<3;k++)for(const v of [id,inv])at(mix(v,pow(cyc,k)),()=>{for(const [x,z] of [[9.5,9.5],[0,9.5],[9.5,0]]){box([x-1.1,y,z-1.1],[x+1.1,y+1.5,z+1.1],G,I)}})}
 };
 MAPS[name]();const W=new A.World({x:H[0],y:H[1],z:H[2]},solids);
 const mesh=meshing(W,solids,decos,lamps,plants,bound,H,style);
 return{H:{x:H[0],y:H[1],z:H[2]},world:W,solids,lamps,style,mesh,info:INFO[name]}}

// ---------- triangoli con colori per vertice, ombre di contatto e aloni delle lampade ----------
function meshing(W,solids,decos,lamps,plants,bound,H,style){
 const pos=[],nor=[],col=[],idx=[];const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const add=(p,...v)=>p.map((q,i)=>v.reduce((s,[d,k])=>s+d[i]*k,q));
 const poly=(ps,n,cs)=>{const b=pos.length/3;ps.forEach((p,i)=>{pos.push(...p);nor.push(...n);col.push(...(Array.isArray(cs[0])?cs[i]:cs))});for(let i=1;i<ps.length-1;i++){const f=dot(cross(sub(ps[i],ps[0]),sub(ps[i+1],ps[0])),n)>0;f?idx.push(b,b+i,b+i+1):idx.push(b,b+i+1,b+i)}};
 const solid=(x,y,z)=>Math.abs(x)>H[0]||Math.abs(y)>H[1]||Math.abs(z)>H[2]||W.inside(x,y,z);
 const cache=new Map();
 const light=(p,n)=>{const k=p.map(v=>Math.round(v*50)).join()+n.join();let r=cache.get(k);if(r)return r;const t=[0,1,2].filter(i=>!n[i]);let o=0;
  for(const [d,w] of [[.22,.09],[.7,.05]])for(const i of [-1,1])for(const j of [-1,1]){const q=p.map((v,a)=>v+n[a]*d*.8);q[t[0]]+=i*d;q[t[1]]+=j*d;if(solid(...q))o+=w}
  const a=1-Math.min(.5,o);r=[a,a,a];if(style.night)r=r.map(v=>v*.62);
  for(const l of lamps){const v=sub(l.p,p),d2=dot(v,v);if(d2>30)continue;const d=Math.sqrt(d2)||.01,c=Math.max(0,dot(v,n)/d*.8+.2)*(style.night?2.1:.35)/(1+d2*.5)*(1-d2/30);for(let i=0;i<3;i++)r[i]+=l.c[i]*c*a}
  cache.set(k,r);return r};
 const face=(a,s,n,x,c,big)=>{const b=(a+1)%3,e=(a+2)%3,N=[0,0,0];N[a]=s;const nb=Math.max(1,Math.ceil((x[b]-n[b])/big-1e-6)),ne=Math.max(1,Math.ceil((x[e]-n[e])/big-1e-6)),lv=s>0?x[a]:n[a];
  for(let i=0;i<nb;i++)for(let j=0;j<ne;j++){const P=(u,v)=>{const p=[0,0,0];p[a]=lv;p[b]=n[b]+(x[b]-n[b])*u/nb;p[e]=n[e]+(x[e]-n[e])*v/ne;return p},m=P(i+.5,j+.5),hid=[[.5,.5],[.02,.02],[.98,.02],[.02,.98],[.98,.98]].every(([u,v])=>solid(...P(i+u,j+v).map((w,k)=>w+N[k]*.02)));if(hid)continue;   // nascosta solo se coperta anche agli angoli
   const h=hex(typeof c==='function'?c(m):c),ps=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];poly(ps,N,ps.map(p=>{const l=light(p.map((v,k)=>k===a?v:v+(m[k]-v)*.04),N);return h.map((v,k)=>v*l[k])}))}};
 for(let a=0;a<3;a++)for(const s of [-1,1]){const n=H.map(v=>-v),x=[...H];if(s<0)x[a]=-H[a];else n[a]=H[a];face(a,-s,n,x,p=>bound(a,s,p),style.night||style.hatch?1.3:1)}
 for(const s of solids)for(let a=0;a<3;a++)for(const d of [-1,1])face(a,d,s.n,s.x,s.up[a]===d?s.top:s.c,1.5);
 // cornici di porte e finestre
 for(const d of decos){const r=cross(d.u,d.n),out=(w,h,z)=>{const l=[],P=(x,y)=>add(d.p,[r,x],[d.u,y],[d.n,z]);l.push(P(-w/2,0));if(d.arch){const c=h-w/2;for(let i=0;i<=12;i++){const t=Math.PI*(1-i/12);l.push(P(Math.cos(t)*w/2,c+Math.sin(t)*w/2))}}else l.push(P(-w/2,h),P(w/2,h));l.push(P(w/2,0));return l};
  const b=.17,O=out(d.w,d.h,.1),I=out(d.w-2*b,d.h-b,.1),I0=out(d.w-2*b,d.h-b,.015),O0=out(d.w,d.h,0),li=light(add(d.p,[d.u,d.h*.5]),d.n).map(v=>Math.max(v,.7));const F=d.f.map((v,i)=>v*li[i]);
  if(!d.arch&&!d.o.frame){const e=[-1,1].map(s=>add(d.p,[r,s*d.w/2],[d.n,.1]));const g=[-1,1].map(s=>add(d.p,[r,s*(d.w/2-b)],[d.u,b],[d.n,.1]));poly([e[0],e[1],g[1],g[0]],d.n,F);I[0]=g[0];I[I.length-1]=g[1];I0[0]=add(g[0],[d.n,-.085]);I0[I0.length-1]=add(g[1],[d.n,-.085])}
  for(let i=0;i<O.length-1;i++){poly([O[i],O[i+1],I[i+1],I[i]],d.n,F);const m=v=>{const c=cross(v,d.n),l=Math.hypot(...c)||1;return c.map(q=>q/l)};let k=m(sub(O[i+1],O[i]));const ctr=add(d.p,[d.u,d.h*.45]);if(dot(k,sub(O[i],ctr))<0)k=k.map(v=>-v);poly([O[i],O[i+1],O0[i+1],O0[i]],k,F.map(v=>v*.8));poly([I[i],I[i+1],I0[i+1],I0[i]],k.map(v=>-v),F.map(v=>v*.65))}
  // passaggio vero: riempie gli angoli tra l'arco e il foro rettangolare
  if(d.o.frame&&d.arch)for(let i=1;i<O.length-2;i++){const q=i<7?-1:1,c=add(d.p,[r,q*d.w/2],[d.u,d.h],[d.n,.02]);poly([O0[i],O0[i+1],c].map((p,j)=>j<2?add(p,[d.n,.02]):p),d.n,F.map(v=>v*.85))}
  if(!d.o.frame)poly(I0,d.n,I0.map((p,i)=>d.k.map(v=>v*(i===0||i===I0.length-1?1.25:.7))));
  // lame orizzontali delle persiane
  if(!d.arch&&!d.o.frame)for(let y=b+.12;y<d.h-b-.08;y+=.16){const w=d.w/2-b,P=(x,v,z)=>add(d.p,[r,x],[d.u,v],[d.n,z]);poly([P(-w,y,.05),P(w,y,.05),P(w,y+.09,.03),P(-w,y+.09,.03)],d.n,d.k.map(v=>v*1.6))}}
 // piante in vaso: tronco e foglie a lama
 const R=rng(7);for(const [p,k] of plants){const g=hex('#3f8a3a'),t=hex('#8a5a3a'),pot=hex('#b9603a'),h=.45,b=(r,y0,y1,c)=>{for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]])poly([[p[0]+x*r-z*r,y0,p[2]+z*r-x*r],[p[0]+x*r+z*r,y0,p[2]+z*r+x*r],[p[0]+x*r+z*r,y1,p[2]+z*r+x*r],[p[0]+x*r-z*r,y1,p[2]+z*r-x*r]],[x,0,z],c);poly([[p[0]-r,y1,p[2]-r],[p[0]+r,y1,p[2]-r],[p[0]+r,y1,p[2]+r],[p[0]-r,y1,p[2]+r]],[0,1,0],c)};
  b(.32,p[1],p[1]+h,pot);const top=p[1]+h+(k-.8)*1.3;if(k>1)b(.09,p[1]+h,top,t);for(let i=0;i<16;i++){const a=i*2.4+R(),e=.15+R()*1.1,l=(.5+R()*.35)*k,c=[p[0],top,p[2]],dx=Math.cos(a)*Math.cos(e),dz=Math.sin(a)*Math.cos(e),q=[c[0]+dx*l,c[1]+Math.sin(e)*l,c[2]+dz*l],w=.07*k,s=[-Math.sin(a)*w,0,Math.cos(a)*w],m=c.map((v,j)=>v+(q[j]-v)*.4),n=[0,1,0];const f=g.map(v=>v*(.7+R()*.6));poly([c,add(m,[s,1]),q,add(m,[s,-1])],n,f);poly([c,add(m,[s,1]),q,add(m,[s,-1])],[0,-1,0],f.map(v=>v*.6))}}
 return{pos,nor,col,idx}}
const api={build,INFO,NAMES:Object.keys(INFO)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.STAIRS=api;
})(typeof globalThis!=='undefined'?globalThis:this);

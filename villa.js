// VILLA A 3 PIANI - modello 3D originale, costruito dal codice (nessun modello di terzi).
// Unità: metri. Piano terra a y=0.3, primo piano 4.5, secondo piano 8.7, tetto 12.9.
// VILLA.build(ARENA) -> {H, solids, meshes, rooms, lights, levels, glass}. Usato dal gioco e da tools/export-villa.mjs.
(function(root){
const H={x:30,y:10.1,z:22},OY=-8.9;               // y del modello + OY = y del mondo (arena centrata in 0)
const L=[.3,4.5,8.7],ROOF=12.9;
function build(A,opt={}){
const solids=[],boxes=[],props=[],rooms=[],lights=[],glass=[];
// ---------- primitive ----------
function B(x0,x1,y0,y1,z0,z1,mat,o={}){const s={n:[x0,y0+OY,z0],x:[x1,y1+OY,z1],mat,o};
 if(o.solid!==false){if(o.soft)s.soft=true;solids.push(s)}if(mat)boxes.push(s);return s}
const deco=(x0,x1,y0,y1,z0,z1,mat)=>B(x0,x1,y0,y1,z0,z1,mat,{solid:false,flat:true});
const F=(x0,x1,y0,y1,z0,z1,mat)=>B(x0,x1,y0,y1,z0,z1,mat,{flat:true});       // arredo pieno
const cyl=(x,y,z,r0,r1,h,mat,seg=12)=>props.push({x,y:y+OY,z,r0,r1,h,mat,seg});   // r0 in basso, r1 in alto
const beam=(a,b,w,h,mat)=>props.push({beam:true,a:[a[0],a[1]+OY,a[2]],b:[b[0],b[1]+OY,b[2]],w,h,mat});   // trave inclinata nel piano x-y
const hit=(x,z,r,y0,y1)=>B(x-r,x+r,y0,y1,z-r,z+r,null);
function pane(x0,x1,y0,y1,z0,z1){const s={n:[x0,y0+OY,z0],x:[x1,y1+OY,z1],glass:true};solids.push(s);glass.push(s)}
// rettangoli meno buchi: [x0,x1,z0,z1]
function cut(rects,holes){for(const h of holes){const out=[];for(const r of rects){
 const x0=Math.max(r[0],h[0]),x1=Math.min(r[1],h[1]),z0=Math.max(r[2],h[2]),z1=Math.min(r[3],h[3]);
 if(x0>=x1||z0>=z1){out.push(r);continue}
 if(r[0]<x0)out.push([r[0],x0,r[2],r[3]]);if(x1<r[1])out.push([x1,r[1],r[2],r[3]]);
 if(r[2]<z0)out.push([x0,x1,r[2],z0]);if(z1<r[3])out.push([x0,x1,z1,r[3]])}rects=out}return rects}
const slab=(y0,y1,rects,holes,mat)=>{for(const r of cut(rects,holes))B(r[0],r[1],y0,y1,r[2],r[3],mat)};
// parete lungo 'x' o 'z'; t0..t1 spessore; aperture {a,b,y0,y1} in metri dal pavimento, g = vetro
function wall(ax,t0,t1,a,b,y0,y1,mat,ops=[],noGlass){
 const P=(p,q,u,v)=>{if(q-p<1e-4||v-u<1e-4)return;ax==='x'?B(p,q,u,v,t0,t1,mat):B(t0,t1,u,v,p,q,mat)};
 let c=a;for(const o of [...ops].sort((m,n)=>m.a-n.a)){P(c,o.a,y0,y1);const u=y0+(o.y0||0),v=Math.min(y1,y0+(o.y1||2.7));P(o.a,o.b,y0,u);P(o.a,o.b,v,y1);
  if(o.g&&!noGlass){const m=(t0+t1)/2;ax==='x'?pane(o.a,o.b,u,v,m-.03,m+.03):pane(m-.03,m+.03,u,v,o.a,o.b)}c=o.b}
 P(c,b,y0,y1)}
// parete esterna: guscio + intonaco interno
function ext(ax,side,out,a,b,lv,mat,ops){const y0=L[lv],y1=y0+3.9,i=out-side*.13,j=out-side*.25;
 wall(ax,Math.min(out,i),Math.max(out,i),a,b,y0,y1,mat,ops);wall(ax,Math.min(i,j),Math.max(i,j),a,b,y0,y1,'plasterIn',ops,true);
 for(const o of ops)if(o.g){const u=y0+(o.y0||0),v=y0+(o.y1||2.7),e=.05,T=side*.02,t0=Math.min(out+T,j-T),t1=Math.max(out+T,j-T);   // telai scuri
  const D=(p,q,r,s)=>ax==='x'?deco(p,q,r,s,t0,t1,'metal'):deco(t0,t1,r,s,p,q,'metal');D(o.a,o.a+e,u,v);D(o.b-e,o.b,u,v);D(o.a+e,o.b-e,v-e,v);D(o.a+e,o.b-e,u,u+e)}}
const d=(a,b,y1=2.7)=>({a,b,y1}),w=(a,b,y0=0,y1=3)=>({a,b,y0,y1,g:1});
// ringhiera: collisione piena, i colpi passano
function rail(x0,x1,z0,z1,y){B(x0,x1,y,y+1,z0,z1,null,{soft:true});const X=x1-x0>z1-z0,l=X?x1-x0:z1-z0,n=Math.max(1,Math.round(l/1.4));
 deco(x0,x1,y+.94,y+1,z0,z1,'wood');deco(x0,x1,y+.08,y+.12,z0,z1,'metal');
 for(let i=0;i<=n;i++){const c=(X?x0:z0)+.03+(l-.06)*i/n;X?deco(c-.03,c+.03,y,y+.94,z0,z1,'metal'):deco(x0,x1,y,y+.94,c-.03,c+.03,'metal')}
 for(let k=1;k<4;k++){const h=y+.12+k*.2;X?deco(x0,x1,h,h+.015,(z0+z1)/2-.01,(z0+z1)/2+.01,'metal'):deco((x0+x1)/2-.01,(x0+x1)/2+.01,h,h+.015,z0,z1,'metal')}}
const room=(name,lv,x0,x1,z0,z1,fin,holes=[])=>{rooms.push({name,n:[x0,L[lv]-.1+OY,z0],x:[x1,L[lv]+4+OY,z1]});if(fin)slab(L[lv]-.04,L[lv],[[x0,x1,z0,z1]],holes,fin)};
const lamp=(x,y,z,c,i=1,dist=11)=>lights.push({x,y:y+OY,z,c,i,d:dist});

// ---------- giardino e piscina ----------
const POOL=[-10,6,14,19.5];
slab(-1.2,0,[[-30,30,-22,22]],[POOL],'grass');
for(const r of [[-150,-30,-150,150],[30,150,-150,150],[-30,30,-150,-22],[-30,30,22,150]])B(r[0],r[1],-1.2,-.02,r[2],r[3],'grass',{solid:false,flat:true});
B(POOL[0],POOL[1],-1.2,-1.15,POOL[2],POOL[3],'pool');
B(-10,-9.9,-1.15,0,14,19.5,'pool');B(5.9,6,-1.15,0,14,19.5,'pool');B(-9.9,5.9,-1.15,0,14,14.1,'pool');B(-9.9,5.9,-1.15,0,19.4,19.5,'pool');
B(5.2,5.9,-1.15,-.35,14.1,19.4,'pool');B(4.5,5.2,-1.15,-.75,14.1,19.4,'pool');
slab(0,.1,[[-14,14,9,12.6],[-12,8,12.6,21]],[POOL],'stone');
deco(-9.9,5.9,-.27,-.25,14.1,19.4,'water');
B(-1.5,1.5,0,.06,-22,-9.6,'stone');B(14,24,0,.06,-14,-6,'stone');
// muro di cinta, cancello
wall('x',21.7,22,-30,30,0,2.6,'plaster');wall('x',-22,-21.7,-30,30,0,2.6,'plaster');wall('z',-30,-29.7,-21.7,21.7,0,2.6,'plaster');wall('z',29.7,30,-21.7,21.7,0,2.6,'plaster');
for(let i=0;i<14;i++)deco(15+i*.6,15.3+i*.6,0,2.9,-21.75,-21.62,'metal');
// cipressi, siepi, fioriere
for(const [x,z] of [[-27,-18],[-27,-10],[-27,-2],[-27,6],[-27,14],[27,-2],[27,5],[27,18],[-18,-19],[-10,-19],[10,-19],[-20,19.5],[14,19.8]]){cyl(x,0,z,.16,.14,1,'trunk',8);cyl(x,.7,z,.95,1.05,1.6,'leaf',10);cyl(x,2.3,z,1.05,.04,6,'leaf',10);hit(x,z,.6,0,6.4)}
B(-22,-21,0,1.3,-14,-4,'hedge');B(-22,-21,0,1.3,2,11,'hedge');B(-19,-15.5,0,1.1,14,14.9,'hedge');B(10.5,14.5,0,1.1,14.4,15.3,'hedge');
for(const [x,z] of [[-3,-12.5],[3,-12.5],[-3,-17],[3,-17]]){F(x-.6,x+.6,0,.7,z-.6,z+.6,'concrete');cyl(x,.7,z,.5,.7,.6,'leaf',9);cyl(x,1.3,z,.7,.15,.6,'leaf',9);hit(x,z,.45,.7,1.8)}
for(const x of [-8.5,-5.5,-2.5,.5]){F(x-.4,x+.4,.1,.42,20,20.95,'white');F(x-.4,x+.4,.42,.8,20.75,20.95,'white')}      // lettini
// padiglione
B(17,26,0,.15,8,17,'stone');for(const x of [17.2,25.4])for(const z of [8.2,16.4])B(x,x+.4,.15,3.2,z,z+.4,'plaster');
B(16.6,26.4,3.2,3.5,7.6,17.4,'concrete');B(17.6,25.4,.15,3.2,16.5,16.7,'slat');
F(19,24,.15,.55,15.4,16.3,'fabricA');F(20.6,22.4,.15,.5,12,13.4,'wood');F(18.2,19,.15,.55,10.5,13.5,'fabricA');lamp(21.5,2.6,12.5,'#ffd9a0',.7,9);
// auto nel vialetto
F(16,20.6,.36,.95,-11,-9.1,'car');F(17.2,19.6,.95,1.5,-10.85,-9.25,'black');deco(17.35,19.45,1.5,1.54,-10.8,-9.3,'car');
for(const x of [17,19.6])for(const z of [-11.02,-9.3])deco(x-.36,x+.36,.06,.74,z,z+.22,'black');
deco(20.6,20.63,.62,.75,-10.9,-10.4,'lampE');deco(20.6,20.63,.62,.75,-9.7,-9.2,'lampE');

// ---------- solai ----------
const ATR=[-3.2,3.2,0,6.5],S1=[-3,3,-8.75,-6.5],S2=[-3,3,-6.4,-4.2],ALL=[-13,13,-9,9];
B(-13,13,0,L[0]-.04,-9,9,'concrete');
slab(L[1]-.3,L[1]-.04,[ALL,[-13,13,9,11.5]],[ATR,S1],'ceil');slab(L[2]-.3,L[2]-.04,[ALL],[ATR,S2],'ceil');
slab(ROOF-.3,ROOF,[[-5.6,14,-10,10.5]],[ATR],'concrete');
B(-13,13,L[1]-.04,L[1],9,11.5,'stone');
pane(-3.2,-.02,ROOF-.2,ROOF-.14,0,6.5);pane(.02,3.2,ROOF-.2,ROOF-.14,0,6.5);          // lucernario
for(const z of [0,2.17,4.33,6.42])deco(-3.2,3.2,ROOF-.32,ROOF+.04,z,z+.08,'metal');
room('INGRESSO',0,-5,5,-9,9,'marble');room('SALOTTO',0,-13,-5,-1,9,'parquet');room('CUCINA',0,-13,-5,-9,-1,'tile');room('BIBLIOTECA',0,5,13,0,9,'parquet');room('SPA',0,5,13,-9,0,'pool');
room('BALLATOIO',1,-5,5,-9,9,'marble',[ATR,S1]);room('CAMERA PADRONALE',1,-13,-5,0,9,'parquet');room('BAGNO',1,-13,-5,-9,0,'tile');room('CAMERA BLU',1,5,13,0,9,'parquet');room('CAMERA OSPITI',1,5,13,-9,0,'parquet');
room('GALLERIA',2,-5,5,-9,9,'marble',[ATR,S2]);room('TERRAZZA',2,-13,-5,-9,9,'deck');room('LOUNGE',2,5,13,-2,9,'parquet');room('SALA MUSICA',2,5,13,-9,-2,'carpet');
rooms.push({name:'BALCONE',n:[-13,L[1]-.1+OY,9],x:[13,L[1]+3.9+OY,11.6]},{name:'PORTICO',n:[-14,OY-.1,9],x:[14,OY+4.2,12.6]},{name:'PISCINA',n:[-12,OY-1.3,12.6],x:[8,OY+5,21]},{name:'PADIGLIONE',n:[16.6,OY,7.6],x:[26.4,OY+3.4,17.4]},{name:'TETTO',n:[-6,ROOF-.1+OY,-10],x:[14,ROOF+7+OY,10.5]});
// scalini d'ingresso esterni
B(-2.2,2.2,.1,.2,9,9.6,'stone');B(-2.2,2.2,0,.15,-9.6,-9,'stone');

// ---------- muri esterni ----------
ext('x',1,9,-13,13,0,'plaster',[w(-12,-10,0,3.2),d(-10,-8,3.2),w(-8,-6,0,3.2),d(-1.5,1.5,3.2),w(6.5,8.5,0,3.2),w(9.5,11.5,0,3.2)]);
ext('x',-1,-9,-13,13,0,'stone',[d(-9.5,-7.5),w(7,11,1.2,2.8)]);
ext('z',-1,-13,-8.75,8.75,0,'stone',[w(-7,-3,1.2,2.8),w(2,4,.8,3),w(5,7,.8,3)]);
ext('z',1,13,-8.75,8.75,0,'stone',[d(-5,-3),w(3,7,1.4,3)]);
ext('x',1,9,-13,13,1,'plaster',[d(-11,-9,3),w(-8,-6),w(-3,-1),d(-1,1,3),w(1,3),d(7,9,3),w(10,12)]);
ext('x',-1,-9,-13,13,1,'plaster',[w(-11,-9,1.2,2.8),w(-2,2,.6,3.2),w(7,10,.9,2.8)]);
ext('z',-1,-13,-8.75,8.75,1,'plaster',[w(-6,-4,1.2,2.6),w(2,4),w(4.2,6.2)]);
ext('z',1,13,-8.75,8.75,1,'plaster',[w(-7,-4,.9,2.8),w(2,6,.6,2.9)]);
ext('x',1,9,-5,13,2,'slat',[w(-2.5,2.5),w(6,8),w(8.2,10.2),w(10.4,12.4)]);
ext('x',-1,-9,-5,13,2,'slat',[w(6.5,10.5,.9,2.8)]);
ext('z',-1,-5,-8.75,8.75,2,'slat',[d(-3.2,-1.2),d(1,3),w(4,7)]);
ext('z',1,13,-8.75,8.75,2,'slat',[w(-7,-4,.9,2.8),w(0,3),w(3.2,6.2)]);
// ---------- muri interni ----------
const I=(ax,c,a,b,lv,mat,ops)=>wall(ax,c-.1,c+.1,a,b,L[lv],L[lv]+3.9,mat,ops);
I('z',-5,-8.75,8.75,0,'plasterIn',[d(2,5,3),d(-3.8,-1.8)]);I('z',5,-8.75,8.75,0,'accent0',[d(2,4.2),d(-3.8,-1.8)]);
I('x',-1,-12.75,-5.1,0,'accent0',[d(-10.5,-7.5,3)]);I('x',0,5.1,12.75,0,'plasterIn',[d(8,10)]);
I('z',-5,-8.75,8.75,1,'accent1',[d(1,3),d(-3.8,-1.8)]);I('z',5,-8.75,8.75,1,'plasterIn',[d(1,3),d(-3.8,-1.8)]);
I('x',0,-12.75,-5.1,1,'plasterIn',[d(-8,-6)]);I('x',0,5.1,12.75,1,'accent1',[d(8,10)]);
I('z',5,-8.75,8.75,2,'accent2',[d(1,4,3),d(-4.2,-2.4)]);I('x',-2,5.1,12.75,2,'accent2',[d(8,10)]);
// portico: colonne
for(const x of [-12.9,-5,4.6,12.5])B(x,x+.4,.1,L[1]-.3,11,11.4,'plaster');
// ---------- scale (20 alzate da 21 cm per rampa) ----------
for(let i=1;i<=20;i++){const t=L[0]+i*.21,t2=L[1]+i*.21,x=3-i*.3,y=-3+(i-1)*.3;
 F(x,x+.3,t-.3,t,-8.75,-6.5,'wood');F(y,y+.3,t2-.3,t2,-6.4,-4.2,'wood');
 if(i%2){deco(x+.13,x+.17,t,t+.95,-6.56,-6.52,'metal');deco(y+.13,y+.17,t2,t2+.95,-4.28,-4.24,'metal')}
}
beam([3,L[0]+1.05,-6.54],[-3,L[1]+1.05,-6.54],.06,.06,'wood');beam([-3,L[1]+1.05,-4.26],[3,L[2]+1.05,-4.26],.06,.06,'wood');
beam([3,L[0]+.55,-6.54],[-3,L[1]+.55,-6.54],.02,.02,'metal');beam([-3,L[1]+.55,-4.26],[3,L[2]+.55,-4.26],.02,.02,'metal');
rail(3,3.08,-8.75,-6.5,L[1]);rail(-3.08,3,-6.48,-6.4,L[2]);rail(-3,3,-4.2,-4.12,L[2]);rail(-3.08,-3,-6.4,-4.12,L[2]);
// scala esterna dalla terrazza al tetto
for(let i=1;i<=20;i++){const t=L[2]+i*.21,x=-11.6+(i-1)*.3;F(x,x+.3,t-.3,t,-4.8,-3.4,'wood');if(i%3===1)for(const z of [-4.76,-3.48])deco(x+.13,x+.17,t,t+.95,z,z+.04,'metal')}
for(const z of [-4.74,-3.46])beam([-11.6,L[2]+1.05,z],[-5.6,ROOF+1.05,z],.05,.05,'wood');
// ---------- scala mobile dell'atrio: ruota su se stessa e ogni volta unisce un lato del primo piano al lato opposto del secondo ----------
// stato k: parte dal lato k del primo piano [ovest, sud, est, nord] e arriva al lato (k+2)%4 del secondo
const SC=[0,3.25],mover={c:SC,y0:L[1]+OY,states:[[],[],[],[]],gates:[[],[]],steps:[]};
[L[1],L[2]].forEach((y,fl)=>{
 for(const [a,b] of [[-.08,2.25],[4.25,6.58]]){rail(-3.28,-3.2,a,b,y);rail(3.2,3.28,a,b,y)}
 for(const [a,b] of [[-3.2,-1],[1,3.2]]){rail(a,b,-.08,0,y);rail(a,b,6.5,6.58,y)}
 for(const g of [[-3.28,-3.2,2.25,4.25],[-1,1,6.5,6.58],[3.2,3.28,2.25,4.25],[-1,1,-.08,0]])mover.gates[fl].push(B(g[0],g[1],y,y+1,g[2],g[3],null,{soft:true}))});
for(let i=1;i<=20;i++){const u0=-3.2+(i-1)*.32,u1=u0+.32,t=i*.21;mover.steps.push([u0,u1,t-.3,t]);
 for(let k=0;k<4;k++){const y0=L[1]+Math.max(0,t-.3),y1=L[1]+t,R=[[u0,u1,-1,1],[-1,1,-u1,-u0],[-u1,-u0,-1,1],[-1,1,u0,u1]][k];
  const q=B(SC[0]+R[0],SC[0]+R[1],y0,y1,SC[1]+R[2],SC[1]+R[3],null);q.off=true;mover.states[k].push(q)}}
rail(-13,13,11.42,11.5,L[1]);rail(-13,-12.92,9,11.42,L[1]);rail(12.92,13,9,11.42,L[1]);
rail(-13,-12.92,-9,9,L[2]);rail(-12.92,-5.1,8.92,9,L[2]);rail(-12.92,-5.1,-9,-8.92,L[2]);

// ---------- arredi ----------
function sofa(x0,x1,z0,z1,y,back,m){F(x0,x1,y,y+.42,z0,z1,m);const t=.22;const [a,b,c,e]={n:[x0,x1,z0,z0+t],s:[x0,x1,z1-t,z1],w:[x0,x0+t,z0,z1],e:[x1-t,x1,z0,z1]}[back];F(a,b,y+.42,y+.85,c,e,m)}
function table(x0,x1,z0,z1,y,h,m='wood'){B(x0,x1,y,y+h,z0,z1,null);deco(x0,x1,y+h-.06,y+h,z0,z1,m);for(const x of [x0+.05,x1-.13])for(const z of [z0+.05,z1-.13])deco(x,x+.08,y,y+h-.06,z,z+.08,'metal')}
function chair(x,z,y,dx,dz){F(x-.22,x+.22,y+.4,y+.46,z-.22,z+.22,'wood');for(const a of [-.2,.16])for(const b of [-.2,.16])deco(x+a,x+a+.04,y,y+.4,z+b,z+b+.04,'metal');
 deco(x+(dx?dx*.2-.02:-.22),x+(dx?dx*.2+.02:.22),y+.46,y+.95,z+(dz?dz*.2-.02:-.22),z+(dz?dz*.2+.02:.22),'wood')}
function bed(x0,x1,z0,z1,y,head,m){F(x0,x1,y,y+.28,z0,z1,'wood');F(x0+.06,x1-.06,y+.28,y+.56,z0+.06,z1-.06,'white');const X=head==='e'||head==='w';
 if(X){const h=head==='e'?x1-.1:x0;F(h,h+.1,y+.28,y+1.2,z0,z1,'wood');const q=head==='e'?[x0+.05,x1-.8]:[x0+.8,x1-.05];deco(q[0],q[1],y+.56,y+.6,z0+.02,z1-.02,m);
  const c=head==='e'?x1-.62:x0+.16;deco(c,c+.46,y+.56,y+.7,z0+.2,(z0+z1)/2-.1,'fabricA');deco(c,c+.46,y+.56,y+.7,(z0+z1)/2+.1,z1-.2,'fabricA')}}
const BK=['book1','book2','book3','book4'];
function shelf(x0,x1,z0,z1,y,h,face){B(x0,x1,y,y+h,z0,z1,null);const X=face==='n'||face==='s',n=Math.round(h/.42);
 const bk={n:[x0,x1,z1-.04,z1],s:[x0,x1,z0,z0+.04],w:[x1-.04,x1,z0,z1],e:[x0,x0+.04,z0,z1]}[face];deco(bk[0],bk[1],y,y+h,bk[2],bk[3],'wood');
 for(let i=0;i<=n;i++)deco(x0,x1,y+i*(h-.04)/n,y+i*(h-.04)/n+.04,z0,z1,'wood');
 const l=X?x1-x0:z1-z0,s=Math.round(l/1.3);for(let i=0;i<=s;i++){const c=(X?x0:z0)+(l-.04)*i/s;X?deco(c,c+.04,y,y+h,z0,z1,'wood'):deco(x0,x1,y,y+h,c,c+.04,'wood')}
 let r=7;for(let i=0;i<n;i++){let c=.08;while(c<l-.3){r=(r*73+41)%101;const t=.12+r%5*.05,hh=.2+r%4*.04,yy=y+i*(h-.04)/n+.04;if(r%7){const p=(X?x0:z0)+c;X?deco(p,p+t,yy,yy+hh,z0+.07,z1-.07,BK[r%4]):deco(x0+.07,x1-.07,yy,yy+hh,p,p+t,BK[r%4])}c+=t+.015}}}
function plant(x,z,y,s=1){cyl(x,y,z,.2*s,.28*s,.45*s,'white',10);cyl(x,y+.45*s,z,.1*s,.48*s,.7*s,'leaf',7);cyl(x,y+1.15*s,z,.48*s,.05*s,.8*s,'leaf',7);hit(x,z,.28*s,y,y+1.7*s)}
const pend=(x,z,yTop,l)=>{cyl(x,yTop-l,z,.015,.015,l,'metal',5);cyl(x,yTop-l-.2,z,.26,.08,.22,'metal',12);cyl(x,yTop-l-.24,z,.16,.2,.05,'lampE',12)};
const art=(ax,c,a,b,y0,y1,m)=>{ax==='x'?(deco(a-.05,b+.05,y0-.05,y1+.05,c-.02,c+.02,'black'),deco(a,b,y0,y1,c-.03,c+.03,m)):(deco(c-.02,c+.02,y0-.05,y1+.05,a-.05,b+.05,'black'),deco(c-.03,c+.03,y0,y1,a,b,m))};
let y=L[0];
// salotto
deco(-12,-6.6,y,y+.015,3,7.2,'carpet');sofa(-11.6,-7.4,6.2,7.2,y,'s','fabricA');sofa(-12.3,-11.3,3.2,5.6,y,'w','fabricA');table(-10.3,-8.3,4.2,5.2,y,.42);
F(-11,-7.4,y,y+.45,-.88,-.45,'wood');/* mobile tv sotto varco */plant(-5.8,8.1,y,1.1);plant(-12.2,8.2,y);F(-7.1,-6.7,y,y+.6,6.3,7.1,'wood');
art('z',-5.13,6,8,y+1.1,y+2.3,'art1');pend(-9.3,4.7,L[1]-.3,1.1);lamp(-9.3,3.2,4.2,'#ffcf95',1);
// cucina
F(-12.7,-12.05,y,y+.92,-8.7,-2.2,'white');deco(-12.75,-12.02,y+.92,y+.96,-8.7,-2.2,'black');F(-12.7,-12.2,y+2.9,y+3.7,-8.7,-1.4,'wood');F(-7.2,-5.15,y,y+2.3,-8.7,-8,'metal');
F(-10.6,-9.5,y,y+.95,-6.6,-3.2,'wood');deco(-10.7,-9.4,y+.95,y+1,-6.7,-3.1,'white');table(-8.2,-6.9,-6.6,-4.2,y,.76);
for(const z of [-6,-4.9]){chair(-8.6,z,y,-1,0);chair(-6.5,z,y,1,0)}for(const z of [-6.2,-4.9,-3.6])pend(-10.05,z,L[1]-.3,1.5);lamp(-9,3.2,-5,'#fff0d8',.95);
// ingresso
table(-1.1,1.1,2.4,3.6,y,.78);cyl(0,y+.78,3,.16,.24,.4,'gold',10);cyl(0,y+1.18,3,.15,.5,.6,'leaf',8);plant(-4.3,8.1,y,1.2);plant(4.3,8.1,y,1.2);plant(-4.3,-8.1,y,1);
deco(-1.6,1.6,y,y+.015,5.2,8.4,'carpet');art('z',-4.87,5.6,7.4,y+1,y+2.6,'art2');art('z',4.87,5,7.4,y+1,y+2.6,'art3');
F(4.4,4.85,y,y+.9,-1.4,1.4,'wood');lamp(0,6.4,3.2,'#ffe2b4',1.25,14);
cyl(0,11.6,3.2,.02,.02,1,'metal',5);for(const [q,r] of [[10.7,1.1],[11.2,.75],[11.65,.4]]){props.push({x:0,y:q+OY,z:3.2,r0:r,r1:r,h:.07,mat:'gold',seg:24,ring:true});B(-r,r,q+.02,q+.05,3.18,3.22,'gold',{solid:false,flat:true});for(let i=0;i<10;i++)cyl(Math.cos(i*.628)*r,q-.22,3.2+Math.sin(i*.628)*r,.05,.05,.22,'lampE',6)}
B(-.9,.9,10.5,11.7,2.3,4.1,null,{soft:true});
// biblioteca
shelf(12.3,12.75,.3,2.7,y,3.4,'w');shelf(5.4,7.6,.1,.55,y,3.4,'s');shelf(10.4,12.2,.1,.55,y,3.4,'s');table(8,10.4,4.6,5.8,y,.76);chair(9.2,6.3,y,0,1);sofa(5.4,6.4,5.4,7.8,y,'w','fabricB');
deco(8.6,9.6,y+.76,y+.79,4.9,5.3,'black');cyl(10,y+.76,5.2,.08,.08,.35,'gold',8);cyl(10,y+1.1,5.2,.2,.1,.2,'lampE',10);plant(12.2,8.2,y);lamp(9,3.2,4.6,'#ffc98a',.95);
// spa
F(8.4,12.2,y,y+.8,-8.2,-5.8,'stone');deco(8.7,11.9,y+.8,y+.82,-7.9,-6.1,'water');F(8.2,8.4,y,y+.4,-7.8,-6.2,'stone');F(5.3,6,y,y+.42,-8.5,-5,'wood');plant(12.2,-1,y);plant(5.7,-1,y);F(10.6,11.4,y,y+.42,-2.4,-.7,'white');lamp(9,3.1,-5,'#9fe6ff',.8);
y=L[1];
// camera padronale
deco(-12.2,-8,y,y+.015,3,7.4,'carpet');bed(-12.7,-10.5,3.9,6.1,y,'w','fabricB');for(const z of [3.1,6.3])F(-12.7,-12.2,y,y+.5,z,z+.55,'wood');F(-5.75,-5.15,y,y+2.5,4,7.4,'slat');F(-10,-8.6,y,y+.45,7.4,7.9,'fabricA');plant(-5.8,8.2,y);art('x',.13,-11.6,-9.4,y+1.2,y+2.5,'art3');lamp(-9,L[2]-1,4.4,'#ffd2a0',.9);
// bagno
F(-12.5,-10.7,y,y+.6,-7.8,-4.4,'white');deco(-12.3,-10.9,y+.6,y+.615,-7.6,-4.6,'water');F(-7.6,-5.15,y+.5,y+.85,-8.7,-8.1,'wood');deco(-7.5,-5.25,y+1.2,y+2.4,-8.75,-8.72,'mirror');F(-9.6,-9.4,y,y+2.4,-8.75,-6.4,'stone');plant(-12.2,-.7,y);F(-5.6,-5.15,y,y+.45,-6.8,-6.2,'white');lamp(-8.6,L[2]-1,-4.6,'#eaf6ff',.8);
// camera blu
bed(10.5,12.7,6.3,8.4,y,'e','blue');table(5.3,6,4,6.4,y,.76);chair(6.4,5.2,y,1,0);shelf(5.15,5.55,6.8,8.6,y,2.4,'e');deco(8,11.5,y,y+.015,2.4,5.6,'blue');F(12.2,12.7,y,y+.5,5.6,6.1,'wood');F(9,10,y,y+.4,3.4,4.4,'fabricB');art('x',.13,5.6,7.4,y+1.2,y+2.3,'art1');
// camera ospiti
bed(10.5,12.7,-7.4,-5.2,y,'e','fabricB');F(5.2,5.8,y,y+2.4,-8.6,-5,'wood');deco(8,12,y,y+.015,-7.8,-4.4,'carpet');plant(12.2,-1,y);F(7.4,8.6,y,y+.42,-3.4,-2.4,'fabricA');lamp(9,L[2]-1,-.6,'#ffd2a0',.8,12);
plant(-4.4,8.2,y);plant(4.4,8.2,y);F(-1.2,1.2,y,y+.42,-1.6,-1,'fabricB');
y=L[2];
// lounge: biliardo e bar
B(7.6,10.2,y+.55,y+.9,2.6,4.1,'wood',{flat:true});deco(7.72,10.08,y+.9,y+.91,2.72,3.98,'felt');for(const x of [7.7,9.9])for(const z of [2.7,3.8])F(x,x+.2,y,y+.55,z,z+.2,'wood');
[['white',8.1,3.3],['book1',9.4,3.2],['book3',9.5,3.45],['gold',9.6,3.3],['book2',9.3,3.6]].forEach(([m,x,z])=>cyl(x,y+.91,z,.035,.035,.06,m,8));
for(const x of [8.3,9.5])pend(x,3.35,ROOF-.3,1.7);F(11,11.6,y,y+1.1,-1,1.6,'wood');deco(10.9,11.7,y+1.1,y+1.15,-1.1,1.7,'black');shelf(12.35,12.75,-1.6,-.1,y,2.4,'w');for(const z of [-.6,.3,1.2]){cyl(10.4,y,z,.05,.05,.7,'metal',8);cyl(10.4,y+.7,z,.2,.2,.08,'fabricB',10);hit(10.4,z,.18,y,y+.78)}
sofa(6,10,7.2,8.2,y,'s','fabricB');table(7.2,8.8,5.6,6.4,y,.4);plant(12.1,8.1,y);lamp(9,ROOF-1.2,3.4,'#ffd9a8',1);
// sala musica
F(8.6,10.2,y+.5,y+1,-8.2,-5.9,'black');for(const [x,z] of [[8.7,-8],[10,-8],[9.35,-6.1]])deco(x,x+.1,y,y+.5,z,z+.1,'black');deco(8.4,8.6,y+.68,y+.74,-7.8,-6.3,'white');B(8.38,8.6,y+.5,y+.74,-7.8,-6.3,null);F(7.4,7.9,y,y+.45,-7.6,-6.5,'black');
for(const z of [-8.4,-3])F(12,12.7,y,y+1.5,z,z+.6,'black');F(5.3,5.9,y,y+.42,-8.4,-5.4,'fabricA');lamp(9,ROOF-1.2,-5.5,'#c9b6ff',.75);
plant(-4.3,8.1,y);plant(4.3,-8.1,y);art('x',-8.72,-2,2,y+1,y+2.6,'art2');
// terrazza: pergola, idromassaggio, lettini
for(const x of [-12.4,-7.2])for(const z of [2,7.6])B(x,x+.2,y,y+2.8,z,z+.2,'wood');for(let i=0;i<9;i++)B(-12.8,-6.6,y+2.8,y+2.95,1.8+i*.74,1.92+i*.74,'wood',{flat:true});
sofa(-12.2,-8,6.6,7.5,y,'s','fabricA');table(-11,-9.2,4.4,5.4,y,.42);F(-11.8,-9,y,y+.8,-7.8,-5,'wood');deco(-11.6,-9.2,y+.8,y+.82,-7.6,-5.2,'water');F(-9,-8.7,y,y+.4,-7,-5.8,'wood');for(const z of [-3,-1.4])F(-12.2,-10.4,y,y+.35,z,z+.7,'white');plant(-5.8,8,y);plant(-12.3,.6,y);
// tetto: pannelli solari e macchina
for(let i=0;i<4;i++)F(6+i*1.7,7.5+i*1.7,ROOF,ROOF+.25,-7,-3,'solar');F(7,10,ROOF,ROOF+1.2,5,7.4,'concrete');B(-5.6,-5.4,ROOF,ROOF+.35,-10,10.5,'concrete');

// ---------- mesh: facce suddivise a 1 m con occlusione ambientale cotta nei vertici ----------
const W=new A.World(H,solids),meshes={};
const M=m=>meshes[m]||(meshes[m]={pos:[],nor:[],uv:[],col:[],idx:[]});
const RAY=[];for(let i=0;i<14;i++){const r=Math.sqrt((i+.5)/14),t=i*2.39996;RAY.push([r*Math.cos(t),r*Math.sin(t),Math.sqrt(1-r*r)])}
const AD=2.6,occ=[];
function ao(p,a,s){const o=[...p];o[a]+=s*.04;const b=(a+1)%3,c=(a+2)%3;
 W.query(o.map(v=>v-AD),o.map(v=>v+AD),occ);let sum=0;for(const q of occ)if(!q.glass&&!q.soft&&o[0]>q.n[0]&&o[0]<q.x[0]&&o[1]>q.n[1]&&o[1]<q.x[1]&&o[2]>q.n[2]&&o[2]<q.x[2])return .5;
 for(const r of RAY){const D=[0,0,0];D[a]=s*r[2];D[b]=r[0];D[c]=r[1];let m=AD;for(const q of occ){if(q.glass||q.soft)continue;const t=A.slab(o,D,q.n,q.x);if(t>=0&&t<m)m=t}sum+=1-m/AD}
 return 1-.72*sum/RAY.length}
for(const q of boxes){const m=M(q.mat),bake=!q.o.flat&&opt.ao!==false;
 for(let a=0;a<3;a++)for(const s of [1,-1]){const b=(a+1)%3,c=(a+2)%3,lb=q.x[b]-q.n[b],lc=q.x[c]-q.n[c];
  const nb=bake?Math.max(1,Math.round(lb)):1,nc=bake?Math.max(1,Math.round(lc)):1,base=m.pos.length/3,at=s>0?q.x[a]:q.n[a];
  const pt=(i,j)=>{const p=[0,0,0];p[a]=at;p[b]=q.n[b]+lb*i/nb;p[c]=q.n[c]+lc*j/nc;return p};
  const hid=(i,j)=>{const p=pt(i,j);p[a]+=s*.01;return W.inside(p[0],p[1],p[2])};
  const cells=[];for(let i=0;i<nb;i++)for(let j=0;j<nc;j++){if(q.o.solid!==false&&hid(i+.5,j+.5)&&hid(i+.06,j+.06)&&hid(i+.94,j+.06)&&hid(i+.06,j+.94)&&hid(i+.94,j+.94))continue;cells.push([i,j])}
  if(!cells.length)continue;
  for(let i=0;i<=nb;i++)for(let j=0;j<=nc;j++){const p=pt(i,j);m.pos.push(p[0],p[1],p[2]);const n=[0,0,0];n[a]=s;m.nor.push(...n);
   m.uv.push(a===0?p[2]:p[0],a===1?p[2]:p[1]-OY);
   if(bake){const e=[...p];e[b]+=i===0?.03:i===nb?-.03:0;e[c]+=j===0?.03:j===nc?-.03:0;const v=ao(e,a,s);m.col.push(v,v,v)}else{const v=a===1&&s<0?.62:.96;m.col.push(v,v,v)}}
  for(const [i,j] of cells){const k=base+i*(nc+1)+j,e=k+nc+1;s>0?m.idx.push(k,e,e+1,k,e+1,k+1):m.idx.push(k,e+1,e,k,k+1,e+1)}}}
for(const c of props){const m=M(c.mat);
 if(c.beam){const [A0,B0]=c.a[0]<c.b[0]?[c.a,c.b]:[c.b,c.a],dx=B0[0]-A0[0],dy=B0[1]-A0[1],l=Math.hypot(dx,dy),t=[dx/l,dy/l,0],u=[-dy/l,dx/l,0],z=[0,0,1],C=(e,i,j)=>[0,1,2].map(k=>(e?B0:A0)[k]+u[k]*c.h/2*i+z[k]*c.w/2*j);
  for(const [q,N] of [[[C(0,1,1),C(1,1,1),C(1,1,-1),C(0,1,-1)],u],[[C(0,-1,-1),C(1,-1,-1),C(1,-1,1),C(0,-1,1)],u.map(v=>-v)],[[C(0,-1,1),C(1,-1,1),C(1,1,1),C(0,1,1)],z],[[C(1,-1,-1),C(0,-1,-1),C(0,1,-1),C(1,1,-1)],[0,0,-1]],[[C(1,-1,1),C(1,-1,-1),C(1,1,-1),C(1,1,1)],t],[[C(0,-1,-1),C(0,-1,1),C(0,1,1),C(0,1,-1)],t.map(v=>-v)]]){const k=m.pos.length/3;for(const p of q){m.pos.push(...p);m.nor.push(...N);m.uv.push(p[2],p[0]);m.col.push(.95,.95,.95)}m.idx.push(k,k+1,k+2,k,k+2,k+3)}continue}
 const n=c.seg,b=m.pos.length/3,ny=(c.r0-c.r1)/c.h,l=Math.hypot(1,ny);
 for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,x=Math.cos(t),z=Math.sin(t);
  for(const [r,y,v] of [[c.r0,c.y,.72],[c.r1,c.y+c.h,1]]){m.pos.push(c.x+x*r,y,c.z+z*r);m.nor.push(x/l,ny/l,z/l);m.uv.push(i/n*2,y-OY);m.col.push(v,v,v)}}
 for(let i=0;i<n;i++){const k=b+i*2;m.idx.push(k,k+1,k+3,k,k+3,k+2)}
 if(c.ring){const k=m.pos.length/3;for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,x=Math.cos(t),z=Math.sin(t);for(const y of [c.y,c.y+c.h]){m.pos.push(c.x+x*(c.r0-.03),y,c.z+z*(c.r0-.03));m.nor.push(-x,0,-z);m.uv.push(0,0);m.col.push(.9,.9,.9)}}for(let i=0;i<n;i++){const q=k+i*2;m.idx.push(q,q+3,q+1,q,q+2,q+3)}}
 for(const [r,y,s] of [[c.r1,c.y+c.h,1],[c.r0,c.y,-1]]){if(r<.03||c.ring)continue;const o=m.pos.length/3;m.pos.push(c.x,y,c.z);m.nor.push(0,s,0);m.uv.push(0,0);m.col.push(.95,.95,.95);
  for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;m.pos.push(c.x+Math.cos(t)*r,y,c.z+Math.sin(t)*r);m.nor.push(0,s,0);m.uv.push(Math.cos(t),Math.sin(t));m.col.push(.95,.95,.95)}
  for(let i=0;i<n;i++)s>0?m.idx.push(o,o+i+2,o+i+1):m.idx.push(o,o+i+1,o+i+2)}}
W.noBound=true;
return{H,OY,mover,solids,meshes,rooms,lights,glass,world:W,levels:[...L,ROOF].map(v=>v+OY)}}
const api={build,H};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VILLA=api;
})(typeof globalThis!=='undefined'?globalThis:this);

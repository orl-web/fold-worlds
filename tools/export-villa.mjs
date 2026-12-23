// node tools/export-villa.mjs : scrive models/villa.glb (apribile in Blender, Windows 3D, three.js editor...)
import {createRequire} from 'module';import {writeFileSync,mkdirSync} from 'fs';
const req=createRequire(import.meta.url),v=req('../villa.js').build(req('../arena-core.js')),PAL=req('../villa-palette.js');
const bin=[],bv=[],ac=[],mats=[],prims=[];let off=0;
function put(arr,target){const b=Buffer.from(arr.buffer);bv.push({buffer:0,byteOffset:off,byteLength:b.length,target});bin.push(b);off+=b.length;return bv.length-1}
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,rgb=h=>[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255));
function prim(m,name){const c=PAL[name]||'#cccccc',a=name==='glass'?.25:name==='water'?.75:1;
 mats.push({name,pbrMetallicRoughness:{baseColorFactor:[...rgb(c),a],metallicFactor:name==='metal'||name==='gold'?.8:0,roughnessFactor:.8},...(a<1?{alphaMode:'BLEND',doubleSided:true}:{}),...(name==='lampE'?{emissiveFactor:rgb(c)}:{})});
 const P=Float32Array.from(m.pos),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i++){const k=i%3;if(k===1)P[i]=P[i]-v.OY;lo[k]=Math.min(lo[k],P[i]);hi[k]=Math.max(hi[k],P[i])}
 const A=(view,n,type,ct,x={})=>{ac.push({bufferView:view,componentType:ct,count:n,type,...x});return ac.length-1},n=P.length/3,at={POSITION:A(put(P,34962),n,'VEC3',5126,{min:lo,max:hi}),NORMAL:A(put(Float32Array.from(m.nor),34962),n,'VEC3',5126)};
 if(m.uv)at.TEXCOORD_0=A(put(Float32Array.from(m.uv),34962),n,'VEC2',5126);if(m.col)at.COLOR_0=A(put(Float32Array.from(m.col),34962),n,'VEC3',5126);
 prims.push({attributes:at,indices:A(put(Uint32Array.from(m.idx),34963),m.idx.length,'SCALAR',5125),material:mats.length-1})}
for(const [k,m] of Object.entries(v.meshes))prim(m,k);
{const g={pos:[],nor:[],idx:[]};for(const s of v.glass)for(let a=0;a<3;a++)for(const e of [1,-1]){const b=(a+1)%3,c=(a+2)%3,k=g.pos.length/3;for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){const p=[0,0,0],n=[0,0,0];p[a]=e>0?s.x[a]:s.n[a];p[b]=i?s.x[b]:s.n[b];p[c]=j?s.x[c]:s.n[c];n[a]=e;g.pos.push(...p);g.nor.push(...n)}g.idx.push(...(e>0?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]))}prim(g,'glass')}
{const g={pos:[],nor:[],idx:[]};for(const s of v.mover.states[0])for(let a=0;a<3;a++)for(const e of [1,-1]){const b=(a+1)%3,c=(a+2)%3,k=g.pos.length/3;for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){const p=[0,0,0],n=[0,0,0];p[a]=e>0?s.x[a]:s.n[a];p[b]=i?s.x[b]:s.n[b];p[c]=j?s.x[c]:s.n[c];n[a]=e;g.pos.push(...p);g.nor.push(...n)}g.idx.push(...(e>0?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]))}prim(g,'wood')}
const nodes=prims.map((p,i)=>({mesh:i,name:mats[p.material].name}));
let js=Buffer.from(JSON.stringify({asset:{version:'2.0',generator:'fold-worlds export-villa'},scene:0,scenes:[{name:'Villa',nodes:nodes.map((_,i)=>i)}],nodes,meshes:prims.map((p,i)=>({name:mats[i].name,primitives:[p]})),materials:mats,accessors:ac,bufferViews:bv,buffers:[{byteLength:off}]}));
js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const h=(n,t)=>{const b=Buffer.alloc(8);b.writeUInt32LE(n,0);b.writeUInt32LE(t,4);return b},head=Buffer.alloc(12);head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+js.length+off,8);
mkdirSync(new URL('../models/',import.meta.url),{recursive:true});writeFileSync(new URL('../models/villa.glb',import.meta.url),Buffer.concat([head,h(js.length,0x4e4f534a),js,h(off,0x4e4942),...bin]));
console.log('models/villa.glb',((28+js.length+off)/1e6).toFixed(1)+' MB',prims.length,'materiali');

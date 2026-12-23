// Carica un tracciato 3D (.glb fatto da tools/build-milano3d.mjs) e lo piega insieme alla strada.
// Ogni vertice è salvato nel sistema locale del proprio campione di strada; lo shader lo rimette in scena
// con la posa ATTUALE di quel campione, letta da una texture. Così palazzi veri, Galleria e terreno seguono le pieghe.
const RaceModel = (() => {
  const CT = { 5126: Float32Array, 5125: Uint32Array, 5121: Uint8Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const VS = `
attribute vec4 tint; attribute vec2 auv; attribute vec3 anchor;
uniform sampler2D tF, tB; uniform float base, N; uniform int M;
varying vec4 vC; varying vec2 vU; varying float vD, vH;
vec3 rot(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
void main(){
  vC = tint; vU = auv; vH = anchor.z;
  int m = int(mod(anchor.x - base, N) + .5), k = m + int(anchor.y + .5);
  vec4 P0 = texelFetch(tF, ivec2(min(m, M-1), 0), 0);
  if (k >= M || (anchor.z < -1.5 && P0.w > .5)) { gl_Position = vec4(0., 0., 2., 1.); return; }   // fuori finestra, o strappo aperto
  vec3 l = position; if (anchor.z > -.5) { float u = texelFetch(tB, ivec2(int(anchor.z + .5), 0), 0).r; l.y = mix(-8., l.y, u); }
  vec3 p = rot(texelFetch(tF, ivec2(k, 1), 0), l) + texelFetch(tF, ivec2(k, 0), 0).xyz;
  vec4 mv = modelViewMatrix * vec4(p, 1.); vD = length(mv.xyz); gl_Position = projectionMatrix * mv;
}`;
  const FS = `
varying vec4 vC; varying vec2 vU; varying float vD, vH; uniform vec3 fogC; uniform vec2 fogR; uniform float time, glassPass;
float h1(vec2 p){ p = fract(p*vec2(.1031,.1137)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x*7.7); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float box(vec2 f, vec4 r, vec2 w){ vec2 a=smoothstep(r.xy-w,r.xy+w,f)*(1.-smoothstep(r.zw-w,r.zw+w,f)); return a.x*a.y; }
void main(){
  vec3 c = vC.rgb; float t = vC.a*255., fogK = 1., a = 1.;
  vec2 fw = fwidth(vU);
  if (t > 217. && t < 242.) {                                   // facciata: negozi, finestre accese a caso
    vec2 w; vec2 g; c *= .55 + .45*smoothstep(-2., 14., vU.y);
    if (vU.y > 4.6) { g = vec2(vU.x/2.9, (vU.y-4.6)/3.7); w = max(fw/vec2(2.9,3.7), .02); float r=h1(floor(g)+vH*3.1), lod=smoothstep(.25,.7,max(w.x,w.y));
      vec3 wc = r>.66 ? vec3(1.,.76,.40)*(.75+.25*h1(floor(g)*1.7)) : vec3(.12,.15,.25); float k=box(fract(g),vec4(.3,.18,.7,.8),w); c*=1.-.22*box(fract(g),vec4(0.,0.,1.,.07),w);
      c = mix(mix(c, wc, k), mix(c, vec3(.42,.36,.34), .28), lod); }
    else if (vU.y > .1) { g = vec2(vU.x/4.4, vU.y/4.6); w=max(fw/vec2(4.4,4.6),.02); float r=h1(floor(g)+vH*5.7); vec3 sc = r<.45?vec3(1.,.80,.48): r<.6?vec3(.45,.9,1.): r<.72?vec3(1.,.45,.7):vec3(.16,.17,.24);
      c = mix(c, sc, box(fract(g),vec4(.12,.02,.88,.78),w)*(1.-.6*smoothstep(.3,.9,w.x))); }
  } else if (t > 192. && t <= 217.) {                           // asfalto
    c *= .86 + .28*vn(vU*1.3) * (1.-smoothstep(60.,200.,vD)); float x=abs(vU.x), e=max(fw.x,.02);
    float ln = (1.-smoothstep(.1,.1+e,abs(x-5.4))) + (1.-smoothstep(.09,.09+e,x))*step(mod(vU.y,8.),4.); c = mix(c, vec3(.93,.93,.88), clamp(ln,0.,1.)*.85);
  } else if (t > 167. && t <= 192.) {                           // lastricato
    vec2 q = vU/2.4, f=abs(fract(q)-.5); float w=max(fw.x,fw.y)/2.4; float l=smoothstep(.47-w,.5,max(f.x,f.y)); c *= .8+.3*vn(vU*.22); c *= 1.-.25*l*(1.-smoothstep(.1,.5,w));
  } else if (t > 142. && t <= 167.) {                           // tetti
    float w=fw.x+fw.y; c *= .9+.2*vn(vU*.5); c *= 1.-.22*step(.5,fract((vU.x+vU.y)*.9))*(1.-smoothstep(.2,.7,w)); vec2 g=vU/7.; float r=h1(floor(g)); if(r>.8) c=mix(c,vec3(1.,.8,.5),box(fract(g),vec4(.4,.4,.6,.6),max(fw/7.,.02))*.8);
  } else if (t > 117. && t <= 142.) {                           // interno della Galleria
    vec2 g=vec2(vU.x/5.2, vU.y); vec2 f=vec2(fract(g.x),g.y); float ex=max(fw.x/5.2,.015); float pil=1.-smoothstep(.06,.06+ex,min(f.x,1.-f.x)); float r=h1(vec2(floor(g.x),3.));
    float ar = 5.2 - pow(abs(f.x-.5)*2.4,2.)*2.2; float shop=step(f.y,ar)*step(.12,f.x)*step(f.x,.88);
    vec3 sc=r<.5?vec3(1.,.82,.5):r<.8?vec3(1.,.9,.72):vec3(.95,.66,.38);
    if (vU.y<14.5) c=mix(c,sc,shop*step(.3,f.y)); if(vU.y>7.) { vec2 k=vec2(fract(g.x*2.),fract((vU.y-7.)/4.6)); c=mix(c,h1(floor(vec2(g.x*2.,(vU.y-7.)/4.6)))>.45?vec3(1.,.84,.54):vec3(.35,.28,.24),box(k,vec4(.28,.15,.72,.78),max(fw/vec2(2.6,4.6),.02))); }
    c=mix(c,vec3(.96,.88,.72),pil*.8); c*=1.-.35*(step(6.3,vU.y)*step(vU.y,6.8)+step(20.,vU.y)*step(vU.y,20.5));
  } else if (t > 92. && t <= 117.) {                            // mosaico di marmo
    vec2 q=vU/3.; float d=abs(fract(q.x+.5)-.5)+abs(fract(q.y+.5)-.5), w=(fw.x+fw.y)/3.; float k=smoothstep(.34-w,.34+w,d)-smoothstep(.44-w,.44+w,d); vec3 m=mix(c,vec3(.55,.26,.2),k*.8); m=mix(m,vec3(.92,.84,.7),(1.-smoothstep(.16-w,.16+w,d))*.7); c=mix(m,c*.9,smoothstep(.2,.7,w));
  } else if (t > 67. && t <= 92.) { fogK=.55; c*=1.05; }
  else if (t <= 67.) { vec2 f=abs(fract(vU)-.5), w=max(fw,.02); float rib=max(smoothstep(.46-w.x,.48,f.x),smoothstep(.44-w.y,.48,f.y)); c=mix(vec3(.62,.72,.95),vec3(.16,.2,.24),rib); a=mix(.16,.95,rib); }
  if (!gl_FrontFacing && t > 167. && t <= 217.) { vec2 f=abs(fract(vU/8.)-.5); float w=(fw.x+fw.y)/8., l=smoothstep(.485-w,.5,max(f.x,f.y)); c=mix(vec3(.10,.08,.17),vec3(.25,.75,.9),l*.7*(1.-smoothstep(.1,.5,w))); }   // città vista da sotto
  float fg = smoothstep(fogR.x, fogR.y, vD)*fogK;
  gl_FragColor = vec4(mix(c, fogC, fg), a);
}`;
  async function load(url, M, NB) {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); const buf = await r.arrayBuffer(), dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('non è un GLB');
    const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 20 + jl + 8;
    const get = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView]; return new CT[a.componentType](buf, bo + (v.byteOffset || 0), a.count * NC[a.type]); };
    const T = J.extras.track, N = T.n, pa = get(T.points), qa = get(T.rotations), P = [], Q = [], QI = [];
    for (let i = 0; i < N; i++) { P.push(new THREE.Vector3().fromArray(pa, i * 3)); Q.push(new THREE.Quaternion().fromArray(qa, i * 4)); QI.push(Q[i].clone().invert()); }
    const inc = P.map((_, i) => QI[i].clone().multiply(Q[(i + 1) % N])), step = P.map((p, i) => P[(i + 1) % N].clone().sub(p).applyQuaternion(QI[i]));
    const fData = new Float32Array(M * 8), tF = new THREE.DataTexture(fData, M, 2, THREE.RGBAFormat, THREE.FloatType);
    const nB = Math.max(1, T.builds), bData = new Float32Array(nB * 4).fill(1), tB = new THREE.DataTexture(bData, nB, 1, THREE.RGBAFormat, THREE.FloatType);
    const U = { tF: { value: tF }, tB: { value: tB }, base: { value: 0 }, N: { value: N }, M: { value: M }, fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(150, 800) }, time: { value: 0 }, glassPass: { value: 0 } };
    const mk = o => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, ...o }), mats = [mk({}), mk({ transparent: true, depthWrite: false })];
    const group = new THREE.Group(), B = Array.from({ length: nB }, () => ({ a: 0, box: new THREE.Box3(), fixed: false, hit: false })), v = new THREE.Vector3();
    for (const n of J.nodes) for (const pr of J.meshes[n.mesh].primitives) {
      const pos = new Float32Array(get(pr.attributes.POSITION)), an = get(pr.attributes._ANCHOR), bl = get(pr.attributes._BUILD), c = pos.length / 3, anc = new Float32Array(c * 3);
      for (let i = 0; i < c; i++) { const k = (an[i * 2] + an[i * 2 + 1]) % N; v.fromArray(pos, i * 3).sub(P[k]).applyQuaternion(QI[k]).toArray(pos, i * 3); anc[i * 3] = an[i * 2]; anc[i * 3 + 1] = an[i * 2 + 1]; anc[i * 3 + 2] = bl[i]; if (bl[i] >= 0) { const b = B[bl[i]]; b.a = k; b.box.expandByPoint(v); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(get(pr.attributes.COLOR_0), 4, true)); g.setAttribute('auv', new THREE.BufferAttribute(get(pr.attributes.TEXCOORD_0), 2)); g.setAttribute('anchor', new THREE.BufferAttribute(anc, 3)); g.setIndex(new THREE.BufferAttribute(get(pr.indices), 1));
      const m = new THREE.Mesh(g, mats[pr.material]); m.frustumCulled = false; m.name = n.name; group.add(m);
    }
    for (const b of B) { b.box.getCenter(b.c = new THREE.Vector3()); b.r = b.box.getSize(v).length() / 2; b.box.expandByVector(new THREE.Vector3(5, 2, 5)); }
    const hits = (b, p, bp, bqi) => v.copy(p).sub(bp).applyQuaternion(bqi) && b.box.containsPoint(v);
    for (const b of B) b.fixed = P.some(p => hits(b, p, P[b.a], QI[b.a]));        // archi e simili: la strada ci passa già sotto
    const wc = new THREE.Vector3(), qi = new THREE.Quaternion(); let turn = 0;
    return { N, step, inc, P, Q, width: T.width, pads: T.pads, group, builds: B, bData,
      // PA/FA: posa dei campioni nella finestra; off: strappi aperti; extra: punti del ramo alternativo di un bivio
      update(j, PA, FA, off, extra, dt, fog) {
        const base = j - NB; U.base.value = ((base % N) + N) % N; U.time.value += dt; U.fogC.value.copy(fog.color); U.fogR.value.set(fog.near, fog.far);
        for (let m = 0, w = M * 4; m < M; m++) { const o = m * 4; fData[o] = PA[m].x; fData[o + 1] = PA[m].y; fData[o + 2] = PA[m].z; fData[o + 3] = off[m]; fData[w + o] = FA[m].x; fData[w + o + 1] = FA[m].y; fData[w + o + 2] = FA[m].z; fData[w + o + 3] = FA[m].w; } tF.needsUpdate = true;
        // un palazzo che finirebbe sulla strada piegata rientra nel terreno (controllo a turni, 1 su 4 per fotogramma)
        turn = (turn + 1) % 4; const m1 = Math.min(M - 1, NB + 230);
        for (let i = 0; i < nB; i++) { const b = B[i]; if (b.fixed) continue;
          if (i % 4 === turn) { const m = (((b.a - base) % N) + N) % N; b.hit = false; if (m < M) { wc.copy(b.c).applyQuaternion(FA[m]).add(PA[m]); qi.copy(FA[m]).invert(); const r2 = (b.r + 6) ** 2;
            for (let k = NB - 8; k <= m1 && !b.hit; k++) if (PA[k].distanceToSquared(wc) < r2 && hits(b, PA[k], PA[m], qi)) b.hit = true;
            if (extra) for (let k = 0; k < extra.length && !b.hit; k++) if (extra[k].distanceToSquared(wc) < r2 && hits(b, extra[k], PA[m], qi)) b.hit = true; } }
          const t = b.hit ? 0 : 1, o = i * 4; bData[o] += (t - bData[o]) * Math.min(1, dt * (b.hit ? 5 : 1.5)); }
        tB.needsUpdate = true;
      } };
  }
  return { load };
})();

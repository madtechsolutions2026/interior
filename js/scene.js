// The 3D home: loads the model, applies baked light, and exposes a small API to page.js
import * as THREE from '../assets/vendor/three.bundle.min.js';
const { GLTFLoader, MeshoptDecoder } = THREE;
const A = 'assets/';
const mobile = Math.min(innerWidth, innerHeight) < 700;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t);
export const P = (x, y, z) => new THREE.Vector3(x, z, -y);        // plan coordinates (metres: east, north, up) to three.js

// name: [colour, roughness, metalness, map, normalMap, normalScale, sheen]
const MATS = {
  floor: ['#ffffff', 1, 0, 'floor', 'floor_n', .8], wall: ['#c98f79', .88, 0, 'plaster', 'plaster_n', .5], wallwhite: ['#efe6da', .88, 0, 'plaster', 'plaster_n', .5],
  wallpetrol: ['#2a5a60', .97, 0, 'plaster', 'plaster_n', .2], ceil: ['#f4efe7', .9, 0], cap: ['#f3e4d8', .8, 0], trim: ['#f1e9df', .55, 0],
  walnut: ['#ffffff', .42, 0, 'walnut', 'walnut_n', .5], marble: ['#ffffff', .16, 0, 'marble'], brass: ['#d8a860', .26, 1], steel: ['#d8d8d4', .04, 1], black: ['#1b1a19', .45, 0],
  petrol: ['#164b52', .5, 0], linen: ['#f0e8dc', .9, 0, 'linen', 'linen_n', .6], clay: ['#c57f62', .92, 0, 'linen', 'linen_n', .6], saffron: ['#d99a2b', .92, 0, 'linen', 'linen_n', .6],
  petrolfab: ['#164b52', .9, 0, 'linen', 'linen_n', .6], boucle: ['#efe2cd', .95, 0, 'linen', 'linen_n', 1], ochre: ['#c98a2c', .7, 0, null, null, 1, .5], velvet: ['#1d6670', .62, 0, 'velvet', 'velvet_n', .8, .6],
  rug: ['#ffffff', 1, 0, 'rug', 'rug_n', 1], art: ['#ffffff', .8, 0, 'art'], ceramic: ['#efe5d6', .32, 0], terra: ['#b4694b', .7, 0], orange: ['#e08a1e', .45, 0],
  glow: ['#ffd9a6', .5, 0], bulb: ['#ffe2b8', .4, 0], book1: ['#c98f79', .7, 0], book2: ['#164b52', .7, 0], book3: ['#efe5d6', .7, 0], book4: ['#d99a2b', .7, 0], sheer: ['#f7f1e8', .9, 0],
};
const ROOMS = [{ c: [3.6, 1.5, -2.2], a: [0, 0, -5.6], b: [6.4, 3, 0] }, { c: [8.4, 1.5, -2.3], a: [6.55, 0, -5.6], b: [11.4, 3, 0] }, { c: [13.6, 1.5, -2], a: [11.55, 0, -5.6], b: [16, 3, 0] }];

// ---------------------------------------------------------------- loading with real byte progress
const SIZES = {}; let got = 0, total = 1, onProgress = () => {};
async function bytes(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const rd = r.body && r.body.getReader(); if (!rd) return r.arrayBuffer();
  const parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; onProgress(clamp(got / total)); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
}
// the model travels as base64 text, because some hosts do not serve .glb files to every visitor
function unpack(buf) {
  const t = new Uint8Array(buf), n = t.length - 2, D = new Uint8Array(128); [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c, i) => { D[c.charCodeAt(0)] = i; });
  const pad = t[n] === 61 ? (t[n - 1] === 61 ? 2 : 1) : 0, out = new Uint8Array(n / 4 * 3 - pad);
  for (let i = 1, o = 0; i <= n; i += 4) { const v = D[t[i]] << 18 | D[t[i + 1]] << 12 | D[t[i + 2]] << 6 | D[t[i + 3]]; out[o++] = v >> 16; out[o++] = v >> 8; out[o++] = v; }
  return out.buffer;
}
async function texture(url, srgb, repeat, flip = true) {
  const blob = new Blob([await bytes(url)], { type: 'image/webp' }), src = URL.createObjectURL(blob);
  const img = new Image(); img.src = src; await img.decode(); URL.revokeObjectURL(src);
  const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = flip;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- shared uniforms
const U = { uEve: { value: 0 }, uFurn: { value: 1 }, uFin: { value: 1 }, uRise: { value: 9 }, uOut: { value: 0 }, uDark: { value: 0 }, uMaxD: { value: 1 }, uMaxE: { value: 1 }, uMaxX: { value: 1 } };
const EXP_D = 1.12, EXP_E = 2.3, GAM = 2.4;

function patch(mat, name, atlas, room, LM) {
  mat.onBeforeCompile = s => {
    const arch = atlas === 'arch', vert = atlas === 'vert';
    Object.assign(s.uniforms, U, { lmE: { value: LM[vert ? 'arch' : atlas].eve }, lmX: { value: LM.arch.empty }, uC: { value: new THREE.Vector3(...ROOMS[room].c) }, uA: { value: new THREE.Vector3(...ROOMS[room].a) }, uB: { value: new THREE.Vector3(...ROOMS[room].b) } });
    
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + (vert ? 'attribute vec3 _ld,_le,_lx; varying vec3 vLD,vLE,vLX;' : '')).replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;' + (vert ? 'vLD=_ld;vLE=_le;vLX=_lx;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; ${vert ? 'varying vec3 vLD,vLE,vLX;' : ''} uniform float uEve,uFurn,uFin,uRise,uOut,uDark,uMaxD,uMaxE,uMaxX; uniform sampler2D lmE,lmX; uniform vec3 uC,uA,uB;
      vec3 dec(vec3 c,float m){return pow(c,vec3(${GAM}))*m;}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${name === 'walls' ? 'if(vWP.y>uRise) discard;' : ''} ${arch ? '' : 'if(uOut>.5&&vWP.z>.03) discard;'}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${arch && name !== 'cap' ? `float fin=smoothstep(0.,1.,uFin*20.-vWP.x-1.5); diffuseColor.rgb=mix(vec3(.47,.45,.42)*(.9+.2*fract(sin(dot(floor(vWP.xz*2.),vec2(12.9,78.2)))*43758.5)*.25),diffuseColor.rgb,fin);` : ''}`)
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );', `
        vec3 k0=(uB-vWP)/reflectVec, k1=(uA-vWP)/reflectVec, k2=max(k0,k1); float kd=max(min(min(k2.x,k2.y),k2.z),.0);
        vec3 pv=normalize(vWP+reflectVec*kd-uC);
        vec4 envMapColor = textureLod( envMap, envMapRotation * pv, roughnessToMip( roughness ) );`))
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
        .replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', `
          vec3 Ld=dec(lightMapTexel.rgb,uMaxD);
          ${arch ? 'Ld=mix(dec(texture2D(lmX,vLightMapUv).rgb,uMaxX),Ld,smoothstep(-.1,.08,uFurn-.36-.03*vWP.x));' : ''}
          ${vert ? `Ld=mix(vLX,vLD,${name === 'walls' ? 'smoothstep(-.1,.08,uFurn-.36-.03*vWP.x)' : '1.'});` : ''}
          vec3 L=mix(Ld*${EXP_D},${vert ? 'vLE' : 'dec(texture2D(lmE,vLightMapUv).rgb,uMaxE)'}*${EXP_E},uEve);
          vec3 lightMapIrradiance=L*PI;`)
        .replace('irradiance += getIBLIrradiance( geometryNormal );', '')
        .replace('radiance += iblRadiance;', `radiance += iblRadiance * ${['brass', 'steel'].includes(name) ? '1.' : 'mix(.3,1.,smoothstep(.0,.7,dot(lightMapIrradiance,vec3(.106))))'};`));
  };
  mat.customProgramCacheKey = () => name === 'walls' ? 'w' + atlas : (atlas + (name === 'cap') + ['brass', 'steel'].includes(name));
  return mat;
}

export async function createHome(canvas, progress) {
  onProgress = progress || onProgress;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.75); renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.06;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .04, 120);
  const BG = new THREE.Color('#0f3b41'); scene.background = BG;

  const man = await (await fetch(A + 'manifest.json')).json();
  U.uMaxD.value = U.uMaxE.value = U.uMaxX.value = man.max;
  let wasm = true; try { await MeshoptDecoder.ready; } catch (e) { wasm = false; }
  const sfx = mobile ? '-m' : '', model = wasm ? 'model/home.json' : 'model/home-q.json';
  const list = [model, ...man.files.filter(f => (/lm_/.test(f) ? f.includes('-m.') === mobile : /env|tex\//.test(f)))];
  total = list.reduce((s, f) => s + (man.sizes[f] || 0), 0);

  const texNames = [...new Set(Object.values(MATS).flatMap(m => [m[3], m[4]]).filter(Boolean)), 'floor_r', 'outside'];
  const T = {}, LM = { arch: {}, furn: {} }, ENV = [];
  const loader = new GLTFLoader(); if (wasm) loader.setMeshoptDecoder(MeshoptDecoder);
  const jobs = [bytes(A + model).then(unpack).then(b => loader.parseAsync(b, A))];
  for (const n of texNames) jobs.push(texture(`${A}tex/${n}.webp`, !/_[nr]$/.test(n), n !== 'outside', n === 'outside').then(t => { t.anisotropy = 8; T[n] = t; }));
  for (const a of ['arch', 'furn']) for (const m of a === 'arch' ? ['day', 'eve', 'empty'] : ['day', 'eve']) jobs.push(texture(`${A}img/lm_${a}_${m}${sfx}.webp`, false, false, false).then(t => { LM[a][m] = t; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }));
  const pm = new THREE.PMREMGenerator(renderer);
  for (let i = 0; i < 3; i++) { ENV[i] = {}; for (const m of ['day', 'eve']) jobs.push(texture(`${A}img/env${i}_${m}.webp`, false).then(t => {
    // decode to linear half floats, then prefilter
    const c = document.createElement('canvas'), w = 512, h = 256; c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, f = new Uint16Array(w * h * 4);
    const lut = Array.from({ length: 256 }, (_, k) => THREE.DataUtils.toHalfFloat(Math.pow(k / 255, 2.4) * man.envMax));
    for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) { const s = (r * w + q) * 4, o = ((h - 1 - r) * w + q) * 4; f[o] = lut[d[s]]; f[o + 1] = lut[d[s + 1]]; f[o + 2] = lut[d[s + 2]]; f[o + 3] = 15360; }
    const e = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.HalfFloatType); e.mapping = THREE.EquirectangularReflectionMapping; e.minFilter = e.magFilter = THREE.LinearFilter; e.needsUpdate = true;
    ENV[i][m] = pm.fromEquirectangular(e).texture; e.dispose();
  })); }
  const [gltf] = await Promise.all(jobs);

  // -------------------------------------------------------------- materials
  const cache = {}, byName = {};
  function material(name, atlas, room, src) {
    const key = name + atlas + room; if (cache[key]) return cache[key];
    const d = MATS[name]; let m;
    if (d) {
      const o = { color: d[0], roughness: d[1], metalness: d[2] };
      if (d[3]) o.map = T[d[3]]; if (d[4]) { o.normalMap = T[d[4]]; o.normalScale = new THREE.Vector2(d[5], d[5]); }
      if (name === 'floor') o.roughnessMap = T.floor_r;
      m = d[6] ? new THREE.MeshPhysicalMaterial({ ...o, sheen: d[6], sheenRoughness: .45, sheenColor: new THREE.Color(d[0]).lerp(new THREE.Color('#fff'), .35) }) : new THREE.MeshStandardMaterial(o);
      if (name === 'glow' || name === 'bulb') m.emissive = new THREE.Color(1, .72, .44);
    } else {
      m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: name === 'leaves' ? .5 : .8, alphaTest: name === 'leaves' ? .5 : 0 });
    }
    m.side = ['wall', 'wallwhite', 'wallpetrol', 'ceil', 'floor'].includes(name) ? THREE.FrontSide : THREE.DoubleSide;
    if (name === 'wallwhite' && atlas === 'furn') m.side = THREE.DoubleSide;
    m.lightMap = LM[atlas === 'vert' ? 'arch' : atlas].day; m.lightMap.channel = 1; m.envMap = ENV[room].day; m.name = name; m.userData.room = room;
    const isWall = (atlas === 'arch' || name === 'trim') && name !== 'floor' && name !== 'ceil' && name !== 'cap';
    patch(m, isWall ? 'walls' : name, atlas, room, LM); cache[key] = m; (byName[name] ||= []).push(m); return m;
  }
  const items = {}, home = new THREE.Group(); scene.add(home); gltf.scene.updateMatrixWorld(true); const caps = [];
  const nodes = [...gltf.scene.children];
  for (const n of nodes) {
    const box = new THREE.Box3().setFromObject(n), cx = (box.min.x + box.max.x) / 2, room = cx < 6.5 ? 0 : cx < 11.5 ? 1 : 2, ud = n.userData.grp ? n.userData : (n.children[0]?.userData || {});
    const grp = (ud.grp || n.name).replace(/[._]\d+$/, ''), atlas = ud.atlas || 'furn';
    n.traverse(o => { if (o.isMesh) { const nm = o.material.name.replace(/\.\d+$/, ''); o.material = material(nm, atlas, room, o.material); if (nm === 'cap') caps.push(o); } });
    const g = items[grp] || (items[grp] = Object.assign(new THREE.Group(), { name: grp })); if (!g.parent) { home.add(g); g.userData.cx = cx; g.userData.top = box.min.y > 1.4; } g.add(n);
  }
  const fixed = ['walls', 'floor', 'ceil', 'windows'];
  const movers = Object.values(items).filter(g => !fixed.includes(g.name)).sort((a, b) => (/rug/.test(a.name) ? -3 : 0) + a.userData.cx - ((/rug/.test(b.name) ? -3 : 0) + b.userData.cx));

  // -------------------------------------------------------------- outside view, lamp halos, dust, plan drawing
  const outM = new THREE.MeshBasicMaterial({ map: T.outside, transparent: true }); const outs = new THREE.Group(); scene.add(outs);
  [[P(-3.2, 3, 2.7), Math.PI / 2, 20], [P(12, -3.2, 2.7), Math.PI, 28], [P(19.2, 3, 2.7), -Math.PI / 2, 20]].forEach(([p, r, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 8.6), outM); m.position.copy(p); m.rotation.y = r; outs.add(m); });
  const disc = document.createElement('canvas'); disc.width = disc.height = 128; { const x = disc.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const discT = new THREE.CanvasTexture(disc), haloM = new THREE.SpriteMaterial({ map: discT, color: '#ffb469', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }), halos = new THREE.Group(); scene.add(halos);
  [[4.3, 4.05, 1.9, .9], [8, 3.42, 1.95, 1], [8.75, 3.42, 1.8, 1], [9.5, 3.42, 1.95, 1], [8.9, 1.12, 1.7, .9], [12.5, 5.3, .82, .8], [15.1, 5.3, .82, .8], [2.95, 2.8, 2.25, 2.6]].forEach(([x, y, z, s]) => { const h = new THREE.Sprite(haloM); h.position.copy(P(x, y, z)); h.scale.setScalar(s); halos.add(h); });
  const ND = 140, dp = new Float32Array(ND * 3), dr = []; for (let i = 0; i < ND; i++) { const v = P(.4 + Math.random() * 5, .6 + Math.random() * 4.6, .2 + Math.random() * 2.4); dp.set([v.x, v.y, v.z], i * 3); dr.push(Math.random() * 6.28); }
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dustM = new THREE.PointsMaterial({ map: discT, size: .022, color: '#fff0d6', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }); const dust = new THREE.Points(dustG, dustM); scene.add(dust);

  const planC = document.createElement('canvas'), K = mobile ? 90 : 124, PW = 17.6, PH = 7.6; planC.width = PW * K; planC.height = PH * K; drawPlan(planC.getContext('2d'), K);
  const planT = new THREE.CanvasTexture(planC); planT.colorSpace = THREE.SRGBColorSpace; planT.anisotropy = 8;
  const planM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: planT }, w: { value: 0 }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float w,o;void main(){float a=texture2D(t,u).a;float m=1.-smoothstep(w*1.15-.12,w*1.15,u.x*.8+(1.-u.y)*.2);gl_FragColor=vec4(.96,.86,.79,a*m*o);}' });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), planM); plan.rotation.x = -Math.PI / 2; plan.position.copy(P(8, 2.8, .012)); scene.add(plan);

  // -------------------------------------------------------------- state
  const S = { eve: 0, furn: 1, fin: 1, rise: 1, plan: 0, floor: 1 };
  const goal = { velvet: new THREE.Color(MATS.velvet[0]), wall: new THREE.Color(MATS.wall[0]) };
  let lastEve = -1, lastEnv = '';
  function applyState() {
    U.uEve.value = S.eve; U.uFin.value = S.fin; U.uFurn.value = S.furn; U.uRise.value = S.rise >= .999 ? 9 : S.rise * 3.02;
    if (S.eve !== lastEve) {
      lastEve = S.eve; const e = S.eve, k = e > .5 ? 'eve' : 'day', gain = (e > .5 ? EXP_E : EXP_D) * (.35 + .65 * Math.abs(1 - 2 * e));
      for (const m of Object.values(cache)) { if (lastEnv !== k) m.envMap = ENV[m.userData.room][k]; m.envMapIntensity = gain; if (m.emissive && (m.name === 'glow' || m.name === 'bulb')) m.emissiveIntensity = .5 + e * 7; }
      lastEnv = k; outM.color.setRGB(3.1 + (.10 - 3.1) * e, 2.9 + (.17 - 2.9) * e, 2.6 + (.40 - 2.6) * e); haloM.opacity = e * .5; dustM.opacity = .5 * (1 - e);
    }
    home.visible = S.rise > .001 || S.floor > .001;
    items.walls.visible = items.windows.visible = S.rise > .004; items.windows.visible = S.rise > .985; items.ceil.visible = S.rise > .985;
    for (const c of caps) { const s = new THREE.Vector3(); c.parent.getWorldScale(s); if (c.userData.y0 === undefined) { c.userData.y0 = c.position.y; c.userData.sy = s.y * (c.isMesh && c.parent.isGroup ? 1 : 1); } c.position.y = c.userData.y0 + (Math.min(S.rise, 1) - 1) * 3 / c.userData.sy; c.visible = S.rise > .004; }
    items.floor.visible = S.floor > .5; plan.visible = S.plan > .001; planM.uniforms.w.value = S.plan; planM.uniforms.o.value = 1 - clamp(S.floor * 2);
    const N = movers.length;
    movers.forEach((g, i) => { const t = clamp(S.furn * (1 + .28 * N / N * 3.4) - i / N * .95, 0, 1), k = 1 - Math.pow(1 - t, 3), over = Math.sin(Math.min(1, t) * Math.PI) * .0; g.visible = t > .001; const s = .6 + .4 * k; g.scale.set(1, 1, 1); g.position.y = (1 - k) * (g.userData.top ? 2.2 : 3.4) + over; g.scale.y = s; });
    const inside = camera.position.z < .02 && camera.position.y < 3; outs.visible = inside; U.uOut.value = inside ? 0 : 1; if (items.shelf && !inside) items.shelf.visible = false; halos.visible = S.eve > .01 && S.furn > .98; dust.visible = inside && S.furn > .98 && S.eve < .9;
  }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; }
  resize(); addEventListener('resize', resize);
  // adaptive resolution: drop pixel ratio if frames are slow
  let acc = 0, cnt = 0;
  function render(dt, t) {
    applyState(); for (const k of ['velvet', 'wall']) for (const m of byName[k] || []) { m.color.lerp(goal[k], Math.min(1, dt * 5)); if (m.sheenColor) m.sheenColor.copy(m.color).lerp(new THREE.Color('#fff'), .3); }
    if (dust.visible) { const p = dustG.attributes.position; for (let i = 0; i < ND; i++) { p.array[i * 3 + 1] += Math.sin(t * .3 + dr[i]) * .0006; p.array[i * 3] += Math.cos(t * .2 + dr[i]) * .0008; } p.needsUpdate = true; }
    renderer.render(scene, camera);
    if (dt < .2) { acc += dt; if (++cnt === 50) { if (acc / cnt > .034 && dpr > .8) { dpr = Math.max(.8, dpr * .82); renderer.setPixelRatio(dpr); resize(); } acc = cnt = 0; } }
  }
  applyState(); camera.position.copy(P(5.75, .35, 1.45)); camera.lookAt(P(2.4, 4.2, 1.05)); renderer.compile(scene, camera);
  return { S, camera, render, setSofa: c => goal.velvet.set(c), setWall: c => goal.wall.set(c), renderer };
}

// the hand-drawn floor plan, in white line on petrol
function drawPlan(x, K) {
  const X = v => (v + .8) * K, Y = v => (6.6 - v) * K; x.strokeStyle = x.fillStyle = '#fff'; x.lineJoin = 'round';
  const line = (w, ...p) => { x.lineWidth = w * 1.5 * K / 100; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.stroke(); };
  const rect = (a, b, c, d, w = 1.6, r = .04) => { x.lineWidth = w * 1.5 * K / 100; x.beginPath(); x.roundRect(X(a), Y(d), (c - a) * K, (d - b) * K, r * K); x.stroke(); };
  const circ = (a, b, r, w = 1.6) => { x.lineWidth = w * 1.5 * K / 100; x.beginPath(); x.arc(X(a), Y(b), r * K, 0, 7); x.stroke(); };
  const wall = (a, b, c, d) => x.fillRect(X(a), Y(d), (c - a) * K, (d - b) * K);
  const o = .15;
  wall(-o, 5.6, 16 + o, 5.6 + o); wall(-o, -o, 7.2, 0); wall(10.6, -o, 12.5, 0); wall(15.1, -o, 16 + o, 0);
  for (const [a, b] of [[0, .75], [2.25, 3.05], [4.55, 5.6]]) wall(-o, a, 0, b); for (const [a, b] of [[0, 1], [3, 5.6]]) wall(16, a, 16 + o, b);
  for (const [a, b] of [[0, 1.15], [3.85, 5.6]]) wall(6.4, a, 6.55, b); for (const [a, b] of [[0, 1.9], [3, 5.6]]) wall(11.4, a, 11.55, b);
  for (const [a, b] of [[.75, 2.25], [3.05, 4.55]]) { line(1.4, [-o, a], [-o, b]); line(1.4, [0, a], [0, b]); line(1.4, [-.07, a], [-.07, b]); }
  for (const [a, b] of [[7.2, 10.6], [12.5, 15.1]]) { line(1.4, [a, -o], [b, -o]); line(1.4, [a, 0], [b, 0]); line(1.4, [a, -.07], [b, -.07]); }
  line(1.4, [16, 1], [16, 3]); line(1.4, [16 + o, 1], [16 + o, 3]);
  x.lineWidth = 1.2 * K / 100; x.beginPath(); x.arc(X(11.55), Y(1.9), 1.1 * K, -Math.PI / 2, 0); x.stroke(); line(1.6, [11.55, 1.9], [12.65, 1.9]);
  x.setLineDash([6, 6]); line(1.2, [6.4, 1.15], [6.4, 3.85]); line(1.2, [6.55, 1.15], [6.55, 3.85]); x.setLineDash([]);
  // furniture
  rect(1.0, 1.25, 5.1, 4.25, 1, .35); circ(3.05, 2.85, .52); circ(3.62, 2.42, .33); circ(4.75, 2.35, .35); circ(5.05, 5.05, .19); circ(.62, 5, .32); circ(.62, 5, .2, 1);
  x.lineWidth = 1.8 * K / 100; x.beginPath(); x.moveTo(X(1.65), Y(4.25)); x.quadraticCurveTo(X(1.7), Y(5.1), X(3), Y(5.1)); x.quadraticCurveTo(X(4.55), Y(5.2), X(4.45), Y(4)); x.quadraticCurveTo(X(3.7), Y(3.9), X(3.1), Y(4.3)); x.quadraticCurveTo(X(2.3), Y(4.4), X(2), Y(3.95)); x.quadraticCurveTo(X(1.6), Y(3.8), X(1.65), Y(4.25)); x.stroke();
  rect(.95, 1.9, 1.55, 2.8, 1.6, .1); rect(1.3, .65, 2.2, 1.25, 1.6, .1); rect(5.93, 4.02, 6.35, 5.48); rect(3.4, .01, 5.3, .33); line(1, [4.35, .01], [4.35, .33]);
  rect(6.6, 4.97, 10.1, 5.58); rect(10.12, 4.95, 11.38, 5.58); line(1, [10.75, 4.95], [10.75, 5.58]); rect(7.5, 2.92, 10, 3.92); for (const a of [8, 8.75, 9.5]) circ(a, 2.66, .22); rect(7.97, 5.05, 8.73, 5.5, 1.2);
  for (const [a, b] of [[8.17, 5.17], [8.52, 5.17], [8.17, 5.38], [8.52, 5.38]]) circ(a, b, .07, 1); circ(8.9, 1.12, .66); for (const a of [.6, 2.4, 3.75, 5.4]) circ(8.9 + .82 * Math.cos(a), 1.12 + .72 * Math.sin(a), .24); circ(7, .55, .26);
  rect(12.15, 2.1, 15.45, 4.4, 1, .35); rect(12.83, 3.37, 14.78, 5.5, 1.8, .06); rect(13.03, 4.95, 13.73, 5.4, 1.2, .1); rect(13.88, 4.95, 14.58, 5.4, 1.2, .1); line(1.2, [12.83, 4.7], [14.78, 4.7]); rect(12.25, 5.13, 12.75, 5.53); rect(14.85, 5.13, 15.35, 5.53); circ(13.38, 2.72, .3); circ(14.22, 2.72, .3); rect(11.57, 3.5, 12, 4.8); rect(14.6, .75, 15.45, 1.4, 1.6, .1);
  // dimensions
  x.font = `500 ${.27 * K}px "Hanken Grotesk",sans-serif`; x.textAlign = 'center';
  const dim = (a, b, t) => { line(1, [a, 6.1], [b, 6.1]); line(1, [a, 6.0], [a, 6.2]); line(1, [b, 6.0], [b, 6.2]); x.fillText(t, X((a + b) / 2), Y(6.2)); };
  dim(0, 6.4, '6.40 m'); dim(6.55, 11.4, '4.85 m'); dim(11.55, 16, '4.45 m');
  x.font = `400 ${.36 * K}px "Hedvig Letters Serif",serif`; x.fillText('Living', X(4.35), Y(.62)); x.fillText('Kitchen and dining', X(8.9), Y(4.3)); x.fillText('Bedroom', X(13.2), Y(1.1));
}

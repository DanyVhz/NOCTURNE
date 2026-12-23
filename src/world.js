import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import glb from './assets/n1.glb?url';
import { mat, filmMat, shared } from './materials.js';
import { FINISH } from './finish.js';
export const CUP = new THREE.Vector3(0.715, -0.36, 0);
/** Desplazamiento de cada pieza sobre el eje de la copa al separarla */
export const SLOT = {
  lens: 1.1,
  plate: 0.84,
  bezel: 0.84,
  shell: 0.56,
  crown: 0.56,
  orbit: 0.56,
  magA: 0.3,
  film: 0.1,
  clamp: 0.1,
  magB: -0.1,
  baffle: -0.28,
  pad: -0.52,
};
export async function createWorld(renderer) {
  const scene = new THREE.Scene();
  const env = new THREE.Scene();
  env.background = new THREE.Color('#8e8b94');
  const strip = (k, s, p, c = '#ffffff', r = 0) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(...s),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    m.rotateZ(r);
    env.add(m);
  };
  strip(7, [5, 7], [-7, 6, 5], '#fff8f1');
  strip(6, [1.1, 8], [7, 3, 4.5], '#f3eefb', -0.1);
  strip(3.2, [8, 3], [0, 9, -2]);
  strip(0.05, [9, 5], [0, -8, 1]);
  strip(0.08, [3, 9], [-1.5, 0, 10]);
  strip(4, [0.5, 7], [2.6, 1, 9.5]);
  strip(0.12, [4, 8], [9, -1, -4]);
  const mkEnv = () => {
    const g = new THREE.PMREMGenerator(renderer);
    scene.environment = g.fromScene(env, 0.018).texture;
    g.dispose();
  };
  mkEnv();
  const key = new THREE.DirectionalLight('#fff6ee', 1.7);
  key.position.set(-3.2, 4, 3.4);
  const fill = new THREE.DirectionalLight('#e9e3f4', 0.7);
  fill.position.set(4, 1.4, 1.5);
  scene.add(key, fill);
  const names = [
    'shell',
    'plate',
    'bezel',
    'lens',
    'pad',
    'baffle',
    'magA',
    'magB',
    'clamp',
    'orbit',
    'crown',
    'rails',
    'blocks',
    'strap',
    'mark',
  ];
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(glb);
  const geo = {};
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    let n = o;
    while (n && !names.includes(n.name)) n = n.parent;
    const conv = (a) => {
      if (!a || !(a.isInterleavedBufferAttribute || a.normalized)) return a;
      const f = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) {
        for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k);
      }
      return new THREE.BufferAttribute(f, a.itemSize);
    };
    g.setAttribute('position', conv(g.attributes.position));
    g.setAttribute('normal', conv(g.attributes.normal));
    g.setAttribute('aAo', conv(g.attributes.color));
    g.deleteAttribute('color');
    g.applyMatrix4(o.matrixWorld);
    geo[n?.name || o.name] = g;
  });
  const kind = {
    shell: mat({ roughness: 0.27 }),
    plate: mat({ metalness: 1, roughness: 0.36 }, { plate: 1 }),
    metal: mat({ metalness: 1, roughness: 0.14 }, { m: 1 }),
    rough: mat({ metalness: 1, roughness: 0.3 }, { m: 1 }),
    lens: mat({ color: '#0b0a0d', roughness: 0.04, transparent: true }, { lens: 1 }),
    pad: mat({ roughness: 0.9 }, { knit: 'pad', pad: 1 }),
    strap: mat({ roughness: 0.9 }, { knit: 'strap' }),
    baffle: mat({ roughness: 0.9, side: THREE.DoubleSide }, { holes: 1 }),
    mag: mat({ metalness: 1, roughness: 0.32 }, { m: 1, aoOpen: 0.45 }),
    orbit: mat({ metalness: 1, roughness: 0.14 }, { m: 1, aoClosed: 0.4, aoOpen: 0.5 }),
  };
  const of = {
    shell: 'shell',
    plate: 'plate',
    bezel: 'metal',
    lens: 'lens',
    pad: 'pad',
    baffle: 'baffle',
    magA: 'mag',
    magB: 'mag',
    clamp: 'metal',
    orbit: 'orbit',
    crown: 'rough',
  };
  const other = { rails: 'metal', blocks: 'rough', strap: 'strap', mark: 'metal' };
  const prod = new THREE.Group();
  const right = new THREE.Group();
  const left = new THREE.Group();
  const band = new THREE.Group();
  const parts = {};
  const own = {};
  const lmat = {};
  const bmat = {};
  scene.add(prod);
  prod.add(right, left, band);
  right.position.copy(CUP);
  left.position.set(-CUP.x, CUP.y, 0);
  left.rotation.y = Math.PI;
  for (const k in of) {
    own[k] = kind[of[k]]();
    lmat[of[k]] ||= kind[of[k]]();
    const r = new THREE.Mesh(geo[k], own[k]);
    const l = new THREE.Mesh(geo[k], lmat[of[k]]);
    parts[k] = r;
    right.add(r);
    left.add(l);
    if (k === 'lens') r.renderOrder = l.renderOrder = 3;
  }
  const lk = left.children.find((m) => m.geometry === geo.plate);
  lk.userData.plate = 1;
  for (const k in other) {
    bmat[k] = kind[other[k]]();
    band.add(new THREE.Mesh(geo[k], bmat[k]));
  }
  const fg = new THREE.RingGeometry(0.0001, 0.336, 72, 26);
  fg.rotateY(Math.PI / 2);
  const film = new THREE.Mesh(fg, filmMat());
  film.position.x = 0.06;
  const fl = film.clone();
  parts.film = new THREE.Group();
  parts.film.add(film);
  right.add(parts.film);
  left.add(fl);
  own.film = film.material;
  /* sombra de contacto: dos manchas suaves bajo las copas */
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uA: { value: new THREE.Vector2() },
        uB: { value: new THREE.Vector2() },
        uC: { value: 0 },
        uS: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 v;
        void main(){
          v=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 v;
        uniform vec2 uA,uB;
        uniform float uC,uS;
        float b(vec2 c,vec2 o,vec2 s){
          vec2 d=v-c-o;
          float a=cos(uC),n=sin(uC);
          d=vec2(a*d.x-n*d.y,n*d.x+a*d.y)/s;
          return exp(-dot(d,d));
        }
        void main(){
          float s=.62*(b(uA,vec2(0.),vec2(.13,.30))+b(uB,vec2(0.),vec2(.13,.30)))+.20*(b(uA,vec2(.16,.12),vec2(.34,.55))+b(uB,vec2(.16,.12),vec2(.34,.55)));
          gl_FragColor=vec4(.08,.065,.10,min(s,.7)*uS);
        }`,
    }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = -0.868;
  scene.add(sh);
  /* fondo de estudio: el mismo color, con la caída de luz de las fotos. El grano evita las bandas. */
  const bgU = {
    uC: { value: new THREE.Color() },
    uP: { value: new THREE.Vector2(0.64, 0.6) },
    uR: { value: 1 },
  };
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: bgU,
      vertexShader: /* glsl */ `
        varying vec2 v;
        void main(){
          v=uv;
          gl_Position=vec4(position.xy,1.,1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 v;
        uniform vec3 uC;
        uniform vec2 uP;
        uniform float uR;
        float h(vec2 p){
          return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);
        }
        void main(){
          vec2 d=(v-uP)*vec2(uR,1.);
          float r=length(d);
          float k=mix(1.10,.70,smoothstep(.0,1.25,r))*mix(.90,1.,smoothstep(.0,.42,v.y));
          gl_FragColor=vec4(uC*k,1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)*.016;
        }`,
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -10;
  scene.add(back);
  const C = (c) => new THREE.Color(c);
  const paint = (f, t = 1) => {
    const L = (m, c) => m && m.color.lerp(C(c), t);
    const all = (k, c) => {
      for (const q in of) if (of[q] === k) L(own[q], c);
      L(lmat[k], c);
      for (const q in other) if (other[q] === k) L(bmat[q], c);
    };
    all('shell', f.shell);
    all('plate', f.plate);
    all('metal', f.metal);
    all('orbit', f.metal);
    all('rough', f.metal);
    all('pad', f.soft);
    all('strap', f.soft);
    all('baffle', f.soft);
    all('mag', f.mag);
  };
  /* grabado */
  const ic = document.createElement('canvas');
  ic.width = 512;
  ic.height = 192;
  const it = new THREE.CanvasTexture(ic);
  it.anisotropy = 8;
  shared.uIni.value = it;
  const engrave = (s) => {
    const x = ic.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, 512, 192);
    x.fillStyle = '#fff';
    x.font = '500 128px Host';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.letterSpacing = '14px';
    x.fillText(s, 263, 104);
    it.needsUpdate = true;
  };
  paint(FINISH.grafito);
  return {
    scene,
    prod,
    right,
    left,
    band,
    parts,
    own,
    film,
    sh,
    paint,
    engrave,
    mkEnv,
    shared,
    bgU,
  };
}

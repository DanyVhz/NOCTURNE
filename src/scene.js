/* La escena 3D. Va en un archivo aparte para que la portada no espere a Three.js. */
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createWorld, CUP, SLOT } from './world.js';
import { FINISH } from './finish.js';
import { LOGO } from './logo.js';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export async function boot({ canvas, st, fin, calm, lenis, go, say, ui, snd, setFin }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  const weak =
    /Intel|UHD|HD Graphics|Mali-[GT][3-6]|Adreno \(TM\) [3-5]|SwiftShader|llvmpipe/i.test(gpu);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.18;
  const steps = [2, 1.5, 1.25, 1, 0.85, 0.7].filter((d) => d <= Math.max(1, devicePixelRatio));
  let q = weak ? steps.findIndex((d) => d <= 1) : Math.min(1, steps.length - 1);
  let W;
  let H;
  let dirty = 3;
  let lw = 0;
  await document.fonts.load('500 40px Host');
  const w = await createWorld(renderer);
  const { prod, right, left, band, parts, own, shared, sh } = w;
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  const PLUM = new THREE.Color('#c6c2cd');
  const bg = new THREE.Color(FINISH[st.fin].bg);
  const size = () => {
    W = innerWidth;
    H = canvas.clientHeight || innerHeight;
    lw = W;
    renderer.setPixelRatio(steps[q]);
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    dirty = 3;
    ui.remeasure?.();
  };
  size();
  addEventListener('resize', () => {
    if (matchMedia('(pointer:coarse)').matches && innerWidth === lw) return;
    size();
  });
  const sp = (x = 0) => ({ x, v: 0 });
  const spring = (s, to, k, c, h) => {
    s.v += ((to - s.x) * k - s.v * c) * h;
    s.x += s.v * h;
  };
  /* por dentro */
  const KS = [
    ['film', 'Lámina', ['film', 'clamp']],
    ['mag', 'Imanes', ['magA', 'magB']],
    ['shell', 'Carcasa', ['shell', 'crown', 'orbit', 'plate', 'bezel']],
    ['pad', 'Almohadilla', ['pad', 'baffle']],
  ];
  const AT = [0.1, 0.33, 0.55, 0.76, 0.97];
  const arts = $$('.steps article');
  const sec = $('#sonido');
  const idx = KS.map(([, n], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = n;
    $('.idx').append(b);
    b.onclick = () => {
      const r = sec.getBoundingClientRect();
      const y = scrollY + r.top + (r.height - innerHeight) * (AT[i] + 0.1);
      lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo(0, y);
    };
    return b;
  });
  let p = 0;
  let pp = 0;
  let step = -1;
  let mode = 0;
  const foc = KS.map(() => sp());
  const any = sp();
  /* configurador */
  const user = { yaw: 0, v: 0, pitch: 0, down: false, x: 0, y: 0, t: 0 };
  const vs = [sp(1), sp(), sp()];
  const ink = { k: st.ini ? 1 : 0 };
  const pf = { t: 1 };
  const turn = sp(calm || st.link ? 0 : -1.15);
  let met = calm || st.link;
  w.paint(FINISH[st.fin]);
  w.engrave(st.ini);
  shared.uIniK.value = ink.k;
  fin.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.panel')) return;
    Object.assign(user, { down: true, x: e.clientX, y: e.clientY, t: performance.now(), v: 0 });
    fin.setPointerCapture(e.pointerId);
  });
  fin.addEventListener('pointermove', (e) => {
    if (!user.down) return;
    const n = performance.now();
    const dx = ((e.clientX - user.x) / W) * 5;
    const dt = Math.max(0.008, (n - user.t) / 1000);
    user.yaw += dx;
    user.v = lerp(user.v, dx / dt, 0.4);
    user.pitch = clamp(user.pitch + ((e.clientY - user.y) / H) * 1.2, -0.25, 0.45);
    user.x = e.clientX;
    user.y = e.clientY;
    user.t = n;
    dirty = 2;
  });
  ['pointerup', 'pointercancel'].forEach((n) =>
    fin.addEventListener(n, () => {
      if (performance.now() - user.t > 90) user.v = 0;
      user.down = false;
    }),
  );
  ui.hook = (k) => {
    dirty = 3;
    if (k === 'fin') {
      if (!calm && met) turn.v += 1.5;
      const f = FINISH[st.fin];
      const c = new THREE.Color(f.bg);
      gsap.to(bg, { r: c.r, g: c.g, b: c.b, duration: calm ? 0 : 0.9 });
      gsap.killTweensOf(pf);
      pf.t = 0;
      gsap.to(pf, {
        t: 1,
        duration: calm ? 0.01 : 0.8,
        onUpdate: () => {
          w.paint(f, 0.14);
          dirty = 2;
        },
        onComplete: () => {
          w.paint(f, 1);
          dirty = 2;
        },
      });
    }
    if (k === 'ini') {
      if (st.ini) w.engrave(st.ini);
      gsap.to(ink, {
        k: st.ini ? 1 : 0,
        duration: calm ? 0 : 0.5,
        onUpdate: () => {
          dirty = 2;
        },
      });
      if (st.v !== 2 && st.ini) $$('.views button')[2].click();
    }
    if (k === 'view') {
      $('.hint').style.opacity = st.v === 2 ? 0 : 1;
      user.yaw = user.v = user.pitch = 0;
    }
  };
  $('#shot').onclick = () => {
    renderer.setPixelRatio(1);
    renderer.setSize(2000, 1500, false);
    mode = 2;
    const v = [cam.aspect];
    cam.aspect = 4 / 3;
    pose(0, 0, true);
    renderer.render(w.scene, cam);
    const c = document.createElement('canvas');
    c.width = 2000;
    c.height = 1500;
    const x = c.getContext('2d');
    x.drawImage(canvas, 0, 0);
    cam.aspect = v[0];
    size();
    const i = new Image();
    i.onload = () => {
      const vb = i.width / i.height;
      x.drawImage(i, 80, 80, 44 * vb, 44);
      x.fillStyle = '#1A181D';
      x.font = '500 34px Host';
      x.fillText(`N1 ${FINISH[st.fin].name}`, 80, 1425);
      c.toBlob((b) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = `NOCTURNE N1 ${st.fin}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
        say('Imagen guardada en descargas.');
      });
    };
    const [, vw] = /viewBox="-2 -3 (\d+)/.exec(LOGO);
    i.src =
      'data:image/svg+xml,' +
      encodeURIComponent(
        LOGO.replace(
          '<svg',
          `<svg xmlns="http://www.w3.org/2000/svg" fill="#1A181D" width="${vw * 2}" height="212"`,
        ),
      );
  };
  const _a = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  function pose(dt, now, still) {
    const tall = cam.aspect < 0.8;
    if (mode === 1) {
      /* despiece */
      const e = calm ? (p > 0.02 ? 1 : 0) : ss(0.0, 0.12, pp) * (1 - ss(0.93, 1, pp));
      const f = clamp(any.x);
      shared.uExp.value = e;
      left.visible = band.visible = false;
      sh.visible = false;
      shared.uAmp.value = clamp(foc[0].x) * (calm ? 0 : 1);
      shared.uTime.value = now;
      shared.uIniK.value = 0;
      prod.rotation.set(0, 0, 0);
      right.position.set(0, 0, 0);
      right.rotation.set(
        0,
        tall ? -0.62 : lerp(-0.8, -0.52, e) + (pp - 0.5) * -0.22,
        tall ? lerp(0, 1.12, e) : 0,
        'YXZ',
      );
      for (const k in parts) {
        const i = KS.findIndex((s) => s[2].includes(k));
        parts[k].position.x =
          SLOT[k] * e * 0.92 + (i === 1 ? (k === 'magA' ? 0.05 : -0.05) * foc[1].x : 0);
        const m = own[k];
        if (m) m.userData.dim.value = 1 - 0.56 * f * (1 - clamp(i < 0 ? 0 : foc[i].x));
        if (m?.userData.k) {
          m.userData.k.value =
            k === 'pad' && !calm ? foc[3].x * (0.5 - 0.5 * Math.cos(now * 2)) : 0;
        }
      }
      tgt.set(0.27 * e, 0, 0).applyEuler(right.rotation);
      let fx = 0;
      KS.forEach((s, i) => {
        fx += clamp(foc[i].x) * ([0.1, 0.1, 0.62, -0.1][i] - 0.27);
      });
      _a.set(fx * 0.55 * e, 0, 0).applyEuler(right.rotation);
      tgt.add(_a);
      const d = tall
        ? lerp(5.9, 8.1, e) * clamp(cam.aspect / 0.48, 1, 1.18) - f * 0.5
        : lerp(3.2, 4.7, e) * Math.max(1, 1.55 / cam.aspect) - f * 0.4;
      cam.fov = 26;
      cam.position.set(tgt.x, tgt.y + (tall ? 0.1 : 0.45), tgt.z + d);
      cam.up.set(0, 1, 0);
      cam.lookAt(tgt);
      if (tall) cam.setViewOffset(W, H, 0.02 * W * e, (cam.aspect > 0.5 ? 0.1 : 0.075) * H, W, H);
      else cam.setViewOffset(W, H, -0.13 * W, lerp(0.02, 0.075, e) * H, W, H);
      w.bgU.uC.value.copy(PLUM);
      w.bgU.uP.value.set(tall ? 0.5 : 0.63, 0.56);
      w.bgU.uR.value = cam.aspect;
      w.scene.environmentIntensity = 0.95;
    } else {
      const a = vs[1].x;
      const b = still ? 0 : vs[2].x;
      shared.uExp.value = 0;
      shared.uAmp.value = 0;
      left.visible = band.visible = sh.visible = true;
      right.position.copy(CUP);
      right.rotation.set(0, 0, 0);
      for (const k in parts) {
        parts[k].position.x = 0;
        if (own[k]) own[k].userData.dim.value = 1;
        if (own[k]?.userData.k) own[k].userData.k.value = 0;
      }
      shared.uIniK.value = ink.k;
      const ry =
        -0.66 + a * (-1.5708 + 0.66) + b * (-1.36 + 0.66) + user.yaw + (still ? 0 : turn.x);
      prod.rotation.set(0, ry, 0);
      _a.copy(CUP).applyEuler(prod.rotation);
      sh.material.uniforms.uA.value.set(_a.x, -_a.z);
      sh.material.uniforms.uB.value.set(-_a.x, _a.z);
      sh.material.uniforms.uC.value = ry;
      tgt.set(0, 0.03, 0);
      _a.set(0.15, -0.255, -0.17);
      right.updateWorldMatrix(true, false);
      right.localToWorld(_a);
      tgt.lerp(_a, clamp(b));
      const el = 0.1 + user.pitch * (1 - b);
      const d = lerp(
        tall ? 9.5 * clamp(0.47 / cam.aspect, 0.92, 1.35) : 5.5 * Math.max(1, 1.5 / cam.aspect),
        tall ? 2.1 : 2.15 * Math.max(1, 1.6 / cam.aspect),
        clamp(b),
      );
      cam.fov = 26;
      cam.position.set(tgt.x, tgt.y + Math.sin(el) * d, tgt.z + Math.cos(el) * d);
      cam.up.set(0, 1, 0);
      cam.lookAt(tgt);
      if (still) cam.clearViewOffset();
      else if (tall) {
        const r = fin.getBoundingClientRect();
        const hh = 0.6 * innerHeight;
        cam.setViewOffset(W, H, 0, H / 2 - (r.top + hh / 2 + 14), W, H);
      } else cam.setViewOffset(W, H, -lerp(0.17, 0.235, clamp(b)) * W, 0, W, H);
      w.bgU.uC.value.copy(bg);
      w.bgU.uP.value.set(still || tall ? 0.5 : 0.66, 0.62);
      w.bgU.uR.value = cam.aspect;
      w.scene.environmentIntensity = 1;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  /* guía: une el nombre de la pieza con la pieza */
  const wire = $('.wire');
  const path = wire.querySelector('path');
  const dot = wire.querySelector('circle');
  const WK = ['film', 'magB', 'plate', 'pad'];
  const low = {};
  for (const k of WK) {
    const g = k === 'film' ? null : parts[k].geometry;
    g?.computeBoundingBox();
    low[k] = g ? g.boundingBox.min.y : -0.336;
    low[k + 'x'] = g ? (g.boundingBox.min.x + g.boundingBox.max.x) / 2 : 0.06;
  }
  let hx = [];
  let hy = [];
  const measure = () => {
    hx = [];
    hy = [];
    arts.forEach((a) => {
      const r = document.createRange();
      r.selectNodeContents(a.querySelector('h3'));
      const q = r.getBoundingClientRect();
      const z = sec.querySelector('.pin').getBoundingClientRect();
      hx.push(q.right - z.left + 22);
      hy.push(a.offsetTop + a.querySelector('h3').offsetHeight / 2);
    });
  };
  ui.remeasure = () => {
    hx = [];
  };
  const guide = () => {
    const on = mode === 1 && step >= 0 && cam.aspect >= 0.8 && W > 900;
    wire.classList.toggle('on', on);
    if (!on) return;
    if (!hx.length) measure();
    const k = WK[step];
    _a.set(low[k + 'x'], low[k], 0);
    parts[k].localToWorld(_a);
    _a.project(cam);
    const x = (_a.x * 0.5 + 0.5) * W;
    const y = (-_a.y * 0.5 + 0.5) * H;
    const x0 = hx[step];
    const y0 = Math.max(hy[step], y + 14);
    path.setAttribute('d', `M${x0} ${hy[step]}H${x.toFixed(1)}V${Math.min(y0, y + 8).toFixed(1)}`);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y + 8);
  };
  let last = 0;
  let sum = 0;
  let cnt = 0;
  let warm = 0;
  let manual = false;
  let frames = 0;
  let lost = false;
  const update = (dt, now) => {
    const r1 = sec.getBoundingClientRect();
    const r2 = fin.getBoundingClientRect();
    const m =
      r1.bottom > 0 && r1.top < innerHeight ? 1 : r2.bottom > 0 && r2.top < innerHeight ? 2 : 0;
    if (m !== mode) {
      mode = m;
      canvas.style.visibility = m ? 'visible' : 'hidden';
      dirty = 3;
      warm = sum = cnt = 0;
    }
    if (!m) return;
    if (m === 1) {
      p = clamp(-r1.top / (r1.height - innerHeight));
      const o = pp;
      pp += (p - pp) * (1 - Math.exp(-dt * 9));
      if (Math.abs(pp - o) > 1e-5) dirty = 2;
      let s = -1;
      for (let i = 0; i < 4; i++) if (p >= AT[i] && p < AT[i + 1]) s = i;
      if (s !== step) {
        step = s;
        arts.forEach((a, i) => {
          a.classList.toggle('on', i === s);
        });
        idx.forEach((b, i) => b.classList.toggle('on', i === s));
        dirty = 3;
      }
      idx.forEach((b, i) => b.style.setProperty('--p', clamp((p - AT[i]) / (AT[i + 1] - AT[i]))));
      $('.open-hint').classList.toggle('off', p > 0.03);
    } else if (st.v === 0 || Math.abs(r2.top) < 2000) {
      const t = r2.top;
      if (t < innerHeight * 0.45) met = true;
      if (t !== update.t) {
        update.t = t;
        dirty = 2;
      }
    }
    const n = Math.max(1, Math.ceil(dt / 0.01));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      foc.forEach((f, k) => spring(f, step === k && m === 1 ? 1 : 0, 42, 13, h));
      spring(any, step >= 0 && m === 1 ? 1 : 0, 42, 13, h);
      vs.forEach((v, k) => spring(v, st.v === k ? 1 : 0, 34, 11.7, h));
      if (met) spring(turn, 0, 11, 5.6, h);
      if (!user.down) {
        user.yaw += user.v * h;
        user.v *= Math.exp(-h * 3);
      }
    }
    if (!calm && m === 1 && (step === 0 || step === 3)) dirty = Math.max(dirty, 1);
    if (Math.abs(user.v) > 0.004 || [...foc, any, ...vs, turn].some((s) => Math.abs(s.v) > 0.003)) {
      dirty = Math.max(dirty, 1);
    }
    if (dirty > 0) {
      pose(dt, now);
      if (m === 1) guide();
    }
  };
  const render = () => {
    renderer.render(w.scene, cam);
    frames++;
  };
  const tick = (t) => {
    if (manual || lost) return;
    const raw = t - last;
    last = t;
    if (raw <= 0) return;
    update(Math.min(raw, 0.05), t);
    if (mode && dirty > 0) {
      render();
      dirty--;
      if (warm++ > 30 && raw < 0.25) {
        sum += raw;
        if (++cnt === 30) {
          const ms = (sum / cnt) * 1000;
          sum = cnt = 0;
          if (ms > 23 && q < steps.length - 1) {
            q++;
            size();
            pose(0, t);
            render();
            warm = 0;
          }
        }
      }
    }
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    w.mkEnv();
    w.engrave(st.ini);
    size();
  });
  renderer.compile(w.scene, cam);
  gsap.ticker.add(tick);
  ScrollTrigger.refresh();
  if (st.link) {
    setTimeout(() => {
      go(fin);
      if (st.ini) $$('.views button')[2].click();
    }, 200);
  }
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    let clk = 0;
    window.__n = {
      w,
      st,
      user,
      snd,
      cam,
      FINISH,
      setFin,
      hold: (v) => {
        manual = v;
      },
      step: (k = 1) => {
        for (let i = 0; i < k; i++) {
          clk += 1 / 60;
          update(1 / 60, clk);
        }
        dirty = 1;
        pose(0, clk);
        render();
      },
      info: () => ({
        mode,
        p,
        step,
        q: steps[q],
        gpu,
        frames,
        tris: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
      }),
    };
  }
}

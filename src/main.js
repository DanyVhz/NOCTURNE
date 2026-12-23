import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { FINISH } from './finish.js';
import { Wave } from './wave.js';
import { Night } from './audio.js';
import { LOGO } from './logo.js';
import stillGrafito from './assets/still-grafito.webp';
import stillPlata from './assets/still-plata.webp';
import stillMalva from './assets/still-malva.webp';
import stillArena from './assets/still-arena.webp';

/** Imagen de cada acabado para navegadores sin 3D. Solo se descarga si hace falta. */
const STILL = { grafito: stillGrafito, plata: stillPlata, malva: stillMalva, arena: stillArena };
gsap.registerPlugin(ScrollTrigger, SplitText);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement;
const canvas = $('#gl');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
$$('.logo').forEach((l) => {
  l.innerHTML = LOGO;
});
root.classList.add('js');

/* ---------- página ---------- */
const lenis = calm ? null : new Lenis({ lerp: 0.11, autoRaf: false });
lenis?.on('scroll', ScrollTrigger.update);
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((t) => lenis?.raf(t * 1000));
const go = (el) => {
  lenis?.start();
  root.classList.remove('open');
  $('#menu').textContent = 'Menú';
  $('#menu').setAttribute('aria-expanded', 'false');
  const y =
    el.id === 'inicio'
      ? 0
      : el.getBoundingClientRect().top + scrollY - (el.matches('.s3d,.listen') ? 0 : 60);
  lenis
    ? lenis.scrollTo(y, {
        duration: clamp(Math.abs(y - scrollY) / 3200, 0.8, 2.2),
        easing: (x) => 1 - (1 - x) ** 4,
      })
    : scrollTo(0, y);
};
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const t = $(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    go(t);
    history.replaceState(null, '', a.getAttribute('href'));
    if (a.classList.contains('skip')) {
      t.tabIndex = -1;
      t.focus({ preventScroll: true });
    }
  }),
);
$('#menu').onclick = () => {
  const o = root.classList.toggle('open');
  $('#menu').textContent = o ? 'Cerrar' : 'Menú';
  $('#menu').setAttribute('aria-expanded', o);
  o ? lenis?.stop() : lenis?.start();
};
$('#nav').addEventListener('click', () => lenis?.start());
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && root.classList.contains('open')) $('#menu').click();
});
/* la cabecera se aparta al bajar y toma el color de lo que tiene debajo */
const top_ = $('.top');
let ly = 0;
const head = () => {
  const y = scrollY;
  const d = y - ly;
  if (Math.abs(d) > 4) {
    top_.classList.toggle(
      'hide',
      d > 0 && y > innerHeight * 0.6 && !top_.contains(document.activeElement),
    );
    ly = y;
  }
  const under = document
    .elementsFromPoint(innerWidth / 2, 74)
    .find((e) => e.closest('main>*,footer'))
    ?.closest('main>*,footer');
  const dark =
    under &&
    (under.matches('footer') || (under.matches('.listen') && under.classList.contains('on')));
  top_.classList.toggle('dark', !!dark);
  top_.classList.toggle(
    'solid',
    y > innerHeight * 0.5 && !(under && under.matches('.s3d,.listen')),
  );
};
addEventListener('scroll', head, { passive: true });
top_.addEventListener('focusin', () => top_.classList.remove('hide'));
/* El gesto de la marca: el titular entra «alto» (letra gruesa) y baja de volumen hasta quedarse fino. */
const wght = (el, v) => {
  el.style.fontVariationSettings = `"wght" ${v.toFixed(1)}`;
};
if (!calm) {
  document.fonts.ready.then(() => {
    const h1 = $('.hero h1');
    const s = SplitText.create(h1, { type: 'lines', mask: 'lines', linesClass: 'ln' });
    const v = s.lines.map(() => ({ w: 760 }));
    s.lines.forEach((l, i) => {
      l.style.whiteSpace = 'nowrap';
      wght(l, 760);
    });
    root.classList.add('go');
    /* se deshace solo si cambia el ancho: rehacerlo al terminar retrasaría el LCP */ const w0 =
      innerWidth;
    const undo = () => {
      if (innerWidth !== w0) {
        tl.progress(1);
        s.revert();
        removeEventListener('resize', undo);
      }
    };
    addEventListener('resize', undo);
    const tl = gsap
      .timeline()
      .from(s.lines, { yPercent: 105, duration: 1.1, stagger: 0.1, ease: 'expo.out' }, 0.1)
      .to(
        v,
        {
          w: 400,
          duration: 1.9,
          stagger: 0.12,
          ease: 'power3.inOut',
          onUpdate: () => v.forEach((o, i) => wght(s.lines[i], o.w)),
        },
        0.55,
      )
      .from(
        '.hero .in>*:not(h1)',
        { y: 18, opacity: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out' },
        0.45,
      );
    gsap.fromTo('.hero img', { scale: 1.07 }, { scale: 1, duration: 2.6, ease: 'expo.out' });
    gsap.to('.hero img', {
      yPercent: 7,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    /* luz de estudio: barre el metal al cargar y luego sigue al ratón */
    const glow = $('.glow');
    const hero = $('.hero');
    const gx = gsap.quickTo(glow, 'x', { duration: 1.4, ease: 'power3.out' });
    const gy = gsap.quickTo(glow, 'y', { duration: 1.4, ease: 'power3.out' });
    gsap.fromTo(
      glow,
      { x: innerWidth * 0.3, y: innerHeight * 0.1, opacity: 0 },
      { x: innerWidth * 0.8, y: innerHeight * 0.42, opacity: 1, duration: 2.6, ease: 'power2.out' },
    );
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        gx(e.clientX);
        gy(e.clientY);
      }
    });
    /* cierre: el mismo gesto, atado al scroll */
    const big = $('.big');
    const o = { w: 800 };
    wght(big, 800);
    gsap.to(o, {
      w: 300,
      ease: 'none',
      onUpdate: () => wght(big, o.w),
      scrollTrigger: { trigger: big, start: 'top 98%', end: 'top 42%', scrub: 0.6 },
    });
    /* titulares por líneas; las fotos se abren; el resto del texto solo aparece */
    $$('.lead h2,.comfort h2,.spec h2,.fam h2').forEach((e) =>
      SplitText.create(e, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'ln',
        autoSplit: true,
        onSplit: (x) =>
          gsap.from(x.lines, {
            yPercent: 105,
            duration: 1.2,
            stagger: 0.1,
            ease: 'expo.out',
            scrollTrigger: { trigger: e, start: 'top 86%', once: true },
          }),
      }),
    );
    $$('.lead p,.ta,.tb,.comfort dl>div,.spec dl>div').forEach((e) =>
      gsap.from(e, {
        y: 24,
        opacity: 0,
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: e, start: 'top 90%', once: true },
      }),
    );
    $$('.full,.pair figure,.comfort figure').forEach((f) => {
      f.classList.add('rv');
      gsap.fromTo(
        f.querySelector('img'),
        { scale: 1.12, yPercent: -2.5 },
        {
          scale: 1.03,
          yPercent: 2.5,
          ease: 'none',
          scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    });
    $$('.pair figure').forEach((f, i) =>
      gsap.fromTo(
        f,
        { clipPath: i ? 'inset(0% 0% 0% 38%)' : 'inset(0% 38% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 1.5,
          ease: 'expo.inOut',
          scrollTrigger: { trigger: f, start: 'top 82%', once: true },
        },
      ),
    );
    ScrollTrigger.refresh();
  });
} else root.classList.add('go');

/* ---------- escucha ---------- */
const snd = new Night();
const listen = $('.listen');
const wave = new Wave($('#wave'), listen, calm);
const wearIt = (v) => {
  listen.classList.toggle('on', v);
  $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.on === '1') === v));
  snd.wear(v ? 1 : 0);
  wave.wear(v);
  head();
};
$$('.seg button').forEach((b) => {
  b.onclick = () => wearIt(b.dataset.on === '1');
});
const setSnd = async (v) => {
  const on = await snd.toggle(v);
  $('#snd').textContent = on ? 'Quitar sonido' : 'Activar sonido';
  $('.aud').classList.toggle('on', on);
};
$('#snd').onclick = () => setSnd();
/* curva al cuadrado: el oído percibe el recorrido del mando como regular */ const vol = () =>
  ($('#vol').value / 100) ** 2;
snd.vol = vol();
$('#vol').oninput = () => snd.setVol(vol());
/* solo suena con la sección a la vista y la pestaña activa */ let heard = false;
const gate = () => snd.mute(!heard || document.hidden);
document.addEventListener('visibilitychange', gate);
new IntersectionObserver(
  ([e]) => {
    heard = e.isIntersecting;
    gate();
    if (heard) wave.draw(0, 0);
  },
  { threshold: 0.15 },
).observe(listen);
addEventListener('resize', () => wave.size());
wave.size();
gsap.ticker.add((t, d) => {
  if (!heard) return;
  const dt = Math.min(d / 1000, 0.1);
  if (snd.on) snd.frame(dt);
  wave.draw(dt, snd.on ? 0.35 + 0.65 * snd.traffic : 0.3);
});

/* ---------- acabados: funciona también sin 3D ---------- */
const st = { fin: 'grafito', ini: '', v: 0 };
{
  const m = /n1=(\w+)(?:\.([A-Za-zÑñ]{1,3}))?/.exec(decodeURIComponent(location.hash));
  if (m && FINISH[m[1]]) {
    st.fin = m[1];
    st.ini = (m[2] || '').toUpperCase();
    st.link = true;
  }
}
Object.entries(FINISH).forEach(([id, f]) => {
  const l = document.createElement('label');
  l.innerHTML = `<input type="radio" name="f" value="${id}" aria-label="${f.name}" ${id === st.fin ? 'checked' : ''}><i style="--c:${f.plate}"></i>`;
  $('#fins').append(l);
});
const fin = $('.fin');
const ui = { hook() {} };
const showStill = () => {
  if (!root.classList.contains('nogl')) return;
  const img = $('#still');
  img.src = STILL[st.fin];
  img.alt = `Auriculares N1 en acabado ${FINISH[st.fin].name.toLowerCase()}`;
  img.hidden = false;
};
const setFin = (id) => {
  st.fin = id;
  const f = FINISH[id];
  $('#fname').textContent = f.name;
  $('#ftext').textContent = f.text;
  fin.style.setProperty('--bgc', f.bg);
  showStill();
  ui.hook('fin');
};
$('#fins').onchange = (e) => setFin(e.target.value);
setFin(st.fin);
$$('.pick button').forEach((b) => {
  b.onclick = () => {
    const r = $(`#fins input[value=${b.dataset.f}]`);
    r.checked = true;
    setFin(b.dataset.f);
    go(fin);
  };
});
$('#ini').value = st.ini;
const say = (t) => {
  $('#say').textContent = t;
  clearTimeout(say.t);
  say.t = setTimeout(() => {
    $('#say').textContent = '';
  }, 5000);
};
$('#ini').addEventListener('input', (e) => {
  const v = e.target.value
    .replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '')
    .toUpperCase()
    .slice(0, 3);
  if (v !== e.target.value) e.target.value = v;
  st.ini = v;
  ui.hook('ini');
});
$('#share').onclick = async () => {
  const h = `#n1=${st.fin}${st.ini ? '.' + st.ini : ''}`;
  const u = location.href.split('#')[0] + encodeURI(h);
  history.replaceState(null, '', h);
  try {
    await navigator.clipboard.writeText(u);
    say('Enlace copiado.');
  } catch {
    say('Copia la dirección del navegador: ya lleva tu elección.');
  }
};
$$('.views button').forEach((b) => {
  b.onclick = () => {
    st.v = +b.dataset.v;
    $$('.views button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    ui.hook('view');
  };
});

/* ---------- 3D: se carga cuando la portada ya está lista ---------- */
const no3d = (e) => {
  console.warn('Sin 3D:', e);
  root.classList.add('nogl');
  showStill();
  ScrollTrigger.refresh();
};
const load3d = () =>
  import('./scene.js')
    .then((m) => m.boot({ canvas, st, fin, calm, lenis, go, say, ui, snd, setFin }))
    .catch(no3d);
if (st.link || document.readyState === 'complete') load3d();
else {
  addEventListener('load', () =>
    (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(load3d, { timeout: 1200 }),
  );
}

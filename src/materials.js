import * as THREE from 'three';
/**
 * Materiales del N1. Todo el detalle (surcos, punto, perforado, grabado) se calcula
 * en el sombreador: no hay texturas que descargar salvo las iniciales.
 */
export const shared = {
  uExp: { value: 0 },
  uTime: { value: 0 },
  uAmp: { value: 0 },
  uIni: { value: null },
  uIniK: { value: 0 },
  uBack: { value: new THREE.Color('#c6c2cd') },
};
/** Centro de la lente en la placa (y, z). La misma excentricidad que en model/n1.py. */
const LENS_OFFSET = 'vec2(.082, .057)';
const glslFloat = (x = 0) => x.toFixed(3);

const VERTEX_HEAD = /* glsl */ `#include <common>
attribute vec4 aAo;
varying vec2 vAo;
varying vec3 vP;
varying vec3 vT;
varying vec3 vT2;
uniform float uK;`;

const FRAGMENT_HEAD = /* glsl */ `#include <common>
varying vec2 vAo;
varying vec3 vP;
varying vec3 vT;
varying vec3 vT2;
uniform float uExp;
uniform float uDim;
uniform vec3 uBack;
uniform sampler2D uIni;
uniform float uIniK;
// Apaga un patrón cuando sus líneas son más finas que un píxel: evita el muaré.
float fade(float x) { return 1. - smoothstep(.35, 1.6, fwidth(x)); }`;

/** Surcos concéntricos del aluminio torneado. */
const GROOVES = /* glsl */ `{
  float rd = length(vP.yz - ${LENS_OFFSET});
  float up = step(.5, abs(dot(normalize(vNormal), normalize(vT2))));
  float groove = cos(rd * 900.) * .13 * fade(rd * 900.) + cos(rd * 97.) * .012;
  normal = normalize(normal + normalize(vT) * groove * up);
}`;

/** Punto textil de la almohadilla o de la banda. */
const knitting = (kind) => /* glsl */ `{
  float th = atan(vP.z, vP.y);
  float u_ = ${kind === 'pad' ? 'th * 150.' : 'vP.x * 260.'};
  float v_ = ${kind === 'pad' ? '(vP.x + length(vP.yz) * 1.4) * 330.' : 'vP.z * 300.'};
  float a = cos(u_) * sin(v_ + 3.1416 * step(0., cos(u_ * .5))) * fade(u_) * fade(v_);
  vec3 stitch = normalize(vT) * a + normalize(vT2) * cos(v_) * fade(v_) * .7;
  normal = normalize(normal + stitch * .24);
}`;

/** Iniciales grabadas: oscuras sobre placa clara y claras sobre placa oscura. */
const ENGRAVING = /* glsl */ `{
  vec2 c = vec2(-(vP.z + .180), vP.y + .258) / vec2(.20, .075) + .5;
  bool inside = c.x > 0. && c.x < 1. && c.y > 0. && c.y < 1. && vP.x > .13;
  if (uIniK > .001 && inside) {
    float t = texture2D(uIni, c).r * uIniK;
    float lum = dot(diffuseColor.rgb, vec3(.333));
    diffuseColor.rgb = mix(diffuseColor.rgb, lum > .30 ? vec3(.045) : vec3(.86), t * .92);
  }
}`;

/** Perforado en tresbolillo del textil acústico. */
const HOLES = /* glsl */ `{
  vec2 c = vP.yz * 46.;
  c.x += .5 * step(1., mod(c.y * 1.1547, 2.));
  vec2 g = vec2(fract(c.x) - .5, (fract(c.y * 1.1547) - .5) * .866);
  float hole = mix(.25, 1., smoothstep(.20, .30, length(g)));
  diffuseColor.rgb *= mix(1., hole, fade(c.x * 2.));
}`;

/**
 * Oclusión horneada en los vértices: r con la copa cerrada, g con la copa abierta.
 * aoClosed y aoOpen ponen un mínimo a las piezas que solo tienen vértices en los
 * extremos (pivotes, imanes): están tapados y, sin ese mínimo, saldrían negras.
 */
const occlusion = ({ aoClosed, aoOpen }) => /* glsl */ `
  float aoShut = max(vAo.x, ${glslFloat(aoClosed)});
  float aoApart = max(vAo.y, ${glslFloat(aoOpen)});
  float ao = mix(aoShut, aoApart, uExp);
  reflectedLight.indirectDiffuse *= ao;
  reflectedLight.indirectSpecular *= mix(ao * ao, ao, .4);
  reflectedLight.directDiffuse *= mix(.4, 1., ao);
  reflectedLight.directSpecular *= smoothstep(.05, .6, ao);`;

/** Cristal: más opaco cuanto más de perfil se mira. */
const LENS_ALPHA = /* glsl */ `
  float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
  diffuseColor.a = mix(.80, 1., fr);`;

/** Funde la pieza con el fondo cuando la explicación habla de otra. */
const DIM = /* glsl */ `gl_FragColor.rgb = mix(uBack, gl_FragColor.rgb, uDim);
#include <colorspace_fragment>`;

/**
 * Devuelve una fábrica de materiales: cada pieza necesita el suyo para atenuarse sola.
 * @param {object} params opciones de MeshStandardMaterial
 * @param {object} detail plate, knit, pad, holes, lens, aoClosed, aoOpen
 */
export function mat(params, detail = {}) {
  return () => {
    const material = new THREE.MeshStandardMaterial(params);
    const dim = { value: 1 };
    const k = { value: 0 };
    material.userData = { dim, k };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, { uDim: dim, uK: k });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', VERTEX_HEAD).replace(
        '#include <begin_vertex>',
        /* glsl */ `vec3 transformed = position;
          vAo = aAo.rg;
          vP = position;
          ${detail.pad ? 'transformed.x += uK * .03 * smoothstep(-.06, -.21, position.x);' : ''}
          {
            vec2 d = position.yz - ${detail.plate ? LENS_OFFSET : 'vec2(0.)'};
            vT = normalMatrix * vec3(0., d / max(length(d), 1e-4));
            vT2 = normalMatrix * vec3(1., 0., 0.);
          }`,
      );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', FRAGMENT_HEAD)
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          ${detail.plate ? GROOVES : ''}
          ${detail.knit ? knitting(detail.knit) : ''}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          ${detail.plate ? ENGRAVING : ''}
          ${detail.holes ? HOLES : ''}`,
        )
        .replace('#include <aomap_fragment>', occlusion(detail))
        .replace(
          '#include <opaque_fragment>',
          `${detail.lens ? LENS_ALPHA : ''}
          #include <opaque_fragment>`,
        )
        .replace('#include <colorspace_fragment>', DIM);
    };
    material.customProgramCacheKey = () => JSON.stringify(detail);
    return material;
  };
}

const FILM_VERTEX_HEAD = /* glsl */ `#include <common>
varying vec2 vQ;
uniform float uTime;
uniform float uAmp;
// Altura de la onda en un punto de la lámina; cero en el borde, que está sujeto.
float w(vec2 p) {
  float r = length(p) / .336;
  return uAmp * .020 * (1. - r * r) * (cos(r * 8. - uTime * 3.2) + .35 * cos(r * 4. + uTime * 2.1));
}`;

const FILM_NORMAL = /* glsl */ `vec2 p_ = position.yz;
float e_ = .006;
float h_ = w(p_);
vec3 objectNormal = normalize(vec3(
  1.,
  -(w(p_ + vec2(e_, 0.)) - h_) / e_,
  -(w(p_ + vec2(0., e_)) - h_) / e_
));`;

const FILM_TRACKS = /* glsl */ `#include <color_fragment>
{
  float y = vQ.x * 68.;
  float t = abs(fract(y) - .5);
  float l = 1. - smoothstep(.16, .16 + fwidth(y) * 1.4, t);
  float inside = 1. - step(.318, length(vQ));
  diffuseColor.rgb = mix(diffuseColor.rgb * .42, diffuseColor.rgb * 1.25, l * inside);
}`;

/** Lámina con el conductor impreso; vibra apenas cuando toca hablar de ella. */
export function filmMat() {
  const material = new THREE.MeshStandardMaterial({
    color: '#b9aecb',
    roughness: 0.32,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const dim = { value: 1 };
  material.userData = { dim };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uDim: dim });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', FILM_VERTEX_HEAD)
      .replace('#include <beginnormal_vertex>', FILM_NORMAL)
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = position; transformed.x += h_; vQ = position.yz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vQ;\nuniform float uDim;\nuniform vec3 uBack;',
      )
      .replace('#include <color_fragment>', FILM_TRACKS)
      .replace('#include <colorspace_fragment>', DIM);
  };
  return material;
}

// The picture: a polished floor that mirrors the players and the ceiling lamps, a soft glow, and a light color grade.
// Level 2 has everything, level 1 drops the glow, level 0 drops the mirror too. A slow device steps down by itself.
import * as THREE from 'three';
const M = new THREE.Matrix4(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const U = { rMap: { value: null }, rMat: { value: M }, rK: { value: 0 }, rPx: { value: new THREE.Vector2(.002, .002) } };
let R, main, half, b1, b2, mirror, W = 1, H = 1, level = 2, cap = 2; // cap: the best this device can do
const V = (a, b, c) => new THREE.Vector3(a, b, c), P = V(), T = V(), UP = V();

// Lamps are worked out in the shader: follow the view ray off the floor up to the ceiling and see whether it lands on a light.
export function glossy(m, k = 1) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { gK: { value: k } });
    s.vertexShader = 'varying vec3 gW; varying vec4 gR; uniform mat4 rMat;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gW = (modelMatrix * vec4(transformed, 1.)).xyz; gR = rMat * vec4(gW, 1.);');
    s.fragmentShader = 'varying vec3 gW; varying vec4 gR; uniform sampler2D rMap; uniform float rK, gK; uniform vec2 rPx;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 gv = normalize(gW - cameraPosition); float gf = pow(1. - clamp(-gv.y, 0., 1.), 3.), board = fract(sin(floor(gW.x * 8.7) * 12.9898) * 43758.5453);
      vec2 hit = gW.xz + (gv.xz / max(-gv.y, .06) + (board - .5) * .05) * 13.; vec2 cell = abs(fract(hit / vec2(6.4, 7.6)) - .5) * vec2(6.4, 7.6); float lamp = (1. - smoothstep(.5, 1.9, cell.x)) * (1. - smoothstep(1., 2.9, cell.y)) * step(abs(hit.x), 22.);
      outgoingLight += vec3(1., .95, .86) * lamp * (.035 + .3 * gf) * gK; outgoingLight *= 1. + (board - .5) * .05 * gK;
      if (rK > 0.) { vec2 q = gR.xy / gR.w; float sp = 2.7 + board * 1.5; vec4 r = texture2D(rMap, q) * .28; r += texture2D(rMap, q + vec2(0., 2.2) * rPx * sp) * .18; r += texture2D(rMap, q - vec2(0., 2.2) * rPx * sp) * .18; r += texture2D(rMap, q + vec2(1.6, 4.4) * rPx * sp) * .18; r += texture2D(rMap, q - vec2(1.6, 4.4) * rPx * sp) * .18; float a = min(1., r.a) * rK * gK * (.2 + .4 * gf); outgoingLight = outgoingLight * (1. - a) + r.rgb * (a / max(r.a, .001)) * min(1., r.a); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'gloss'; return m;
}
const quad = (frag, uniforms) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;\n' + frag, depthTest: false, depthWrite: false }), s = new THREE.Scene(), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; s.add(o); return { s, m, u: uniforms }; };
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); let bright, blur, grade;
export function setup(renderer) {
  R = renderer; if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) { cap = 0; level = 0; } const o = { type: THREE.HalfFloatType, depthBuffer: false }; main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); b1 = new THREE.WebGLRenderTarget(4, 4, o); b2 = new THREE.WebGLRenderTarget(4, 4, o); U.rMap.value = half.texture; mirror = new THREE.PerspectiveCamera(); mirror.layers.set(1);
  bright = quad('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, v + p * vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.)).rgb, 4.); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.72, 1.15, l), 1.); }', { t: { value: main.texture }, p: { value: new THREE.Vector2() } });
  blur = quad('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .2; for (int i = 1; i < 6; i++) { float f = float(i), w = .16 * exp(-f * f * .09); c += (texture2D(t, v + d * f * 1.5).rgb + texture2D(t, v - d * f * 1.5).rgb) * w; } gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
  grade = quad(`uniform sampler2D t, b; uniform float k; void main(){ vec3 c = texture2D(t, v).rgb + texture2D(b, v).rgb * .42; vec2 q = v - .5; c *= 1. - k * smoothstep(.18, .78, dot(q, q) * 1.9);
    float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.07); c = mix(c * vec3(.94, .98, 1.08), c * vec3(1.03, 1., .96), smoothstep(.02, .4, l)); vec3 x = max(c - .72, 0.); c = min(c, .72) + .28 * (1. - exp(-x / .28)); c = c * (.9 + .1 * smoothstep(0., .22, l));
    gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>\n }`.replace('; #include', ';\n #include'), { t: { value: main.texture }, b: { value: b1.texture }, k: { value: .4 } });
}
export function size(w, h) { W = Math.max(2, Math.round(w)); H = Math.max(2, Math.round(h)); main.setSize(W, H); half.setSize(W >> 1, H >> 1); const x = Math.max(2, W >> 2), y = Math.max(2, H >> 2); b1.setSize(x, y); b2.setSize(x, y); U.rPx.value.set(2 / W, 2 / H); bright.u.p.value.set(1 / W, 1 / H); }
export const setLevel = l => { level = Math.min(l, cap); }, getLevel = () => level;
let n = 0;
const mark = o => o.layers.enable(1);
export function draw(mode) {
  const s = mode.scene, c = mode.camera, L = mode.mirrors; U.rK.value = 0;
  if (level > 0 && L && !(c.position.y < .1)) { // the mirror only holds the people, the ball and the baskets
    if (n++ % 20 === 0 || s.userData.lit !== s) { s.userData.lit = s; for (const o of s.children) if (o.isLight) mark(o); for (const o of L()) o.traverse(mark); }
    c.updateMatrixWorld(); mirror.fov = c.fov; mirror.aspect = c.aspect; mirror.near = c.near; mirror.far = c.far; mirror.updateProjectionMatrix(); c.getWorldPosition(P); c.getWorldDirection(T); UP.set(0, 1, 0).applyQuaternion(c.quaternion); mirror.position.set(P.x, -P.y, P.z); mirror.up.set(UP.x, -UP.y, UP.z); mirror.lookAt(P.x + T.x, -P.y - T.y, P.z + T.z); mirror.updateMatrixWorld();
    M.copy(BIAS).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    const bg = s.background, au = R.shadowMap.autoUpdate; s.background = null; R.shadowMap.autoUpdate = false; R.setRenderTarget(half); R.setClearColor(0, 0); R.clear(); R.render(s, mirror); s.background = bg; R.shadowMap.autoUpdate = au; R.setRenderTarget(null); U.rK.value = 1;
  }
  if (level < 2) return R.render(s, c);
  R.setRenderTarget(main); R.render(s, c); const G = (q, t) => { R.setRenderTarget(t); R.render(q.s, flat); };
  G(bright, b1); for (let i = 1; i < 3; i++) { blur.u.t.value = b1.texture; blur.u.d.value.set(i / b1.width, 0); G(blur, b2); blur.u.t.value = b2.texture; blur.u.d.value.set(0, i / b1.height); G(blur, b1); } grade.u.k.value = mode.vig ?? .4; G(grade, null);
}

import * as THREE from './vendor/three.module.min.js';

/*
  Background 3D scene.
  One particle cloud morphs between six formations as the page scrolls:
  0 hero      neural globe with orbit rings
  1 work      double helix (time series)
  2 research  typhoon vortex with differential rotation
  3 services  data lattice
  4 toolkit   wave terrain
  5 contact   torus knot (signal loop)
  Sections opt in with data-fx-shape="n". Nav jumps fire `fx:warp` events, which stretch the field.
*/

const canvas = document.getElementById('fx-canvas');
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
const SHAPES = 6;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / ((b - a) || 1), 0, 1);
  return t * t * (3 - 2 * t);
};
const gauss = () => {
  let u = 0;
  let v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

function buildShapes(n) {
  const shapes = Array.from({length: SHAPES}, () => new Float32Array(n * 3));
  const put = (shape, i, x, y, z) => {
    shapes[shape][i * 3] = x;
    shapes[shape][i * 3 + 1] = y;
    shapes[shape][i * 3 + 2] = z;
  };

  const sphereCount = Math.floor(n * .66);
  for (let i = 0; i < n; i++) {
    /* 0: globe and two tilted orbit rings */
    if (i < sphereCount) {
      const y = 1 - 2 * (i + .5) / sphereCount;
      const r = Math.sqrt(1 - y * y);
      const phi = i * 2.399963;
      const radius = 2.5 * (1 + gauss() * .012);
      put(0, i, Math.cos(phi) * r * radius, y * radius, Math.sin(phi) * r * radius);
    } else {
      const ring = i % 2;
      const angle = Math.random() * Math.PI * 2;
      const radius = (ring ? 3.35 : 3.95) + gauss() * .045;
      let x = Math.cos(angle) * radius;
      let y = gauss() * .025;
      let z = Math.sin(angle) * radius;
      const tiltX = ring ? 1.18 : 1.36;
      const tiltZ = ring ? .34 : -.5;
      [y, z] = [y * Math.cos(tiltX) - z * Math.sin(tiltX), y * Math.sin(tiltX) + z * Math.cos(tiltX)];
      [x, y] = [x * Math.cos(tiltZ) - y * Math.sin(tiltZ), x * Math.sin(tiltZ) + y * Math.cos(tiltZ)];
      put(0, i, x, y, z);
    }

    /* 1: double helix along x with rungs */
    {
      const kind = i % 10;
      let x = (Math.random() - .5) * 17;
      if (kind < 8) {
        const angle = x * 1.05 + (kind < 4 ? 0 : Math.PI);
        const radius = 1.1 + gauss() * .03;
        put(1, i, x + gauss() * .02, Math.cos(angle) * radius, Math.sin(angle) * radius);
      } else {
        x = Math.round(x / .42) * .42;
        const angle = x * 1.05;
        const u = Math.random() * 2 - 1;
        put(1, i, x, Math.cos(angle) * 1.1 * u, Math.sin(angle) * 1.1 * u);
      }
    }

    /* 2: cyclone with an eyewall, spiral rain bands and outer haze */
    {
      const roll = i / n;
      if (roll < .14) {
        const radius = .62 + Math.abs(gauss()) * .08;
        const angle = Math.random() * Math.PI * 2;
        put(2, i, Math.cos(angle) * radius, gauss() * .26, Math.sin(angle) * radius);
      } else if (roll < .24) {
        const radius = 1 + Math.random() * 4.6;
        const angle = Math.random() * Math.PI * 2;
        put(2, i, Math.cos(angle) * radius, gauss() * .06, Math.sin(angle) * radius);
      } else {
        const arm = i % 4;
        const t = Math.pow(Math.random(), .75);
        const radius = .7 + t * 4.3;
        const angle = arm * Math.PI / 2 + Math.log(radius / .7) * 2.1 + gauss() * (.12 + t * .18);
        put(2, i, Math.cos(angle) * radius, gauss() * .05 * (1 + t), Math.sin(angle) * radius);
      }
    }

    /* 3: 4x4x4 lattice; points ride the grid lines, with brighter clusters at nodes */
    {
      const g = 4;
      const half = 1.9;
      const step = 2 * half / (g - 1);
      const cell = () => -half + Math.floor(Math.random() * g) * step;
      if (i % 9 === 0) {
        put(3, i, cell() + gauss() * .02, cell() + gauss() * .02, cell() + gauss() * .02);
      } else {
        const axis = i % 3;
        const along = -half + Math.random() * 2 * half;
        const a = cell();
        const b = cell();
        if (axis === 0) put(3, i, along, a, b);
        else if (axis === 1) put(3, i, a, along, b);
        else put(3, i, a, b, along);
      }
    }

    /* 4: terrain scanlines; the shader adds the waves */
    {
      const rows = 70;
      const row = i % rows;
      put(4, i, (Math.random() - .5) * 22, -1.7, -7 + (row / (rows - 1)) * 11);
    }

    /* 5: (2,3) torus knot with a soft tube */
    {
      const t = Math.random() * Math.PI * 2;
      const r = (Math.cos(3 * t) + 2) * .85;
      put(5, i,
        r * Math.cos(2 * t) + gauss() * .12,
        r * Math.sin(2 * t) + gauss() * .12,
        -Math.sin(3 * t) * .85 + gauss() * .12);
    }
  }
  return shapes;
}

const vertexShader = /* glsl */`
  uniform float uTime;
  uniform float uMorph;
  uniform float uWarp;
  uniform float uSize;
  uniform float uPR;
  uniform float uScatter;
  uniform float uIntensity;
  uniform vec3 uColA;
  uniform vec3 uColB;
  uniform vec3 uColC;
  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute vec3 aS4;
  attribute vec3 aS5;
  attribute vec4 aRnd;
  varying vec3 vColor;
  varying float vAlpha;

  mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }

  vec3 shapeAt(int k) {
    if (k == 0) return rotX(.18) * rotY(uTime * .09) * position;
    if (k == 1) return rotX(uTime * .32) * aS1;
    if (k == 2) {
      float r = length(aS2.xz);
      return rotX(1.12) * rotY(uTime * .55 / (.3 + r * .55)) * aS2;
    }
    if (k == 3) return rotX(.5) * rotY(uTime * .14 + .6) * aS3;
    if (k == 4) {
      vec3 q = aS4;
      q.y += sin(q.x * .55 + uTime * .9) * .36 + cos(q.z * .8 + uTime * .7) * .3 + sin((q.x + q.z) * 1.3 + uTime * 1.6) * .09;
      return q;
    }
    return rotY(uTime * .16) * rotX(.35) * aS5;
  }

  void main() {
    float m = clamp(uMorph, 0., 5.);
    int a = int(floor(m));
    int b = min(a + 1, 5);
    float f = m - float(a);
    float lag = aRnd.w * .4;
    float t = smoothstep(lag, lag + .6, f);

    vec3 p = mix(shapeAt(a), shapeAt(b), t);

    vec3 dir = normalize(aRnd.xyz - .5 + 1e-4);
    p += dir * sin(3.14159 * t) * uScatter * (.7 + aRnd.y * 1.5);
    p += .035 * vec3(sin(uTime * 1.3 + aRnd.w * 40.), cos(uTime * 1.1 + aRnd.x * 40.), sin(uTime * .9 + aRnd.y * 40.));
    p *= 1. + uWarp * (.5 + aRnd.x * 1.3);

    vec4 mv = modelViewMatrix * vec4(p, 1.);
    mv.z += uWarp * aRnd.y * 4.;
    gl_Position = projectionMatrix * mv;

    float size = uSize * (.45 + aRnd.x * aRnd.x * 1.6);
    if (aRnd.x > .985) size *= 2.6;
    gl_PointSize = size * uPR * (6. / -mv.z) * (1. + uWarp * 1.4);

    vColor = aRnd.z < .74 ? mix(uColA, uColB, aRnd.y * .4) : (aRnd.z < .93 ? uColB : uColC);
    vAlpha = (.3 + aRnd.x * .7) * uIntensity * smoothstep(-.6, -2.6, mv.z);
  }
`;

const fragmentShader = /* glsl */`
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    float glow = smoothstep(.5, 0., d);
    float core = smoothstep(.22, 0., d);
    gl_FragColor = vec4(vColor, (glow * glow * .6 + core) * vAlpha);
  }
`;

/* Screen offsets (fractions of the visible width and height), scale and brightness per formation.
   The hero formation is pinned to the portrait card instead. */
const LAYOUT = [
  {x: 0, y: 0, scale: 1, intensity: 1},
  {x: -.02, y: -.03, scale: 1, intensity: .9},
  {x: .2, y: -.05, scale: .95, intensity: 1},
  {x: -.21, y: -.02, scale: .9, intensity: .95},
  {x: 0, y: -.04, scale: 1, intensity: .8},
  {x: .25, y: .06, scale: 1.05, intensity: 1}
];

const PALETTES = [
  ['#5ef6ff', '#3d6bff', '#ff2e55'],
  ['#5ef6ff', '#8b7bff', '#ff2e55'],
  ['#a8f4ff', '#4fb8ff', '#ff2e55'],
  ['#5ef6ff', '#7b8cff', '#ff4d7a'],
  ['#45e0ff', '#2f7dff', '#8b7bff'],
  ['#8b7bff', '#5ef6ff', '#ff2e55']
].map(row => row.map(color => new THREE.Color(color)));

function dotTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(.25, 'rgba(255,255,255,.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: false, alpha: true, powerPreference: 'high-performance'});
  } catch (error) {
    document.documentElement.classList.add('fx-no-webgl');
    window.__fxReady = true;
    dispatchEvent(new CustomEvent('fx:ready'));
    return;
  }

  const small = innerWidth < 760;
  const count = small ? 4800 : (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 ? 7000 : 10000);
  const pixelRatio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x03050a, 7, 32);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 120);
  camera.position.set(0, 0, 9);

  /* Particle cloud */
  const shapes = buildShapes(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  for (let k = 1; k < SHAPES; k++) geometry.setAttribute(`aS${k}`, new THREE.BufferAttribute(shapes[k], 3));
  const rnd = new Float32Array(count * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  geometry.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);

  const uniforms = {
    uTime: {value: 0},
    uMorph: {value: 0},
    uWarp: {value: 0},
    uSize: {value: small ? 5 : 5.4},
    uPR: {value: pixelRatio},
    uScatter: {value: 1},
    uIntensity: {value: 1},
    uColA: {value: PALETTES[0][0].clone()},
    uColB: {value: PALETTES[0][1].clone()},
    uColC: {value: PALETTES[0][2].clone()}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const cloud = new THREE.Points(geometry, material);
  const cloudGroup = new THREE.Group();
  cloudGroup.add(cloud);
  scene.add(cloudGroup);

  /* Floor grid */
  const grid = new THREE.GridHelper(64, 64, 0x5ef6ff, 0x5ef6ff);
  grid.material.transparent = true;
  grid.material.depthWrite = false;
  grid.material.opacity = .2;
  grid.position.y = -3.7;
  scene.add(grid);

  /* Ambient dust */
  const dustCount = small ? 700 : 1500;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - .5) * 34;
    dustPositions[i * 3 + 1] = (Math.random() - .5) * 22;
    dustPositions[i * 3 + 2] = -22 + Math.random() * 28;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    size: .06, map: dotTexture(), color: 0x7fe9ff, transparent: true, opacity: .45,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  scene.add(dust);

  /* Layout reads */
  const anchors = [...document.querySelectorAll('[data-fx-shape]')]
    .map(el => ({el, shape: Number(el.dataset.fxShape), top: 0}));
  const holo = document.querySelector('[data-holo]');
  const view = {w: innerWidth, h: innerHeight, visW: 1, visH: 1, maxScroll: 1, holoX: .7, holoY: .5};

  function measure() {
    view.w = innerWidth;
    view.h = innerHeight;
    const y = scrollY;
    for (const anchor of anchors) anchor.top = anchor.el.getBoundingClientRect().top + y;
    view.maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    if (holo) {
      const rect = holo.getBoundingClientRect();
      view.holoX = (rect.left + rect.width / 2) / view.w;
      view.holoDocY = rect.top + rect.height / 2 + y;
    }
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    view.visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(50 / 2));
    view.visW = view.visH * camera.aspect;
    measure();
  }

  /* Scroll position to a continuous formation index. A formation holds while its section is on screen
     and morphs during the last stretch before the next section arrives. */
  function morphFromScroll(y) {
    if (!anchors.length) return 0;
    let m = anchors[0].shape;
    for (let i = 1; i < anchors.length; i++) {
      const end = Math.min(anchors[i].top - view.h * .22, view.maxScroll);
      const begin = Math.min(anchors[i].top - view.h * .95, end - view.h * .35);
      const k = smoothstep(begin, end, y);
      if (k <= 0) break;
      m = anchors[i - 1].shape + (anchors[i].shape - anchors[i - 1].shape) * k;
    }
    return m;
  }

  function offsetFor(shape, y) {
    if (shape === 0) {
      const screenY = (view.holoDocY ?? view.h * .5) - y;
      return [(view.holoX - .5) * view.visW, -(screenY / view.h - .5) * view.visH];
    }
    const layout = LAYOUT[shape];
    const narrow = view.w < 760;
    return [(narrow ? 0 : layout.x) * view.visW, layout.y * view.visH];
  }

  const state = {
    morph: 0, warp: 0, warpTarget: 0, scrollWarp: 0,
    mx: 0, my: 0, tmx: 0, tmy: 0,
    lastY: scrollY, lastT: performance.now(), time: 0, fov: 50
  };

  addEventListener('fx:warp', event => {
    state.warpTarget = event.detail && event.detail.on ? 1 : 0;
    wake();
  });
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    state.tmx = event.clientX / innerWidth - .5;
    state.tmy = event.clientY / innerHeight - .5;
  }, {passive: true});

  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();

  function update(dt, animate) {
    const y = scrollY;
    const target = morphFromScroll(y);
    state.morph = animate ? lerp(state.morph, target, 1 - Math.pow(.0009, dt)) : target;
    if (Math.abs(state.morph - target) < .0005) state.morph = target;

    const velocity = Math.abs(y - state.lastY) / Math.max(dt, .001);
    state.lastY = y;
    state.scrollWarp = lerp(state.scrollWarp, clamp(velocity / 3200, 0, 1), animate ? .08 : 1);
    state.warp = animate ? lerp(state.warp, state.warpTarget, 1 - Math.pow(.004, dt)) : 0;

    const m = state.morph;
    const a = Math.floor(clamp(m, 0, SHAPES - 1));
    const b = Math.min(a + 1, SHAPES - 1);
    const f = smoothstep(0, 1, m - a);

    uniforms.uMorph.value = m;
    uniforms.uScatter.value = animate ? 1 : 0;
    uniforms.uWarp.value = state.warp + state.scrollWarp * .16;
    uniforms.uIntensity.value = lerp(LAYOUT[a].intensity, LAYOUT[b].intensity, f);
    for (const [slot, key] of [[0, 'uColA'], [1, 'uColB'], [2, 'uColC']]) {
      tmpA.copy(PALETTES[a][slot]);
      tmpB.copy(PALETTES[b][slot]);
      uniforms[key].value.copy(tmpA.lerp(tmpB, f));
    }

    const [ax, ay] = offsetFor(a, y);
    const [bx, by] = offsetFor(b, y);
    const fit = clamp(camera.aspect / 1.45, .58, 1);
    cloudGroup.position.set(lerp(ax, bx, f), lerp(ay, by, f), 0);
    cloudGroup.scale.setScalar(fit * lerp(LAYOUT[a].scale, LAYOUT[b].scale, f));

    if (animate) {
      state.mx = lerp(state.mx, state.tmx, .05);
      state.my = lerp(state.my, state.tmy, .05);
    }
    cloudGroup.rotation.y = state.mx * .35;
    cloudGroup.rotation.x = state.my * .2;

    const gridLevel = m < 1 ? lerp(.22, .08, m) : (Math.abs(m - 4) < 1 ? lerp(.08, .15, 1 - Math.abs(m - 4)) : .08);
    grid.material.opacity = gridLevel * (1 + state.warp);
    grid.position.z = ((state.time * .35 + y * .004) % 1 + 1) % 1;

    dust.rotation.y = state.time * .012 + state.mx * .1;
    dust.position.y = -y * .0016;

    const fov = 50 + state.warp * 24;
    if (Math.abs(fov - state.fov) > .01) {
      state.fov = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.x = state.mx * .5;
    camera.position.y = -state.my * .3;
    camera.lookAt(0, 0, 0);
  }

  let frame = 0;
  let running = false;
  let announced = false;

  function render(now) {
    frame = 0;
    const dt = Math.min(.05, (now - state.lastT) / 1000);
    state.lastT = now;
    const animate = !reduceQuery.matches;
    if (animate) state.time += dt;
    uniforms.uTime.value = state.time;
    update(dt, animate);
    renderer.render(scene, camera);
    if (!announced) {
      announced = true;
      canvas.classList.add('is-ready');
      window.__fxReady = true;
      dispatchEvent(new CustomEvent('fx:ready'));
    }
    if (running && animate && !document.hidden) frame = requestAnimationFrame(render);
  }

  function wake() {
    running = !reduceQuery.matches && !document.hidden;
    if (!frame) frame = requestAnimationFrame(render);
  }

  addEventListener('resize', () => { resize(); wake(); });
  addEventListener('scroll', () => { if (!running) wake(); }, {passive: true});
  addEventListener('load', () => { measure(); wake(); });
  document.addEventListener('visibilitychange', wake);
  reduceQuery.addEventListener('change', wake);
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
    running = false;
  });
  canvas.addEventListener('webglcontextrestored', wake);

  window.__fx = {state, uniforms, view};
  resize();
  wake();
}

if (canvas) start();

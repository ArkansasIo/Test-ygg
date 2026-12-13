/**
 * Aura Slice starter kit. Served from the Slice's own origin at `/<token>/__aura/kit/kit.js` and imported by Slices as
 * `import { createScene, panel, curveEditor, gradientEditor, fpsMeter, createInput } from 'aura-kit';`.
 *
 * createInput reads keyboard, mouse, gamepad and touch (on-screen controls built from the actions; see "touch controls").
 * It needs the page's import map for `three` and `three/addons/` (the Slice server injects it), uses no network and no
 * workers, and keeps panel values in `window.AuraSlice.state` (persisted by the host). It never touches anything outside
 * the Slice's own document.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

let styled = false;
function injectStyle() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const css = [
    '.aura-panel{position:fixed;top:8px;top:calc(8px + env(safe-area-inset-top,0px));right:8px;z-index:10;width:240px;max-height:calc(100vh - 16px);max-height:calc(100vh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow:auto;box-sizing:border-box;padding:8px;border-radius:8px;background:rgba(18,18,24,.88);color:#e6e6ee;font:12px/1.4 system-ui,sans-serif;border:1px solid rgba(255,255,255,.12)}',
    '.aura-panel *{box-sizing:border-box}',
    '.aura-panel{max-width:40vw}',
    // Narrow touch screen (< NARROW_FRAME_PX): the open panel spans the frame.
    '@media (max-width:519.98px) and (hover:none) and (pointer:coarse){.aura-panel:not(.aura-collapsed){width:min(420px,calc(100vw - 16px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)));max-width:none}}',
    '.aura-panel{color-scheme:dark}',
    '.aura-panel-head{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;margin:0;padding:0 0 4px;border:0;background:none;color:inherit;font:600 12px/1.4 system-ui,sans-serif;cursor:pointer;text-align:left}',
    '.aura-panel-head:focus-visible{outline:2px solid #7aa2ff;outline-offset:2px;border-radius:4px}',
    '.aura-panel-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.aura-panel-chev{flex:none;color:#9a9ab0;transition:transform .12s}',
    '.aura-panel.aura-collapsed{width:auto;min-width:0;overflow:hidden}',
    '.aura-panel.aura-collapsed .aura-panel-head{padding-bottom:0}',
    '.aura-panel.aura-collapsed .aura-panel-chev{transform:rotate(-90deg)}',
    '.aura-panel.aura-collapsed .aura-panel-body{display:none}',
    '.aura-row{display:grid;grid-template-columns:minmax(84px,42%) 1fr;gap:6px;align-items:center;margin:4px 0}',
    '.aura-row.aura-wide{grid-template-columns:1fr}',
    // One shared label column sized to the longest label, capped at the old 42% so the controls are never narrower than before;
    // a label longer than that wraps (2-line clamp below). Row spacing stays 4px (grid items' margins do not collapse).
    // Without subgrid each row keeps its own 42% column.
    "@supports (grid-template-columns:subgrid){.aura-panel-body{display:grid;grid-template-columns:fit-content(42%) minmax(0,1fr);column-gap:6px;row-gap:4px;padding:4px 0}.aura-panel-body>.aura-row{grid-column:1/-1;grid-template-columns:subgrid;margin:0}.aura-panel-body>.aura-row.aura-wide{grid-template-columns:minmax(0,1fr)}}",
    '.aura-row label{color:#b8b8c8;overflow:hidden;overflow-wrap:anywhere;line-height:1.25;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2}',
    '.aura-panel input[type=number],.aura-panel select{width:100%;background:#26262f;color:inherit;border:1px solid #3a3a46;border-radius:4px;padding:2px 4px;font:inherit}',
    '.aura-panel input[type=range]{width:100%;margin:0}',
    '.aura-panel input[type=color]{width:100%;height:22px;padding:0;border:1px solid #3a3a46;border-radius:4px;background:#26262f}',
    '.aura-val{display:flex;gap:6px;align-items:center}.aura-val span{min-width:34px;text-align:right;color:#9a9ab0}',
    '.aura-canvas{display:block;width:100%;border:1px solid #3a3a46;border-radius:4px;background:#1c1c24;touch-action:none;cursor:crosshair}',
    '.aura-fps{position:fixed;left:8px;bottom:8px;z-index:10;padding:2px 6px;border-radius:4px;background:rgba(18,18,24,.8);color:#9be29b;font:11px/1.4 ui-monospace,monospace;pointer-events:none}',
    '.aura-input-hint{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:10;padding:3px 10px;border-radius:999px;background:rgba(18,18,24,.72);color:#e6e6ee;font:12px/1.4 system-ui,sans-serif;pointer-events:none;opacity:.85}',
  ].join('');
  const el = document.createElement('style');
  el.setAttribute('data-aura-kit', '');
  el.textContent = css;
  document.head.appendChild(el);
}

function resolveElement(target, fallbackParent) {
  if (target && target.nodeType === 1) return target;
  if (typeof target === 'string') {
    const found = document.querySelector(target);
    if (found) return found;
  }
  return fallbackParent || document.body;
}

// Scene loops that are running, and the per-frame step of every live createInput() (see "input" below). While a scene
// loop runs it advances the inputs itself, so an `update()` call from the Slice is a no-op instead of a second step that
// would swallow the frame's pressed/released edges.
let activeLoops = 0;
const inputTicks = new Map();

// ---- 3D scene ---------------------------------------------------------------------------------

/**
 * createScene({ container?, background?, camera?: 'perspective'|'orthographic', controls?: 'orbit'|'none', lights?: boolean })
 *   -> { THREE, scene, camera, renderer, controls, onFrame(fn), resize() }
 * `background: null` makes the canvas transparent. `controls` defaults to 'orbit' (the OrbitControls instance, available
 * immediately) and is null for 'none'; disabled, it still aims the camera each frame until the Slice turns the camera itself (then until re-enabled).
 * `dispose()` stops the loop and releases the renderer (and unregisters the scene from the bridge's render facts). `lights` (default true) adds a hemisphere and a directional light;
 * `false` leaves lighting to the caller. `onFrame(fn)` calls `fn(dt, elapsed)` (seconds) before every render; returns an unsubscribe.
 */
export function createScene(options) {
  const opts = options && typeof options === 'object' ? options : {};
  injectStyle();
  let container = opts.container ? resolveElement(opts.container) : null;
  let ownsContainer = false;
  if (!container) {
    container = document.createElement('div');
    container.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;';
    document.body.appendChild(container);
    ownsContainer = true;
  }
  const transparent = opts.background === null;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false, alpha: transparent });
  if (transparent) renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = transparent ? null : new THREE.Color(opts.background === undefined ? 0x0b0b10 : opts.background);

  // Default lighting: one hemisphere + one directional light. `lights: false` leaves the scene empty for the caller.
  if (opts.lights !== false) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444466, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(4, 8, 6);
    scene.add(sun);
  }

  const ortho = opts.camera === 'orthographic';
  const camera = ortho ? new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 1000) : new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(3, 2, 5);
  camera.lookAt(0, 0, 0);

  let disposed = false;
  let controls = null, aimed = null, sliceAims = false; // aimed: the camera's turn after the loop's last update(); sliceAims: the Slice turned it since, while disabled
  if (opts.controls !== 'none') {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    aimed = camera.quaternion.clone();
  }

  function resize() {
    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    if (ortho) {
      const half = 5;
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
    } else {
      camera.aspect = aspect;
    }
    camera.updateProjectionMatrix();
  }
  resize();
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (observer) observer.observe(container);
  window.addEventListener('resize', resize);

  const frameFns = new Set();
  // dt / elapsed come from the animation loop's own timestamp (milliseconds), not from a deprecated three.js timer class.
  let startTime = -1;
  let lastTime = -1;
  activeLoops++;
  renderer.setAnimationLoop((time) => {
    const now = typeof time === 'number' ? time : performance.now();
    if (startTime < 0) {
      startTime = now;
      lastTime = now;
    }
    const dt = Math.max(0, (now - lastTime) / 1000);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;
    // Inputs made with createInput() are advanced here, before the frame callbacks read them.
    for (const tick of Array.from(inputTicks.values())) {
      try {
        tick(now);
      } catch (e) {
        console.error(e);
      }
    }
    for (const fn of Array.from(frameFns)) {
      try {
        fn(dt, elapsed);
      } catch (e) {
        console.error(e);
      }
    }
    if (controls && !(sliceAims = controls.enabled === false && (sliceAims || !camera.quaternion.equals(aimed)))) controls.update(), aimed.copy(camera.quaternion);
    renderer.render(scene, camera);
  });

  const api = {
    THREE,
    scene,
    camera,
    renderer,
    controls,
    onFrame(fn) {
      if (typeof fn !== 'function') return () => {};
      frameFns.add(fn);
      return () => frameFns.delete(fn);
    },
    resize,
    dispose() {
      if (disposed) return;
      disposed = true;
      unregisterScene();
      activeLoops--;
      renderer.setAnimationLoop(null);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', resize);
      frameFns.clear();
      if (controls) controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      if (ownsContainer) container.remove();
    },
  };
  // Lets the bridge report this scene's set-up (tone mapping, environment, shadows, lights, materials) with an agent screenshot; it keeps references only.
  let unregisterScene = () => {};
  const slice = typeof window !== 'undefined' ? window.AuraSlice : undefined;
  if (slice && typeof slice.registerScene === 'function') {
    try {
      unregisterScene = slice.registerScene({ renderer, scene }) || unregisterScene;
    } catch (e) {
      /* a bridge without render facts */
    }
  }
  return api;
}

// ---- curve editor -----------------------------------------------------------------------------

const DEFAULT_CURVE = [
  [0, 0],
  [1, 1],
];

function cleanCurve(points) {
  const list = Array.isArray(points)
    ? points
        .filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
        .map((p) => [clamp(p[0], 0, 1), clamp(p[1], 0, 1)])
    : [];
  if (list.length < 2) return DEFAULT_CURVE.map((p) => p.slice());
  list.sort((a, b) => a[0] - b[0]);
  return list.slice(0, 32);
}

/** Linear interpolation of a curve (`[[x, y], ...]`, x ascending in 0..1) at `t`. */
export function sampleCurve(points, t) {
  const p = cleanCurve(points);
  if (t <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (t <= p[i][0]) {
      const span = p[i][0] - p[i - 1][0] || 1;
      return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (t - p[i - 1][0])) / span;
    }
  }
  return p[p.length - 1][1];
}

/**
 * curveEditor({ value?, width?, height? }) -> { el, value(), setValue(points), sample(t), onChange(fn) }
 * Drag a point to move it, double-click empty space to add one, double-click a point (not the ends) to remove it.
 */
export function curveEditor(options = {}) {
  injectStyle();
  const W = num(options.width, 220);
  const H = num(options.height, 110);
  const canvas = document.createElement('canvas');
  canvas.className = 'aura-canvas';
  canvas.width = W * 2;
  canvas.height = H * 2;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext('2d');
  let points = cleanCurve(options.value);
  let drag = -1;
  const listeners = new Set();
  const toPx = (p) => [p[0] * (canvas.width - 16) + 8, (1 - p[1]) * (canvas.height - 16) + 8];
  const fromEvent = (e) => {
    const r = canvas.getBoundingClientRect();
    return [clamp(((e.clientX - r.left) / r.width) * canvas.width, 8, canvas.width - 8), clamp(((e.clientY - r.top) / r.height) * canvas.height, 8, canvas.height - 8)];
  };
  const toValue = (px) => [(px[0] - 8) / (canvas.width - 16), 1 - (px[1] - 8) / (canvas.height - 16)];
  const nearest = (px) => {
    let best = -1;
    let bestD = 18 * 18;
    points.forEach((p, i) => {
      const q = toPx(p);
      const d = (q[0] - px[0]) ** 2 + (q[1] - px[1]) ** 2;
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    return best;
  };
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#2d2d38';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = 8 + ((canvas.width - 16) * i) / 4;
      const y = 8 + ((canvas.height - 16) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, canvas.height - 8);
      ctx.moveTo(8, y);
      ctx.lineTo(canvas.width - 8, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#7aa2ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    points.forEach((p, i) => {
      const q = toPx(p);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
    ctx.fillStyle = '#e6e6ee';
    for (const p of points) {
      const q = toPx(p);
      ctx.beginPath();
      ctx.arc(q[0], q[1], 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const emit = () => {
    for (const fn of listeners) fn(points.map((p) => p.slice()));
  };
  canvas.addEventListener('pointerdown', (e) => {
    drag = nearest(fromEvent(e));
    if (drag >= 0) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag < 0) return;
    const v = toValue(fromEvent(e));
    const lo = drag === 0 ? 0 : points[drag - 1][0];
    const hi = drag === points.length - 1 ? 1 : points[drag + 1][0];
    // The end points keep their x; the others stay between their neighbours so the curve is always a function of x.
    const x = drag === 0 ? 0 : drag === points.length - 1 ? 1 : clamp(v[0], lo, hi);
    points[drag] = [x, clamp(v[1], 0, 1)];
    draw();
    emit();
  });
  const endDrag = () => {
    drag = -1;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('dblclick', (e) => {
    const px = fromEvent(e);
    const i = nearest(px);
    if (i > 0 && i < points.length - 1) points.splice(i, 1);
    else if (i < 0 && points.length < 32) {
      const v = toValue(px);
      points.push([clamp(v[0], 0, 1), clamp(v[1], 0, 1)]);
      points.sort((a, b) => a[0] - b[0]);
    } else return;
    draw();
    emit();
  });
  draw();
  return {
    el: canvas,
    value: () => points.map((p) => p.slice()),
    setValue(next) {
      points = cleanCurve(next);
      draw();
    },
    sample: (t) => sampleCurve(points, t),
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

// ---- gradient editor --------------------------------------------------------------------------

const DEFAULT_GRADIENT = [
  { t: 0, color: '#000000' },
  { t: 1, color: '#ffffff' },
];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function cleanGradient(stops) {
  const list = Array.isArray(stops)
    ? stops.filter((s) => s && Number.isFinite(s.t) && typeof s.color === 'string' && HEX_RE.test(s.color)).map((s) => ({ t: clamp(s.t, 0, 1), color: s.color.toLowerCase() }))
    : [];
  if (list.length < 2) return DEFAULT_GRADIENT.map((s) => ({ ...s }));
  list.sort((a, b) => a.t - b.t);
  return list.slice(0, 16);
}

const hexToRgb = (hex) => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];
const rgbToHex = (rgb) => `#${rgb.map((c) => Math.round(clamp(c, 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`;

/** Colour of a gradient (`[{ t, color: '#rrggbb' }, ...]`) at `t`, as `[r, g, b]` in 0..1. */
export function sampleGradient(stops, t) {
  const s = cleanGradient(stops);
  if (t <= s[0].t) return hexToRgb(s[0].color);
  for (let i = 1; i < s.length; i++) {
    if (t <= s[i].t) {
      const span = s[i].t - s[i - 1].t || 1;
      const k = (t - s[i - 1].t) / span;
      const a = hexToRgb(s[i - 1].color);
      const b = hexToRgb(s[i].color);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
  }
  return hexToRgb(s[s.length - 1].color);
}

/**
 * gradientEditor({ value?, width? }) -> { el, value(), setValue(stops), sample(t), onChange(fn) }
 * Click the bar to add a stop, drag a stop to move it, click a stop to recolour it, double-click a stop to remove it.
 */
export function gradientEditor(options = {}) {
  injectStyle();
  const wrap = document.createElement('div');
  const canvas = document.createElement('canvas');
  canvas.className = 'aura-canvas';
  canvas.width = num(options.width, 220) * 2;
  canvas.height = 56;
  canvas.style.height = '28px';
  const picker = document.createElement('input');
  picker.type = 'color';
  picker.style.cssText = 'position:absolute;width:0;height:0;opacity:0;pointer-events:none;';
  wrap.style.position = 'relative';
  wrap.append(canvas, picker);
  const ctx = canvas.getContext('2d');
  let stops = cleanGradient(options.value);
  let drag = -1;
  let moved = false;
  let editing = -1;
  const listeners = new Set();
  const emit = () => {
    for (const fn of listeners) fn(stops.map((s) => ({ ...s })));
  };
  const xOf = (t) => 8 + t * (canvas.width - 16);
  const tOf = (e) => {
    const r = canvas.getBoundingClientRect();
    return clamp((((e.clientX - r.left) / r.width) * canvas.width - 8) / (canvas.width - 16), 0, 1);
  };
  const nearest = (t) => {
    let best = -1;
    let bestD = 0.05;
    stops.forEach((s, i) => {
      const d = Math.abs(s.t - t);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    return best;
  };
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const g = ctx.createLinearGradient(8, 0, canvas.width - 8, 0);
    for (const s of stops) g.addColorStop(s.t, s.color);
    ctx.fillStyle = g;
    ctx.fillRect(8, 6, canvas.width - 16, canvas.height - 18);
    for (const s of stops) {
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#e6e6ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xOf(s.t), canvas.height - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  canvas.addEventListener('pointerdown', (e) => {
    const t = tOf(e);
    drag = nearest(t);
    moved = false;
    if (drag >= 0) canvas.setPointerCapture(e.pointerId);
    else if (stops.length < 16) {
      stops.push({ t, color: rgbToHex(sampleGradient(stops, t)) });
      stops.sort((a, b) => a.t - b.t);
      draw();
      emit();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag < 0) return;
    moved = true;
    const lo = drag === 0 ? 0 : stops[drag - 1].t;
    const hi = drag === stops.length - 1 ? 1 : stops[drag + 1].t;
    stops[drag] = { ...stops[drag], t: clamp(tOf(e), lo, hi) };
    draw();
    emit();
  });
  canvas.addEventListener('pointerup', () => {
    if (drag >= 0 && !moved) {
      editing = drag;
      picker.value = stops[drag].color;
      picker.click();
    }
    drag = -1;
  });
  canvas.addEventListener('pointercancel', () => {
    drag = -1;
  });
  canvas.addEventListener('dblclick', (e) => {
    const i = nearest(tOf(e));
    if (i >= 0 && stops.length > 2) {
      stops.splice(i, 1);
      draw();
      emit();
    }
  });
  picker.addEventListener('input', () => {
    if (editing < 0 || !stops[editing] || !HEX_RE.test(picker.value)) return;
    stops[editing] = { ...stops[editing], color: picker.value.toLowerCase() };
    draw();
    emit();
  });
  draw();
  return {
    el: wrap,
    value: () => stops.map((s) => ({ ...s })),
    setValue(next) {
      stops = cleanGradient(next);
      draw();
    },
    sample: (t) => sampleGradient(stops, t),
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

// ---- chrome placement -------------------------------------------------------------------------

// The fps meter and the focus hint take the first of a few candidate spots that covers neither the Slice's own content
// (text, controls, images, svg; canvases do not count) nor other kit chrome (the panel included). Cost: one pass over at
// most CHROME_SCAN_MAX elements per placement, run on creation (now and after two frames, once layout settled), on a
// debounced window resize and when a panel is added, removed or collapsed. Never per frame, no MutationObserver.
const CHROME_INSET = 8;
const CHROME_GAP = 4;
const CHROME_SCAN_MAX = 600;
const CHROME_SELECTOR = '.aura-panel,.aura-fps,.aura-input-hint,.aura-touch';
const CONTENT_TAGS = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A', 'LABEL', 'SUMMARY', 'IMG', 'SVG', 'VIDEO', 'IFRAME']);
const SKIP_TAGS = new Set(['HTML', 'HEAD', 'BODY', 'CANVAS', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'LINK', 'META', 'TITLE']);

const isEmptyRect = (r) => !r || !(r.width > 0 && r.height > 0);

const hasOwnText = (e) => {
  for (const node of e.childNodes) if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim()) return true;
  return false;
};

/** The box of an element's own text (child elements and canvases excluded); falls back to the element's box. */
function ownTextRect(e) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  try {
    for (const node of e.childNodes) {
      if (node.nodeType !== 3 || !node.nodeValue || !node.nodeValue.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (isEmptyRect(r)) continue;
      left = Math.min(left, r.left);
      top = Math.min(top, r.top);
      right = Math.max(right, r.right);
      bottom = Math.max(bottom, r.bottom);
    }
  } catch (err) {
    /* no Range support: the element's box will do */
  }
  // Same shape as a DOMRect (width / height too): isEmptyRect() reads them, so a rect without them would be dropped as empty.
  if (right > left && bottom > top) return { left, top, right, bottom, width: right - left, height: bottom - top };
  return e.getBoundingClientRect();
}

/** Boxes (viewport coordinates) a kit chrome element must stay clear of. `self` is never one of them. */
function busyRects(self, chromeOnly = false) {
  const out = [];
  const add = (r) => {
    if (!isEmptyRect(r)) out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  };
  for (const c of document.querySelectorAll(CHROME_SELECTOR)) if (c !== self) add(c.getBoundingClientRect());
  if (chromeOnly) return out;
  const all = document.body ? document.body.querySelectorAll('*') : [];
  const n = Math.min(all.length, CHROME_SCAN_MAX);
  for (let i = 0; i < n; i++) {
    const e = all[i];
    const tag = e.tagName.toUpperCase();
    if (SKIP_TAGS.has(tag) || e === self) continue;
    if (!CONTENT_TAGS.has(tag) && !hasOwnText(e)) continue;
    if (typeof e.closest === 'function' && e.closest(CHROME_SELECTOR)) continue;
    const box = e.getBoundingClientRect();
    if (isEmptyRect(box)) continue;
    const cs = typeof getComputedStyle === 'function' ? getComputedStyle(e) : null;
    if (cs && (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0')) continue;
    add(CONTENT_TAGS.has(tag) ? box : ownTextRect(e));
  }
  return out;
}

/** Spots: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top' | 'bottom' (the last two are centred). */
const spotParts = (spot) => (spot.includes('-') ? spot.split('-') : [spot, 'center']);

function spotRect(spot, w, h, vw, vh, bottomInset) {
  const [v, hz] = spotParts(spot);
  const left = hz === 'left' ? CHROME_INSET : hz === 'right' ? vw - CHROME_INSET - w : (vw - w) / 2;
  const top = v === 'top' ? CHROME_INSET : vh - bottomInset - h;
  return { left, top, right: left + w, bottom: top + h };
}

function applySpot(el, spot, bottomInset) {
  const [v, hz] = spotParts(spot);
  el.style.top = v === 'top' ? CHROME_INSET + 'px' : 'auto';
  el.style.bottom = v === 'bottom' ? bottomInset + 'px' : 'auto';
  el.style.left = hz === 'left' ? CHROME_INSET + 'px' : hz === 'center' ? '50%' : 'auto';
  el.style.right = hz === 'right' ? CHROME_INSET + 'px' : 'auto';
  el.style.transform = hz === 'center' ? 'translateX(-50%)' : 'none';
}

/**
 * Moves `el` to the first of `spots` that is free (the first spot when none is). `size` is used until `el` has a box.
 * `chromeOnly` makes only other kit chrome count (a pinned element ignores the Slice's own content).
 */
function autoPlace(el, spots, size, bottomInset, chromeOnly = false) {
  const box = el.getBoundingClientRect();
  const w = box && box.width > 0 ? box.width : size[0];
  const h = box && box.height > 0 ? box.height : size[1];
  const vw = window.innerWidth || document.documentElement.clientWidth || 0;
  const vh = window.innerHeight || document.documentElement.clientHeight || 0;
  const busy = busyRects(el, chromeOnly);
  let chosen = spots[0];
  for (const spot of spots) {
    const r = spotRect(spot, w, h, vw, vh, bottomInset);
    const clash = busy.some(
      (o) => r.left < o.right + CHROME_GAP && r.right > o.left - CHROME_GAP && r.top < o.bottom + CHROME_GAP && r.bottom > o.top - CHROME_GAP,
    );
    if (!clash) {
      chosen = spot;
      break;
    }
  }
  applySpot(el, chosen, bottomInset);
  return chosen;
}

// Every auto-placed element's re-place function. One debounced resize listener serves them all.
const placers = new Set();
let relayoutTimer = 0;
let resizeBound = false;

function runPlacers() {
  relayoutTimer = 0;
  for (const fn of Array.from(placers)) fn();
}

/** Re-places every auto-placed chrome element once things have been quiet for `delay` ms. */
function requestRelayout(delay) {
  if (!placers.size || typeof window === 'undefined') return;
  clearTimeout(relayoutTimer);
  relayoutTimer = setTimeout(runPlacers, delay);
}
const onChromeResize = () => requestRelayout(150);

// Late passes for a HUD the Slice builds after the kit: once at window `load`, once fonts are ready (text moves when they
// load) and a last one each after these delays. A fixed, small number of passes: nothing here repeats or runs per frame.
const LATE_PLACE_MS = [500, 2000];

/**
 * Places now, after two frames (layout settled), at window `load`, when `document.fonts` is ready and at LATE_PLACE_MS;
 * returns an unregister function that cancels everything still pending.
 */
function registerPlacer(fn) {
  placers.add(fn);
  if (!resizeBound) {
    resizeBound = true;
    window.addEventListener('resize', onChromeResize);
  }
  const rerun = () => {
    if (placers.has(fn)) fn();
  };
  const timers = [];
  let onLoad = null;
  fn();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      requestAnimationFrame(rerun);
    });
  }
  if (document.readyState !== 'complete') {
    const handler = () => {
      window.removeEventListener('load', handler);
      onLoad = null;
      rerun();
    };
    onLoad = handler;
    window.addEventListener('load', handler);
  }
  try {
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') document.fonts.ready.then(rerun, () => {});
  } catch (err) {
    /* no font loading API */
  }
  for (const ms of LATE_PLACE_MS) timers.push(setTimeout(rerun, ms));
  return () => {
    placers.delete(fn);
    for (const t of timers) clearTimeout(t);
    if (onLoad) window.removeEventListener('load', onLoad);
    onLoad = null;
    if (!placers.size) {
      clearTimeout(relayoutTimer);
      relayoutTimer = 0;
      if (resizeBound) window.removeEventListener('resize', onChromeResize);
      resizeBound = false;
    }
  };
}

// ---- parameter panel --------------------------------------------------------------------------

const STATE_PREFIX = 'panel:';
/** Key prefix (after `panel:`) of the state key where a panel remembers that the user collapsed / expanded it. */
const COLLAPSED_KEY = '__collapsed';
let panelSeq = 0;
/** A frame narrower than this (px) starts with its panel collapsed, unless the user already chose. */
const NARROW_FRAME_PX = 520;
const PANEL_POSITIONS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];
/** A select's options as an array: a lone string is one option, anything else that is not an array is none. */
function optionsOf(item) {
  if (Array.isArray(item.options)) return item.options;
  return typeof item.options === 'string' ? [item.options] : [];
}
const optionValue = (o) => (o !== null && typeof o === 'object' ? o.value : o);
const optionLabel = (o) => (o !== null && typeof o === 'object' ? (o.label === undefined ? String(o.value) : o.label) : String(o));

function defaultFor(item) {
  if (item.default !== undefined) return item.default;
  switch (item.type) {
    case 'toggle':
      return false;
    case 'color':
      return '#ffffff';
    case 'select':
      return optionsOf(item).length ? optionValue(optionsOf(item)[0]) : '';
    case 'curve':
      return DEFAULT_CURVE.map((p) => p.slice());
    case 'gradient':
      return DEFAULT_GRADIENT.map((s) => ({ ...s }));
    default:
      return num(item.min, 0);
  }
}

function coerce(item, raw) {
  switch (item.type) {
    case 'number':
    case 'range': {
      const v = num(typeof raw === 'string' ? parseFloat(raw) : raw, num(defaultFor(item), 0));
      return clamp(v, num(item.min, -Infinity), num(item.max, Infinity));
    }
    case 'toggle':
      return Boolean(raw);
    case 'color':
      return typeof raw === 'string' && HEX_RE.test(raw) ? raw.toLowerCase() : defaultFor(item);
    case 'select': {
      const values = optionsOf(item).map(optionValue);
      return values.some((v) => v === raw) ? raw : defaultFor(item);
    }
    case 'curve':
      return cleanCurve(raw);
    case 'gradient':
      return cleanGradient(raw);
    default:
      return raw;
  }
}

/**
 * panel([{ key, label, type: 'number'|'range'|'toggle'|'color'|'select'|'curve'|'gradient', default, min?, max?, step?, options? }],
 *       { position?: 'top-right'|'top-left'|'bottom-right'|'bottom-left', collapsed?: boolean, title?: string, container? })
 *   -> { el, values, get(key), set(key, value), onChange(fn), ready, reset(), destroy() }
 * `values` always holds the current value of every key (read it every frame). `onChange(fn)` calls
 * `fn(values, key, value)`. Values are saved to `AuraSlice.state` under `panel:<key>` (the host persists them) and
 * restored when the page loads; `ready` resolves once restoring has finished (and has fired onChange for any
 * restored value that differs from the default).
 * The panel has a header with a collapse toggle (a button; state remembered in `AuraSlice.state` under its own key
 * `panel:__collapsed:t:<title>` or `panel:__collapsed:i:<index>`, one state key per panel).
 * It starts collapsed in a frame narrower than 520 px (until the user chooses) and is never wider than 40% of the frame,
 * except on a narrow touch screen, where it opens across the frame (8 px margins, max 420 px). Edges clear safe areas.
 * Place it with `position` so it does not cover the Slice's own header, tabs or HUD; `collapsed` sets the initial state.
 */
export function panel(spec, options = {}) {
  injectStyle();
  const items = (Array.isArray(spec) ? spec : []).filter(
    (i) => i && typeof i.key === 'string' && i.key.length > 0 && i.key.length < 100 && !i.key.startsWith(COLLAPSED_KEY),
  );
  const root = document.createElement('div');
  root.className = 'aura-panel';
  const position = PANEL_POSITIONS.includes(options.position) ? options.position : 'top-right';
  root.setAttribute('data-aura-pos', position);
  // Default is top-right, which the CSS already places. Others override the edges inline.
  if (position !== 'top-right') {
    const [v, h] = position.split('-');
    // Inside the safe areas; the plain length stays where env() is unknown.
    const edge = (prop, px) => {
      root.style[prop] = px;
      root.style[prop] = `calc(${px} + env(safe-area-inset-${prop},0px))`;
    };
    if (v === 'top') edge('top', '8px');
    else root.style.top = 'auto';
    // bottom-left sits above the fpsMeter (bottom-left, ~22 px tall).
    if (v === 'bottom') edge('bottom', h === 'left' ? '36px' : '8px');
    else root.style.bottom = 'auto';
    root.style.left = h === 'left' ? '8px' : 'auto';
    root.style.right = h === 'right' ? '8px' : 'auto';
  }
  // One state key per panel: the title when there is one, else the panel's index on the page (stable across reloads).
  const slug = typeof options.title === 'string' ? options.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) : '';
  const collapsedKey = COLLAPSED_KEY + ':' + (slug ? 't:' + slug : 'i:' + document.querySelectorAll('.aura-panel').length);
  const head = document.createElement('button');
  head.type = 'button';
  head.className = 'aura-panel-head';
  const titleEl = document.createElement('span');
  titleEl.className = 'aura-panel-title';
  titleEl.textContent = typeof options.title === 'string' && options.title ? options.title.slice(0, 60) : 'Settings';
  const chev = document.createElement('span');
  chev.className = 'aura-panel-chev';
  chev.setAttribute('aria-hidden', 'true');
  chev.textContent = '\u25BE';
  head.append(titleEl, chev);
  const body = document.createElement('div');
  body.className = 'aura-panel-body';
  body.id = 'aura-panel-body-' + panelSeq++;
  head.setAttribute('aria-controls', body.id);
  root.append(head, body);
  // null until the user (or a restored choice) decides; until then the option / frame width decide.
  let chosen = null;
  const frameWidth = () => (typeof window !== 'undefined' && Number.isFinite(window.innerWidth) ? window.innerWidth : Infinity);
  let initial = typeof options.collapsed === 'boolean' ? options.collapsed : null;
  const autoCollapsed = () => (initial !== null ? initial : frameWidth() < NARROW_FRAME_PX);
  let collapsed = false;
  function applyCollapsed() {
    collapsed = chosen === null ? autoCollapsed() : chosen;
    root.classList.toggle('aura-collapsed', collapsed);
    head.setAttribute('aria-expanded', String(!collapsed));
    head.title = collapsed ? 'Expand' : 'Collapse';
    body.hidden = collapsed;
    requestRelayout(30);
  }
  head.addEventListener('click', (e) => {
    chosen = !collapsed;
    applyCollapsed();
    saveCollapsed();
    // A pointer click must not leave the button focused: Space / Enter belong to the Slice (a keyboard activation keeps focus).
    if (e && e.detail > 0) head.blur();
  });
  const onResize = () => {
    if (chosen === null) applyCollapsed();
  };
  if (typeof window !== 'undefined') window.addEventListener('resize', onResize);
  applyCollapsed();
  const parent = resolveElement(options.container, document.body);
  const values = {};
  const controls = new Map();
  const listeners = new Set();
  const saveTimers = new Map();
  const touched = new Set();
  let restoredDone = false;
  const slice = typeof window !== 'undefined' ? window.AuraSlice : undefined;

  const saveFns = new Map();
  function writeSave(key) {
    clearTimeout(saveTimers.get(key));
    saveTimers.delete(key);
    const read = saveFns.get(key);
    saveFns.delete(key);
    if (!read || !slice || !slice.state) return Promise.resolve();
    return Promise.resolve(slice.state.set(STATE_PREFIX + key, read())).catch(() => {});
  }
  function scheduleSave(key, read) {
    if (!slice || !slice.state) return;
    clearTimeout(saveTimers.get(key));
    saveFns.set(key, read);
    saveTimers.set(
      key,
      setTimeout(() => {
        // A save the Slice's own set()/reset() queued before the saved values were applied must not write the stale value over
        // them: it waits for the restore and then writes whatever the value is by then. Real input and the collapsed choice
        // write at once; a flush (the page is about to reload) always writes at once.
        if (!restoredDone && key !== collapsedKey && !touched.has(key)) void ready.then(() => writeSave(key));
        else writeSave(key);
      }, 200),
    );
  }
  /** Writes every debounced save now (the host asks for this before it reloads the page). */
  const flushNow = () => Promise.all(Array.from(saveFns.keys()).map(writeSave));
  const unregisterFlush = slice && typeof slice.registerFlush === 'function' ? slice.registerFlush(flushNow) : () => {};
  const save = (item) => scheduleSave(item.key, () => values[item.key]);
  const saveCollapsed = () => scheduleSave(collapsedKey, () => chosen);
  // fromUser: schedule a save. byInput: a real DOM input (never the Slice's own set()/reset()): the restore must not overwrite it.
  function commit(item, raw, fromUser, byInput) {
    const value = coerce(item, raw);
    const changed = JSON.stringify(values[item.key]) !== JSON.stringify(value);
    values[item.key] = value;
    // A value the user chose with the controls is never overwritten by the saved one still being restored (the Slice's own
    // set()/reset() are not user input: they keep the old semantics and the restore applies after them).
    if (byInput) touched.add(item.key);
    if (!changed) return;
    if (fromUser) save(item);
    for (const fn of listeners) {
      try {
        fn(values, item.key, value);
      } catch (e) {
        console.error(e);
      }
    }
  }

  for (const item of items) {
    values[item.key] = coerce(item, defaultFor(item));
    const row = document.createElement('div');
    row.className = 'aura-row';
    const label = document.createElement('label');
    label.textContent = item.label === undefined ? item.key : String(item.label);
    label.title = label.textContent;
    row.appendChild(label);
    let setControl = () => {};
    if (item.type === 'range' || item.type === 'number') {
      const input = document.createElement('input');
      input.type = item.type === 'range' ? 'range' : 'number';
      if (item.min !== undefined) input.min = String(item.min);
      if (item.max !== undefined) input.max = String(item.max);
      input.step = item.step === undefined ? 'any' : String(item.step);
      if (item.type === 'range') {
        const box = document.createElement('div');
        box.className = 'aura-val';
        const readout = document.createElement('span');
        box.append(input, readout);
        row.appendChild(box);
        setControl = (v) => {
          input.value = String(v);
          readout.textContent = String(Math.round(v * 1000) / 1000);
        };
      } else {
        row.appendChild(input);
        setControl = (v) => {
          input.value = String(v);
        };
      }
      input.addEventListener('input', () => {
        if (input.value === '') return;
        commit(item, input.value, true, true);
        setControl(values[item.key]);
      });
    } else if (item.type === 'toggle') {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.addEventListener('change', () => commit(item, input.checked, true, true));
      row.appendChild(input);
      setControl = (v) => {
        input.checked = Boolean(v);
      };
    } else if (item.type === 'color') {
      const input = document.createElement('input');
      input.type = 'color';
      input.addEventListener('input', () => commit(item, input.value, true, true));
      row.appendChild(input);
      setControl = (v) => {
        input.value = v;
      };
    } else if (item.type === 'select') {
      const select = document.createElement('select');
      optionsOf(item).forEach((o, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = optionLabel(o);
        select.appendChild(opt);
      });
      select.addEventListener('change', () => commit(item, optionValue(optionsOf(item)[Number(select.value)]), true, true));
      row.appendChild(select);
      setControl = (v) => {
        const i = optionsOf(item).findIndex((o) => optionValue(o) === v);
        select.value = String(Math.max(0, i));
      };
    } else if (item.type === 'curve' || item.type === 'gradient') {
      row.className = 'aura-row aura-wide';
      const editor = item.type === 'curve' ? curveEditor({ value: values[item.key] }) : gradientEditor({ value: values[item.key] });
      editor.onChange((v) => commit(item, v, true, true));
      row.appendChild(editor.el);
      setControl = (v) => editor.setValue(v);
    } else {
      // An unknown control type is skipped, and leaves no value behind.
      delete values[item.key];
      continue;
    }
    setControl(values[item.key]);
    controls.set(item.key, { item, setControl });
    body.appendChild(row);
  }
  parent.appendChild(root);

  const ready = (async () => {
    try {
      if (!slice || !slice.state || typeof slice.ready !== 'function') return;
      await slice.ready();
      const savedCollapsed = await slice.state.get(STATE_PREFIX + collapsedKey);
      if (savedCollapsed && typeof savedCollapsed.value === 'boolean' && chosen === null) {
        chosen = savedCollapsed.value;
        applyCollapsed();
      }
      // allSettled: the marker means every key was attempted, even when one read fails.
      const results = await Promise.allSettled(
        items.map(async (item) => {
          const ctl = controls.get(item.key);
          if (!ctl || touched.has(item.key)) return;
          const res = await slice.state.get(STATE_PREFIX + item.key);
          // The user may have moved the control while the read was in flight.
          if (!res || res.value === null || res.value === undefined || touched.has(item.key)) return;
          commit(item, res.value, false);
          ctl.setControl(values[item.key]);
        }),
      );
      const failed = results.find((r) => r.status === 'rejected');
      if (failed) console.warn('aura-kit: could not restore every panel value', failed.reason);
    } catch (e) {
      console.warn('aura-kit: could not restore panel values', e);
    } finally {
      // Saved values are applied (or there was nothing to apply, or it failed): waiters never hang.
      restoredDone = true;
      root.setAttribute('data-aura-restored', 'true');
    }
  })();

  return {
    el: root,
    values,
    ready,
    restored: ready,
    get: (key) => values[key],
    set(key, value) {
      const ctl = controls.get(key);
      if (!ctl) return;
      commit(ctl.item, value, true);
      ctl.setControl(values[key]);
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    reset() {
      for (const [key, ctl] of controls) {
        commit(ctl.item, defaultFor(ctl.item), true);
        ctl.setControl(values[key]);
      }
    },
    /**
     * Sets the panel's DEFAULT state (collapsed or expanded), like options.collapsed. A choice the user made, or one
     * restored from AuraSlice.state, always wins, so calling this at startup never overrides it. Not persisted.
     */
    setCollapsed(value) {
      if (chosen !== null) return;
      initial = Boolean(value);
      applyCollapsed();
    },
    flush: flushNow,
    isCollapsed: () => collapsed,
    destroy() {
      for (const t of saveTimers.values()) clearTimeout(t);
      unregisterFlush();
      if (typeof window !== 'undefined') window.removeEventListener('resize', onResize);
      root.remove();
      requestRelayout(30);
      listeners.clear();
    },
  };
}

// ---- fps meter --------------------------------------------------------------------------------

const HINT_SPOTS = ['top', 'bottom', 'top-left', 'bottom-left'];
const HINT_BOTTOM = 14;
const FPS_SPOTS = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];

/**
 * fpsMeter({ container?, position? }) -> { el, destroy() }: a small frames-per-second readout, updated four times a second.
 * position: 'auto' (default) takes the first of bottom-left, bottom-right, top-left, top-right that covers neither the
 * Slice's own content nor the kit panel (re-placed on resize and when a panel collapses); an explicit corner is used as is.
 * Only add it when the user wants an FPS readout: slice_screenshot reports fps on its own.
 */
export function fpsMeter(options = {}) {
  injectStyle();
  const el = document.createElement('div');
  el.className = 'aura-fps';
  el.textContent = '-- fps';
  resolveElement(options.container, document.body).appendChild(el);
  const explicit = FPS_SPOTS.includes(options.position) ? options.position : null;
  let unplace = () => {};
  if (explicit) applySpot(el, explicit, CHROME_INSET);
  else unplace = registerPlacer(() => autoPlace(el, FPS_SPOTS, [60, 20], CHROME_INSET));
  let frames = 0;
  let last = performance.now();
  let raf = 0;
  const tick = (now) => {
    frames++;
    if (now - last >= 250) {
      el.textContent = `${Math.round((frames * 1000) / (now - last))} fps`;
      frames = 0;
      last = now;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return {
    el,
    destroy() {
      cancelAnimationFrame(raf);
      unplace();
      el.remove();
    },
  };
}

// ---- input ------------------------------------------------------------------------------------

const AXIS_ON = 0.5;
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.length > 0) : []);
const intList = (v) => (Array.isArray(v) ? v.filter((x) => Number.isInteger(x) && x >= 0) : []);

function deadzoned(value, zone) {
  const a = Math.abs(value);
  if (!(a > zone)) return 0;
  return Math.sign(value) * Math.min(1, (a - zone) / (1 - zone));
}

function isEditable(target) {
  const tag = target && typeof target.tagName === 'string' ? target.tagName.toUpperCase() : '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target && target.isContentEditable);
}

// ---- touch controls (part of createInput) -------------------------------------------------------

// On-screen controls built from the action map, so a Slice written for keyboard, mouse and gamepad plays on a phone
// unchanged. They are built the first time a finger touches the page (at once on a touch-first device): until then nothing
// below runs and nothing is added to the page.
const TOUCH_MOUSE_MS = 800; // a mouse event this soon after a touch is the browser replaying the tap, not a mouse
const TOUCH_TRAVEL = 40; // px from a stick's centre to full deflection (at full size)
// The controls are drawn for a page whose shorter side is at least TOUCH_FULL_SIDE px (a phone, a desktop frame). In a
// smaller frame (a preview inside another page) they shrink with that side, down to TOUCH_MIN_SCALE, so a stick does not
// cover a third of the picture. At full size nothing differs: no property is set and every length is the px it always was.
const TOUCH_FULL_SIDE = 360;
const TOUCH_MIN_SCALE = 0.5;
const TOUCH_SCALE_VAR = '--aura-touch-scale';
const TOUCH_MAX_BUTTONS = 8;
const TOUCH_DIRS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
const TOUCH_PAD_DIRS = { 12: 'u', 13: 'd', 14: 'l', 15: 'r' };
const TOUCH_OPPOSITE = { l: 'r', r: 'l', u: 'd', d: 'u' };
// A stick reports x (right is +1) and y (DOWN is +1, as on a gamepad); these read one direction of it.
const TOUCH_READ = { r: (x) => x, l: (x) => -x, d: (x, y) => y, u: (x, y) => -y };

/** The size of the touch controls for a page of this width and height: 1 from TOUCH_FULL_SIDE up, never under TOUCH_MIN_SCALE. */
function touchScaleFor(width, height) {
  const side = Math.min(num(width, 0), num(height, 0));
  return side > 0 ? clamp(side / TOUCH_FULL_SIDE, TOUCH_MIN_SCALE, 1) : 1;
}
// The scale in use. The stylesheet reads it from TOUCH_SCALE_VAR on the root (absent = 1); a stick reads it for its travel.
let touchScale = 1;
/** Sizes the controls to the page as it is now (called when they are put in the page, and on every resize after that). */
function syncTouchScale() {
  const root = document.documentElement;
  const next = touchScaleFor(window.innerWidth || (root && root.clientWidth) || 0, window.innerHeight || (root && root.clientHeight) || 0);
  if (next === touchScale) return;
  touchScale = next;
  if (!root) return;
  if (next < 1) root.style.setProperty(TOUCH_SCALE_VAR, String(Math.round(next * 1000) / 1000));
  else root.style.removeProperty(TOUCH_SCALE_VAR);
}

let touchStyled = false;
function injectTouchStyle() {
  if (touchStyled) return;
  touchStyled = true;
  // Every length of the controls is its full-size px times the scale; with no scale set, calc(Npx*1) is Npx.
  const px = (n) => `calc(${n}px*var(${TOUCH_SCALE_VAR},1))`;
  const inset = (n, side) => `calc(${n}px*var(${TOUCH_SCALE_VAR},1) + env(safe-area-inset-${side},0px))`;
  const el = document.createElement('style');
  el.setAttribute('data-aura-kit', 'touch');
  el.textContent = [
    '.aura-touch{position:fixed;z-index:9;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}',
    `.aura-touch-stick{bottom:${inset(20, 'bottom')};width:${px(120)};height:${px(120)};box-sizing:border-box;border-radius:50%;background:rgba(18,18,24,.35);border:1px solid rgba(255,255,255,.28)}`,
    `.aura-touch-stick[data-aura-touch=left]{left:${inset(20, 'left')}}`,
    `.aura-touch-stick[data-aura-touch=right]{right:${inset(20, 'right')}}`,
    `.aura-touch-knob{position:absolute;left:50%;top:50%;width:${px(52)};height:${px(52)};margin:${px(-26)} 0 0 ${px(-26)};border-radius:50%;background:rgba(230,230,238,.5);pointer-events:none}`,
    `.aura-touch-buttons{right:${inset(16, 'right')};bottom:${inset(16, 'bottom')};display:flex;flex-flow:row-reverse wrap-reverse;gap:${px(10)};max-width:min(${px(200)},46vw)}`,
    `.aura-touch-buttons.aura-raised{bottom:${inset(152, 'bottom')}}`,
    // The label stays readable in a small frame: its text never goes under 9px.
    `.aura-touch-btn{display:flex;align-items:center;justify-content:center;width:${px(60)};height:${px(60)};padding:${px(4)};box-sizing:border-box;border-radius:50%;overflow:hidden;text-align:center;overflow-wrap:anywhere;background:rgba(18,18,24,.5);border:1px solid rgba(255,255,255,.3);color:#e6e6ee;font:600 max(9px,${px(11)})/1.1 system-ui,sans-serif}`,
    '.aura-touch-btn.aura-on,.aura-on>.aura-touch-knob{background:rgba(122,162,255,.7)}',
  ].join('');
  document.head.appendChild(el);
  // While controls are in the page they follow its size (a preview frame that grows to full screen, a phone that turns).
  window.addEventListener('resize', () => {
    for (const part of touchParts.values()) if (part.users.size) return syncTouchScale();
  });
}

/** Whether the device's main pointer is a finger (a phone or tablet), so the controls show before the first touch. */
function touchFirst() {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches === true;
  } catch (e) {
    return false;
  }
}

/** 'fireLaser' / 'fire_laser' -> 'Fire Laser' (at most 12 characters): the default text of a touch button. */
function touchLabel(name) {
  const text = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().slice(0, 12).trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Every createInput on a page shares these elements (a stick per side, one box of buttons and one button per action name
// and label), so two inputs that both steer with the keys drive one stick, and both jump from one Jump button, instead of
// stacking two. A part is in the page while some input shows it (`users`) and lit while some input's pointer is on it (`held`).
const touchParts = new Map(); // 'left' | 'right' | 'buttons' -> { el, knob, users, held }
const touchButtons = new Map(); // action name, value and label -> { el, users, held }
function touchPart(key) {
  let part = touchParts.get(key);
  if (!part) {
    const el = document.createElement('div');
    el.className = key === 'buttons' ? 'aura-touch aura-touch-buttons' : 'aura-touch aura-touch-stick';
    el.setAttribute('data-aura-touch', key);
    let knob = null;
    if (key !== 'buttons') {
      knob = document.createElement('div');
      knob.className = 'aura-touch-knob';
      el.appendChild(knob);
    }
    part = { el, knob, users: new Set(), held: new Set() };
    touchParts.set(key, part);
  }
  return part;
}
/** The button of one touchPlan entry: the same element for every input that has an action of that name with that label. */
function touchButton(b) {
  const key = b.name + '\n' + b.value + '\n' + b.label;
  let part = touchButtons.get(key);
  if (!part) {
    const el = document.createElement('div');
    el.className = 'aura-touch-btn';
    el.textContent = b.label;
    el.setAttribute('data-aura-action', b.name);
    part = { el, users: new Set(), held: new Set() };
    touchButtons.set(key, part);
  }
  return part;
}
/** Records whether `user` (an input) shows `part`, keeps the part in `parent` while anyone does, and lifts the buttons clear of a right stick. */
function touchUse(part, user, on, parent) {
  if (on) part.users.add(user);
  else part.users.delete(user);
  if (!part.users.size) part.el.remove();
  else if (!part.el.parentNode) (parent || document.body).appendChild(part.el);
  const box = touchParts.get('buttons');
  const right = touchParts.get('right');
  if (box) box.el.classList.toggle('aura-raised', Boolean(right && right.users.size));
}
// While a finger on the page is some input's game input, the browser must not pan or zoom the page under it instead:
// `touch-action: none` on the root for as long as any such input shows its controls, then back to what it was.
const touchPanUsers = new Set();
let touchPanWas = '';
function touchLockPan(user, on) {
  const root = document.documentElement;
  const had = touchPanUsers.size > 0;
  if (on) touchPanUsers.add(user);
  else touchPanUsers.delete(user);
  const has = touchPanUsers.size > 0;
  if (has === had || !root) return;
  if (has) touchPanWas = root.style.touchAction || '';
  root.style.touchAction = has ? 'none' : touchPanWas;
}

/**
 * Maps createInput's actions onto touch controls: { sticks: [left, right], buttons, look, tap }. An action with
 * `touch: false` is left out of all of it: no control, and no finger on the page drives it.
 * - A stick is a list of { name, read(x, y), flat }: WASD keys and gamepad axes 0 / 1 go to the left stick, the arrow keys and
 *   axes 2 / 3 to the right one (to the left one when it would be the only stick). An `axis` action follows the stick
 *   (-1..1); an action whose keys (and d-pad buttons) all mean one direction is down while the stick leans that way.
 * - Every other action that a key, a gamepad button or a mouse button can press gets a button: { name, value, label }, in
 *   the order the actions were written, at most TOUCH_MAX_BUTTONS. An axis no stick can drive gets a "-" and a "+" button;
 *   an action whose button (or pair) no longer fits gets none, so an axis is never left with half a pair.
 * - `look`: an axis reads the mouse, so dragging a finger over the page turns it (as moving the mouse does).
 * - `tap`: no axis reads the mouse (not even one that opted out: its Slice drags the page itself) and an action uses the
 *   left button, so a finger on the page is the left mouse button, and a left-button-only action needs no button of its own.
 */
function touchPlan(defs) {
  const sticks = [[], []];
  const buttons = [];
  const add = (...list) => {
    if (buttons.length + list.length <= TOUCH_MAX_BUTTONS) buttons.push(...list);
  };
  let mouse = false;
  let look = false;
  let tap = false;
  for (const def of defs.values()) {
    const on = def.touch !== false;
    if (def.axis && def.axis.mouse) {
      mouse = true;
      if (on) look = true;
    }
    if (on && def.buttons.includes(0)) tap = true;
  }
  tap = tap && !mouse;
  const first = (codes) => TOUCH_DIRS[codes.find((code) => TOUCH_DIRS[code])];
  const oneDir = (dirs) => (dirs.length && dirs.every((d) => d && d === dirs[0]) ? dirs[0] : null);
  const stickOf = (codes, fallback) => (codes.some((c) => TOUCH_DIRS[c] && c.startsWith('Key')) ? 0 : codes.some((c) => TOUCH_DIRS[c]) ? 1 : fallback);
  for (const [name, def] of defs) {
    if (def.touch === false) continue;
    const forced = typeof def.touch === 'string';
    const label = forced ? def.touch.trim().slice(0, 12) : touchLabel(name);
    const a = def.axis;
    if (a) {
      const codes = [...a.neg, ...a.pos];
      const back = first(a.neg);
      const onPad = a.padAxis >= 0 && a.padAxis < 4;
      // The stick direction that means +1: from the keys when there are any, else from the gamepad axis (and its `invert`).
      const padDir = a.padAxis % 2 ? (a.sign > 0 ? 'd' : 'u') : a.sign > 0 ? 'r' : 'l';
      const dir = forced ? null : first(a.pos) || (back && TOUCH_OPPOSITE[back]) || (onPad ? padDir : null);
      const stick = stickOf(codes, a.padAxis > 1 ? 1 : 0);
      if (dir) {
        // A look axis on the right stick is turned by dragging instead.
        if (!(a.mouse && stick)) sticks[stick].push({ name, read: TOUCH_READ[dir], flat: dir === 'l' || dir === 'r' });
      } else if (codes.length || forced) {
        add({ name, value: -1, label: label + ' -' }, { name, value: 1, label: label + ' +' });
      }
      continue;
    }
    const dir = forced || def.buttons.length ? null : oneDir([...def.keys.map((c) => TOUCH_DIRS[c]), ...def.pad.map((b) => TOUCH_PAD_DIRS[b])]);
    if (dir) {
      const read = TOUCH_READ[dir];
      sticks[stickOf(def.keys, 0)].push({ name, read: (x, y) => Math.max(0, read(x, y)), flat: dir === 'l' || dir === 'r' });
    } else if (forced || def.keys.length || def.pad.length || (def.buttons.length && (mouse || !def.buttons.includes(0)))) {
      add({ name, value: 1, label });
    }
  }
  if (!sticks[0].length) sticks.reverse();
  return { sticks, buttons, look, tap };
}

/**
 * createInput(actions, options?) -> { held(name), pressed(name), released(name), axis(name), focused, pointerLocked, touch,
 *                                     update(), simulate(name, value = 1, ms?), dispose() }
 *
 * actions: { [name]: { keys?: string[]            KeyboardEvent.code, e.g. 'KeyW', 'Space', 'ArrowLeft'
 *                      mouseButtons?: number[]    MouseEvent.button: 0 left, 1 middle, 2 right
 *                      gamepadButtons?: number[]  standard-mapping button indices (0 = A / cross, 12-15 = d-pad)
 *                      axis?: { negative?: string[], positive?: string[],   KeyboardEvent.code lists
 *                               gamepadAxis?: number,                       standard-mapping axis index (0/1 left stick, 2/3 right);
 *                                                                           axis 1/3 positive = stick pushed DOWN, so negate for "up"
 *                               mouse?: 'x' | 'y', invert?: boolean,        invert flips the gamepad and mouse parts
 *                               deadzone?: number },                        default 0.15
 *                      touch?: false | string } } false: touch never drives it; a string: a touch button with that text
 *
 * held(name)      is the action down right now (a key / button / touch / simulated press, or an axis pushed past half way).
 * pressed(name)   true for the one frame in which the action went down; released(name) likewise going up. Edges are
 *                 latched, so a tap shorter than a frame is still seen.
 * axis(name)      keyboard + gamepad + touch + simulated, summed and clamped to -1..1; a mouse part is added on top as the pixels
 *                 moved since the previous frame (not clamped: that is what mouse-look wants). For an action without an
 *                 `axis` it is 1 while held and 0 otherwise.
 * focused         whether this frame has keyboard focus (keys only reach a focused frame); pointerLocked likewise.
 * touch           whether the on-screen touch controls are showing (say "tap Jump" instead of "press Space").
 * update()        advances one frame (edges, gamepad poll, mouse delta). A createScene() loop does it for you, and while
 *                 one runs update() does nothing, so calling it anyway is harmless. Without a scene, call it once per frame.
 * simulate(name, value = 1, ms?)  drive an action without a device (playtests do this): value 0 releases it; with `ms`
 *                 it releases itself after that long. Unknown names throw.
 *
 * options: { pointerLock?: boolean   request pointer lock on click and count mouse movement only while locked,
 *            element?: Element       what to lock (default document.body),
 *            focusHint?: false | 'top' | 'bottom' | 'auto'  a small "Click to play" pill shown until the frame first gets
 *                                    focus. 'auto' (default; `true` means 'auto') takes the first of top-centre,
 *                                    bottom-centre, top-left, bottom-left that covers neither the Slice's own content nor
 *                                    the kit panel; 'top' / 'bottom' pin it to the centre of that edge. A Slice with its own
 *                                    on-screen focus prompt should pass `false`,
 *            preventDefault?: boolean  stop the page scrolling on bound keys, never on Ctrl/Alt/Meta chords (default true),
 *            touch?: false | true | 'auto'  on-screen controls for fingers, built from the actions (see touchPlan above):
 *                                    a stick for the direction keys / gamepad sticks, a button per other action, and the
 *                                    page itself as the mouse (drag = mouse movement when an axis reads the mouse, else
 *                                    touch = left button). 'auto' (default) shows them at the first touch, or at once on a
 *                                    phone or tablet, and hides them again when the keyboard or mouse is used; `true`
 *                                    always shows them; `false` turns the layer off (touches are not even listened to) }
 * Held keys, buttons and touch controls are released when the frame loses focus or becomes hidden, so nothing stays stuck down.
 */
export function createInput(actions, options) {
  const opts = options && typeof options === 'object' ? options : {};
  injectStyle();
  const defs = new Map();
  const boundKeys = new Set();
  let bindsRightClick = false;
  for (const [name, raw] of Object.entries(actions && typeof actions === 'object' ? actions : {})) {
    const a = raw && typeof raw === 'object' ? raw : {};
    const ax = a.axis && typeof a.axis === 'object' ? a.axis : null;
    const def = {
      keys: strList(a.keys),
      buttons: intList(a.mouseButtons),
      pad: intList(a.gamepadButtons),
      axis: ax
        ? {
            neg: strList(ax.negative),
            pos: strList(ax.positive),
            padAxis: Number.isInteger(ax.gamepadAxis) && ax.gamepadAxis >= 0 ? ax.gamepadAxis : -1,
            mouse: ax.mouse === 'x' || ax.mouse === 'y' ? ax.mouse : null,
            sign: ax.invert === true ? -1 : 1,
            zone: clamp(num(ax.deadzone, 0.15), 0, 0.95),
          }
        : null,
      touch: a.touch === false || (typeof a.touch === 'string' && a.touch.trim()) ? a.touch : null,
    };
    defs.set(name, def);
    for (const code of def.keys) boundKeys.add(code);
    if (def.axis) for (const code of [...def.axis.neg, ...def.axis.pos]) boundKeys.add(code);
    if (def.buttons.includes(2)) bindsRightClick = true;
  }

  const keys = new Set();
  const buttons = new Set();
  const sim = new Map();
  const simTimers = new Map();
  // Touch: `touch` holds each action's value from the on-screen controls (summed like `sim`), `pointers` what every pointer
  // on them (or finger on the page) is doing ({ move?(event), end() }), `fingers` the ids of the fingers that are down and
  // `touchControls` the start function of every control element.
  const touch = new Map();
  const pointers = new Map();
  const fingers = new Set();
  const touchControls = new Map();
  const touchOpt = opts.touch === false || opts.touch === true ? opts.touch : 'auto';
  const fingerFirst = touchFirst();
  let touchUi = null;
  let touchShown = false;
  let lastTouchAt = -Infinity;
  // Fingers on the page itself: how many are the left mouse button (`fingerTap` while any is), and the pixels they dragged
  // (kept apart from the mouse's, so an action with `touch: false` reads neither).
  let freeFingers = 0;
  let fingerTap = false;
  let dragDX = 0;
  let dragDY = 0;
  let frameDragX = 0;
  let frameDragY = 0;
  let padButtons = new Set();
  let padAxes = [];
  let mouseDX = 0;
  let mouseDY = 0;
  let frameDX = 0;
  let frameDY = 0;
  let pendingPressed = new Set();
  let pendingReleased = new Set();
  let pressedNow = new Set();
  let releasedNow = new Set();
  let warned = new Set();
  let disposed = false;

  const hasFocus = () => (typeof document.hasFocus === 'function' ? document.hasFocus() : true);
  let focused = hasFocus();
  const isLocked = () => Boolean(document.pointerLockElement);

  const anyKey = (list) => list.some((code) => keys.has(code));
  function padAxis(def) {
    let best = 0;
    for (const axes of padAxes) {
      const v = deadzoned(num(axes[def.padAxis], 0), def.zone) * def.sign;
      if (Math.abs(v) > Math.abs(best)) best = v;
    }
    return best;
  }
  // The keyboard + gamepad + simulated part of an axis, -1..1 (the mouse is added by axis()).
  function analog(def, name) {
    const a = def.axis;
    if (!a) return 0;
    const key = (anyKey(a.pos) ? 1 : 0) - (anyKey(a.neg) ? 1 : 0);
    const pad = a.padAxis >= 0 ? padAxis(a) : 0;
    return clamp(key + pad + num(sim.get(name), 0) + num(touch.get(name), 0), -1, 1);
  }
  function isDown(name) {
    const def = defs.get(name);
    if (!def) return false;
    if (anyKey(def.keys) || def.buttons.some((b) => buttons.has(b)) || def.pad.some((b) => padButtons.has(b))) return true;
    if (fingerTap && def.touch !== false && def.buttons.includes(0)) return true;
    if (def.axis) return Math.abs(analog(def, name)) >= AXIS_ON;
    return Math.abs(num(sim.get(name), 0) + num(touch.get(name), 0)) >= AXIS_ON;
  }
  function axisValue(name) {
    const def = defs.get(name);
    if (!def) return 0;
    if (!def.axis) return isDown(name) ? 1 : 0;
    let value = analog(def, name);
    if (def.axis.mouse) {
      const x = def.axis.mouse === 'x';
      value += ((x ? frameDX : frameDY) + (def.touch === false ? 0 : x ? frameDragX : frameDragY)) * def.axis.sign;
    }
    return value;
  }

  // Runs a state change and latches the pressed/released edges it caused (even a tap that is over before the next frame).
  function track(change) {
    const before = new Map();
    for (const name of defs.keys()) before.set(name, isDown(name));
    change();
    for (const name of defs.keys()) {
      const was = before.get(name);
      const now = isDown(name);
      if (!was && now) pendingPressed.add(name);
      else if (was && !now) pendingReleased.add(name);
    }
  }

  function refreshPad() {
    padButtons = new Set();
    padAxes = [];
    let pads = null;
    try {
      pads = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : null;
    } catch (e) {
      pads = null;
    }
    if (!pads) return;
    for (const pad of Array.from(pads)) {
      if (!pad || pad.connected === false || pad.mapping !== 'standard') continue;
      Array.from(pad.buttons || []).forEach((b, i) => {
        if (b && (b.pressed || num(b.value, 0) > AXIS_ON)) padButtons.add(i);
      });
      padAxes.push(Array.from(pad.axes || []));
    }
  }

  // A scene loop passes its frame timestamp: every scene of one frame shares it, so an input steps once per frame no matter
  // how many scenes there are (a second scene's onFrame still sees this frame's edges).
  let lastStamp = null;
  function tick(stamp) {
    if (disposed) return;
    if (stamp !== undefined) {
      if (stamp === lastStamp) return;
      lastStamp = stamp;
    }
    track(refreshPad);
    frameDX = mouseDX;
    frameDY = mouseDY;
    mouseDX = 0;
    mouseDY = 0;
    frameDragX = dragDX;
    frameDragY = dragDY;
    dragDX = 0;
    dragDY = 0;
    pressedNow = pendingPressed;
    releasedNow = pendingReleased;
    pendingPressed = new Set();
    pendingReleased = new Set();
  }

  function releaseAll() {
    releaseTouch();
    track(() => {
      keys.clear();
      buttons.clear();
    });
    mouseDX = 0;
    mouseDY = 0;
  }

  const hint = opts.focusHint === false || !document.body ? null : document.createElement('div');
  // The hint is a first-run nudge: once the frame has had focus it never comes back.
  let hintDone = false;
  // Once a bound key was pressed the Slice is keyboard-driven, so losing focus matters again: re-show it on blur.
  let usesKeyboard = false;
  const pinned = opts.focusHint === 'top' || opts.focusHint === 'bottom' ? opts.focusHint : null;
  // Only a visible hint is placed (a hidden one has no box); it is placed when it shows, then on resize / panel changes.
  function placeHint() {
    if (!hint || hint.style.display === 'none') return;
    if (pinned) autoPlace(hint, [pinned, pinned + '-left', pinned + '-right'], [100, 24], HINT_BOTTOM, true);
    else autoPlace(hint, HINT_SPOTS, [100, 24], HINT_BOTTOM);
  }
  function syncHint() {
    if (focused) hintDone = true;
    if (hint) {
      const show = !focused && (!hintDone || usesKeyboard);
      const wasShown = hint.style.display === 'block';
      hint.style.display = show ? 'block' : 'none';
      if (show && !wasShown) placeHint();
    }
  }
  let unplaceHint = () => {};
  if (hint) {
    hint.className = 'aura-input-hint';
    hint.setAttribute('data-aura-input-hint', '');
    hint.textContent = fingerFirst ? 'Tap to play' : 'Click to play';
    document.body.appendChild(hint);
    syncHint();
    unplaceHint = registerPlacer(placeHint);
  }

  const onKeyDown = (e) => {
    if (!e.code || !boundKeys.has(e.code) || isEditable(e.target)) return;
    // Never Tab, Escape or F-keys: leaving the Slice by keyboard (and the browser's own shortcuts) must keep working.
    const exempt = e.code === 'Tab' || e.code === 'Escape' || /^F\d{1,2}$/.test(e.code);
    if (opts.preventDefault !== false && !exempt && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault();
    usesKeyboard = true;
    hideTouch();
    if (!keys.has(e.code)) track(() => keys.add(e.code));
  };
  // A key-up always counts, whatever has focus, so a key can never be left down.
  const onKeyUp = (e) => {
    if (e.code && keys.has(e.code)) track(() => keys.delete(e.code));
  };
  // Clicks on the kit's own panel controls (and on its touch controls, which answer to pointer events) are not game input.
  const onPanel = (e) => Boolean(e.target && typeof e.target.closest === 'function' && e.target.closest('.aura-panel,.aura-touch'));
  // The browser replays a tap as mouse events once the finger is up (and sends some during a long press); the touch layer
  // has already handled that finger.
  const afterTouch = () => fingers.size > 0 || performance.now() - lastTouchAt < TOUCH_MOUSE_MS;
  const onMouseDown = (e) => {
    if (onPanel(e) || (touchOpt !== false && afterTouch())) return;
    hideTouch();
    if (!buttons.has(e.button)) track(() => buttons.add(e.button));
  };
  const onMouseUp = (e) => {
    if (buttons.has(e.button)) track(() => buttons.delete(e.button));
  };
  const onMouseMove = (e) => {
    if (opts.pointerLock && !isLocked()) return;
    mouseDX += num(e.movementX, 0);
    mouseDY += num(e.movementY, 0);
  };
  const onContextMenu = (e) => {
    if (bindsRightClick) e.preventDefault();
  };
  // No window.focus() on pointerdown: the host's click-to-interact shield gives the frame focus on the user's click, and a frame
  // that asks for focus itself is a focus grab the host undoes.
  const onClick = (e) => {
    if (!opts.pointerLock || isLocked()) return;
    // A tap never asks for the pointer lock: a finger is no pointer to lock, and dragging it already turns the view.
    if (onPanel(e) || (touchOpt !== false && afterTouch())) return;
    const target = opts.element && typeof opts.element.requestPointerLock === 'function' ? opts.element : document.body;
    try {
      const result = target.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (err) {
      /* pointer lock refused: the mouse keeps working unlocked */
    }
  };
  const onFocus = () => {
    focused = true;
    syncHint();
  };
  const onBlur = () => {
    focused = false;
    releaseAll();
    syncHint();
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') releaseAll();
  };

  // ---- touch: the on-screen controls and the fingers on them (see "touch controls" above) ----
  function buildTouch() {
    injectTouchStyle();
    const plan = touchPlan(defs);
    const parts = [];
    plan.sticks.forEach((binds, index) => {
      if (!binds.length) return;
      const part = touchPart(index ? 'right' : 'left');
      const { el, knob } = part;
      // A stick that only steers left / right (or only up / down) moves along that line only.
      const wide = binds.some((b) => b.flat);
      const tall = binds.some((b) => !b.flat);
      let busy = false;
      const draw = (x, y) => {
        knob.style.transform = `translate(${x * TOUCH_TRAVEL * touchScale}px,${y * TOUCH_TRAVEL * touchScale}px)`;
      };
      const set = (x, y) => {
        const dx = deadzoned(x, 0.15);
        const dy = deadzoned(y, 0.15);
        track(() => {
          for (const b of binds) touch.set(b.name, b.read(dx, dy));
        });
      };
      touchControls.set(el, (e) => {
        if (busy) return null; // one finger per stick
        busy = true;
        const box = el.getBoundingClientRect();
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        // A smaller stick is pushed all the way with a shorter move.
        const travel = TOUCH_TRAVEL * touchScale;
        const move = (ev) => {
          let x = wide ? (num(ev.clientX, cx) - cx) / travel : 0;
          let y = tall ? (num(ev.clientY, cy) - cy) / travel : 0;
          const length = Math.hypot(x, y);
          if (length > 1) {
            x /= length;
            y /= length;
          }
          draw(x, y);
          set(x, y);
        };
        part.held.add(touch);
        el.classList.add('aura-on');
        move(e);
        return {
          move,
          end() {
            busy = false;
            part.held.delete(touch);
            // Another input sharing this stick may still be holding it: the knob is its to show.
            if (!part.held.size) {
              el.classList.remove('aura-on');
              draw(0, 0);
            }
            set(0, 0);
          },
        };
      });
      parts.push(part);
    });
    const buttonParts = [];
    if (plan.buttons.length) {
      parts.push(touchPart('buttons'));
      const down = plan.buttons.map(() => 0); // fingers on each button
      // An action's value is the sum of its buttons that are down (an axis has two: -1 and +1).
      const sync = (name) =>
        track(() => touch.set(name, clamp(plan.buttons.reduce((sum, b, i) => sum + (b.name === name && down[i] ? b.value : 0), 0), -1, 1)));
      plan.buttons.forEach((b, i) => {
        const part = touchButton(b);
        const { el } = part;
        touchControls.set(el, () => {
          if (down[i]++ === 0) {
            part.held.add(touch);
            el.classList.add('aura-on');
            sync(b.name);
          }
          return {
            end() {
              if (--down[i] > 0) return;
              part.held.delete(touch);
              if (!part.held.size) el.classList.remove('aura-on');
              sync(b.name);
            },
          };
        });
        buttonParts.push(part);
      });
    }
    return { parts, buttonParts, look: plan.look, tap: plan.tap };
  }
  // Puts this input's controls in the page, or takes them out.
  function placeTouch(on) {
    touchShown = on;
    if (on) syncTouchScale();
    const box = touchParts.get('buttons');
    for (const part of touchUi.buttonParts) touchUse(part, touch, on, box.el);
    for (const part of touchUi.parts) touchUse(part, touch, on);
    // A finger on the page is game input, so the browser must not pan the page under it.
    if (touchUi.look || touchUi.tap) touchLockPan(touch, on);
    requestRelayout(30);
  }
  function showTouch() {
    if (touchShown || disposed || touchOpt === false || !document.body) return;
    if (!touchUi) touchUi = buildTouch();
    placeTouch(true);
  }
  /** Lets go of everything fingers hold (the frame lost focus, or the controls are going away). */
  function releaseTouch() {
    for (const handler of Array.from(pointers.values())) handler.end();
    pointers.clear();
    fingers.clear();
    dragDX = 0;
    dragDY = 0;
    if (touch.size) track(() => touch.clear());
  }
  // The keyboard or the mouse is in use: the controls get out of the way until the next touch.
  function hideTouch() {
    if (!touchShown || touchOpt === true) return;
    releaseTouch();
    placeTouch(false);
  }
  const touchControlOf = (target) => {
    for (let n = target; n && n.nodeType === 1; n = n.parentElement) if (touchControls.has(n)) return n;
    return null;
  };
  // A finger on the page itself (not on a control): it drags the look axes when there are any, else it is the left mouse
  // button when an action uses that; otherwise it is the Slice's own business.
  const startFreeTouch = (e) => {
    if (touchUi.look) {
      let x = num(e.clientX, 0);
      let y = num(e.clientY, 0);
      return {
        move(ev) {
          dragDX += num(ev.clientX, x) - x;
          dragDY += num(ev.clientY, y) - y;
          x = num(ev.clientX, x);
          y = num(ev.clientY, y);
        },
        end() {},
      };
    }
    if (!touchUi.tap) return null;
    const tapping = (on) => () => {
      fingerTap = on;
    };
    if (freeFingers++ === 0) track(tapping(true));
    return {
      end() {
        if (--freeFingers === 0) track(tapping(false));
      },
    };
  };
  const onPointerDown = (e) => {
    if (touchOpt === false) return; // the layer is off: a touch changes nothing (the hint, the pointer lock, the mouse)
    const finger = e.pointerType === 'touch';
    if (finger) {
      // The first finger of a new touch: whatever an earlier finger still seems to hold lost its "up" (its element went away).
      if (e.isPrimary === true && fingers.size) releaseTouch();
      fingers.add(e.pointerId);
      lastTouchAt = performance.now();
      // A finger needs no keyboard focus: the "play" nudge has done its job.
      hintDone = true;
      usesKeyboard = false;
      syncHint();
      showTouch();
    }
    // This pointer is down again, so its last "up" never arrived (a mouse let go outside the frame): end what it held.
    const stale = pointers.get(e.pointerId);
    if (stale) {
      pointers.delete(e.pointerId);
      stale.end();
    }
    if (!touchShown) return;
    // The controls answer to any pointer (a mouse can press them too); the page itself only to fingers.
    const control = touchControlOf(e.target);
    let start = null;
    if (control) {
      start = touchControls.get(control);
      if (e.cancelable) e.preventDefault(); // no text selection, and no replayed mouse events
      // A finger keeps sending to where it went down; a mouse or pen must be told to, or an "up" outside the frame is lost.
      if (!finger) {
        try {
          control.setPointerCapture(e.pointerId);
        } catch (err) {
          /* not a live pointer */
        }
      }
    } else if (finger && !onPanel(e) && !isEditable(e.target)) {
      start = startFreeTouch;
    }
    const handler = start ? start(e) : null;
    if (handler) pointers.set(e.pointerId, handler);
  };
  const onPointerMove = (e) => {
    const handler = pointers.get(e.pointerId);
    if (handler && handler.move) handler.move(e);
  };
  const onPointerEnd = (e) => {
    if (touchOpt === false) return;
    if (e.pointerType === 'touch') lastTouchAt = performance.now();
    fingers.delete(e.pointerId);
    const handler = pointers.get(e.pointerId);
    if (!handler) return;
    pointers.delete(e.pointerId);
    handler.end();
  };

  const listeners = [
    ['pointerdown', onPointerDown, true],
    ['pointermove', onPointerMove, true],
    ['pointerup', onPointerEnd, true],
    ['pointercancel', onPointerEnd, true],
    ['keydown', onKeyDown, true],
    ['keyup', onKeyUp, true],
    ['mousedown', onMouseDown, true],
    ['mouseup', onMouseUp, true],
    ['mousemove', onMouseMove, true],
    ['contextmenu', onContextMenu, false],
    ['click', onClick, false],
    ['focus', onFocus, false],
    ['blur', onBlur, false],
  ];
  for (const [type, fn, capture] of listeners) window.addEventListener(type, fn, capture);
  document.addEventListener('visibilitychange', onVisibility);

  function known(name) {
    if (defs.has(name)) return true;
    if (!warned.has(name)) {
      warned.add(name);
      console.warn(`aura-kit input: unknown action "${String(name)}". Known: ${Array.from(defs.keys()).join(', ') || 'none'}`);
    }
    return false;
  }

  const api = {
    held: (name) => known(name) && isDown(name),
    pressed: (name) => known(name) && pressedNow.has(name),
    released: (name) => known(name) && releasedNow.has(name),
    axis: (name) => (known(name) ? axisValue(name) : 0),
    get focused() {
      return focused;
    },
    get pointerLocked() {
      return isLocked();
    },
    get touch() {
      return touchShown;
    },
    update() {
      if (activeLoops > 0) return;
      tick();
    },
    simulate(name, value = 1, ms) {
      if (!defs.has(name)) throw new Error(`aura-kit input: unknown action "${String(name)}". Known: ${Array.from(defs.keys()).join(', ') || 'none'}`);
      const v = clamp(num(value, 1), -1, 1);
      clearTimeout(simTimers.get(name));
      simTimers.delete(name);
      track(() => sim.set(name, v));
      if (typeof ms === 'number' && ms > 0 && v !== 0) {
        simTimers.set(
          name,
          setTimeout(() => {
            simTimers.delete(name);
            track(() => sim.set(name, 0));
          }, ms),
        );
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const [type, fn, capture] of listeners) window.removeEventListener(type, fn, capture);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const timer of simTimers.values()) clearTimeout(timer);
      simTimers.clear();
      inputTicks.delete(api);
      // Let go first: the stick and the buttons outlive this input (the next one gets the same elements back).
      releaseTouch();
      if (touchShown) placeTouch(false);
      touchControls.clear();
      unplaceHint();
      if (hint) hint.remove();
      requestRelayout(30);
      unregister();
    },
  };

  if (touchOpt === true || (touchOpt === 'auto' && fingerFirst)) showTouch();
  inputTicks.set(api, tick);
  // Lets a playtest drive this input (t.input). The bridge keeps only a reference; nothing leaves the page.
  let unregister = () => {};
  const slice = typeof window !== 'undefined' ? window.AuraSlice : undefined;
  if (slice && typeof slice.registerInput === 'function') {
    try {
      unregister = slice.registerInput(api) || unregister;
    } catch (e) {
      /* a bridge without playtest support */
    }
  }
  return api;
}

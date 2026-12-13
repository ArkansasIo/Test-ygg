/**
 * Aura Slice kit loaders for the files the media tools generate into a Slice's `assets/` folder. Served from the Slice's own
 * origin at `/<token>/__aura/kit/media.js` and imported by Slices as
 * `import { asset, loadModel, loadAnimation, createAudio } from 'aura-kit/media.js';`.
 *
 * It fetches only the Slice's own files (paths are relative to the Slice root, whatever page imports it), imports `three` and,
 * lazily and once, `three/addons/loaders/GLTFLoader.js` through the page's import map, and uses no workers and no wasm.
 */
import * as THREE from 'three';

// This file is `/<token>/__aura/kit/media.js`, so the Slice root is two folders up.
const SLICE_ROOT = new URL('../', import.meta.url);
// Imports GLTFLoader through the page's import map; called by gltfLoader on the first loadModel / loadAnimation only.
const importGltfLoader = () => import('three/addons/loaders/GLTFLoader.js');

// A finite number, or `fallback` for anything else; used to read the numeric options below.
const finite = (v, fallback) => (Number.isFinite(v) ? v : fallback);
// A number clamped to 0..1 (`fallback` when it is not a finite number); used for the audio volumes.
const unit = (v, fallback) => Math.min(1, Math.max(0, finite(v, fallback)));
// The object form of an options argument (anything else reads as no options); used by every loader.
const optionsOf = (options) => (options && typeof options === 'object' ? options : {});
// The Error a failed load rejects with, naming the path and the reason; used by the model and audio loaders.
const loadError = (path, reason) => new Error(`aura-kit: could not load ${path}: ${reason && reason.message ? reason.message : reason}`);

// Characters asset() refuses anywhere: a scheme or drive (':'), a backslash, a query, a fragment, a control character.
const REFUSED_CHARS_RE = /[:\\?#\u0000-\u001f\u007f]/;
// A '.' or '..' segment, percent-encoded too (URL parsing reads '%2e%2e' as '..').
const DOT_SEGMENT_RE = /^(?:\.|%2e){1,2}$/i;

/**
 * asset(path) -> string: the URL of a file in the Slice folder (for three's own loaders too); every loader below uses it.
 * One leading './' or '/' is dropped; an empty, '.' or '..' segment, ':', '\', '?' or '#' throw a TypeError naming the path.
 */
export const asset = (path) => {
  const text = typeof path === 'string' ? path : '';
  const relative = text.startsWith('./') ? text.slice(2) : text.startsWith('/') ? text.slice(1) : text;
  const isRefused = REFUSED_CHARS_RE.test(relative) || relative.split('/').some((s) => s === '' || DOT_SEGMENT_RE.test(s));
  const url = isRefused ? null : new URL(relative, SLICE_ROOT);
  // The prefix check also catches what URL parsing strips first (a leading space before '/').
  if (!url || !url.href.startsWith(SLICE_ROOT.href)) {
    throw new TypeError(`aura-kit: asset path ${JSON.stringify(String(path))} must name a file inside the Slice folder, like 'assets/hero.glb'`);
  }
  return url.href;
};

// ---- models and animations ----------------------------------------------------------------------
let loaderPromise = null;
// The page's one GLTFLoader, imported on first use and shared; a failed import is forgotten so a later load tries again.
const gltfLoader = () => {
  if (loaderPromise) return loaderPromise;
  loaderPromise = importGltfLoader().then((m) => new m.GLTFLoader());
  loaderPromise.catch(() => {
    loaderPromise = null;
  });
  return loaderPromise;
};

// Fetches and parses a GLB / glTF from the Slice folder, rejecting with loadError; used by loadModel and loadAnimation.
const loadGltf = async (path) => {
  const url = asset(path);
  try {
    const loader = await gltfLoader();
    return await loader.loadAsync(url);
  } catch (e) {
    throw loadError(path, e);
  }
};

// Releases the geometries, materials, textures and skeletons under an object; used by a Model's dispose and loadAnimation.
const disposeTree = (object) => {
  object.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    if (node.skeleton) node.skeleton.dispose();
    for (const material of [].concat(node.material || [])) {
      for (const value of Object.values(material)) if (value && value.isTexture) value.dispose();
      material.dispose();
    }
  });
};

// Scales the glTF scene so its largest side is `fit`, then with `isGrounded` centres it on x / z standing on y = 0; used by loadModel.
const placeModel = (inner, fit, isGrounded) => {
  const hasFit = Number.isFinite(fit) && fit > 0;
  if (!hasFit && !isGrounded) return;
  let box = new THREE.Box3().setFromObject(inner);
  if (box.isEmpty()) return;
  const size = box.getSize(new THREE.Vector3());
  const largest = Math.max(size.x, size.y, size.z);
  if (hasFit && largest > 0) {
    inner.scale.multiplyScalar(fit / largest);
    box = new THREE.Box3().setFromObject(inner);
  }
  if (!isGrounded) return;
  const center = box.getCenter(new THREE.Vector3());
  inner.position.x -= center.x;
  inner.position.y -= box.min.y;
  inner.position.z -= center.z;
};

// The Model loadModel resolves: playback on its own mixer, the frame hook and disposal.
const makeModel = (root, clips, host) => {
  const mixer = new THREE.AnimationMixer(root);
  let current = null;
  let isDisposed = false;
  if (host) host.scene.add(root);
  const offFrame = host ? host.onFrame((dt) => mixer.update(dt)) : null;
  return {
    root,
    clips,
    mixer,
    // Plays a clip of this model (by name) or one from loadAnimation, cross-fading from the playing one; null when unknown.
    play: (clipOrName, options) => {
      const clip = typeof clipOrName === 'string' ? clips.find((c) => c.name === clipOrName) : clipOrName;
      if (isDisposed || !(clip instanceof THREE.AnimationClip)) return null;
      const opts = optionsOf(options);
      const isLooping = opts.loop !== false;
      const action = mixer.clipAction(clip);
      action.setLoop(isLooping ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      action.clampWhenFinished = !isLooping;
      action.timeScale = finite(opts.timeScale, 1);
      // Asking again for the clip that is playing keeps it going (a Slice may call play every frame).
      if (action === current && action.isRunning()) return action;
      const fade = Math.max(0, finite(opts.fade, 0.25));
      action.reset().play();
      if (current && current !== action) {
        if (fade > 0) action.crossFadeFrom(current, fade, false);
        else current.stop();
      }
      current = action;
      return action;
    },
    // Fades the playing clip out over `fade` seconds (0 stops it at once).
    stop: (fade) => {
      if (!current) return;
      const seconds = Math.max(0, finite(fade, 0.25));
      if (seconds > 0) current.fadeOut(seconds);
      else current.stop();
      current = null;
    },
    // Advances the animation by `dt` seconds; a no-op when a createScene() loop advances it.
    update: (dt) => {
      if (host || isDisposed) return;
      mixer.update(finite(dt, 0));
    },
    // Unhooks the frame loop, stops every action, removes `root` from its parent and frees what it holds; idempotent.
    dispose: () => {
      if (isDisposed) return;
      isDisposed = true;
      if (typeof offFrame === 'function') offFrame();
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      root.removeFromParent();
      disposeTree(root);
    },
  };
};

/**
 * loadModel(path, { fit?, ground = true, scene? }) -> Promise<Model>: a GLB model for a Slice (API: CONTRACT.md "Starter kit").
 * `fit` and `ground` place the model inside a new `root` Group, so the Slice can move, turn and scale `root` freely.
 */
export const loadModel = async (path, options) => {
  const opts = optionsOf(options);
  if (opts.scene && (typeof opts.scene.onFrame !== 'function' || !opts.scene.scene)) throw new TypeError("aura-kit: loadModel's `scene` option takes what createScene() returns");
  const gltf = await loadGltf(path);
  if (!gltf || !gltf.scene) throw loadError(path, 'it has no scene');
  placeModel(gltf.scene, opts.fit, opts.ground !== false);
  const root = new THREE.Group().add(gltf.scene);
  return makeModel(root, Array.isArray(gltf.animations) ? gltf.animations : [], opts.scene || null);
};

/**
 * loadAnimation(path) -> Promise<AnimationClip[]>: the clips of an animation-only GLB (from slice_generate_motion) for a
 * Model's play(); the file's scene is disposed, and a file without animations rejects.
 */
export const loadAnimation = async (path) => {
  const gltf = await loadGltf(path);
  for (const scene of Array.isArray(gltf.scenes) ? gltf.scenes : [gltf.scene]) if (scene) disposeTree(scene);
  const clips = Array.isArray(gltf.animations) ? gltf.animations : [];
  if (clips.length === 0) throw loadError(path, 'it has no animations');
  return clips;
};

// ---- audio --------------------------------------------------------------------------------------
const GESTURES = ['pointerdown', 'keydown'];
const GESTURE_OPTIONS = { capture: true, passive: true };
let context = null;
let isPageUnlocked = false;

// Resumes the shared AudioContext once audio is unlocked and the page is visible; used by the unlock, play and visibility.
const resumeContext = () => {
  if (!context || !isPageUnlocked || document.hidden || context.state !== 'suspended') return;
  context.resume().catch(() => {});
};

// Suspends the shared context while the page is hidden and resumes it when visible again; the document's visibility listener.
const handleVisibilityChange = () => {
  if (context && document.hidden) context.suspend().catch(() => {});
  else resumeContext();
};

// The page's one AudioContext (browsers cap how many a page may open), made on the first load; null without Web Audio.
const sharedContext = () => {
  if (context) return context;
  if (typeof window.AudioContext !== 'function') return null;
  context = new window.AudioContext();
  document.addEventListener('visibilitychange', handleVisibilityChange);
  handleVisibilityChange();
  return context;
};

/**
 * createAudio({ volume = 1 }) -> Audio: sound for a Slice, with its own master volume (API: CONTRACT.md "Starter kit").
 * Locked until the user's first real click or key press in the Slice: until then (and while the page is hidden) a one-shot
 * play() returns null, and a loop starts at the unlock unless stopped first.
 */
export const createAudio = (options) => {
  let volume = unit(optionsOf(options).volume, 1);
  let isMuted = false;
  let isUnlocked = isPageUnlocked;
  let isDisposed = false;
  let master = null;
  const sounds = new Map();
  const voices = new Set();
  const unlockFns = new Set();

  // Applies the volume and mute to this instance's master gain; used by setVolume, setMuted and the first load.
  const applyGain = () => {
    if (master) master.gain.value = isMuted ? 0 : volume;
  };
  // Starts a voice's buffer through its own gain into the master gain; used by play and the unlock.
  const startVoice = (voice) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = voice.buffer;
    source.loop = voice.isLooping;
    source.playbackRate.value = voice.rate;
    gain.gain.value = voice.volume;
    source.connect(gain);
    gain.connect(master);
    source.onended = () => {
      voices.delete(voice);
      gain.disconnect();
    };
    voice.source = source;
    source.start();
  };
  // Removes the unlock listeners; used by the unlock and dispose.
  const removeGestureListeners = () => {
    for (const type of GESTURES) window.removeEventListener(type, handleGesture, GESTURE_OPTIONS);
  };
  // Unlocks audio on the user's first trusted pointerdown / keydown: resumes, starts queued loops, runs onUnlock callbacks once.
  const handleGesture = (event) => {
    if (isUnlocked || isDisposed || !event || event.isTrusted !== true) return;
    isUnlocked = true;
    isPageUnlocked = true;
    removeGestureListeners();
    resumeContext();
    for (const voice of voices) if (!voice.source) startVoice(voice);
    // Each callback runs in its own microtask, so one that throws is reported without stopping the others.
    for (const fn of unlockFns) queueMicrotask(fn);
    unlockFns.clear();
  };
  // Plays a decoded buffer; returns its { stop() } handle, or null for a one-shot while locked or hidden, or after dispose.
  const play = (buffer, options) => {
    const opts = optionsOf(options);
    const isLooping = opts.loop === true;
    if (isDisposed || (!isLooping && (!isUnlocked || document.hidden))) return null;
    const rate = finite(opts.rate, 1);
    const voice = { buffer, isLooping, volume: unit(opts.volume, 1), rate: rate > 0 ? rate : 1, source: null };
    voices.add(voice);
    if (isUnlocked) {
      resumeContext();
      startVoice(voice);
    }
    // Stops this sound; a loop still waiting for the unlock never starts.
    const stop = () => {
      voices.delete(voice);
      if (voice.source) voice.source.stop();
    };
    return { stop };
  };

  // Fetches and decodes one sound from the Slice folder into a Sound; used by load.
  const decode = async (path, url) => {
    const ctx = sharedContext();
    if (!ctx) throw loadError(path, 'this browser has no Web Audio');
    if (!master) {
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyGain();
    }
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      return { duration: buffer.duration, play: (playOptions) => play(buffer, playOptions) };
    } catch (e) {
      throw loadError(path, e);
    }
  };

  if (!isUnlocked) for (const type of GESTURES) window.addEventListener(type, handleGesture, GESTURE_OPTIONS);

  return {
    // Loads a sound from the Slice folder once per path (a failed load can be tried again); works before the unlock.
    load: async (path) => {
      const url = asset(path);
      if (isDisposed) throw loadError(path, 'this audio was disposed');
      if (!sounds.has(url)) {
        const pending = decode(path, url);
        sounds.set(url, pending);
        pending.catch(() => sounds.delete(url));
      }
      return sounds.get(url);
    },
    // Whether the user has clicked or pressed a key in the Slice yet; sound plays only after that.
    isUnlocked: () => isUnlocked,
    // Mutes or unmutes every sound of this instance.
    setMuted: (muted) => {
      isMuted = Boolean(muted);
      applyGain();
    },
    // Sets this instance's master volume, 0..1.
    setVolume: (v) => {
      volume = unit(v, volume);
      applyGain();
    },
    // Runs `fn` once at the unlock (in a microtask, also when already unlocked); returns a function that cancels it.
    onUnlock: (fn) => {
      if (typeof fn !== 'function' || isDisposed) return () => {};
      if (isUnlocked) queueMicrotask(fn);
      else unlockFns.add(fn);
      return () => unlockFns.delete(fn);
    },
    // Stops this instance's sounds and disconnects its master gain; the shared AudioContext stays.
    dispose: () => {
      if (isDisposed) return;
      isDisposed = true;
      removeGestureListeners();
      for (const voice of voices) if (voice.source) voice.source.stop();
      voices.clear();
      unlockFns.clear();
      sounds.clear();
      if (master) master.disconnect();
    },
  };
};

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadModel } from 'aura-kit/media.js';

export function mountCreature(stage, path, status) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x242823);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 30);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.append(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI / 5;
  controls.maxPolarAngle = Math.PI / 2;

  const key = new THREE.DirectionalLight(0xffdbab, 3.3);
  key.position.set(-4, 5, 4);
  const rim = new THREE.DirectionalLight(0xa6c9e5, 2.2);
  rim.position.set(3, 2, -5);
  scene.add(key, rim, new THREE.HemisphereLight(0xf5edf2, 0x68503a, 0.55));

  let environment;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  try {
    environment = pmrem.fromScene(room, 0.04, 0.1, 100, { size: 128 });
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.55;
  } catch {
    // Directional and hemisphere lights still illuminate the creature.
  } finally {
    room.dispose();
    pmrem.dispose();
  }

  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 64;
  const paint = shadow.getContext('2d');
  const shade = paint.createRadialGradient(32, 32, 3, 32, 32, 32);
  shade.addColorStop(0, '#0b0d0de0');
  shade.addColorStop(1, '#0b0d0d00');
  paint.fillStyle = shade;
  paint.fillRect(0, 0, 64, 64);
  const shadowTexture = new THREE.CanvasTexture(shadow);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  let model;
  let disposed = false;
  const render = () => {
    if (model && !disposed) renderer.render(scene, camera);
  };
  const resize = () => {
    if (!stage.clientWidth || !stage.clientHeight) return;
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  controls.addEventListener('change', render);
  loadModel(path, { fit: 2.2, ground: true }).then((loaded) => {
    if (disposed) { loaded.dispose(); return; }
    model = loaded;
    scene.add(model.root);
    const bounds = new THREE.Box3().setFromObject(model.root);
    const size = bounds.getSize(new THREE.Vector3());
    const target = bounds.getCenter(new THREE.Vector3());
    const distance = Math.max(3.65, size.y * 1.9);
    controls.target.copy(target);
    camera.position.copy(target).add(new THREE.Vector3(0.60, 0.35, 1).normalize().multiplyScalar(distance));
    controls.minDistance = distance * 0.75;
    controls.maxDistance = distance * 1.9;
    controls.update();
    status('ready');
    resize();
  }).catch(() => {
    if (!disposed) status('unavailable');
  });

  return {
    turn(direction) {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(camera.up, direction * Math.PI / 6);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      return Math.round(controls.getAzimuthalAngle() * 180 / Math.PI);
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      controls.dispose();
      model?.dispose();
      environment?.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      shadowTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

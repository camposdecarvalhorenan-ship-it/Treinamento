import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ElementId } from './scenario';

export function createScene(host: HTMLElement, onSelect: (id: ElementId) => void) {
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true });
  } catch {
    host.classList.add('fallback');
    const message = document.createElement('p');
    message.textContent = 'Use o P&ID e a lista de elementos para explorar o módulo em 2D.';
    host.append(message);
    return { select: (_id: ElementId) => {}, view: (_deck: boolean) => {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x132333);
  renderer.domElement.setAttribute('aria-label', 'Modelo 3D interativo do módulo de separação');
  host.prepend(renderer.domElement);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xe2f1ff, 0x43556c, 2.25));
  const sun = new T.DirectionalLight(0xffead3, 2.6);
  sun.position.set(4, 10, 6);
  scene.add(sun);
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = 4;
  controls.maxDistance = 36;
  controls.maxPolarAngle = Math.PI / 2.04;
  controls.enableDamping = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function view(deck: boolean) {
    controls.target.set(0, deck ? 0.9 : 0.28, 0);
    camera.position.set(deck ? 7 : 10, deck ? 2.7 : 10, deck ? 10 : 14);
    controls.update();
  }
  view(false);
  const groups = {
    separator: new T.Group(), sdv: new T.Group(), detector: new T.Group(), work: new T.Group(),
  };
  for (const [id, group] of Object.entries(groups)) {
    group.userData.element = id;
    scene.add(group);
  }
  function mesh(parent: T.Object3D, geometry: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const object = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.25 }));
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  function box(parent: T.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
    return mesh(parent, new T.BoxGeometry(w, h, d), color, x, y, z);
  }
  function pipe(x: number, y: number, z: number, length: number, radius: number, color: number, parent: T.Object3D = scene) {
    const piece = mesh(parent, new T.CylinderGeometry(radius, radius, length, 24), color, x, y, z);
    piece.rotation.z = Math.PI / 2;
  }
  box(scene, 12, 0.43, 7, 0x485766, 0, -0.23, 0);
  box(scene, 12.1, 0.15, 7.08, 0x26394a, 0, -0.49, 0);
  const grid = new T.GridHelper(26, 26, 0x38556e, 0x22384c);
  grid.position.y = -0.85;
  scene.add(grid);
  for (const z of [-3.38, 3.38]) {
    for (const x of [-5.8, -3.85, -1.9, 0, 1.9, 3.85, 5.8]) box(scene, 0.05, 0.7, 0.05, 0xe8a62e, x, 0.35, z);
    for (const y of [0.32, 0.69]) box(scene, 11.65, 0.045, 0.045, 0xe8a62e, 0, y, z);
  }
  const vessel = mesh(groups.separator, new T.CapsuleGeometry(0.78, 3.15, 10, 32), 0x9fb3bd, 1.25, 1.3, -0.75);
  vessel.rotation.z = Math.PI / 2;
  for (const x of [0.1, 2.45]) {
    box(groups.separator, 0.28, 0.7, 1.1, 0x507080, x, 0.35, -0.75);
    pipe(x, 1.3, -0.75, 0.14, 0.8, 0x718c9a, groups.separator);
  }
  pipe(-3.48, 1.27, -0.75, 2.86, 0.16, 0x39a7a5);
  pipe(-1.03, 1.27, -0.75, 0.75, 0.16, 0x39a7a5);
  pipe(4.27, 1.27, -0.75, 1.45, 0.16, 0x39a7a5);
  box(scene, 0.16, 1.2, 0.36, 0x607786, -4.1, 0.6, -0.75);
  pipe(-1.85, 1.27, -0.75, 0.85, 0.25, 0x178c85, groups.sdv);
  box(groups.sdv, 0.43, 0.57, 0.43, 0x208f88, -1.85, 1.65, -0.75);
  box(groups.sdv, 0.58, 0.19, 0.51, 0xebb745, -1.85, 1.98, -0.75);
  box(groups.detector, 0.09, 2.65, 0.09, 0x687d8c, 3.28, 1.325, 0.52);
  mesh(groups.detector, new T.SphereGeometry(0.21, 20, 16), 0xfa873e, 3.28, 2.6, 0.61);
  const pad = mesh(groups.work, new T.RingGeometry(0.51, 0.58, 36), 0xf8b94b, 2.2, 0.018, 1.75);
  pad.rotation.x = -Math.PI / 2;
  box(groups.work, 0.24, 0.12, 0.24, 0xffab30, 2.2, 0.06, 1.75).rotation.y = Math.PI / 4;
  const highlight = new T.BoxHelper(groups.separator, 0xfac458);
  scene.add(highlight);
  const ray = new T.Raycaster();
  let pointer: T.Vector2 | undefined;
  renderer.domElement.addEventListener('pointerdown', event => {
    pointer = new T.Vector2(event.clientX, event.clientY);
  });
  renderer.domElement.addEventListener('pointerup', event => {
    const end = new T.Vector2(event.clientX, event.clientY);
    if (!pointer || pointer.distanceTo(end) > 5) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((end.x - rect.left) / rect.width * 2 - 1, 1 - (end.y - rect.top) / rect.height * 2), camera);
    const hit = ray.intersectObjects(scene.children, true).find(intersection => intersection.object instanceof T.Mesh);
    if (hit?.object.parent?.userData.element) onSelect(hit.object.parent.userData.element as ElementId);
  });
  new ResizeObserver(() => {
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
  }).observe(host);
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
  return { select: (id: ElementId) => highlight.setFromObject(groups[id]), view };
}

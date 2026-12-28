/** Shared pieces of the 3D scenes. A scene draws into a host element and cleans up when its signal aborts. */
import * as THREE from 'three';

export { THREE };
export const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const LITE =
  CALM.matches || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 3;
export const lin = (hex) => new THREE.Color(hex);

export function stage(host, { shadow = true, signal }) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: !LITE,
    alpha: true,
    stencil: true,
    powerPreference: 'high-performance',
  });
  host.prepend(canvas);
  r.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1 : 1.75));
  r.shadowMap.enabled = shadow && !LITE;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
  const s = { r, scene, cam, onsize: null, tick: null, draw: null, dirty: true };
  const size = (s.size = () => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    r.setSize(b.width, b.height, false);
    cam.aspect = b.width / b.height;
    s.onsize?.(b.width, b.height);
    cam.updateProjectionMatrix();
    s.dirty = true;
  });
  const resized = new ResizeObserver(size);
  resized.observe(canvas);
  // watch the frame, not the canvas: a closed circle on the canvas counts as hidden
  let seen = true;
  const visible = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
  });
  visible.observe(host);
  let ratio = r.getPixelRatio(),
    slow = 0,
    count = 0,
    frame = 0,
    last = performance.now(),
    elapsed = 0;
  // real drawing time of one frame, so a busy browser alone does not lower the quality
  // The first drawing waits until the graphics card has prepared every material by itself.
  // Drawing at once would stop the page, and its scrolling, for up to a second on a first visit.
  let preparing = null,
    asked = 0,
    casters = null;
  const away = new THREE.PerspectiveCamera();
  away.position.y = 1e5;
  away.rotation.x = Math.PI / 2;
  const prepared = (now) => {
    if (!preparing) {
      s.tick?.(0, elapsed);
      preparing = r.compile(scene, cam);
      asked = now;
    }
    preparing.forEach((m) => {
      const program = r.properties.get(m).currentProgram;
      if (!program || program.isReady()) preparing.delete(m);
    });
    if (preparing.size && now - asked < 5000) return false;
    return !r.shadowMap.enabled || shadowsPrepared();
  };
  // Materials of the shadows cannot be prepared aside, so each frame draws the shadow of one new kind of object
  const shadowsPrepared = () => {
    if (!casters) {
      const kinds = new Map();
      scene.traverse((o) => {
        if (!o.isMesh || !o.castShadow) return;
        const m = [o.material].flat()[0],
          kind = [m.side, m.shadowSide, m.alphaTest, !!m.map, o.isInstancedMesh, o.isSkinnedMesh].join();
        if (!kinds.has(kind)) kinds.set(kind, o);
      });
      casters = [...kinds.values()];
    }
    const one = casters.pop();
    if (!one) return true;
    const others = [];
    scene.traverse((o) => {
      if (o.isMesh && o.castShadow && o !== one) others.push(o);
    });
    others.forEach((o) => (o.castShadow = false));
    r.shadowMap.needsUpdate = true;
    r.render(scene, away);
    others.forEach((o) => (o.castShadow = true));
    return false;
  };
  let ready = false;
  const px = new Uint8Array(4),
    gl = r.getContext(),
    cost = () => {
      const t = performance.now();
      r.shadowMap.needsUpdate = true;
      r.render(scene, cam);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return performance.now() - t;
    };
  r.setAnimationLoop(() => {
    const now = performance.now(),
      raw = (now - last) / 1000,
      dt = Math.min(raw, 0.05);
    last = now;
    if (!ready && !(ready = prepared(now))) return;
    elapsed += raw;
    if (!seen || document.hidden) {
      slow = count = 0;
      return;
    }
    // weak device: lower the resolution step by step until the scene runs smoothly
    if (raw < 0.2) {
      slow += raw;
      if (++count === 50) {
        if (slow / count > 0.021 && ratio > 0.9 && cost() > 13) {
          ratio = Math.max(0.85, ratio - 0.3);
          r.setPixelRatio(ratio);
          size();
        }
        slow = count = 0;
      }
    }
    r.shadowMap.needsUpdate = !(frame++ % 2);
    const moving = s.tick?.(dt, elapsed);
    if (moving !== false || s.dirty) {
      if (s.draw) s.draw();
      else r.render(scene, cam);
      s.dirty = false;
    }
  });
  signal.addEventListener(
    'abort',
    () => {
      r.setAnimationLoop(null);
      resized.disconnect();
      visible.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => {
          m?.map?.dispose();
          m?.dispose();
        });
      });
      r.dispose();
      r.forceContextLoss();
      canvas.remove();
    },
    { once: true },
  );
  return s;
}

export function lights(
  scene,
  { sky = 0xffffff, ground = 0xdfe6d2, amb = 0.75, sun = 1.1, pos = [6, 12, 7], area = 14 } = {},
) {
  scene.add(new THREE.HemisphereLight(sky, ground, amb * Math.PI));
  const d = new THREE.DirectionalLight(0xffffff, sun * Math.PI);
  d.position.set(...pos);
  d.castShadow = true;
  d.shadow.mapSize.set(2048, 2048);
  d.shadow.radius = 4;
  d.shadow.bias = -0.0006;
  d.shadow.normalBias = 0.03;
  Object.assign(d.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 0.5, far: 60 });
  scene.add(d, d.target);
  return d;
}
export const softLights = (scene) => {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d2bd, 0.72 * Math.PI));
  const a = new THREE.DirectionalLight(0xffffff, 0.62 * Math.PI);
  a.position.set(-4, 7, 6);
  scene.add(a);
};

export const mat = (c, o = {}) =>
  new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.62, metalness: 0, ...o });
export function rbox(W, H, D, r = 0.08, seg = 3) {
  r = Math.min(r, W / 2 - 0.001, H / 2 - 0.001, D / 2 - 0.001);
  // a unit box whose corner cells are pushed onto a sphere, so edges stay clean at any size
  const n = seg * 2 + 1,
    g = new THREE.BoxGeometry(1, 1, 1, n, n, n),
    p = g.attributes.position,
    N = g.attributes.normal,
    v = new THREE.Vector3(),
    h = 0.5 / n;
  for (let i = 0; i < p.count; i++) {
    const x = Math.sign(p.getX(i)),
      y = Math.sign(p.getY(i)),
      z = Math.sign(p.getZ(i));
    v.set(p.getX(i) - x * h, p.getY(i) - y * h, p.getZ(i) - z * h).normalize();
    N.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, x * (W / 2 - r) + v.x * r, y * (H / 2 - r) + v.y * r, z * (D / 2 - r) + v.z * r);
  }
  return g;
}
export function mesh(g, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent?.add(o);
  return o;
}
export function makeRobot(col) {
  const g = new THREE.Group(),
    W = mat(col.body),
    K = mat('#0A0A0A', { roughness: 0.35 }),
    L = mat(col.accent),
    body = new THREE.Group();
  g.add(body);
  mesh(rbox(0.86, 0.62, 0.66, 0.16), W, 0, 0.62, 0, body);
  mesh(rbox(0.4, 0.2, 0.06, 0.05), L, 0, 0.64, 0.34, body);
  const head = new THREE.Group();
  head.position.y = 1.28;
  body.add(head);
  mesh(rbox(1.02, 0.72, 0.72, 0.2), W, 0, 0, 0, head);
  mesh(rbox(0.8, 0.44, 0.08, 0.14), K, 0, 0, 0.35, head);
  const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color('#C8F55A') });
  const eyes = [-0.18, 0.18].map((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), eye);
    e.position.set(x, 0.01, 0.39);
    e.scale.z = 0.4;
    head.add(e);
    return e;
  });
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), K, 0, 0.46, 0, head);
  mesh(new THREE.SphereGeometry(0.085, 16, 12), L, 0, 0.62, 0, head);
  const wheels = [-0.44, 0.44].map((x) => {
    const o = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.2, 28), K, x, 0.27, 0, g);
    o.rotation.z = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 20), L, 0, 0, 0, o);
    return o;
  });
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.52, 0.8, 0);
    mesh(rbox(0.16, 0.46, 0.2, 0.07), W, 0, -0.17, 0, a);
    body.add(a);
    return a;
  });
  return Object.assign(g, { body, head, eyes, wheels, arms });
}
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

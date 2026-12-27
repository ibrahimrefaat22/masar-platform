/* One small 3D object for every course: in the strip of courses, on the course page, and the robot beside the sign-in form. */
import { CALM, ease, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';

export const COURSE3D = {};
export const M = {
  ink: mat('#0A0A0A', { roughness: 0.45 }),
  white: mat('#FFFFFF'),
  stone: mat('#EFF1EC'),
  olive: mat('#366313'),
  green: mat('#5E9E1A'),
  pale: mat('#DDE8D3'),
  lime: new THREE.MeshBasicMaterial({ color: new THREE.Color('#C8F55A') }),
};
const G = () => new THREE.Group(),
  V = THREE.Vector3;
export const blob = (g, r = 1.5) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    a = x.createRadialGradient(64, 64, 6, 64, 64, 62);
  a.addColorStop(0, 'rgba(0,0,0,.42)');
  a.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = a;
  x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 2.4, r * 1.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  g.add(m);
};
const make = (r, f) => () => {
  const g = G(),
    b = G();
  g.add(b);
  blob(g, r);
  g.body = b;
  g.tick = f(b) || (() => {});
  return g;
};
COURSE3D.scratch = make(1.5, (g) => {
  const B = [
    [M.ink, 2.3],
    [M.olive, 2.7],
    [M.white, 2],
    [M.green, 2.5],
  ].map(([m, w], i) => {
    const o = G();
    mesh(rbox(w, 0.66, 1.1, 0.14), m, 0, 0, 0, o);
    if (i < 3) mesh(rbox(0.46, 0.16, 0.8, 0.05), m, -w / 2 + 0.62, 0.4, 0, o);
    g.add(o);
    return o;
  });
  return (t, k) =>
    B.forEach((o, i) => {
      o.position.set(i % 2 ? 0.18 : -0.1, 0.36 + i * (0.72 + k * 0.08 * (1 + Math.sin(t * 2 + i))), 0);
      o.rotation.y = Math.sin(t * 0.9 + i * 0.8) * 0.1 * (1 + k);
    });
});
COURSE3D.robotics = make(1.1, (g) => {
  const b = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' });
  b.scale.setScalar(1.5);
  g.add(b);
  return (t, k) => {
    b.arms[1].rotation.z = 0.2 + k * (1.9 + Math.sin(t * 7) * 0.35);
    b.head.rotation.y = Math.sin(t * 0.8) * 0.4;
    b.eyes.forEach((e) => (e.scale.y = t % 3.4 < 0.12 ? 0.1 : 1));
    b.wheels.forEach((w) => (w.rotation.x = t * k * 2));
  };
});
COURSE3D.web = make(1.7, (g) => {
  const s = G();
  s.position.y = 1.55;
  g.add(s);
  mesh(rbox(3.3, 2.5, 0.22, 0.16), M.ink, 0, 0, 0, s);
  mesh(rbox(3.08, 2, 0.08, 0.07), M.white, 0, -0.14, 0.1, s);
  [M.green, M.lime, M.white].forEach((m, i) =>
    mesh(new THREE.SphereGeometry(0.07, 14, 10), m, -1.38 + i * 0.22, 1.06, 0.12, s),
  );
  const P = [
    [1.5, 0.9, M.olive, -0.68, 0.3],
    [1.1, 0.9, M.pale, 0.8, 0.3],
    [0.84, 0.5, M.stone, -0.98, -0.62],
    [0.84, 0.5, M.stone, 0, -0.62],
    [0.84, 0.5, M.stone, 0.98, -0.62],
  ].map(([w, h, m, x, y]) => {
    const o = mesh(rbox(w, h, 0.1, 0.05), m, x, y, 0.2, s);
    return o;
  });
  const bt = mesh(rbox(0.62, 0.2, 0.08, 0.09), M.lime, -0.68, 0.1, 0.3, s);
  const sh = new THREE.Shape();
  [
    [0, 0],
    [0, -0.62],
    [0.15, -0.48],
    [0.26, -0.72],
    [0.37, -0.67],
    [0.26, -0.44],
    [0.46, -0.43],
  ].forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x, y));
  const cu = mesh(
    new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }),
    M.ink,
    0,
    0,
    0.5,
    s,
  );
  return (t, k) => {
    const c = (t % 3) / 3,
      a = Math.min(1, c / 0.4),
      e = a * a * (3 - 2 * a),
      p = c > 0.42 && c < 0.55;
    cu.position.set(1.1 - 1.6 * e, -0.5 + 0.6 * e, p ? 0.4 : 0.55);
    bt.scale.setScalar(p ? 0.85 : 1);
    P.forEach((o, i) => (o.position.z = 0.2 + k * 0.12 * (1 + Math.sin(t * 1.7 + i))));
  };
});
COURSE3D.python = make(1.5, (g0) => {
  const g = G();
  g.scale.setScalar(0.84);
  g0.add(g);
  const N = 78,
    I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), mat('#FFFFFF', { roughness: 0.4 }), N),
    T = new THREE.Object3D(),
    A = new THREE.Color('#FFFFFF'),
    B = new THREE.Color('#5E9E1A');
  for (let i = 0; i < N; i++) I.setColorAt(i, i % 9 < 4 ? B : A);
  I.frustumCulled = false;
  g.add(I);
  const h = G(),
    m = mesh(new THREE.SphereGeometry(0.42, 26, 18), M.white, 0, 0, 0, h);
  m.scale.set(0.95, 0.72, 1.2);
  [-1, 1].forEach((k) => {
    mesh(new THREE.SphereGeometry(0.12, 14, 10), M.ink, k * 0.23, 0.2, 0.28, h);
    mesh(new THREE.SphereGeometry(0.045, 10, 8), M.white, k * 0.25, 0.25, 0.38, h);
  });
  const to = mesh(rbox(0.07, 0.03, 0.4, 0.012), M.lime, 0, -0.06, 0.62, h);
  g.add(h);
  const at = (q, t, k, v) => {
    const a = q * Math.PI * 4.6,
      r = 1.25 - Math.max(0, q - 0.62) * 2.2;
    return v.set(
      Math.cos(a) * Math.max(0.12, r),
      0.3 + q * 1.25 + Math.max(0, q - 0.7) * 3.1,
      Math.sin(a) * Math.max(0.12, r) +
        Math.max(0, q - 0.8) * 1.5 +
        Math.sin(t * 1.6 + q * 4) * 0.05 * (1 + k),
    );
  };
  return (t, k) => {
    for (let i = 0; i < N; i++) {
      const q = i / (N - 1);
      at(q, t, k, T.position);
      T.scale.setScalar(0.12 + 0.2 * Math.min(1, q * 3));
      T.updateMatrix();
      I.setMatrixAt(i, T.matrix);
    }
    I.instanceMatrix.needsUpdate = true;
    at(1, t, k, h.position);
    h.position.y += 0.12;
    h.position.z += 0.2;
    h.rotation.y = Math.sin(t * 0.9) * 0.45;
    to.scale.z = Math.sin(t * 6) > 0.3 ? 1 : 0.1;
  };
});
COURSE3D.ai = make(1.5, (g) => {
  const C = [
      [-1.35, 3],
      [0, 4],
      [1.35, 2],
    ].map(([x, n], c) =>
      [...Array(n)].map((_, i) => new V(x, 1.6 + (i - (n - 1) / 2) * 0.78, Math.sin(i * 2 + c) * 0.3)),
    ),
    E = [];
  C.flat().forEach((p, i) =>
    mesh(new THREE.SphereGeometry(0.24, 24, 18), i === 7 ? M.green : M.ink, p.x, p.y, p.z, g),
  );
  for (let c = 0; c < 2; c++)
    C[c].forEach((a) =>
      C[c + 1].forEach((b) => {
        E.push([a, b]);
        const l = mesh(new THREE.CylinderGeometry(0.022, 0.022, a.distanceTo(b), 6), M.olive, 0, 0, 0, g);
        l.position.lerpVectors(a, b, 0.5);
        l.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize());
      }),
    );
  const P = [...Array(12)].map((_, i) => mesh(new THREE.SphereGeometry(0.085, 12, 10), M.green, 0, 0, 0, g));
  return (t, k) =>
    P.forEach((o, i) => {
      const q = t * (0.35 + k * 0.4) + i * 0.37,
        [a, b] = E[(i * 5 + Math.floor(q) * 7) % E.length];
      o.position.lerpVectors(a, b, q % 1);
    });
});
const books = (n) =>
  make(1.7, (g) => {
    const cols = [M.green, M.white, M.pale];
    for (let i = 0; i < n; i++) {
      const o = G(),
        w = 2.7 - i * 0.22;
      mesh(rbox(w, 0.1, 1.8, 0.04), cols[i], 0, 0.24, 0, o);
      mesh(rbox(w, 0.1, 1.8, 0.04), cols[i], 0, -0.24, 0, o);
      mesh(rbox(w, 0.56, 0.12, 0.05), cols[i], 0, 0, 0.86, o);
      mesh(new THREE.BoxGeometry(w - 0.16, 0.42, 1.6), M.stone, 0, 0, -0.04, o);
      mesh(rbox(w * 0.4, 0.08, 0.05, 0.02), i === 1 ? M.olive : M.white, -w * 0.18, 0, 0.93, o);
      o.position.y = 0.3 + i * 0.6;
      o.rotation.y = i % 2 ? -0.16 : 0.12;
      g.add(o);
    }
    const c = G(),
      y = 0.3 + n * 0.6;
    mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.44, 36), M.white, 0, 0.02, 0, c);
    const b = mesh(rbox(1.9, 1.9, 0.1, 0.04), M.white, 0, 0.29, 0, c);
    b.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
    mesh(rbox(0.06, 0.7, 0.06, 0.02), M.lime, 0.98, -0.03, 0.42, c);
    g.add(c);
    return (t, k) => {
      c.position.y = y + k * (0.12 + Math.abs(Math.sin(t * 1.8)) * 0.22);
      c.rotation.set(0.08, t * k * 0.6 + 0.4, 0.05);
    };
  });
// the people on the accounts page, one robot for each role. A stopped account sleeps
const worker = (body, accent, hold) =>
  make(1.35, (g) => {
    const b = makeRobot({ body, accent });
    b.scale.setScalar(1.68);
    g.add(b);
    const lively = hold(b);
    return (t, k, li) => {
      const off = !!li?.classList.contains('asleep'),
        n = (b.nap = (b.nap ?? (off ? 1 : 0)) + ((off ? 1 : 0) - (b.nap ?? 0)) * (CALM.matches ? 1 : 0.07));
      b.head.rotation.set(n * 0.42, Math.sin(t * 0.8) * 0.35 * (1 - n), n * 0.16);
      b.body.position.y = -n * 0.1 + Math.sin(t * (off ? 1.1 : 2.1)) * 0.02;
      b.eyes.forEach((e) => (e.scale.y = n > 0.5 || t % 3.7 < 0.12 ? 0.1 : 1));
      lively(t, k * (1 - n), n);
    };
  });
COURSE3D.instructor = worker('#FFFFFF', '#5E9E1A', (b) => {
  const s = G();
  mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.05, 12), M.ink, 0, 0.5, 0, s);
  mesh(new THREE.SphereGeometry(0.07, 16, 12), M.lime, 0, 1.05, 0, s);
  s.position.set(0, -0.36, 0.12);
  s.rotation.x = Math.PI;
  b.arms[1].add(s);
  return (t, k, n) => {
    b.arms[1].rotation.z = (1 - n) * (2.35 + Math.sin(t * (1.6 + k * 5)) * (0.08 + k * 0.18)) + n * 0.15;
    b.arms[0].rotation.z = -0.15;
  };
});
COURSE3D.supervisor = worker('#5E9E1A', '#FFFFFF', (b) => {
  const f = G();
  mesh(rbox(0.92, 0.66, 0.08, 0.05), M.ink, 0, 0, 0, f);
  mesh(rbox(0.78, 0.54, 0.05, 0.03), M.white, 0, 0, 0.05, f);
  [0.12, 0, -0.12].forEach((y, i) =>
    mesh(rbox(i === 2 ? 0.3 : 0.52, 0.05, 0.02, 0.01), M.olive, i === 2 ? -0.11 : 0, y, 0.09, f),
  );
  mesh(rbox(0.26, 0.1, 0.1, 0.03), M.lime, 0, 0.33, 0.04, f);
  f.position.set(0, 0.52, 0.56);
  f.rotation.x = -0.28;
  b.body.add(f);
  return (t, k, n) => {
    b.arms.forEach((a, i) => {
      a.rotation.x = -1.05 * (1 - n * 0.5);
      a.rotation.z = (i ? -1 : 1) * 0.22;
    });
    f.position.y = 0.52 + Math.sin(t * 3) * 0.03 * k - n * 0.12;
  };
});
COURSE3D.owner = worker('#3B4035', '#C8F55A', (b) => {
  const y = G();
  mesh(new THREE.TorusGeometry(0.17, 0.06, 14, 30), M.green, 0, 0.2, 0, y);
  mesh(rbox(0.1, 0.62, 0.09, 0.03), M.green, 0, -0.24, 0, y);
  mesh(rbox(0.2, 0.09, 0.09, 0.02), M.green, 0.12, -0.3, 0, y);
  mesh(rbox(0.26, 0.09, 0.09, 0.02), M.green, 0.14, -0.47, 0, y);
  y.position.set(0, -0.5, 0.14);
  y.rotation.z = Math.PI;
  b.arms[0].add(y);
  return (t, k, n) => {
    b.arms[0].rotation.z = -(1 - n) * (2.2 + Math.sin(t * (1.5 + k * 5)) * (0.07 + k * 0.18)) - n * 0.15;
    y.rotation.y = Math.sin(t * 1.3) * 0.5 * (1 - n);
    b.arms[1].rotation.z = 0.15;
  };
});
// for "why Masar"
COURSE3D.climb = make(2.1, (g0) => {
  const g = G();
  g.scale.setScalar(0.8);
  g0.add(g);
  const cap = G(),
    bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }),
    S = [
      [M.green, 0.5],
      [M.white, 1],
      [M.pale, 1.5],
      [M.olive, 2],
    ];
  S.forEach(([m, h], i) => {
    mesh(rbox(0.98, h, 1.3, 0.12), m, -1.5 + i, h / 2, 0, g);
    mesh(rbox(0.36, 0.12, 0.7, 0.04), m, -1.5 + i, h + 0.04, -0.05, g);
  });
  mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.22, 30), M.stone, 0, 0, 0, cap);
  const b = mesh(rbox(0.95, 0.95, 0.06, 0.02), M.stone, 0, 0.13, 0, cap);
  b.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  mesh(rbox(0.04, 0.34, 0.04, 0.01), M.lime, 0.49, -0.03, 0.2, cap);
  g.add(cap, bot);
  bot.scale.setScalar(0.72);
  bot.rotation.y = 0.9;
  return (t, k) => {
    const q = (t * 0.42) % 4.6,
      i = Math.min(3, Math.floor(q)),
      f = i < 3 ? ease(Math.max(0, Math.min(1, (q - i - 0.35) / 0.5))) : 0,
      h = (n) => S[n][1] + 0.1,
      top = q > 3;
    bot.position.set(
      -1.5 + i + f,
      h(i) + (h(Math.min(3, i + 1)) - h(i)) * f + Math.sin(Math.PI * f) * 0.34,
      0.1,
    );
    bot.arms.forEach(
      (a, n) => (a.rotation.z = (n ? 1 : -1) * (top ? 2.5 + Math.sin(t * 11) * 0.2 : 0.15 + k * 0.3)),
    );
    bot.eyes.forEach((e) => (e.scale.y = t % 3.6 < 0.12 ? 0.1 : 1));
    cap.position.set(1.5, 3.85 + Math.sin(t * 1.8) * 0.07, 0.1);
    cap.rotation.y = t * 0.7;
  };
});
COURSE3D.live = make(1.9, (g) => {
  mesh(rbox(3.3, 0.16, 2, 0.07), M.ink, 0, 0.1, 0.5, g);
  mesh(rbox(2.9, 0.03, 1.1, 0.01), mat('#2B2B2B'), 0, 0.19, 0.3, g);
  mesh(rbox(0.9, 0.03, 0.5, 0.02), mat('#3A3A3A'), 0, 0.19, 1.15, g);
  const lid = G();
  lid.position.set(0, 0.18, -0.48);
  lid.rotation.x = -0.2;
  g.add(lid);
  mesh(rbox(3.3, 2.2, 0.14, 0.1), M.ink, 0, 1.1, 0, lid);
  mesh(rbox(3.04, 1.94, 0.04, 0.06), M.white, 0, 1.1, 0.07, lid);
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' });
  bot.scale.setScalar(1.12);
  bot.position.set(-0.35, 0.12, 0.2);
  bot.wheels.forEach((w) => (w.visible = false));
  lid.add(bot);
  const say = G();
  mesh(rbox(0.95, 0.6, 0.14, 0.16), M.olive, 0, 0, 0, say);
  [-0.24, 0, 0.24].forEach((x) => mesh(new THREE.SphereGeometry(0.07, 14, 10), M.white, x, 0, 0.09, say));
  lid.add(say);
  return (t, k) => {
    bot.arms[1].rotation.z = 2.2 + Math.sin(t * (4 + k * 5)) * 0.35;
    bot.arms[0].rotation.z = -0.15;
    bot.head.rotation.set(0, Math.sin(t * 0.9) * 0.35, Math.sin(t * 1.3) * 0.06);
    bot.body.position.y = Math.sin(t * 2) * 0.03;
    bot.eyes.forEach((e) => (e.scale.y = t % 3.2 < 0.12 ? 0.1 : 1));
    say.position.set(1.12, 1.85 + Math.sin(t * 1.7) * 0.05, 0.3);
    say.scale.setScalar(1 + k * 0.12);
  };
});
COURSE3D.see = make(1.8, (g) => {
  const s = G();
  s.position.y = 1.6;
  g.add(s);
  mesh(rbox(3.5, 2.3, 0.18, 0.16), M.ink, 0, 0, 0, s);
  mesh(rbox(3.24, 2.04, 0.06, 0.1), M.white, 0, 0, 0.09, s);
  const gear = (r, n, m) => {
    const p = new THREE.Shape(),
      N = n * 4;
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2,
        R = i % 4 < 2 ? r : r * 0.78;
      p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R);
    }
    p.closePath();
    const h = new THREE.Path();
    h.absarc(0, 0, r * 0.32, 0, 7, true);
    p.holes.push(h);
    return mesh(
      new THREE.ExtrudeGeometry(p, {
        depth: 0.22,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.03,
      }),
      m,
      0,
      0,
      0,
      s,
    );
  };
  const a = gear(0.78, 10, M.olive),
    b = gear(0.5, 8, M.green),
    bars = [
      [0.95, 0.62],
      [0.7, 0.36],
      [0.95, -0.5],
      [0.6, -0.76],
    ].map(([w, y], i) => mesh(rbox(w, 0.13, 0.06, 0.05), i % 2 ? M.pale : M.ink, -1.46 + w / 2, y, 0.14, s));
  a.position.set(0.3, -0.12, 0.25);
  b.position.set(1.3, 0.42, 0.25);
  return (t, k) => {
    const z = 0.25 + k * 0.45;
    a.position.z = z + Math.sin(t * 1.4) * 0.05;
    b.position.z = z + 0.06 + Math.sin(t * 1.4 + 1) * 0.05;
    a.rotation.z = t * (0.4 + k * 0.6);
    b.rotation.z = -t * (0.4 + k * 0.6) * 1.25 + 0.2;
    bars.forEach((o, i) => (o.position.z = 0.14 + k * 0.06 * (1 + Math.sin(t * 2 + i))));
  };
});
COURSE3D.bac1 = books(2);
COURSE3D.bac2 = books(3);

/** Draws the object of every item with `data-object` inside the host. An item that is `.on` comes alive. */
export function mountShelf(host, { signal }) {
  const S = stage(host, { shadow: false, signal });
  softLights(S.scene);
  const O = [...host.querySelectorAll('[data-object]')].map((l) => {
      const g = COURSE3D[l.dataset.object]();
      S.scene.add(g);
      return { l, o: l.querySelector('.o'), g, k: 0, j: 0, was: false };
    }),
    cam = S.cam;
  cam.fov = 27;
  let T = 0;
  S.tick = (dt, t) => {
    T = CALM.matches ? 2 : t;
    O.forEach((x) => {
      const a = x.l.classList.contains('on');
      if (a && !x.was) x.j = 1;
      x.was = a;
      x.k += ((a ? 1 : 0) - x.k) * Math.min(1, dt * (CALM.matches ? 60 : 5));
      x.j = Math.max(0, x.j - dt * 1.5);
    });
  };
  S.draw = () => {
    const r = S.r,
      b = S.r.domElement.getBoundingClientRect();
    r.setScissorTest(false);
    r.setViewport(0, 0, b.width, b.height);
    r.autoClear = false;
    r.clear();
    r.setScissorTest(true);
    O.forEach((x) => (x.g.visible = false));
    O.forEach((x) => {
      const p = x.o.getBoundingClientRect(),
        c = x.l.getBoundingClientRect();
      if (
        p.width < 14 ||
        p.height < 14 ||
        p.bottom < 0 ||
        p.top > innerHeight ||
        x.l.classList.contains('off')
      )
        return;
      const y = b.bottom - p.bottom;
      r.setViewport(p.left - b.left, y, p.width, p.height);
      r.setScissor(Math.max(0, c.left - b.left), b.bottom - c.bottom, c.width, c.height);
      cam.aspect = p.width / p.height;
      const d = Math.max(1, 1.05 / cam.aspect);
      cam.position.set(0, 2.1, 8.4 * d);
      cam.lookAt(0, 1.45, 0);
      cam.updateProjectionMatrix();
      x.g.visible = true;
      x.g.tick(T, x.k, x.l);
      const j = CALM.matches ? 0 : Math.sin(Math.PI * x.j);
      x.g.body.position.y = j * 0.5;
      x.g.body.rotation.y =
        -0.35 +
        Math.sin(T * 0.55) * 0.3 * (0.4 + x.k) +
        ease(x.j) * Math.PI * 2 * (x.j > 0 && !CALM.matches ? 1 : 0);
      r.render(S.scene, cam);
      x.g.visible = false;
    });
    r.setScissorTest(false);
  };
}

const pointer = (signal) => {
  const m = { x: 0, y: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      m.x = e.clientX / innerWidth - 0.5;
      m.y = e.clientY / innerHeight - 0.5;
    },
    { signal },
  );
  return m;
};

export function mountObject(host, { object, far = 1, signal }) {
  const S = stage(host, { shadow: false, signal }),
    { scene, cam } = S,
    m = pointer(signal),
    g = COURSE3D[object]();
  softLights(scene);
  scene.add(g);
  let jump = CALM.matches ? 0 : 1;
  S.onsize = () => {
    cam.fov = 28;
    const d = Math.max(1, 1.12 / cam.aspect) * far;
    cam.position.set(0, 2.3, 9.6 * d);
    cam.lookAt(0, 1.62 + (far - 1) * 0.9, 0);
  };
  S.tick = (dt, t) => {
    const T = CALM.matches ? 2 : t;
    jump = Math.max(0, jump - dt * 0.9);
    g.tick(T, 1);
    g.body.rotation.y = -0.35 + Math.sin(T * 0.5) * 0.4 + (CALM.matches ? 0 : m.x * 0.8) + ease(jump) * 6.283;
    g.body.position.y = Math.sin(Math.PI * jump) * 0.6;
  };
  S.size();
}

/** The robot stands beside a board, like a teacher, and the board turns to show the chosen lesson. */
export function mountBoard(host, { signal }) {
  const S = stage(host, { shadow: false, signal }),
    { scene, cam } = S,
    m = pointer(signal);
  softLights(scene);
  const board = G(),
    W = 5.2,
    H = (W * 9) / 16;
  board.position.set(0.75, 2.35, 0);
  scene.add(board);
  mesh(rbox(W + 0.26, H + 0.26, 0.2, 0.14), M.ink, 0, 0, 0, board);
  const blank = new THREE.Color('#EFF1EC'),
    face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: blank }));
  face.position.z = 0.108;
  board.add(face);
  const post = G();
  post.position.set(0.75, 0, -0.1);
  scene.add(post);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 18), M.ink, 0, 0.42, 0, post);
  mesh(rbox(1.7, 0.12, 0.8, 0.06), M.ink, 0, 0.06, 0, post);
  const floor = G();
  floor.position.set(0.2, 0, 0.2);
  blob(floor, 3.1);
  scene.add(floor);
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' });
  bot.scale.setScalar(1.42);
  bot.position.set(-2.75, 0, 0.9);
  bot.rotation.y = 0.32;
  scene.add(bot);
  const under = G();
  under.position.set(-2.75, 0, 0.95);
  blob(under, 0.95);
  scene.add(under);
  const load = new THREE.TextureLoader();
  let turn = 0,
    want = null,
    next = null,
    hello = CALM.matches ? 0 : 2.4,
    first = true,
    ask = 0;
  const put = () => {
    const old = face.material.map;
    if (old === next) return;
    face.material.map = next;
    face.material.color.set(next ? '#FFFFFF' : blank);
    face.material.needsUpdate = true;
    old?.dispose();
  };
  signal.addEventListener('abort', () => {
    if (next && next !== face.material.map) next.dispose();
  });
  S.onsize = () => {
    cam.fov = 26;
    S.home = [0, 2.5, Math.max(11.4, 19.4 / cam.aspect)];
  };
  S.tick = (dt, t) => {
    const calm = CALM.matches;
    hello = Math.max(0, hello - dt);
    if (turn > 0) {
      const was = turn;
      turn = Math.max(0, turn - dt * 1.35);
      if (was > 0.5 && turn <= 0.5) put();
    }
    board.rotation.y = -0.16 + (calm ? 0 : m.x * 0.16) + ease(1 - turn) * Math.PI * 2 * (turn > 0 ? 1 : 0);
    board.rotation.x = calm ? 0 : m.y * 0.05;
    const point = Math.max(0, Math.sin(Math.PI * Math.min(1, turn * 1.2)));
    bot.arms[1].rotation.z = 0.2 + point * 1.5 + (calm ? 0 : Math.sin(t * 1.6) * 0.05);
    bot.arms[0].rotation.z =
      -0.14 - (hello > 0 ? Math.min(1, hello * 3) * (2.3 + Math.sin(t * 11) * 0.35) : 0);
    bot.body.position.y = calm ? 0 : Math.sin(t * 2.1) * 0.02 + point * 0.08;
    bot.head.rotation.set(calm ? 0 : m.y * 0.3, calm ? 0 : turn > 0 ? 0.7 : m.x * 0.9, 0);
    bot.eyes.forEach((e) => (e.scale.y = t % 3.8 < 0.12 && !calm ? 0.1 : 1));
    cam.position.set(S.home[0] + (calm ? 0 : m.x * 0.5), S.home[1], S.home[2]);
    cam.lookAt(-0.15, 1.98, 0);
  };
  S.size();
  return {
    show(url) {
      if (url === want) return;
      want = url;
      const mine = ++ask;
      const ready = (map) => {
        if (signal.aborted || mine !== ask) return void map?.dispose();
        if (next && next !== face.material.map) next.dispose();
        next = map;
        if (first || CALM.matches) {
          first = false;
          put();
          S.dirty = true;
        } else if (turn <= 0.5) turn = 1;
      };
      if (!url) return ready(null);
      load.load(
        url,
        (map) => {
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = S.r.capabilities.getMaxAnisotropy();
          ready(map);
        },
        undefined,
        () => ready(null),
      );
    },
  };
}

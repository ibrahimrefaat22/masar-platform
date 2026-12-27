/* Three scenes that show the chosen age: number balloons, a birthday cake, a robot that grows. */
import { CALM, lights, makeRobot, mat, mesh, rbox, stage, THREE } from './kit.js';

export function mountAge(host, { age, idea, signal }) {
  const S = stage(host, { signal });
  let pick, change;
  const { scene, cam, r } = S;
  lights(scene, { amb: 0.55, sun: 0.55, pos: [-5, 11, 8], area: 8 });
  // soft studio reflections for the foil balloons
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.42, 0.44, 0.4);
  const pan = (x, y, z, a, b, i) => {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(a, b),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }),
    );
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    room.add(p);
  };
  pan(0, 9, 3, 12, 5, 5);
  pan(-9, 2, 4, 3, 10, 4);
  pan(9, 3, 3, 2, 9, 3);
  pan(0, -8, 0, 14, 14, 0.15);
  const env = new THREE.PMREMGenerator(r).fromScene(room, 0.03).texture;
  const foil = (c, m = 0.55) => mat(c, { metalness: m, roughness: 0.2, envMap: env, envMapIntensity: 1 });
  const F = {
      olive: foil('#366313'),
      ink: foil('#1A1A1A', 0.3),
      white: foil('#F4F6F1', 0.1),
      lime: foil('#C8F55A', 0.1),
    },
    M = {
      ink: mat('#0A0A0A', { roughness: 0.45 }),
      white: mat('#FFFFFF'),
      olive: mat('#366313'),
      green: mat('#5E9E1A'),
      pale: mat('#DDE8D3'),
      lime: new THREE.MeshBasicMaterial({ color: new THREE.Color('#C8F55A') }),
    };
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.13 }));
  fl.rotation.x = -Math.PI / 2;
  fl.receiveShadow = true;
  scene.add(fl);
  const G = { balloons: new THREE.Group(), cake: new THREE.Group(), grow: new THREE.Group() };
  Object.values(G).forEach((g) => scene.add(g));
  let pulse = 0;

  /* 1: number balloons */
  const P = {
    0: [
      [
        [0.5, 1.6],
        [0.1, 1.3],
        [0.04, 0.8],
        [0.1, 0.3],
        [0.5, 0],
        [0.9, 0.3],
        [0.96, 0.8],
        [0.9, 1.3],
      ],
      1,
    ],
    1: [
      [
        [0.16, 1.24],
        [0.36, 1.44],
        [0.52, 1.56],
        [0.54, 1.3],
        [0.54, 0.7],
        [0.54, 0],
      ],
    ],
    2: [
      [
        [0.05, 1.2],
        [0.22, 1.52],
        [0.58, 1.6],
        [0.92, 1.32],
        [0.82, 0.92],
        [0.42, 0.46],
        [0.1, 0.06],
        [0.5, 0.02],
        [0.96, 0.04],
      ],
    ],
    3: [
      [
        [0.08, 1.4],
        [0.45, 1.62],
        [0.86, 1.38],
        [0.76, 1.0],
        [0.44, 0.86],
        [0.84, 0.7],
        [0.95, 0.32],
        [0.5, 0],
        [0.05, 0.2],
      ],
    ],
    4: [
      [
        [0.6, 1.6],
        [0.32, 1.05],
        [0.04, 0.52],
        [0.5, 0.46],
        [1, 0.48],
      ],
      0,
      [
        [0.72, 1.0],
        [0.72, 0.5],
        [0.72, 0],
      ],
    ],
    5: [
      [
        [0.9, 1.58],
        [0.5, 1.6],
        [0.18, 1.54],
        [0.13, 1.2],
        [0.14, 0.92],
        [0.5, 1.02],
        [0.9, 0.8],
        [0.92, 0.34],
        [0.55, 0],
        [0.08, 0.16],
      ],
    ],
    6: [
      [
        [0.8, 1.54],
        [0.4, 1.3],
        [0.1, 0.82],
        [0.05, 0.4],
        [0.3, 0.03],
        [0.7, 0.03],
        [0.94, 0.4],
        [0.7, 0.8],
        [0.36, 0.8],
        [0.1, 0.5],
      ],
    ],
    7: [
      [
        [0.05, 1.56],
        [0.5, 1.58],
        [0.92, 1.54],
        [0.76, 1.05],
        [0.54, 0.5],
        [0.4, 0],
      ],
    ],
    8: [
      [
        [0.5, 0.86],
        [0.84, 1.2],
        [0.5, 1.6],
        [0.16, 1.2],
        [0.5, 0.86],
        [0.93, 0.42],
        [0.5, 0],
        [0.07, 0.42],
      ],
      1,
    ],
  };
  P[9] = [P[6][0].map(([x, y]) => [1 - x, 1.6 - y])];
  function digit(n, m) {
    const g = new THREE.Group(),
      [a, closed, b] = P[n];
    [a, b].forEach((p, i) => {
      if (!p) return;
      const c = new THREE.CatmullRomCurve3(
          p.map(([x, y]) => new THREE.Vector3((x - 0.5) * 2.1, y * 2.1, i * 0.05)),
          !!closed,
          'centripetal',
        ),
        R = 0.4;
      mesh(new THREE.TubeGeometry(c, 110, R, 26, !!closed), m, 0, 0, 0, g);
      if (!closed)
        [0, 1].forEach((q) => {
          const e = c.getPointAt(q);
          mesh(new THREE.SphereGeometry(R, 26, 18), m, e.x, e.y, e.z, g);
        });
    });
    return g;
  }
  const line = (a, b) => {
    const c = new THREE.QuadraticBezierCurve3(
      a,
      new THREE.Vector3((a.x + b.x) / 2 + 0.25, (a.y + b.y) / 2, (a.z + b.z) / 2),
      b,
    );
    return new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.014, 6), M.ink);
  };
  const hold = new THREE.Vector3(0, 0.35, 0),
    wt = mesh(rbox(0.9, 0.7, 0.9, 0.14), M.ink, 0, 0.35, 0, G.balloons);
  mesh(new THREE.BoxGeometry(0.16, 0.72, 0.92), M.lime, 0, 0.35, 0, G.balloons);
  [
    [-2.5, 2.7, -0.9, 0.52, F.white],
    [2.55, 3.2, -0.9, 0.46, F.lime],
    [2.9, 1.95, -0.3, 0.36, F.ink],
    [-2.9, 1.75, -0.2, 0.38, F.olive],
  ].forEach(([x, y, z, s, m], i) => {
    const g = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(s, 36, 26), m, 0, 0, 0, g);
    b.scale.y = 1.14;
    g.position.set(x, y, z);
    g.userData = { y, i };
    G.balloons.add(g, line(new THREE.Vector3(x, y - s * 1.12, z), hold));
  });
  let num = null;
  const old = [];
  function balloons() {
    if (num) {
      num.userData.v = 0.5;
      old.push(num);
    }
    num = new THREE.Group();
    const d = String(age).split(''),
      k = d.length > 1 ? 1.32 : 0;
    d.forEach((n, i) => {
      const g = digit(+n, i || d.length === 1 ? F.olive : F.ink),
        x = d.length > 1 ? (i ? k : -k) : 0;
      g.position.set(x, 0, 0);
      g.rotation.y = (i ? -1 : 1) * 0.1 * (d.length - 1);
      g.userData = { i };
      num.add(g);
    });
    num.position.y = 2.15;
    num.userData = { t: 0 };
    const l = new THREE.Group();
    d.forEach((n, i) =>
      l.add(line(new THREE.Vector3(d.length > 1 ? (i ? k : -k) : 0, -0.35, 0), hold.clone().setY(-1.8))),
    );
    num.add(l);
    G.balloons.add(num);
  }

  /* 2: a cake with one candle for every year */
  {
    const c = G.cake;
    mesh(new THREE.CylinderGeometry(3, 3, 0.14, 72), M.ink, 0, 0.07, 0, c);
    mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.25, 72), M.white, 0, 0.76, 0, c);
    mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.1, 64), M.olive, 0, 1.94, 0, c);
    const drip = (R, y, n, m, q) => {
      mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.16, 72), m, 0, y, 0, c);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          h = 0.18 + ((i * 7) % 5) * q;
        const e = mesh(
          new THREE.CylinderGeometry(0.1, 0.1, h, 14),
          m,
          Math.cos(a) * (R + 0.01),
          y - h / 2,
          Math.sin(a) * (R + 0.01),
          c,
        );
        mesh(new THREE.SphereGeometry(0.1, 14, 10), m, 0, -h / 2, 0, e);
      }
    };
    drip(2.4, 1.42, 34, M.green, 0.07);
    drip(1.35, 2.5, 20, M.white, 0.06);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      mesh(new THREE.SphereGeometry(0.13, 16, 12), M.pale, Math.cos(a) * 2.46, 0.2, Math.sin(a) * 2.46, c);
    }
  }
  const candles = [...Array(18)].map((_, i) => {
    const g = new THREE.Group(),
      top = i < 6,
      k = i - 6,
      a = top
        ? (i / 6) * Math.PI * 2 + 0.26
        : Math.PI / 2 + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI * 2) / 12 + 0,
      R = top ? 0.85 : 1.92;
    g.position.set(Math.cos(a) * R, top ? 2.56 : 1.48, Math.sin(a) * R);
    mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.85, 16), i % 2 ? M.ink : M.white, 0, 0.42, 0, g);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), M.lime);
    f.scale.set(0.8, 1.75, 0.8);
    f.position.y = 1.08;
    g.add(f);
    g.userData = { f, on: i < age ? 1 : 0 };
    G.cake.add(g);
    return g;
  });

  /* 3: the robot grows beside a height ruler and changes what it carries */
  const H = (a) => 1.75 + (a - 6) * 0.185,
    gr = G.grow;
  const tall = H(18) + 0.5;
  mesh(rbox(1.15, tall, 0.16, 0.08), M.white, -1.75, tall / 2, -0.5, gr);
  {
    const c = document.createElement('canvas');
    c.width = 230;
    c.height = Math.round(200 * tall);
    const x = c.getContext('2d');
    x.fillStyle = '#0A0A0A';
    x.textBaseline = 'middle';
    for (let a = 6; a <= 18; a++) {
      const y = c.height - H(a) * 200,
        big = a % 3 === 0;
      x.fillRect(0, y - 3, big ? 86 : 48, 6);
      if (big) {
        x.font = '800 58px "Alexandria Variable", Tahoma, sans-serif';
        x.fillText(a, 112, y + 3);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, tall),
      new THREE.MeshBasicMaterial({ map: t, transparent: true }),
    );
    p.position.set(-1.75, tall / 2, -0.41);
    gr.add(p);
  }
  const mark = mesh(rbox(2.5, 0.07, 0.2, 0.03), M.lime, -0.95, 2, -0.25, gr),
    bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' });
  bot.position.set(0.35, 0, 0.2);
  gr.add(bot);
  const props = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
  props.forEach((p) => {
    p.position.set(2.25, 0, 0.5);
    gr.add(p);
  });
  mesh(rbox(1.3, 0.5, 0.7, 0.1), M.olive, 0, 0.25, 0, props[0]);
  mesh(rbox(1.1, 0.5, 0.7, 0.1), M.white, -0.05, 0.76, 0, props[0]);
  mesh(rbox(1.3, 0.5, 0.7, 0.1), M.green, 0.1, 1.27, 0, props[0]);
  {
    const s = new THREE.Shape(),
      n = 10;
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2,
        q = i % 4 < 2 ? 0.85 : 0.68;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
    }
    const h = new THREE.Path();
    h.absarc(0, 0, 0.28, 0, Math.PI * 2, true);
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    mesh(g, M.olive, 0, 0.88, -0.1, props[1]);
    const g2 = mesh(g, M.ink, 0.75, 0.5, 0.35, props[1]);
    g2.scale.setScalar(0.55);
  }
  {
    mesh(rbox(1.7, 0.1, 1.1, 0.04), M.ink, 0, 0.72, 0, props[2]);
    const sc = mesh(rbox(1.7, 1.1, 0.08, 0.06), M.ink, 0, 1.28, -0.6, props[2]);
    sc.rotation.x = -0.16;
    [
      [0.9, 0.32, 'lime'],
      [0.6, 0.12, 'white'],
      [1.05, -0.08, 'white'],
      [0.45, -0.28, 'green'],
    ].forEach(([l, y, m]) => mesh(new THREE.BoxGeometry(l, 0.08, 0.02), M[m], -0.65 + l / 2, y, 0.06, sc));
    mesh(rbox(1.2, 0.66, 0.8, 0.1), M.pale, 0, 0.33, 0, props[2]);
  }
  [
    ['olive', 0.2],
    ['white', 0.6],
    ['green', 1],
  ].forEach(
    ([m, y], i) =>
      (mesh(rbox(1.5 - i * 0.12, 0.38, 1.05, 0.06), M[m], 0, y, 0, props[3]).rotation.y = i * 0.12),
  );
  const cap = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.24, 36), M.ink, 0, 0, 0, cap);
  const cb = mesh(rbox(1.25, 1.25, 0.07, 0.03), M.ink, 0, 0.15, 0, cap);
  cb.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  mesh(rbox(0.05, 0.46, 0.05, 0.02), M.lime, 0.6, -0.08, 0.3, cap);
  cap.position.set(0, 0.42, 0);
  bot.head.add(cap);
  let sc = H(age) / 1.98;

  change = () => {
    balloons();
    pulse = 1;
    S.dirty = true;
  };
  const VIEW = {
    balloons: [0, 2.75, 0.02, 0.04, 13.5],
    cake: [0, 1.62, 0.1, 0.34, 12.8],
    grow: [0.25, 2, 0.02, 0.09, 11.8],
  };
  pick = () => {
    Object.entries(G).forEach(([k, g]) => (g.visible = k === idea));
    S.size();
    pulse = 1;
  };
  S.onsize = (W, Hh) => {
    const a = W / Hh,
      [x, y, yaw, p, d0] = VIEW[idea],
      d = d0 * Math.max(1, 1.08 / a);
    cam.fov = 30;
    cam.position.set(
      x + Math.sin(yaw) * Math.cos(p) * d,
      y + Math.sin(p) * d,
      Math.cos(yaw) * Math.cos(p) * d,
    );
    cam.lookAt(x, y, 0);
  };
  let mx = 0;
  addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX / innerWidth - 0.5;
    },
    { signal },
  );
  S.tick = (dt, t) => {
    const calm = CALM.matches,
      q = calm ? 1 : Math.min(1, dt * 7),
      T = calm ? 0 : t;
    pulse = Math.max(0, pulse - dt * 1.6);
    scene.rotation.y += ((calm ? 0 : mx * 0.35) - scene.rotation.y) * Math.min(1, dt * 3);
    if (num) {
      const u = num.userData;
      u.t = Math.min(1, u.t + (calm ? 1 : dt * 1.5));
      const e = 1 - Math.pow(1 - u.t, 3) * Math.cos(u.t * 9);
      num.scale.setScalar(0.35 + 0.65 * e);
      num.children.forEach((g, i) => {
        if (g.userData.i !== undefined) {
          g.position.y = Math.sin(T * 1.1 + i * 1.4) * 0.07;
          g.rotation.z = Math.sin(T * 0.8 + i) * 0.03;
        }
      });
    }
    for (let i = old.length - 1; i >= 0; i--) {
      const o = old[i];
      o.userData.v += dt * 9;
      o.position.y += o.userData.v * dt * (calm ? 99 : 1.6);
      o.position.z -= dt * 3;
      if (o.position.y > 9) {
        G.balloons.remove(o);
        o.traverse((m) => m.geometry?.dispose());
        old.splice(i, 1);
      }
    }
    G.balloons.children.forEach((g) => {
      if (g.userData.y) g.position.y = g.userData.y + Math.sin(T + g.userData.i * 1.7) * 0.05;
    });
    candles.forEach((c, i) => {
      const u = c.userData;
      u.on += ((i < age ? 1 : 0) - u.on) * q;
      c.visible = u.on > 0.02;
      c.scale.set(1, Math.max(0.01, u.on), 1);
      u.f.scale.y = 1.75 + (calm ? 0 : Math.sin(t * 11 + i * 2.1) * 0.22 + Math.sin(t * 17 + i) * 0.12);
      u.f.position.x = calm ? 0 : Math.sin(t * 6 + i) * 0.012;
    });
    sc += (H(age) / 1.98 - sc) * q;
    bot.scale.setScalar(sc);
    mark.position.y = sc * 1.98;
    bot.arms[1].rotation.z =
      pulse > 0 && !calm
        ? 2.3 * Math.sin((Math.min(1, pulse * 2) * Math.PI) / 2) + Math.sin(t * 14) * 0.25 * pulse
        : 0.12;
    bot.eyes.forEach((e) => (e.scale.y = !calm && t % 4.2 < 0.13 ? 0.1 : 1));
    bot.head.rotation.y = calm ? 0 : mx * 0.8 + Math.sin(t * 0.7) * 0.12;
    const pi = age < 9 ? 0 : age < 12 ? 1 : age < 15 ? 2 : 3;
    props.forEach((p, i) => {
      p.userData.s = (p.userData.s ?? 0) + ((i === pi ? 1 : 0) - (p.userData.s ?? 0)) * q;
      p.visible = p.userData.s > 0.03;
      p.scale.setScalar(Math.max(0.01, p.userData.s));
    });
    cap.visible = props[3].userData.s > 0.1;
    cap.scale.setScalar(Math.max(0.01, props[3].userData.s));
  };
  balloons();
  pick();
  return {
    setAge(n) {
      if (n !== age) {
        age = n;
        change();
      }
    },
    setIdea(k) {
      idea = k;
      pick();
    },
  };
}

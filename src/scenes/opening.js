/* The first screen, before the road: the letters of the logo come from everywhere and build the name. The robot pushes one of them, then takes its place on the name. */
import { CALM, ease, lights, makeRobot, mat, mesh, rbox, stage, THREE } from './kit.js';
import { LETTERS, LOGO_COLOR } from './letters.js';
import { M } from './objects.js';

const G = () => new THREE.Group(),
  V = THREE.Vector3,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ball = (r) => new THREE.SphereGeometry(r, 26, 18);
const PX = 0.0044,
  LEFT = 1026,
  BASE = 982;
const FLIGHTS = {
  // when it lands, how long it flies, where it comes from, and how it turns
  M: [0.95, 0.85, [-15, 3, 3], [0, 0, 7]],
  a: [1.2, 0.9, [-3, 1.5, 17], [3, 4, 0]],
  s: [1.45, 0.9, [4, 9, 16], [-4, 3, 2]],
  a2: [1.7, 0.85, [9, 11, 2], [2, -3, -6]],
  r: [2.15, 1.35, [8.2, 0, 0], [0, 0, 0]],
  meem: [2.55, 0.7, [7, 11, 3], [3, 0, -5]],
  seen: [2.75, 0.75, [0, 13, 3], [6.3, 0, 0]],
  alef: [2.95, 0.75, [-5, 12, 4], [0, 3, 9]],
  reh: [3.15, 0.8, [-13, 6, 2], [0, -6, -4]],
};
// By day the black plate of the logo comes out of the floor and the letters land on it, because their colour cannot be read on a light page.
const RISE = (1116 - BASE) * PX,
  DAY = '#E6EDDF';
function name(S, { host, at, gone, signal, onTold, again }) {
  const { scene, cam } = S;
  lights(scene, { amb: 0.62, sun: 0.75, pos: [5, 11, 9], area: 10 });
  scene.fog = new THREE.Fog(DAY, 26, 60);
  const glow = new THREE.PointLight('#C8F55A', 5, 14);
  glow.position.set(0, 3.4, 3.4);
  scene.add(glow);
  const world = G();
  scene.add(world);
  const face = new THREE.MeshBasicMaterial({ color: LOGO_COLOR, fog: false }),
    side = mat('#6F8A12', { roughness: 0.5 });
  const letters = Object.entries(LETTERS).map(([id, [outline, ...holes]]) => {
    const read = (path, text) => {
      const n = text.split(' ').map(Number);
      for (let i = 0; i < n.length; i += 2)
        path[i ? 'lineTo' : 'moveTo']((n[i] - LEFT) * PX, (BASE - n[i + 1]) * PX);
      path.closePath();
      return path;
    };
    const shape = read(new THREE.Shape(), outline);
    holes.forEach((h) => shape.holes.push(read(new THREE.Path(), h)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.62, bevelEnabled: false });
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new V());
    g.translate(-c.x, -c.y, -c.z);
    const o = new THREE.Mesh(g, [face, side]);
    o.castShadow = true;
    o.home = new V(c.x, c.y, 0);
    [o.land, o.fly, o.from, o.spin] = FLIGHTS[id];
    o.id2 = id;
    o.hop = 0;
    o.done = false;
    world.add(o);
    return o;
  });
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' });
  world.add(bot);
  const w = 2054 * PX,
    h = 1116 * PX,
    r = 180 * PX,
    x = -LEFT * PX,
    y = -RISE,
    s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 20 });
  g.translate(0, 0, -0.83);
  const plate = new THREE.Mesh(g, [
    new THREE.MeshBasicMaterial({ color: '#0A0A0A', fog: false }),
    mat('#34382F'),
  ]);
  plate.castShadow = true;
  world.add(plate);
  // the polished floor: the same name, upside down under a pale sheet
  const under = world.clone(true);
  under.scale.y = -1;
  scene.add(under);
  const real = [],
    copy = [];
  world.traverse((o) => real.push(o));
  under.traverse((o) => {
    o.castShadow = o.receiveShadow = false;
    copy.push(o);
  });
  // the plate is seen above the floor only, and its picture under it only
  S.r.localClippingEnabled = true;
  const other = copy[real.indexOf(plate)],
    cut = (m, y) => {
      const c = m.clone();
      c.clippingPlanes = [new THREE.Plane(new V(0, y, 0), 0)];
      c.clipShadows = true;
      return c;
    };
  other.material = plate.material.map((m) => cut(m, -1));
  plate.material = plate.material.map((m) => cut(m, 1));
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 90),
    new THREE.ShadowMaterial({ color: '#1F3310', opacity: 0.2 }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.receiveShadow = true;
  shade.renderOrder = 2;
  scene.add(shade);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 90),
    new THREE.MeshBasicMaterial({ color: '#F8FAF5', transparent: true, opacity: 0.91 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  scene.add(floor);
  // sparks when a letter lands, and quiet dust far behind
  const paint = [M.ink, M.green, M.olive, M.lime],
    sparks = [...Array(72)].map((_, i) => {
      const o = mesh(rbox(0.13, 0.13, 0.13, 0.025), paint[i % 4], 0, -9, 0, scene);
      o.v = new V();
      o.life = 0;
      return o;
    });
  let next = 0;
  const burst = (x, y, z, n) => {
    for (let i = 0; i < n; i++) {
      const o = sparks[next++ % sparks.length],
        a = Math.random() * 6.28,
        f = 1.6 + Math.random() * 3.2;
      o.position.set(x, y, z);
      o.v.set(Math.cos(a) * f, 2.4 + Math.random() * 4, Math.sin(a) * f * 0.7 + 1);
      o.life = 1;
    }
  };
  const far = [...Array(34)].map((_, i) => {
    const r = (n) => {
        const x = Math.sin((i + 1) * n) * 9973;
        return x - Math.floor(x);
      },
      o = mesh(
        ball(0.07),
        new THREE.MeshBasicMaterial({ color: i % 5 ? '#C2CCB9' : '#8FB53F', fog: false }),
        (r(3.1) - 0.5) * 30,
        r(5.7) * 11 + 0.4,
        -6 - r(7.3) * 12,
        scene,
      );
    o.castShadow = false;
    o.scale.setScalar(0.4 + r(9.1) * 1.1);
    o.y0 = o.position.y;
    o.k = r(2.3) * 6;
    return o;
  });
  const calm = CALM.matches,
    quick = calm || again;
  let time = quick ? 20 : -0.25,
    told = false,
    shake = 0,
    phone = false,
    W = 1,
    H = 1,
    was = -1;
  const seat = new V((765 - LEFT) * PX, (BASE - 444) * PX, 0);
  const ray = new THREE.Raycaster(),
    hit = (e) => {
      const b = S.r.domElement.getBoundingClientRect();
      ray.setFromCamera(
        new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
        cam,
      );
      return ray.intersectObjects([...letters, bot], true)[0]?.object;
    };
  let cheer = 0;
  host.addEventListener(
    'click',
    (e) => {
      const o = hit(e);
      if (!o || calm || time < 4.6) return;
      if (letters.includes(o)) {
        if (!o.hop) {
          o.hop = 1;
          burst(o.home.x, o.home.y, 0.5, 5);
        }
      } else cheer = 1;
    },
    { signal },
  );
  host.addEventListener(
    'pointermove',
    (e) => {
      host.style.cursor = time > 4.6 && hit(e) ? 'pointer' : '';
    },
    { signal },
  );
  S.onsize = (w, h) => {
    W = w;
    H = h;
    phone = w < 861;
    cam.fov = 30;
  };
  S.tick = (dt, t) => {
    const away = gone();
    time += dt;
    shake = Math.max(0, shake - dt * 4);
    const up = RISE * ease(clamp((time - 3.3) / 0.7));
    world.position.y = up;
    under.position.y = -up;
    const fly = Math.max(0, away * 1.25 - 0.1);
    plate.position.y = -5.4 * (1 - ease(clamp((time - 0.05) / 0.75))) + fly * fly * 5;
    plate.rotation.z = fly * 0.12;
    cheer = Math.max(0, cheer - dt * 0.9);
    if (!told && time > 3.35) {
      told = true;
      onTold?.();
    }
    const bump = clamp((time - 2.15) / 0.3); // the push of the robot goes through the whole name
    letters.forEach((o, i) => {
      const q = clamp((time - (o.land - o.fly)) / o.fly),
        push = o.id2 === 'r',
        k = push ? 1 - ease(q) : 1 - q * q * (1.6 - 0.6 * q),
        after = time - o.land;
      o.visible = q > 0;
      o.position.set(o.home.x + o.from[0] * k, o.home.y + o.from[1] * k, o.from[2] * k);
      o.rotation.set(o.spin[0] * k, o.spin[1] * k, o.spin[2] * k);
      if (!push && q < 1) o.position.y += Math.sin(Math.PI * q) * 0.5;
      if (after > 0 && after < 1) {
        const w = Math.exp(-after * 7) * Math.sin(after * 24);
        o.scale.set(1 + w * 0.05, 1 - w * 0.09, 1);
        o.position.y -= w * 0.07;
      } else o.scale.set(1, 1, 1);
      if (bump > 0 && bump < 1 && o.land < 2.15)
        o.position.x -= Math.sin(Math.PI * bump) * 0.16 * (0.5 + i * 0.16);
      if (q === 1 && !o.done) {
        o.done = true;
        if (!quick) {
          shake = Math.min(1, shake + 0.55);
          burst(o.home.x, push ? 0.2 : Math.max(0.1, o.home.y - 0.8), 0.5, push ? 10 : 7);
        }
      }
      if (o.hop) {
        o.hop = Math.max(0, o.hop - dt * 1.25);
        o.position.y += Math.sin(Math.PI * o.hop) * 0.75;
        o.position.z += Math.sin(Math.PI * o.hop) * 1.5;
        o.rotation.y = ease(o.hop) * Math.PI * 2;
      }
      const lift = Math.max(0, away * 1.25 - i * 0.03);
      o.position.y += lift * lift * 5;
      o.rotation.z += lift * (i % 2 ? 0.35 : -0.35);
    });
    // the robot: pushes the last Latin letter in, looks at the name, then jumps to its place
    const r = letters[4],
      come = clamp((time - 0.8) / 0.3),
      jump = clamp((time - 3.3) / 0.75),
      settle = time - 4.05,
      idle = calm ? 1 : clamp(settle * 2);
    const px = time < 2.15 ? r.position.x + 1.28 : 5.35 - 0.12 * clamp((time - 2.15) * 5);
    bot.visible = come > 0;
    const j = ease(jump) * 0.4 + jump * 0.6;
    bot.position.set(
      px + (seat.x - px) * j,
      seat.y * j + Math.sin(Math.PI * jump) * 3.1,
      0.55 - 0.2 * j + Math.sin(Math.PI * jump) * 0.5,
    );
    bot.scale.setScalar(1.12 - j * 0.22);
    if (settle > 0 && settle < 0.6 && !calm) {
      const w = Math.exp(-settle * 8) * Math.sin(settle * 22);
      bot.scale.y *= 1 - w * 0.16;
    }
    const pushing = 1 - clamp((time - 2.15) * 4),
      face2 = jump > 0 ? ease(jump) : 0;
    bot.rotation.y = -1.45 * (1 - face2) + at.x * 0.4 * idle;
    bot.rotation.x = 0;
    bot.body.rotation.x = pushing * 0.2;
    bot.wheels.forEach((w) => {
      w.rotation.x = -bot.position.x * 3.2;
    });
    const wave = calm ? 2.3 : 2.35 + Math.sin(t * 9) * 0.32,
      hello = clamp(Math.sin(t * 0.75 - 1) * 4) * idle,
      glad = Math.max(Math.sin(Math.PI * jump), Math.min(1, cheer * 2));
    bot.arms.forEach((a, n) => {
      a.rotation.x = -pushing * 1.35;
      a.rotation.z = (n ? 1 : -1) * (0.16 + glad * 2.2) + (n ? hello * (wave - 0.2) * (1 - glad) : 0);
    });
    bot.position.y += Math.abs(Math.sin(cheer * 9)) * cheer * 0.5;
    bot.head.rotation.set(
      (jump ? 0 : clamp((time - 2.4) * 3) * -0.35) + at.y * 0.3 * idle,
      at.x * 0.9 * idle,
      0,
    );
    bot.eyes.forEach((e) => {
      e.scale.y = t % 3.5 < 0.12 && !calm ? 0.1 : 1;
    });
    if (settle > 0 && !bot.sat) {
      bot.sat = true;
      if (!quick) {
        shake = 0.7;
        burst(seat.x, seat.y + 0.1 + up, 0.5, 10);
        letters.forEach((o) => {
          if (['alef', 'seen'].includes(o.id2)) o.land = time;
        });
      }
    }
    sparks.forEach((o) => {
      if (o.life <= 0) {
        o.visible = false;
        return;
      }
      o.visible = true;
      o.life -= dt * 0.75;
      o.v.y -= dt * 13;
      o.position.addScaledVector(o.v, dt);
      if (o.position.y < 0.07) {
        o.position.y = 0.07;
        o.v.y *= -0.38;
        o.v.x *= 0.7;
        o.v.z *= 0.7;
      }
      o.rotation.x += o.v.z * dt * 3;
      o.rotation.z -= o.v.x * dt * 3;
      o.scale.setScalar(Math.min(1, o.life * 2.5));
    });
    far.forEach((o) => {
      o.visible = phone ? (told ? o.position.y < 4 : true) : !told || o.position.x < 1;
      /* never behind the words */ o.position.y = o.y0 + (calm ? 0 : Math.sin(t * 0.5 + o.k) * 0.35);
      o.rotation.set(o.k + t * 0.12, o.k * 2 + t * 0.16, 0);
    });
    world.rotation.y = under.rotation.y = calm ? 0 : at.x * 0.22 * idle;
    real.forEach((o, i) => {
      if (!i) return;
      const c = copy[i];
      c.position.copy(o.position);
      c.quaternion.copy(o.quaternion);
      c.scale.copy(o.scale);
      c.visible = o.visible;
    });
    // first the name fills the screen, then it moves aside for the words
    const a = calm ? 1 : ease(clamp((time - 2.95) / 1.15)),
      dist = phone ? 40 - a : (16.4 + a * 4.9) * Math.max(1, (1.55 * H) / W),
      pan = phone && !calm ? 1.6 * (1 - ease(clamp((time - 2.35) / 0.7))) : 0,
      rough = shake * shake * 0.09;
    cam.setViewOffset(W, H, phone ? 0 : W * 0.213 * a, phone ? -H * 0.2 * a : 0, W, H);
    scene.fog.near = dist + 5;
    scene.fog.far = dist + 32;
    cam.position.set(
      pan + at.x * 1.3 * a + Math.sin(time * 71) * rough,
      2.5 - at.y * 0.5 + Math.sin(time * 83) * rough + (1 - a) * -0.6,
      dist,
    );
    cam.lookAt(pan, (phone ? 2.3 : 2.35) + up * 0.6, 0);
    if (away !== was) {
      was = away;
      host.parentElement.style.setProperty('--p', away.toFixed(3));
    }
  };
}

/** `again`: the visitor has already seen the letters arrive, so they are in place from the start. */
export function mountOpening(host, { again = false, onTold, signal }) {
  const S = stage(host, { signal }),
    want = { x: 0, y: 0 },
    at = { x: 0, y: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || CALM.matches) return;
      want.x = e.clientX / innerWidth - 0.5;
      want.y = e.clientY / innerHeight - 0.5;
    },
    { signal },
  );
  name(S, {
    host,
    signal,
    at,
    gone: () => (CALM.matches ? 0 : clamp(scrollY / Math.max(1, host.offsetHeight))),
    onTold,
    again,
  });
  const tick = S.tick;
  S.tick = (dt, t) => {
    at.x += (want.x - at.x) * Math.min(1, dt * 4);
    at.y += (want.y - at.y) * Math.min(1, dt * 4);
    tick(dt, t);
  };
  S.size();
}

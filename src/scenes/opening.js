/* The first screen, before the road. Three ideas to choose from: the academy, the workshop, and what the student wants to make. */
import { CALM, ease, lights, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';
import { blob, COURSE3D, M } from './objects.js';

const G = () => new THREE.Group(), V = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const cyl = (r1, r2, h, n = 32) => new THREE.CylinderGeometry(r1, r2, h, n), ball = (r) => new THREE.SphereGeometry(r, 26, 18);
const back = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
function gear(r, n, m, depth = .24) {
  const p = new THREE.Shape(), N = n * 4;
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2, R = i % 4 < 2 ? r : r * .78; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
  p.closePath(); const h = new THREE.Path(); h.absarc(0, 0, r * .34, 0, 7, true); p.holes.push(h);
  return mesh(new THREE.ExtrudeGeometry(p, { depth, bevelEnabled: true, bevelSize: .025, bevelThickness: .03 }), m);
}
/** The words are on the right, or on top of a phone: the scene is moved to the free side. */
const aside = (cam, w, h, side = .19, down = .17) => { const phone = w < 861; cam.setViewOffset(w, h, phone ? 0 : w * side, phone ? -h * down : 0, w, h); return phone; };

function academy(S, { signal, at, gone }) {
  const { scene, cam } = S; lights(scene, { pos: [-6, 11, 9], area: 13 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShadowMaterial({ opacity: .17 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  [[-9, -13, 7, M.pale], [4, -16, 10, M.stone], [15, -12, 6, M.pale]].forEach(([x, z, r, m]) => { const o = mesh(ball(1), m, x, -.6, z, scene); o.scale.set(r, r * .34, r * .6); o.castShadow = false; });
  // the building: big blocks on top of each other, like the first course
  const house = G(); scene.add(house); const glass = new THREE.MeshBasicMaterial({ color: '#F6F9F1' });
  mesh(rbox(8.2, 2.9, 4.4, .22), M.white, 0, 1.45, -2.2, house); mesh(rbox(5.7, 2.5, 3.8, .22), M.olive, 1, 4.15, -2.3, house); mesh(rbox(2, 1.7, 3, .2), M.green, -2.85, 3.75, -2.2, house);
  [[0, 0], [2, 0]].forEach(([x]) => mesh(rbox(1.1, .34, 1.1, .1), M.olive, x, 5.55, -2.3, house)); mesh(rbox(.8, .28, .8, .09), M.green, -2.85, 4.7, -2.2, house);
  mesh(cyl(.06, .06, 1.1, 10), M.ink, 1, 6, -2.3, house); const tip = mesh(ball(.24), M.green, 1, 6.62, -2.3, house);
  const plate = mesh(rbox(3.36, 1.84, .2, .1), new THREE.MeshBasicMaterial({ color: '#0A0A0A' }), 1, 4.2, -.4, house); plate.receiveShadow = false;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3 * 282 / 520), new THREE.MeshBasicMaterial({ transparent: true })); logo.position.set(1, 4.2, -.28); logo.visible = false; house.add(logo);
  new THREE.TextureLoader().load('/logo.png', (map) => { if (signal.aborted) return map.dispose(); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; logo.material.map = map; logo.material.needsUpdate = true; logo.visible = true; S.dirty = true; });
  // the door
  mesh(rbox(2.7, 2.36, .16, .1), M.ink, 0, 1.18, .02, house); mesh(rbox(2.36, 2.1, .06, .03), glass, 0, 1.1, .09, house); mesh(rbox(3.3, .16, 1.2, .07), M.ink, 0, 2.56, .5, house); mesh(rbox(3.2, .12, 1.4, .05), M.stone, 0, .06, .6, house);
  const doors = [-1, 1].map((k) => { const d = G(); mesh(rbox(1.16, 2.06, .06, .04), mat('#DDE8D3', { transparent: true, opacity: .75 }), 0, 0, 0, d); mesh(rbox(.06, .6, .08, .02), M.ink, -k * .42, 0, .05, d); d.k = k; house.add(d); return d; });
  // the windows show what happens inside
  const pane = (x, y, w, h, z) => { mesh(rbox(w + .2, h + .2, .12, .1), M.ink, x, y, z, house); mesh(rbox(w, h, .08, .06), glass, x, y, z + .05, house); };
  pane(-2.8, 1.5, 1.7, 1.5, .02); pane(2.8, 1.5, 1.7, 1.5, .02); pane(-2.85, 3.7, 1.1, .9, -.7);
  const g1 = gear(.48, 9, M.olive, .1), g2 = gear(.3, 7, M.green, .1); g1.position.set(-3.02, 1.42, .14); g2.position.set(-2.4, 1.85, .14); house.add(g1, g2);
  const lines = [[1.1, M.ink], [.8, M.green], [1.2, M.ink], [.6, M.olive]].map(([w, m], i) => { const o = mesh(rbox(w, .13, .06, .05), m, 0, 2 - i * .32, .14, house); o.w = w; return o; });
  const pupil = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }); pupil.scale.setScalar(.5); pupil.position.set(-2.85, 3.2, -.58); pupil.wheels.forEach((w) => { w.visible = false; }); house.add(pupil);
  // the road starts at the door
  const way = new THREE.CatmullRomCurve3([new V(0, 0, .8), new V(-.1, 0, 3), new V(-1, 0, 5.4), new V(-3.4, 0, 8), new V(-6, 0, 12), new V(-7, 0, 18)]);
  const ribbon = (half, y, m, from = 0, to = 1, n = 90) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { const q = from + (to - from) * i / n, a = way.getPointAt(q), d = way.getTangentAt(q); p.push(a.x - d.z * half, y, a.z + d.x * half, a.x + d.z * half, y, a.z - d.x * half); if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); };
  const two = (c) => mat(c, { side: THREE.DoubleSide }); ribbon(1.32, .02, two('#DFE4DB')); ribbon(1.12, .035, two('#2A2A2A')); const dash = new THREE.MeshBasicMaterial({ color: '#C8F55A', side: THREE.DoubleSide }); for (let i = 0; i < 17; i++) ribbon(.05, .05, dash, .06 + i * .055, .085 + i * .055, 4);
  const tree = (x, z, k, m) => { const o = G(); mesh(cyl(.07, .1, .9, 10), M.ink, 0, .45, 0, o); const c = mesh(ball(.62), m, 0, 1.5, 0, o); c.scale.y = 1.35; o.scale.setScalar(k); o.position.set(x, 0, z); scene.add(o); };
  [[-5.6, -1, 1.5, M.olive], [-7.4, -3, 1.9, M.white], [-6.4, 2.2, .95, M.green], [5.4, .2, 1.15, M.green], [-8.2, -6, 2.2, M.olive], [-9.6, -1.4, 1.3, M.green], [3.7, 2.4, .7, M.olive], [-9, 4, 1.05, M.olive], [-10.5, 1, 1.2, M.white], [-12, -5, 2, M.olive]].forEach((a) => tree(...a));
  [[1.95, 2.6], [-2.3, 3.2]].forEach(([x, z]) => { mesh(cyl(.045, .06, 1.7, 10), M.ink, x, .85, z, scene); mesh(ball(.19), new THREE.MeshBasicMaterial({ color: '#C8F55A' }), x, 1.8, z, scene); });
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }); bot.scale.setScalar(1.05); scene.add(bot);
  let phone = false, out = CALM.matches ? 1 : 0; const p = new V(), d = new V();
  S.onsize = (w, h) => { phone = aside(cam, w, h, .2, .2); cam.fov = 30; };
  S.tick = (dt, t) => {
    const calm = CALM.matches, away = gone(); out = calm ? 1 : clamp(out + dt / 1.9); const open = ease(clamp(out * 2.4)) * .56;
    doors.forEach((o) => o.position.set(o.k * (.59 + open), 1.09, .16));
    const q = .02 + ease(clamp((out - .25) / .75)) * .13 + away * .5; way.getPointAt(q, p); way.getTangentAt(q, d); bot.position.copy(p); bot.position.y = .05;
    const facing = Math.atan2(cam.position.x - p.x, cam.position.z - p.z), going = Math.atan2(d.x, d.z), rest = clamp((out - .8) * 5) * (1 - clamp(away * 5)); bot.rotation.y = going + (facing - going) * rest;
    bot.wheels.forEach((w) => { w.rotation.x = q * 60; }); bot.arms[1].rotation.z = .2 + rest * (calm ? 2.2 : 2.3 + Math.sin(t * 8) * .3 * clamp(Math.sin(t * .8) * 3)); bot.head.rotation.set(at.y * .3, at.x * .7 * rest, 0); bot.eyes.forEach((e) => { e.scale.y = t % 3.6 < .12 && !calm ? .1 : 1; });
    g1.rotation.z = t * .5; g2.rotation.z = -t * .8 + .3; lines.forEach((o, i) => { const k = calm ? 1 : clamp((t * .5 % 2.6) * 2 - i * .5, .04); o.scale.x = k; o.position.x = 2.1 + o.w * k / 2; });
    pupil.head.rotation.y = Math.sin(t * .7) * .6; pupil.position.y = 3.2 + (calm ? 0 : Math.abs(Math.sin(t * 1.6)) * .06); tip.scale.setScalar(1 + (calm ? 0 : Math.sin(t * 2.4) * .08));
    cam.position.set(-5.2 + at.x * .9 - away * 1.5, 3.9 - at.y * .3 - away * 1.3, phone ? 35 : 20.5 - away * 3); cam.lookAt((phone ? .15 : -.9) - away * 1.6, 2.75 - away * 1.6, 0);
  };
}

function workshop(S, { host, at, gone, signal }) {
  const { scene, cam } = S; lights(scene, { amb: .34, sun: 1.05, ground: 0x223018, pos: [3, 11, 7], area: 8 });
  const rim = new THREE.DirectionalLight('#B9D98C', 1.6); rim.position.set(-6, 4, -5); scene.add(rim);
  const dark = mat('#161616'), steel = mat('#C9CFC6', { roughness: .35 }), bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }); bot.scale.setScalar(2.05); bot.position.y = .5; scene.add(bot);
  const floor = mesh(new THREE.PlaneGeometry(70, 40), mat('#0D0D0D', { roughness: .95 }), 0, 0, 0, scene); floor.rotation.x = -Math.PI / 2;
  mesh(cyl(2.5, 2.65, .42, 72), mat('#262626'), 0, .21, 0, scene); mesh(cyl(2.2, 2.2, .06, 72), mat('#1F3310'), 0, .44, 0, scene);
  const ring = mesh(new THREE.TorusGeometry(2.36, .028, 10, 90), new THREE.MeshBasicMaterial({ color: '#C8F55A' }), 0, .43, 0, scene); ring.rotation.x = Math.PI / 2;
  // a drawing of the plan on the floor
  const ink = new THREE.MeshBasicMaterial({ color: '#3A4630', transparent: true, opacity: .8 }); [3.9, 5.2, 6.6].forEach((r) => { const o = new THREE.Mesh(new THREE.RingGeometry(r, r + .025, 96), ink); o.rotation.x = -Math.PI / 2; o.position.y = .012; scene.add(o); });
  for (let i = 0; i < 24; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.025, i % 6 ? .3 : 1.4), ink), a = i / 24 * Math.PI * 2; o.rotation.set(-Math.PI / 2, 0, -a); o.position.set(Math.sin(a) * 5.2, .014, Math.cos(a) * 5.2); scene.add(o); }
  const fade = document.createElement('canvas'); fade.width = 4; fade.height = 128; { const c = fade.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 4, 128); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.7, 2.4, 9, 60, 1, true), new THREE.MeshBasicMaterial({ color: '#E8F3D6', alphaMap: new THREE.CanvasTexture(fade), transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = 4.9; scene.add(beam);
  // loose parts that wait around the robot
  const bolt = () => { const g = G(); mesh(cyl(.17, .17, .14, 6), steel, 0, .26, 0, g); mesh(cyl(.075, .075, .5, 14), steel, 0, 0, 0, g); return g; };
  const chip = () => { const g = G(); mesh(rbox(.72, .72, .13, .04), M.olive, 0, 0, 0, g); mesh(rbox(.36, .36, .08, .03), M.ink, 0, 0, .1, g); for (let i = 0; i < 4; i++) [-1, 1].forEach((k) => mesh(rbox(.14, .06, .05, .015), steel, k * .42, -.25 + i * .166, 0, g)); return g; };
  const loose = [[gear(.62, 10, M.green), -3.7, 3.9, -.6], [gear(.4, 8, M.white), -4.5, 2.7, .3], [bolt(), -3.1, 1.6, 1.6], [chip(), 3.3, 4.4, -.8], [gear(.5, 9, M.olive), 3.7, 2.2, -.4], [bolt(), 2.8, 5.5, -.5], [bolt(), -2.6, 5.3, -.8], [chip(), -5, 5, -1.6], [gear(.34, 8, steel), 2.9, 1.2, 1.7], [bolt(), 4.3, 3.4, .2]].map(([o, x, y, z], i) => { o.home = new V(x, y, z); o.i = i; scene.add(o); return o; });
  // the bench: a laptop that writes the program
  const lap = G(); lap.position.set(-3.8, 0, 1.5); lap.rotation.y = .55; lap.scale.setScalar(.8); scene.add(lap); mesh(rbox(2.2, .7, 1.7, .08), dark, 0, .35, 0, lap); mesh(rbox(1.9, .08, 1.25, .04), steel, 0, .74, .1, lap); const lid = G(); lid.position.set(0, .78, -.5); lid.rotation.x = -.24; lap.add(lid); mesh(rbox(1.9, 1.25, .08, .06), steel, 0, .62, 0, lid); mesh(rbox(1.76, 1.1, .03, .04), M.ink, 0, .62, .04, lid);
  const code = [[.9, '#C8F55A'], [.6, '#FFFFFF'], [1.1, '#FFFFFF'], [.7, '#5E9E1A'], [.95, '#FFFFFF']].map(([w, c], i) => { const o = mesh(rbox(w, .075, .02, .03), new THREE.MeshBasicMaterial({ color: c }), 0, .98 - i * .18, .07, lid); o.w = w; return o; });
  // every part of the robot knows its place, and the place it comes from
  const parts = []; bot.traverse((o) => { if (o.isMesh) parts.push(o); });
  const seed = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
  parts.forEach((o, i) => { const a = i / parts.length * Math.PI * 2 + 1; o.home = o.position.clone(); o.turn = o.rotation.clone(); o.far = new V(Math.cos(a) * (1.1 + seed(i) * .55), Math.sin(a * 1.7) * .55 + (seed(i + 9) - .3) * .7, Math.sin(a) * .8 + .35); o.spin = new V(seed(i + 3) * 5 - 2.5, seed(i + 5) * 5 - 2.5, seed(i + 7) * 5 - 2.5); });
  let time = CALM.matches ? 9 : 0, apart = 0, phone = false, awake = 0;
  const again = () => { if (time > 3.4 && !CALM.matches) { apart = .55; } };
  const ray = new THREE.Raycaster(), hit = (e) => { const b = S.r.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return ray.intersectObject(bot, true).length > 0; };
  host.addEventListener('click', (e) => { if (hit(e)) again(); }, { signal }); host.addEventListener('pointermove', (e) => { host.style.cursor = hit(e) ? 'pointer' : ''; }, { signal });
  S.onsize = (w, h) => { phone = aside(cam, w, h, .19, .19); cam.fov = 30; };
  S.tick = (dt, t) => {
    const calm = CALM.matches, away = gone(); if (apart > 0) { apart = Math.max(0, apart - dt); time = 0; } else time += dt; let last = 1;
    parts.forEach((o, i) => { const x = clamp((time - .5 - i * .15) / .62), k = apart > 0 ? 1 - ease(apart / .55) : 1 - back(x); last = Math.min(last, 1 - k); const f = calm ? 0 : Math.sin(t * 1.3 + i) * .06 * clamp(k); o.position.copy(o.home).addScaledVector(o.far, k); o.position.y += f; o.rotation.set(o.turn.x + o.spin.x * k, o.turn.y + o.spin.y * k, o.turn.z + o.spin.z * k); });
    awake = calm ? 1 : clamp((time - .5 - parts.length * .15 - .5) / .5); const joy = calm ? 0 : clamp((time - 3.4) * 2) * clamp((5.2 - time) * 2);
    bot.eyes.forEach((e) => { e.visible = true; e.scale.set(1, awake * (t % 3.7 < .12 && !calm ? .1 : 1) + .06, .4); }); bot.arms[0].rotation.z = -.14 - joy * 2.3; bot.arms[1].rotation.z = .2 + joy * 2.3; bot.position.y = .5 + Math.abs(Math.sin(t * 6)) * joy * .3; bot.rotation.y = .3 + (awake ? at.x * .5 : 0) + away * 2.2; bot.head.rotation.set(awake * at.y * .35, awake * at.x * .8, 0);
    loose.forEach((o) => { const f = calm ? 0 : Math.sin(t * .8 + o.i * 1.7) * .16; o.position.set(o.home.x + at.x * (.3 + o.i % 3 * .2), o.home.y + f + away * 2, o.home.z); o.rotation.set(o.i + t * .13, o.i * 2 + t * .2, t * (o.i % 2 ? .4 : -.3)); });
    code.forEach((o, i) => { const k = clamp(time * 1.1 - i * .6, .03); o.scale.x = k; o.position.x = -.72 + o.w * k / 2; }); ring.material.color.set(awake > .5 ? '#C8F55A' : '#5E9E1A');
    cam.position.set(-1.2 + at.x * 1.1, 3.9 - at.y * .4, phone ? 21 : 16.6 - away * 3); cam.lookAt(phone ? .2 : -.4, 2.75, 0);
  };
  return again;
}

/** What a student may want to make: a game, a website, a robot, or something that learns. */
function things() {
  const game = G(); { const c = G(); c.position.y = 2; c.rotation.x = -.1; game.add(c); blob(game, 2.1); mesh(rbox(5, 2.7, .5, .24), M.ink, 0, 0, 0, c); mesh(rbox(2.9, 2.1, .08, .06), M.white, 0, 0, .24, c); mesh(rbox(.8, .24, .16, .05), M.stone, -1.95, .2, .28, c); mesh(rbox(.24, .8, .16, .05), M.stone, -1.95, .2, .28, c); [[2.05, .42, M.green], [1.75, .05, M.white]].forEach(([x, y, m]) => mesh(cyl(.17, .17, .16, 26), m, x, y, .28, c).rotation.x = Math.PI / 2);
    const land = [...Array(8)].map((_, i) => mesh(rbox(.44, .34, .3, .05), i % 2 ? M.olive : M.green, 0, -.86, .4, c)), wall = [0, 1].map((i) => mesh(rbox(.32, .34 + i * .22, .3, .05), M.ink, 0, -.52 + i * .11, .4, c)), coins = [0, 1].map(() => { const o = mesh(cyl(.13, .13, .06, 22), M.lime, 0, .35, .42, c); o.rotation.x = Math.PI / 2; return o; }), hero = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }); hero.scale.setScalar(.33); hero.rotation.y = .9; c.add(hero);
    const wrap = (x) => ((x + 1.32) % 3 + 3) % 3 - 1.32, on = (o, x) => { o.position.x = x; o.visible = Math.abs(x) < 1.24; };
    game.tick = (t) => { const s = t * .9; land.forEach((o, i) => on(o, ((i * .46 - s) % 3.68 + 3.68) % 3.68 - 1.6)); let y = 0; wall.forEach((o, i) => { const x = wrap(i * 1.5 - s); on(o, x); const d = Math.abs(x + .4); if (d < .55) y = Math.max(y, Math.cos(d / .55 * Math.PI / 2) * .95); }); coins.forEach((o, i) => { const x = wrap(i * 1.5 - s); on(o, x); if (x < -.38) o.visible = false; o.rotation.z = t * 3; }); hero.position.set(-.4, -.69 + y, .42); hero.wheels.forEach((w) => { w.rotation.x = t * 8; }); c.rotation.y = Math.sin(t * .6) * .18 - .1; }; }
  const web = COURSE3D.web(), ai = COURSE3D.ai(); [web, ai].forEach((o) => { const f = o.tick; o.tick = (t) => { f(t, 1); o.body.rotation.y = Math.sin(t * .6) * .22 - .1; }; o.body.scale.setScalar(1.22); });
  const robot = G(); { blob(robot, 1.7); const base = G(); robot.add(base); mesh(cyl(1, 1.15, .4, 48), M.ink, 0, .2, 0, base); mesh(cyl(.72, .72, .2, 40), M.green, 0, .48, 0, base); const a = G(), b = G(), h = G(); a.position.y = .7; base.add(a); mesh(ball(.42), M.ink, 0, 0, 0, a); mesh(rbox(.46, 1.7, .5, .16), M.white, 0, .95, 0, a); b.position.y = 1.85; a.add(b); mesh(ball(.36), M.green, 0, 0, 0, b); mesh(rbox(.38, 1.35, .42, .14), M.white, 0, .75, 0, b); h.position.y = 1.5; b.add(h); mesh(rbox(.75, .24, .4, .08), M.ink, 0, 0, 0, h); const claw = [-1, 1].map((k) => mesh(rbox(.14, .56, .3, .05), M.ink, k * .3, .34, 0, h)), prize = mesh(rbox(.42, .42, .42, .08), M.olive, 0, .46, 0, h);
    robot.tick = (t) => { base.rotation.y = Math.sin(t * .7) * .8; a.rotation.z = .35 + Math.sin(t * 1.1) * .22; b.rotation.z = -1.25 - Math.sin(t * 1.1 + .6) * .35; h.rotation.z = -.6 - Math.sin(t * 1.4) * .3; claw.forEach((o, i) => { o.position.x = (i ? 1 : -1) * .29; }); prize.rotation.y = Math.sin(t) * .2; }; }
  return { game, web, robot, ai };
}
function wishes(S, { at, gone, wish }) {
  const { scene, cam } = S; softLights(scene); const all = things(), table = G(); scene.add(table);
  mesh(cyl(2.75, 2.75, .28, 90), M.white, 0, -.14, 0, table); mesh(cyl(2.3, 1.9, .9, 80), M.olive, 0, -.73, 0, table); mesh(cyl(2.9, 3, .24, 90), M.ink, 0, -1.3, 0, table);
  Object.values(all).forEach((o) => { o.visible = false; scene.add(o); });
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }), under = G(); blob(under, 1.4); under.position.set(-4.1, -1.42, 1); bot.scale.setScalar(1.5); bot.position.set(-4.1, -1.42, 1); scene.add(bot, under);
  // small blocks that jump up when the wish changes
  const bits = [...Array(18)].map((_, i) => { const o = mesh(i % 3 ? rbox(.2, .2, .2, .04) : ball(.12), [M.green, M.white, M.ink, M.olive][i % 4], 0, 0, 0, scene); o.a = i / 18 * Math.PI * 2; o.v = 1 + i * 37 % 10 / 10; return o; });
  let now = wish, old = null, x = CALM.matches ? 1 : 0, phone = false;
  S.onsize = (w, h) => { phone = aside(cam, w, h, .17, .2); cam.fov = 30; };
  S.tick = (dt, t) => {
    const calm = CALM.matches, away = gone(); x = calm ? 1 : Math.min(3, x + dt / .75); const T = calm ? 2 : t;
    Object.entries(all).forEach(([k, o]) => { o.visible = k === now ? x > .22 || !old : k === old && x < .3; if (!o.visible) return; if (k === now) { const q = clamp((x - .22) / .78), s = Math.max(.001, back(q)); o.scale.setScalar(s); o.position.y = (1 - ease(clamp(q * 1.6))) * 4.5; } else { o.scale.setScalar(Math.max(.001, 1 - x / .3)); o.position.y = 0; } o.rotation.y = at.x * .5 + (k === now ? (1 - ease(clamp((x - .2) / 1))) * -3 : 0); o.tick(T); });
    bits.forEach((o) => { const q = clamp((x - .5) / 1.1), up = Math.sin(Math.PI * q); o.visible = q > 0 && q < 1; o.position.set(Math.cos(o.a) * (.8 + q * 3 * o.v * .8), up * 2.6 * o.v, Math.sin(o.a) * (.6 + q * 2)); o.rotation.set(q * 8, q * 6, 0); });
    const joy = calm ? 0 : clamp((x - .6) * 3) * clamp((2 - x) * 2); bot.position.y = -1.42 + Math.abs(Math.sin(t * 7)) * joy * .35; bot.rotation.y = .55 + away; bot.head.rotation.set(calm ? 0 : at.y * .25 - .08, .25 + Math.sin(T * .6) * .18, joy * .1); bot.arms[1].rotation.z = .5 + joy * 1.9 + (calm ? 0 : Math.sin(t * 1.5) * .06); bot.arms[0].rotation.z = -.14 - joy * 2; bot.eyes.forEach((e) => { e.scale.y = t % 3.3 < .12 && !calm ? .1 : 1; });
    cam.position.set(at.x * 1.2, 3.6 - at.y * .4, phone ? 35 : 19.4 - away * 3); cam.lookAt(phone ? -1 : -1.15, 1.3, 0);
  };
  return (k) => { if (k !== now) { old = now; now = k; x = 0; } };
}

export function mountOpening(host, { idea, wish, signal }) {
  const S = stage(host, { signal }), want = { x: 0, y: 0 }, at = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || CALM.matches) return; want.x = e.clientX / innerWidth - .5; want.y = e.clientY / innerHeight - .5; }, { signal });
  const gone = () => CALM.matches ? 0 : clamp(scrollY / Math.max(1, host.offsetHeight)), kit = { host, signal, at, gone, wish };
  const act = { academy, workshop, wish: wishes }[idea](S, kit), tick = S.tick;
  S.tick = (dt, t) => { at.x += (want.x - at.x) * Math.min(1, dt * 4); at.y += (want.y - at.y) * Math.min(1, dt * 4); tick(dt, t); };
  S.size();
  return { again: idea === 'workshop' ? act : () => {}, wish: idea === 'wish' ? act : () => {} };
}

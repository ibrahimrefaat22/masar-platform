/* The first screen, before the road. Three ideas to choose from: the academy, the workshop, and what the student wants to make. */
import { CALM, ease, lights, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';
import { LETTERS, LOGO_COLOR } from './letters.js';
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

/* The letters of the logo come from everywhere and build the name. The robot pushes one of them, then takes its place on the name. */
const PX = .0044, LEFT = 1026, BASE = 982;
const FLIGHTS = { // when it lands, how long it flies, where it comes from, and how it turns
  M: [.95, .85, [-15, 3, 3], [0, 0, 7]], a: [1.2, .9, [-3, 1.5, 17], [3, 4, 0]], s: [1.45, .9, [4, 9, -16], [-4, 3, 2]], a2: [1.7, .85, [9, 11, 2], [2, -3, -6]],
  r: [2.15, 1.35, [8.2, 0, 0], [0, 0, 0]], meem: [2.55, .7, [7, 11, 3], [3, 0, -5]], seen: [2.75, .75, [0, 13, -3], [6.3, 0, 0]], alef: [2.95, .75, [-5, 12, 4], [0, 3, 9]], reh: [3.15, .8, [-13, 6, 2], [0, -6, -4]],
};
// By day the black plate of the logo comes out of the floor and the letters land on it, because their colour cannot be read on a light page.
const RISE = (1116 - BASE) * PX, DAY = '#E6EDDF';
function name(S, { host, at, gone, signal, onTold }, night = false) {
  const { scene, cam } = S; lights(scene, night ? { amb: .42, sun: 1, ground: 0x26361a, pos: [5, 10, 9], area: 9 } : { amb: .62, sun: .75, pos: [5, 11, 9], area: 10 }); scene.fog = new THREE.Fog(night ? '#0A0A0A' : DAY, 26, 60);
  const glow = new THREE.PointLight('#C8F55A', night ? 26 : 5, 14); glow.position.set(0, 3.4, 3.4); scene.add(glow);
  const world = G(); scene.add(world); const face = new THREE.MeshBasicMaterial({ color: LOGO_COLOR, fog: false }), side = mat('#6F8A12', { roughness: .5 });
  const letters = Object.entries(LETTERS).map(([id, [outline, ...holes]]) => {
    const read = (path, text) => { const n = text.split(' ').map(Number); for (let i = 0; i < n.length; i += 2) path[i ? 'lineTo' : 'moveTo']((n[i] - LEFT) * PX, (BASE - n[i + 1]) * PX); path.closePath(); return path; };
    const shape = read(new THREE.Shape(), outline); holes.forEach((h) => shape.holes.push(read(new THREE.Path(), h)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: .62, bevelEnabled: false }); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new V()); g.translate(-c.x, -c.y, -c.z);
    const o = new THREE.Mesh(g, [face, side]); o.castShadow = true; o.home = new V(c.x, c.y, 0); [o.land, o.fly, o.from, o.spin] = FLIGHTS[id]; if (!night) o.from = [o.from[0], o.from[1], Math.abs(o.from[2])]; o.id2 = id; o.hop = 0; o.done = false; world.add(o); return o;
  });
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }); world.add(bot);
  let plate; if (!night) {
    const w = 2054 * PX, h = 1116 * PX, r = 180 * PX, x = -LEFT * PX, y = -RISE, s = new THREE.Shape(); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -.83); plate = new THREE.Mesh(g, [new THREE.MeshBasicMaterial({ color: '#0A0A0A', fog: false }), mat('#34382F')]); plate.castShadow = true; world.add(plate);
  }
  // the polished floor: the same name, upside down under a dark sheet
  const under = world.clone(true); under.scale.y = -1; scene.add(under); const real = [], copy = []; world.traverse((o) => real.push(o)); under.traverse((o) => { o.castShadow = o.receiveShadow = false; copy.push(o); });
  if (plate) { // it is seen above the floor only, and its picture under it only
    S.r.localClippingEnabled = true; const other = copy[real.indexOf(plate)], cut = (m, y) => { const c = m.clone(); c.clippingPlanes = [new THREE.Plane(new V(0, y, 0), 0)]; c.clipShadows = true; return c; }; other.material = plate.material.map((m) => cut(m, -1)); plate.material = plate.material.map((m) => cut(m, 1));
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), new THREE.ShadowMaterial({ color: '#1F3310', opacity: .2 })); shade.rotation.x = -Math.PI / 2; shade.receiveShadow = true; shade.renderOrder = 2; scene.add(shade);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), night ? mat('#0A0A0A', { transparent: true, opacity: .86, roughness: .85 }) : new THREE.MeshBasicMaterial({ color: '#F8FAF5', transparent: true, opacity: .91 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.01; floor.receiveShadow = night; scene.add(floor);
  // sparks when a letter lands, and quiet dust far behind
  const paint = [night ? M.white : M.ink, M.green, M.olive, M.lime], sparks = [...Array(72)].map((_, i) => { const o = mesh(rbox(.13, .13, .13, .025), paint[i % 4], 0, -9, 0, scene); o.v = new V(); o.life = 0; return o; }); let next = 0;
  const burst = (x, y, z, n) => { for (let i = 0; i < n; i++) { const o = sparks[next++ % sparks.length], a = Math.random() * 6.28, f = 1.6 + Math.random() * 3.2; o.position.set(x, y, z); o.v.set(Math.cos(a) * f, 2.4 + Math.random() * 4, Math.sin(a) * f * .7 + 1); o.life = 1; } };
  const far = [...Array(34)].map((_, i) => { const r = (n) => { const x = Math.sin((i + 1) * n) * 9973; return x - Math.floor(x); }, o = mesh(ball(.07), new THREE.MeshBasicMaterial({ color: i % 5 ? night ? '#4B5146' : '#C2CCB9' : '#8FB53F', fog: false }), (r(3.1) - .5) * 30, r(5.7) * 11 + .4, -6 - r(7.3) * 12, scene); o.castShadow = false; o.scale.setScalar(.4 + r(9.1) * 1.1); o.y0 = o.position.y; o.k = r(2.3) * 6; return o; });
  const calm = CALM.matches; let time = calm ? 20 : -.25, told = false, shake = 0, phone = false, W = 1, H = 1, was = -1, lit = false;
  const seat = new V((765 - LEFT) * PX, (BASE - 444) * PX, 0);
  const ray = new THREE.Raycaster(), hit = (e) => { const b = S.r.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return ray.intersectObjects([...letters, bot], true)[0]?.object; };
  let cheer = 0; host.addEventListener('click', (e) => { const o = hit(e); if (!o || calm || time < 4.6) return; if (letters.includes(o)) { if (!o.hop) { o.hop = 1; burst(o.home.x, o.home.y, .5, 5); } } else cheer = 1; }, { signal }); host.addEventListener('pointermove', (e) => { host.style.cursor = time > 4.6 && hit(e) ? 'pointer' : ''; }, { signal });
  S.onsize = (w, h) => { W = w; H = h; phone = w < 861; cam.fov = 30; };
  S.tick = (dt, t) => {
    const away = gone(); time += dt; shake = Math.max(0, shake - dt * 4); const up = night ? 0 : RISE * ease(clamp((time - 3.3) / .7)); world.position.y = up; under.position.y = -up; if (plate) { const lift = Math.max(0, away * 1.25 - .1); plate.position.y = -5.4 * (1 - ease(clamp((time - .05) / .75))) + lift * lift * 5; plate.rotation.z = lift * .12; } cheer = Math.max(0, cheer - dt * .9); if (!told && time > 3.35) { told = true; onTold?.(); }
    const bump = clamp((time - 2.15) / .3); // the push of the robot goes through the whole name
    letters.forEach((o, i) => {
      const q = clamp((time - (o.land - o.fly)) / o.fly), push = o.id2 === 'r', k = push ? 1 - ease(q) : 1 - q * q * (1.6 - .6 * q), after = time - o.land; o.visible = q > 0;
      o.position.set(o.home.x + o.from[0] * k, o.home.y + o.from[1] * k, o.from[2] * k); o.rotation.set(o.spin[0] * k, o.spin[1] * k, o.spin[2] * k);
      if (!push && q < 1) o.position.y += Math.sin(Math.PI * q) * .5;
      if (after > 0 && after < 1) { const w = Math.exp(-after * 7) * Math.sin(after * 24); o.scale.set(1 + w * .05, 1 - w * .09, 1); o.position.y -= w * .07; } else o.scale.set(1, 1, 1);
      if (bump > 0 && bump < 1 && o.land < 2.15) o.position.x -= Math.sin(Math.PI * bump) * .16 * (.5 + i * .16);
      if (q === 1 && !o.done) { o.done = true; if (!calm) { shake = Math.min(1, shake + .55); burst(o.home.x, push ? .2 : Math.max(.1, o.home.y - .8), .5, push ? 10 : 7); } }
      if (o.hop) { o.hop = Math.max(0, o.hop - dt * 1.25); o.position.y += Math.sin(Math.PI * o.hop) * .75; if (!night) o.position.z += Math.sin(Math.PI * o.hop) * 1.5; o.rotation.y = ease(o.hop) * Math.PI * 2; }
      const lift = Math.max(0, away * 1.25 - i * .03); o.position.y += lift * lift * 5; o.rotation.z += lift * (i % 2 ? .35 : -.35);
    });
    // the robot: pushes the last Latin letter in, looks at the name, then jumps to its place
    const r = letters[4], come = clamp((time - .8) / .3), jump = clamp((time - 3.3) / .75), settle = time - 4.05, idle = calm ? 1 : clamp(settle * 2);
    const px = time < 2.15 ? r.position.x + 1.28 : 5.35 - .12 * clamp((time - 2.15) * 5); bot.visible = come > 0;
    const j = ease(jump) * .4 + jump * .6; bot.position.set(px + (seat.x - px) * j, seat.y * j + Math.sin(Math.PI * jump) * 3.1, night ? .55 * (1 - j) : .55 - .2 * j + Math.sin(Math.PI * jump) * .5); bot.scale.setScalar(1.12 - j * .22);
    if (settle > 0 && settle < .6 && !calm) { const w = Math.exp(-settle * 8) * Math.sin(settle * 22); bot.scale.y *= 1 - w * .16; }
    const pushing = 1 - clamp((time - 2.15) * 4), face2 = jump > 0 ? ease(jump) : 0; bot.rotation.y = -1.45 * (1 - face2) + at.x * .4 * idle; bot.rotation.x = 0; bot.body.rotation.x = pushing * .2;
    bot.wheels.forEach((w) => { w.rotation.x = -bot.position.x * 3.2; }); const wave = calm ? 2.3 : 2.35 + Math.sin(t * 9) * .32, hello = clamp(Math.sin(t * .75 - 1) * 4) * idle, glad = Math.max(Math.sin(Math.PI * jump), Math.min(1, cheer * 2));
    bot.arms.forEach((a, n) => { a.rotation.x = -pushing * 1.35; a.rotation.z = (n ? 1 : -1) * (.16 + glad * 2.2) + (n ? hello * (wave - .2) * (1 - glad) : 0); }); bot.position.y += Math.abs(Math.sin(cheer * 9)) * cheer * .5;
    bot.head.rotation.set((jump ? 0 : clamp((time - 2.4) * 3) * -.35) + at.y * .3 * idle, at.x * .9 * idle, 0); bot.eyes.forEach((e) => { e.scale.y = t % 3.5 < .12 && !calm ? .1 : 1; });
    if (settle > 0 && !bot.sat) { bot.sat = true; if (!calm) { shake = .7; burst(seat.x, seat.y + .1 + up, .5, 10); letters.forEach((o) => { if (['alef', 'seen'].includes(o.id2)) o.land = time; }); } }
    sparks.forEach((o) => { if (o.life <= 0) { o.visible = false; return; } o.visible = true; o.life -= dt * .75; o.v.y -= dt * 13; o.position.addScaledVector(o.v, dt); if (o.position.y < .07) { o.position.y = .07; o.v.y *= -.38; o.v.x *= .7; o.v.z *= .7; } o.rotation.x += o.v.z * dt * 3; o.rotation.z -= o.v.x * dt * 3; o.scale.setScalar(Math.min(1, o.life * 2.5)); });
    far.forEach((o) => { if (!night) o.visible = phone ? told ? o.position.y < 4 : true : !told || o.position.x < 1; /* never behind the words */ o.position.y = o.y0 + (calm ? 0 : Math.sin(t * .5 + o.k) * .35); o.rotation.set(o.k + t * .12, o.k * 2 + t * .16, 0); });
    world.rotation.y = under.rotation.y = calm ? 0 : at.x * .22 * idle; real.forEach((o, i) => { if (!i) return; const c = copy[i]; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.visible = o.visible; });
    // first the name fills the screen, then it moves aside for the words
    const a = calm ? 1 : ease(clamp((time - 2.95) / 1.15)), dist = (phone ? (night ? 36 : 40) - a : (16.4 + a * (night ? 3.4 : 4.9)) * Math.max(1, 1.55 * H / W)), pan = phone && !calm ? 1.6 * (1 - ease(clamp((time - 2.35) / .7))) : 0, rough = shake * shake * .09; cam.setViewOffset(W, H, phone ? 0 : W * (night ? .2 : .213) * a, phone ? -H * .2 * a : 0, W, H); scene.fog.near = dist + 5; scene.fog.far = dist + 32;
    cam.position.set(pan + at.x * 1.3 * a + Math.sin(time * 71) * rough, 2.5 - at.y * .5 + Math.sin(time * 83) * rough + (1 - a) * -.6, dist); cam.lookAt(pan, (phone ? 2.3 : 2.35) + up * .6, 0);
    if (away !== was) { was = away; host.parentElement.style.setProperty('--p', away.toFixed(3)); if (lit !== away > .36) { lit = !lit; document.body.classList.toggle('open-lit', lit); } }
  };
}

export function mountOpening(host, { idea, wish, onTold, signal }) {
  const S = stage(host, { signal }), want = { x: 0, y: 0 }, at = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || CALM.matches) return; want.x = e.clientX / innerWidth - .5; want.y = e.clientY / innerHeight - .5; }, { signal });
  const gone = () => CALM.matches ? 0 : clamp(scrollY / Math.max(1, host.offsetHeight)), kit = { host, signal, at, gone, wish, onTold };
  const act = { letters: name, night: (s, k) => name(s, k, true), academy, workshop, wish: wishes }[idea](S, kit), tick = S.tick;
  S.tick = (dt, t) => { at.x += (want.x - at.x) * Math.min(1, dt * 4); at.y += (want.y - at.y) * Math.min(1, dt * 4); tick(dt, t); };
  S.size();
  return { again: idea === 'workshop' ? act : () => {}, wish: idea === 'wish' ? act : () => {} };
}

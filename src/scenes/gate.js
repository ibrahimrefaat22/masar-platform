/* The sign-in scenes. The page places the form, and the 3D is built around it: one pixel of the page is always PX long. */
import { CALM, ease, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';

const PX = .0105, FOV = 26;
const ink = () => mat('#0A0A0A', { roughness: .45 });
const pull = (from, to, dt, speed) => from + (to - from) * Math.min(1, dt * (CALM.matches ? 60 : speed));

/** A stage whose camera looks straight ahead, so a flat thing in 3D covers the form exactly. */
function around(host, panel, signal, build) {
  const S = stage(host, { shadow: false, signal }), at = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { at.x = e.clientX / innerWidth - .5; at.y = e.clientY / innerHeight - .5; }, { signal });
  softLights(S.scene);
  S.onsize = (w, h) => {
    const far = PX * h / 2 / Math.tan(FOV / 2 * Math.PI / 180), wide = panel.offsetWidth, high = panel.offsetHeight;
    // offsets, because an entrance animation moves the box but not its place
    build({ narrow: w < 860, W: wide * PX, H: high * PX, x: (panel.offsetLeft + wide / 2 - w / 2) * PX, y: (h / 2 - panel.offsetTop - high / 2) * PX });
    S.cam.fov = FOV; S.cam.far = far + 60; S.cam.position.set(0, 0, far); S.cam.lookAt(0, 0, 0);
  };
  const resized = new ResizeObserver(() => S.size()); resized.observe(panel); signal.addEventListener('abort', () => resized.disconnect());
  return { S, at };
}
const shadow = (parent) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const p = c.getContext('2d'), g = p.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); p.fillStyle = g; p.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; parent.add(m); return m;
};

export function mountScreen(host, panel, { signal }) {
  const all = new THREE.Group(), board = new THREE.Group(), dark = ink(), paper = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FDFDFC') });
  const frame = mesh(new THREE.BufferGeometry(), dark, 0, 0, -.103, board), face = mesh(new THREE.PlaneGeometry(1, 1), paper, 0, 0, 0, board), slide = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(), 0, 0, .006, board); slide.visible = false;
  const post = mesh(new THREE.CylinderGeometry(.09, .09, 1, 20), dark, 0, 0, -.3, all), foot = mesh(rbox(2.4, .13, 1, .06), dark, 0, 0, -.3, all), wide = shadow(all), small = shadow(all);
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }); all.add(board, bot);
  let place = null, turn = 0, done = null, hello = CALM.matches ? 0 : 2.6, shy = false, watching = false, seen = false, shake = 0, near = 0;
  const { S, at } = around(host, panel, signal, (p) => {
    place = p; const stem = p.narrow ? .5 : .95, floor = p.y - p.H / 2 - .1 - stem;
    frame.geometry.dispose(); frame.geometry = rbox(p.W + .24, p.H + .24, .2, .16); face.scale.set(p.W, p.H, 1); board.position.set(p.x, p.y, 0);
    const w = Math.min(p.W, p.H * 16 / 9); slide.scale.set(w, w * 9 / 16, 1);
    post.scale.y = stem; post.position.set(p.x, floor + stem / 2, -.3); foot.position.set(p.x, floor + .065, -.3);
    wide.position.set(p.x, floor + .004, -.1); wide.scale.set(p.W * 1.25, 3.4, 1);
    // on a phone the robot sits on the screen, on a computer it stands beside it
    if (p.narrow) { bot.scale.setScalar(.74); bot.position.set(p.x - p.W * .3, p.y + p.H / 2 + .12, -.1); bot.rotation.y = .15; small.visible = false; }
    else { bot.scale.setScalar(1.55); bot.position.set(p.x - p.W / 2 - .62, floor, 1); bot.rotation.y = .3; small.visible = true; small.position.set(bot.position.x, floor + .008, 1); small.scale.set(3, 2.4, 1); }
  });
  S.scene.add(all);
  S.tick = (dt, t) => {
    const calm = CALM.matches; hello = Math.max(0, hello - dt); shake = Math.max(0, shake - dt * 1.6);
    if (turn > 0) { const was = turn; turn = Math.max(0, turn - dt * 1.1); if (was > .5 && turn <= .5 && slide.material.map) slide.visible = true; if (!turn) { done?.(); done = null; } }
    board.rotation.y = turn > 0 ? ease(1 - turn) * Math.PI * 2 : 0;
    near = pull(near, shy && !seen ? 1 : 0, dt, 9);
    const wave = hello > 0 ? Math.min(1, hello * 3) * (2.3 + Math.sin(t * 11) * .35) : 0, point = turn > 0 ? Math.sin(Math.PI * turn) : 0;
    bot.arms[0].rotation.z = -.14 - wave; bot.arms[1].rotation.z = .16 + point * 1.7;
    bot.body.position.y = calm ? 0 : Math.sin(t * 2.1) * .02 + point * .08;
    const x = watching || (shy && seen) ? .75 : at.x * .9, y = watching || (shy && seen) ? (place?.narrow ? .5 : .1) : at.y * .35;
    bot.head.rotation.set((calm ? .05 : y) * (1 - near) + near * .1, (calm ? .1 : turn > 0 ? .7 : x) * (1 - near) - near * 1.15 + Math.sin(t * 26) * .45 * shake, 0);
    bot.eyes.forEach((e) => { e.scale.y = near > .5 || (t % 3.8 < .12 && !calm) ? .1 : 1; });
  };
  S.size();
  return {
    setShy(on) { shy = on; }, setSeen(on) { seen = on; }, watch(on) { watching = on; }, no() { shake = CALM.matches ? 0 : 1; },
    arrive(url) {
      return new Promise((ok) => {
        const go = (map) => { if (signal.aborted) return void (map?.dispose(), ok()); if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = S.r.capabilities.getMaxAnisotropy(); slide.material.map = map; slide.material.needsUpdate = true; } done = () => setTimeout(ok, map ? 350 : 0); turn = 1; };
        signal.addEventListener('abort', () => ok(), { once: true }); setTimeout(ok, 3500);
        if (url) new THREE.TextureLoader().load(url, go, undefined, () => go(null)); else go(null);
      });
    },
  };
}

export function mountPeek(host, panel, { signal }) {
  // an unseen sheet with the size of the form: what is behind it stays hidden, and the hands hold its edge
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false })); sheet.renderOrder = -1;
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }), glove = mat('#5E9E1A'), hands = [-1, 1].map((k) => { const h = new THREE.Group(); [-.13, 0, .13].forEach((x) => mesh(rbox(.115, .3, .15, .055), glove, x, 0, 0, h)); h.k = k; return h; });
  bot.wheels.forEach((w) => { w.visible = false; });
  let top = 0, x = 0, size = 1.9, up = CALM.matches ? 1 : 0, shy = false, seen = false, watching = false, shake = 0, joy = 0, happy = false, key = 0;
  const { S, at } = around(host, panel, signal, (p) => { sheet.scale.set(p.W, p.H, 1); sheet.position.set(p.x, p.y, 0); top = p.y + p.H / 2; size = p.narrow ? 1.5 : 1.95; x = p.x; bot.scale.setScalar(size); });
  S.scene.add(sheet, bot, ...hands);
  S.tick = (dt, t) => {
    const calm = CALM.matches, down = shy && !seen; shake = Math.max(0, shake - dt * 1.6); key += dt;
    up = pull(up, happy ? 1.16 : down ? .16 : shy ? .6 : 1, dt, down ? 12 : 6); joy = pull(joy, happy ? 1 : 0, dt, 7);
    bot.position.set(x, top - .9 * size - (1 - up) * .82 * size + (calm ? 0 : Math.sin(t * 2) * .02 + joy * Math.abs(Math.sin(t * 7)) * .22), -.95);
    const low = watching || shy;
    bot.head.rotation.set(calm ? .05 : low && !happy ? .42 : at.y * .5, (calm || low ? 0 : at.x * 1.1) + Math.sin(t * 26) * .4 * shake, joy * Math.sin(t * 7) * .1);
    bot.eyes.forEach((e) => { e.scale.y = down || (t % 3.6 < .12 && !calm) ? .1 : 1; });
    bot.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * joy * (2.5 + Math.sin(t * 12) * .25); });
    // the hands hold on, and let go for the welcome
    const hold = Math.min(1, up * 8) * (1 - joy);
    hands.forEach((h) => { h.visible = hold > .02; h.position.set(x + h.k * .74 * size, top + .02, .1); h.scale.setScalar(size * .62 * Math.max(.01, hold)); });
  };
  S.size();
  return { setShy(on) { shy = on; }, setSeen(on) { seen = on; }, watch(on) { watching = on; }, no() { shake = CALM.matches ? 0 : 1; }, arrive() { happy = true; } };
}

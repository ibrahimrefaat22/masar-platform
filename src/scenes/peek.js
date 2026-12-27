/* The robot that looks over the sign-in form. The page places the form, and the 3D is built around it: one pixel of the page is always PX long. */
import { CALM, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';

const PX = 0.0105,
  FAR = 20;

export function mountPeek(host, card, { signal }) {
  const S = stage(host, { shadow: false, signal }),
    at = { x: 0, y: 0 };
  // an unseen sheet with the size of the form: what is behind it stays hidden, and the hands hold its edge
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ colorWrite: false }),
  );
  sheet.renderOrder = -1;
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' }),
    glove = mat('#5E9E1A'),
    hands = [-1, 1].map((k) => {
      const h = new THREE.Group();
      [-0.13, 0, 0.13].forEach((x) => mesh(rbox(0.115, 0.3, 0.15, 0.055), glove, x, 0, 0, h));
      h.k = k;
      return h;
    });
  bot.wheels.forEach((w) => {
    w.visible = false;
  });
  softLights(S.scene);
  S.scene.add(sheet, bot, ...hands);
  // the robot comes up after the form has arrived
  let top = 0,
    x = 0,
    size = 1.9,
    up = CALM.matches ? 1 : 0,
    wait = 0.45,
    shy = false,
    seen = false,
    watching = false,
    shake = 0,
    joy = 0,
    happy = false;
  const pull = (from, to, dt, speed) => from + (to - from) * Math.min(1, dt * (CALM.matches ? 60 : speed));
  addEventListener(
    'pointermove',
    (e) => {
      const b = host.getBoundingClientRect();
      at.x = Math.max(-0.5, Math.min(0.5, (e.clientX - b.left - b.width / 2) / innerWidth));
      at.y = Math.max(-0.5, Math.min(0.5, (e.clientY - b.top - b.height / 2) / innerHeight));
    },
    { signal },
  );
  S.onsize = (w, h) => {
    // straight ahead and always from the same distance. Offsets, because an entrance moves the form but not its place
    const W = card.offsetWidth * PX,
      H = card.offsetHeight * PX;
    top = (h / 2 - card.offsetTop + host.offsetTop) * PX;
    x = (card.offsetLeft - host.offsetLeft + card.offsetWidth / 2 - w / 2) * PX;
    size = innerWidth < 860 ? 1.5 : 1.95;
    sheet.scale.set(W, H, 1);
    sheet.position.set(x, top - H / 2, 0);
    bot.scale.setScalar(size);
    S.cam.fov = (2 * Math.atan((PX * h) / 2 / FAR) * 180) / Math.PI;
    S.cam.far = FAR + 60;
    S.cam.position.set(0, 0, FAR);
    S.cam.lookAt(0, 0, 0);
  };
  const resized = new ResizeObserver(() => S.size());
  resized.observe(card);
  signal.addEventListener('abort', () => resized.disconnect());
  S.tick = (dt, t) => {
    const calm = CALM.matches,
      down = shy && !seen;
    shake = Math.max(0, shake - dt * 1.6);
    wait = Math.max(0, wait - dt);
    if (!wait || calm) up = pull(up, happy ? 1.16 : down ? 0.16 : shy ? 0.6 : 1, dt, down ? 12 : 6);
    joy = pull(joy, happy ? 1 : 0, dt, 7);
    bot.position.set(
      x,
      top -
        0.9 * size -
        (1 - up) * 0.82 * size +
        (calm ? 0 : Math.sin(t * 2) * 0.02 + joy * Math.abs(Math.sin(t * 7)) * 0.22),
      -0.95,
    );
    const low = watching || shy;
    bot.head.rotation.set(
      calm ? 0.05 : low && !happy ? 0.42 : at.y * 0.7,
      (calm || low ? 0 : at.x * 1.4) + Math.sin(t * 26) * 0.4 * shake,
      joy * Math.sin(t * 7) * 0.1,
    );
    bot.eyes.forEach((e) => {
      e.scale.y = down || (t % 3.6 < 0.12 && !calm) ? 0.1 : 1;
    });
    bot.arms.forEach((a, i) => {
      a.rotation.z = (i ? 1 : -1) * joy * (2.5 + Math.sin(t * 12) * 0.25);
    });
    // the hands hold on, and let go for the welcome
    const hold = Math.min(1, up * 8) * (1 - joy);
    hands.forEach((h) => {
      h.visible = hold > 0.02;
      h.position.set(x + h.k * 0.74 * size, top + 0.02, 0.1);
      h.scale.setScalar(size * 0.62 * Math.max(0.01, hold));
    });
  };
  S.size();
  return {
    setShy(on) {
      shy = on;
    },
    setSeen(on) {
      seen = on;
    },
    watch(on) {
      watching = on;
    },
    no() {
      shake = CALM.matches ? 0 : 1;
    },
    arrive() {
      happy = true;
      shy = false;
    },
  };
}

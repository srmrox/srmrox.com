// 3D room for big screens (three.js): a desk at night with a CRT monitor.
// The live terminal is a separate canvas laid over the monitor glass (see screenCorners()).
// Props come from src/props.js and are placed at random inside their zones on every visit.
// Models: CC0 from Poly Haven (polyhaven.com), in models/.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PROPS, ZONES, RIG } from "./props.js";
import { pickWindow } from "./windows.js";
import { timeIn } from "./place.js";
import { buildUSKeyboard } from "./keyboard.js";

export function wantDesk() {
  const fine = matchMedia("(pointer: fine)").matches;
  return fine && innerWidth >= 600 && innerHeight >= 420;
}

// ---------- Room measurements (metres) ----------
const DESK_Y = 0.75, DESK_W = 1.7, DESK_D = 0.74, WALL_Z = -0.76;
const SILL_Y = 0.97;
// Monitor glass (the terminal goes here). Its width follows the monitor model's screen shape.
const GLASS = { w: 0.46, h: 0.3, x: 0, y: 1.045, z: -0.169 };
if (RIG.monitor && RIG.monitor.screen) {
  const sc = RIG.monitor.screen;
  GLASS.w = GLASS.h * sc.w / sc.h;
  if (RIG.monitor.base != null) GLASS.y = DESK_Y + (sc.center[1] - RIG.monitor.base) * GLASS.h / sc.h;
}
const INSET = 0.985;   // keep the terminal a little inside the glass edge
const CAM = { pos: new THREE.Vector3(0, 1.22, 0.98), look: new THREE.Vector3(0, 1.02, -0.4), fov: 42 };
// Framing: the monitor glass fills this share of the window's height (and at most this share of its width).
// The camera backs off along its usual direction until both hold, so the screen stays the focus on any window shape.
const FRAME = { h: 0.44, w: 0.6 };
const AIM = new THREE.Vector3(GLASS.x, GLASS.y - 0.05, GLASS.z);
const DIR = CAM.pos.clone().sub(CAM.look).normalize();
function camBase(aspect) {
  const t = Math.tan(THREE.MathUtils.degToRad(CAM.fov / 2));
  const d = Math.max(GLASS.h / FRAME.h / (2 * t), GLASS.w / FRAME.w / (2 * t * aspect));
  return AIM.clone().addScaledVector(DIR, d);
}
const CAM16 = camBase(16 / 9);   // reference spot, used to line up the window view

const FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const std = (color, rough = 0.7, metal = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

// ---------- Textures drawn in code ----------
function wallTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#3d4429"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = "rgba(255,255,230,0.035)"; g.fillRect(x, 0, 14, h); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
}
function woodTexture() {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = "#4a2f1a"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = Math.sin(y * 0.09) * 0.5 + Math.sin(y * 0.031 + 2) * 0.5;
      g.fillStyle = `rgba(${v > 0 ? "120,75,40" : "30,18,10"},${Math.abs(v) * 0.18})`;
      g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 300; i++) {
      g.strokeStyle = `rgba(20,10,5,${Math.random() * 0.12})`; g.beginPath();
      const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rand(-6, 6), w * 0.6, y + rand(-6, 6), w, y + rand(-4, 4)); g.stroke();
    }
  });
}
function nightTexture() {
  return canvasTex(512, 640, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#03060c"); sky.addColorStop(0.6, "#0b1420"); sky.addColorStop(1, "#1c2a22");
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(220,240,200,${Math.random() * 0.8})`; const s = Math.random() < 0.1 ? 2 : 1; g.fillRect(Math.random() * w, Math.random() * h * 0.7, s, s); }
    g.fillStyle = "#e9f5c8"; g.shadowColor = "#e9f5c8"; g.shadowBlur = 30;
    g.beginPath(); g.arc(w * 0.68, h * 0.2, 26, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0; g.fillStyle = "#03060c"; g.beginPath(); g.arc(w * 0.68 + 11, h * 0.2 - 6, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#05080a"; g.beginPath(); g.moveTo(0, h * 0.8);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.78 - Math.sin(x * 0.012) * 30 - Math.sin(x * 0.05) * 8);
    g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (let i = 0; i < 70; i++) { g.fillStyle = Math.random() < 0.7 ? "rgba(255,200,120,0.9)" : "rgba(200,240,160,0.9)"; g.fillRect(Math.random() * w, h * 0.8 + Math.random() * h * 0.18, 2, 2); }
  });
}
function cardTexture(title, sub) {
  return canvasTex(320, 200, (g, w, h) => {
    g.fillStyle = "#d4d6b6"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(70,110,140,0.35)"; g.lineWidth = 2;
    for (let y = 70; y < h; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "rgba(170,60,60,0.4)"; g.beginPath(); g.moveTo(0, 46); g.lineTo(w, 46); g.stroke();
    g.fillStyle = "#1e220e"; g.font = `bold 40px ${FONT}`; g.fillText(title, 20, 104);
    g.fillStyle = "#4b5032"; g.font = `24px ${FONT}`; g.fillText(sub, 20, 150);
  });
}
function noteTexture(lines) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#d9e389"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b3016"; g.font = `36px ${FONT}`; g.fillText(lines[0], 26, 90);
    g.font = `bold 52px ${FONT}`; g.fillText(lines[1], 26, 160);
  });
}
function diskLabel(name) {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = "#e0e2c4"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(70,110,140,0.35)"; g.lineWidth = 2;
    for (let y = 60; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = "#23270f"; g.font = `bold 30px ${FONT}`;
    const words = name.split(" "); let line = "", y = 50;
    for (const word of words) { if (g.measureText(line + word).width > w - 30 && line) { g.fillText(line, 14, y); y += 34; line = ""; } line += word + " "; }
    g.fillText(line, 14, y);
  });
}

// ---------- Builders ----------
// The view out of the window: up to three pictures (night, dusk, day) mixed by the visitor's local time.
function viewMaterial(night) {
  return new THREE.ShaderMaterial({
    uniforms: { night: { value: night }, dusk: { value: night }, day: { value: night }, mixW: { value: new THREE.Vector3(1, 0, 0) } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D night, dusk, day; uniform vec3 mixW; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(night, vUv) * mixW.x + texture2D(dusk, vUv) * mixW.y + texture2D(day, vUv) * mixW.z;
        gl_FragColor = vec4(c.rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// Weights [night, dusk, day] for an hour of the day (0..24, fractional).
export function dayMix(h) {
  const ramp = (a, b) => Math.min(1, Math.max(0, (h - a) / (b - a)));
  if (h < 12) { const dusk = ramp(5, 6) - ramp(6.25, 7.25), day = ramp(6.25, 7.25); return [1 - dusk - day, dusk, day]; }
  const toDusk = ramp(17.25, 18.5), toNight = ramp(19, 20.25);
  return [toNight, toDusk - toNight, 1 - toDusk];
}

function buildRoom(scene) {
  const wallMat = std(0xffffff, 0.95, 0, { map: wallTexture() });
  wallMat.map.wrapS = wallMat.map.wrapT = THREE.RepeatWrapping; wallMat.map.repeat.set(4 / 6, 2 / 3.2);
  // Back wall with a real hole for the window; the view sits further back, so it moves against the frame.
  const win = { x: -0.86, y: 1.4, w: 0.62, h: 0.8 };
  const shape = new THREE.Shape();
  shape.moveTo(-3, -1.6); shape.lineTo(3, -1.6); shape.lineTo(3, 1.6); shape.lineTo(-3, 1.6); shape.lineTo(-3, -1.6);
  const hole = new THREE.Path(), hx = win.x, hy = win.y - 1.6;
  hole.moveTo(hx - win.w / 2, hy - win.h / 2); hole.lineTo(hx - win.w / 2, hy + win.h / 2);
  hole.lineTo(hx + win.w / 2, hy + win.h / 2); hole.lineTo(hx + win.w / 2, hy - win.h / 2); hole.lineTo(hx - win.w / 2, hy - win.h / 2);
  shape.holes.push(hole);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat);
  back.position.set(0, 1.6, WALL_Z); back.receiveShadow = true; scene.add(back);
  // Wall thickness around the hole
  const DEPTH = 0.16, jamb = std(0x2c311d, 0.95);
  [[win.w, 0.004, 0, win.h / 2], [win.w, 0.004, 0, -win.h / 2], [0.004, win.h, -win.w / 2, 0], [0.004, win.h, win.w / 2, 0]].forEach(([w, h, x, y]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, DEPTH), jamb); m.position.set(win.x + x, win.y + y, WALL_Z - DEPTH / 2); m.receiveShadow = true; scene.add(m);
  });
  // The view sits BEHIND metres back. It is centred on the line from the camera through the window,
  // and sized so the hole shows most of the picture with a margin for the camera's sway.
  const BEHIND = 1.0, k = 1 + BEHIND / (CAM16.z - WALL_Z), GROW = k * 1.18;
  const night = new THREE.Mesh(new THREE.PlaneGeometry(win.w * GROW, win.h * GROW), viewMaterial(nightTexture()));
  night.position.set(CAM16.x + (win.x - CAM16.x) * k, CAM16.y + (win.y - CAM16.y) * k, WALL_Z - BEHIND); scene.add(night);
  const frameMat = std(0x4a3320, 0.6);
  const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), frameMat); m.position.set(x, y, WALL_Z + 0.02); m.castShadow = true; scene.add(m); };
  bar(win.w + 0.08, 0.05, win.x, win.y + win.h / 2); bar(win.w + 0.08, 0.05, win.x, win.y - win.h / 2);
  bar(0.05, win.h, win.x - win.w / 2, win.y); bar(0.05, win.h, win.x + win.w / 2, win.y);
  bar(win.w, 0.03, win.x, win.y + 0.16);   // one cross bar, high, so the view's landmark stays clear
  const sill = new THREE.Mesh(new THREE.BoxGeometry(win.w + 0.16, 0.03, 0.12), frameMat);
  sill.position.set(win.x, SILL_Y - 0.015, WALL_Z + 0.06); sill.receiveShadow = sill.castShadow = true; scene.add(sill);

  // Desk
  const wood = woodTexture(); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const woodMat = std(0xffffff, 0.55, 0, { map: wood });
  const top = new THREE.Mesh(new RoundedBoxGeometry(DESK_W, 0.045, DESK_D, 2, 0.01), woodMat);
  top.position.set(0, DESK_Y - 0.0225, WALL_Z + DESK_D / 2 + 0.02); top.receiveShadow = top.castShadow = true; scene.add(top);
  const front = new THREE.Mesh(new THREE.BoxGeometry(DESK_W - 0.06, 0.14, 0.02), std(0x2e1d10, 0.6));
  front.position.set(0, DESK_Y - 0.115, WALL_Z + DESK_D + 0.0); scene.add(front);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), std(0x1a130c, 0.9));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Cork board with index cards (click = run command)
  const board = new THREE.Group(); board.position.set(0.72, 1.22, WALL_Z + 0.015); scene.add(board);
  const cork = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#7a5b34"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "40,25,10" : "170,130,80"},${Math.random() * 0.35})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
  const bw = 0.42, bh = 0.34;
  const corkM = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.015), std(0xffffff, 1, 0, { map: cork }));
  corkM.receiveShadow = true; board.add(corkM);
  const bf = std(0x3a2a18, 0.6);
  [[bw + 0.03, 0.02, 0, bh / 2], [bw + 0.03, 0.02, 0, -bh / 2], [0.02, bh, -bw / 2, 0], [0.02, bh, bw / 2, 0]].forEach(([w, h, x, y]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), bf); m.position.set(x, y, 0.005); board.add(m);
  });
  const clickables = [];
  [["about", "who is this?", "about", -0.1, 0.08, -0.05], ["projects", "things I build", "projects", 0.1, 0.085, 0.04],
   ["contact", "say hello", "contact", -0.1, -0.035, 0.02], ["log", "what changed", "log", 0.1, -0.03, -0.06],
   ["plain site", "no CRT, please", "gui", 0, -0.12, 0.03]].forEach(([t, sub, cmd, x, y, r]) => {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.105), std(0xffffff, 0.9, 0, { map: cardTexture(t, sub) }));
    card.position.set(x, y, 0.012); card.rotation.z = r; card.castShadow = true;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), std(0xd0621e, 0.4));
    pin.position.set(0, 0.04, 0.006); card.add(pin);
    card.userData = { cmd, title: "Run '" + cmd + "'" };
    board.add(card); clickables.push(card);
  });
  return { clickables, night };
}

function buildMonitor(scene) {
  const g = new THREE.Group(); scene.add(g);
  const khaki = std(0x8a8566, 0.55);
  const dark = std(0x5f5c45, 0.6);
  const frontZ = GLASS.z - 0.001;
  const fw = 0.6, fh = 0.5, cy = GLASS.y - 0.02;
  const face = new THREE.Mesh(new RoundedBoxGeometry(fw, fh, 0.09, 4, 0.03), khaki);
  face.position.set(0, cy, frontZ - 0.045); face.castShadow = face.receiveShadow = true; g.add(face);
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.4, 0.34, 4, 0.05), dark);
  back.position.set(0, cy + 0.01, frontZ - 0.25); back.castShadow = true; g.add(back);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.05, 24), dark);
  neck.position.set(0, DESK_Y + 0.03, frontZ - 0.2); neck.castShadow = true; g.add(neck);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.02, 0.24, 2, 0.008), dark);
  foot.position.set(0, DESK_Y + 0.01, frontZ - 0.2); foot.castShadow = foot.receiveShadow = true; g.add(foot);
  // Recessed black surround (the terminal canvas sits on top of the glass)
  const recess = new THREE.Mesh(new THREE.PlaneGeometry(GLASS.w + 0.03, GLASS.h + 0.03), new THREE.MeshBasicMaterial({ color: 0x050704 }));
  recess.position.set(0, GLASS.y, frontZ + 0.0005); g.add(recess);
  // Badge, vents, power LED
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.02), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 44, (c, w, h) => { c.fillStyle = "#8a8566"; c.fillRect(0, 0, w, h); c.fillStyle = "#2b2a19"; c.font = `bold 24px ${FONT}`; c.fillText("SRMROX  VT-80", 6, 30); }),
  }));
  badge.position.set(-0.2, cy - 0.21, frontZ + 0.0008); g.add(badge);
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.005, 16), new THREE.MeshBasicMaterial({ color: 0xc3ef7c }));
  led.position.set(0.19, cy - 0.21, frontZ + 0.0008); g.add(led);
  const power = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.025, 0.012, 2, 0.004), dark);
  power.position.set(0.235, cy - 0.21, frontZ + 0.004); power.castShadow = true;
  power.userData = { cmd: "scene", title: "Screensaver", hover: "glow" }; g.add(power);
  // Sticky note
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), std(0xffffff, 0.9, 0, { map: noteTexture(["type", "help"]) }));
  note.position.set(fw / 2 - 0.02, cy + fh / 2 - 0.04, frontZ + 0.002); note.rotation.z = -0.12;
  note.userData = { cmd: "help", title: "Run 'help'", hover: "lift" }; g.add(note);
  return { clickables: [power, note] };
}

// Screen light: a wide spot just in front of the glass, so it lights the desk and room but not the case itself.
function screenGlow(scene) {
  const glow = new THREE.SpotLight(0xa8e070, 2.2, 2.5, 1.2, 1, 1.6);
  glow.position.set(0, GLASS.y, GLASS.z + 0.015); glow.target.position.set(0, DESK_Y, 0.6);
  scene.add(glow, glow.target);
  return glow;
}

function loadPart(loader, cfg) {
  if (!cfg || !cfg.file) return Promise.reject(new Error("no part"));
  return loader.loadAsync("models/" + cfg.file).then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g.scene;
  });
}

// Scale and turn a model; returns { holder, inner, size } with the model's base centred on the holder.
function fitPart(obj, cfg, scale) {
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
  const s = scale || (cfg.w ? cfg.w / Math.max(size.x, size.z) : cfg.h ? cfg.h / size.y : 1);
  obj.scale.setScalar(s);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  const holder = new THREE.Group(); holder.add(obj);
  holder.rotation.y = (cfg.face || 0) + (cfg.yaw ? rand(-cfg.yaw, cfg.yaw) : 0);
  return { holder, s, box };
}

function placeOnDesk(scene, obj, cfg) {
  const { holder } = fitPart(obj, cfg);
  holder.position.set(cfg.at[0], DESK_Y, cfg.at[1]);
  scene.add(holder);
  return holder;
}

// ---------- Cables ----------
const cableMat = new THREE.MeshStandardMaterial({ color: 0x1d1c1a, roughness: 0.55 });
// A cable through the given points (each [x, y, z]); it ends by dropping behind the desk.
function cableGeo(points, r = 0.0032) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  return new THREE.TubeGeometry(curve, Math.max(24, points.length * 14), r, 6, false);
}
function addCable(scene, points, r) {
  const m = new THREE.Mesh(cableGeo(points, r), cableMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}
const ON = DESK_Y + 0.0035;           // height of a cable lying on the desk
const DROP = (x) => [[x, ON, WALL_Z + 0.07], [x, DESK_Y - 0.01, WALL_Z + 0.045], [x, DESK_Y - 0.4, WALL_Z + 0.04]];

// Put the monitor model so its screen sits exactly on GLASS (where the terminal is drawn).
function placeMonitor(scene, obj, cfg, clickables) {
  const sc = cfg.screen, s = GLASS.h / sc.h;
  obj.scale.setScalar(s);
  const holder = new THREE.Group(); holder.add(obj); holder.rotation.y = cfg.face || 0;
  holder.userData.monitor = true;
  const centre = new THREE.Vector3(...sc.center).multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), holder.rotation.y);
  holder.position.set(GLASS.x - centre.x, GLASS.y - centre.y, GLASS.z - centre.z);
  scene.add(holder);
  // Things stuck on the case are placed in model units, facing out of the screen (+x in the model).
  const front = (w, h, c, mat) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...c); m.rotation.y = Math.PI / 2; obj.add(m); return m;
  };
  // Dark glass under the terminal, so the model's own screen picture never shows at the edges.
  front(sc.w * 1.02, sc.h * 1.02, [sc.center[0] + 0.03, sc.center[1], sc.center[2]], new THREE.MeshBasicMaterial({ color: 0x050704 }));
  if (cfg.badge) {
    const b = cfg.badge;
    front(b.w, b.h, b.center, new THREE.MeshStandardMaterial({ roughness: 0.6,
      map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = "#8f8a77"; c.fillRect(0, 0, w, h); c.fillStyle = "#2b2a19"; c.font = `bold 30px ${FONT}`; c.fillText("SRMROX VT-80", 14, 42); }) }));
  }
  if (cfg.power) {
    const p = cfg.power;
    const btn = front(p.r * 2.4, p.r * 2.4, p.center, new THREE.MeshBasicMaterial({ visible: false }));
    btn.userData = { cmd: "scene", title: "Screensaver" }; clickables.push(btn);
  }
  // Sticky note on the top right of the case
  const box = new THREE.Box3().setFromObject(holder);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), std(0xffffff, 0.9, 0, { map: noteTexture(["type", "help"]) }));
  note.position.set(box.max.x - 0.05, box.max.y - 0.05, box.max.z + 0.002); note.rotation.z = -0.12;
  note.userData = { cmd: "help", title: "Run 'help'" }; scene.add(note); clickables.push(note);
}

function buildKeyboard(scene) {
  const g = new THREE.Group(); g.position.set(0, DESK_Y, -0.08); g.rotation.x = 0.06; scene.add(g);
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.028, 0.16, 3, 0.008), std(0x8a8566, 0.55));
  base.position.y = 0.014; base.castShadow = base.receiveShadow = true; g.add(base);
  const rows = ["`1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"];
  const keys = [], map = {};
  rows.forEach((r, ri) => [...r].forEach((ch, ci) => {
    const x = -0.2 + ri * 0.01 + ci * 0.029, z = -0.055 + ri * 0.028; keys.push([x, z, 0.024]); map[ch] = keys.length - 1;
  }));
  keys.push([0.17, 0.001, 0.05]); map.Enter = keys.length - 1;
  keys.push([0.0, 0.058, 0.17]); map[" "] = keys.length - 1;
  const geo = new RoundedBoxGeometry(1, 0.012, 0.022, 2, 0.003);
  const inst = new THREE.InstancedMesh(geo, std(0xcfd2ab, 0.5), keys.length);
  inst.castShadow = true;
  const m = new THREE.Matrix4();
  const place = (i, down) => {
    const [x, z, w] = keys[i];
    m.makeScale(w, 1, 1).setPosition(x, 0.034 - (down ? 0.004 : 0), z); inst.setMatrixAt(i, m);
  };
  keys.forEach((_, i) => place(i, false));
  g.add(inst);
  return {
    press(key) {
      const k = key.replace(/^Key/, "").replace(/^Digit/, "");
      const i = map[k.length === 1 ? k.toLowerCase() : k] ?? Math.floor(Math.random() * keys.length);
      place(i, true); inst.instanceMatrix.needsUpdate = true;
      setTimeout(() => { place(i, false); inst.instanceMatrix.needsUpdate = true; }, 110);
      return true;
    },
    release() { return false; },
  };
}

function buildMug(color = 0x3d4a2a) {
  const g = new THREE.Group();
  const mat = std(color, 0.45);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.037, 0.095, 32, 1, true), mat);
  body.position.y = 0.0475; body.castShadow = true; g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.037, 32), mat); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.002; g.add(bottom);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.038, 32), std(0x1b0f07, 0.2)); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.08; g.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 10, 24, Math.PI), mat);
  handle.rotation.z = -Math.PI / 2; handle.position.set(0.04, 0.05, 0); handle.castShadow = true; g.add(handle);
  mat.side = THREE.DoubleSide;
  return g;
}

function buildDisks(projects) {
  const g = new THREE.Group();
  const shell = std(0x1c2111, 0.5), metal = std(0xa6ab8e, 0.3, 0.8);
  const disks = [];
  projects.slice(0, 4).forEach((p, i) => {
    const d = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.0033, 0.094), shell); body.castShadow = true; d.add(body);
    const shut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.0036, 0.03), metal); shut.position.set(0, 0.0001, -0.031); d.add(shut);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.045), std(0xffffff, 0.9, 0, { map: diskLabel(p.name) }));
    label.rotation.x = -Math.PI / 2; label.position.set(0, 0.0018, 0.018); d.add(label);
    d.position.set(rand(-0.015, 0.015), 0.0034 * i + 0.0017, rand(-0.015, 0.015)); d.rotation.y = rand(-0.35, 0.35);
    d.traverse((o) => (o.userData = { cmd: "disk " + (i + 1), title: "Insert disk: " + p.name, hover: "lift", root: d }));
    g.add(d); disks.push(d);
  });
  return { group: g, disks };
}

// Wall clock hands: put each hand on a pivot at the dial centre so it turns around the centre.
// hands = { hour: [nodeName, restAngle], ... }; restAngle = where the hand points in the model,
// in degrees clockwise from 12.
function clockHands(obj, hands) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse((o) => { if (o.isMesh && !Object.values(hands).some(([n]) => o.name === n || (o.parent && o.parent.name === n))) box.expandByObject(o); });
  const centre = obj.worldToLocal(box.getCenter(new THREE.Vector3()));
  const out = {};
  for (const [key, [name, rest]] of Object.entries(hands)) {
    const hand = obj.getObjectByName(name);
    if (!hand) continue;
    const pivot = new THREE.Group(); pivot.position.copy(centre); obj.add(pivot);
    pivot.updateMatrixWorld(true); pivot.attach(hand);
    out[key] = { pivot, rest };
  }
  return out;
}

// ---------- Placement ----------
function zoneSurfaceY(z) { return z.y === "desk" ? DESK_Y : z.y === "sill" ? SILL_Y : z.y || 0; }
function placeAll(items, placed) {
  // items: [{ obj, zones, r, wall }] ; placed: existing [{ x, z|y, r, zone }]
  for (const it of items) {
    let ok = false;
    for (let tries = 0; tries < 40 && !ok; tries++) {
      const zn = pick(it.zones), Z = ZONES[zn]; if (!Z) continue;
      if (it.wall) {
        const x = rand(Z.x[0], Z.x[1]), y = rand(Z.y[0], Z.y[1]);
        if (placed.some((p) => p.wall && Math.hypot(p.x - x, p.y - y) < p.r + it.r)) continue;
        it.obj.position.set(x, y, WALL_Z + 0.005); placed.push({ x, y, r: it.r, wall: true }); ok = true;
      } else {
        const x = rand(Z.x[0], Z.x[1]), z = rand(Z.z[0], Z.z[1]);
        if (placed.some((p) => !p.wall && Math.hypot(p.x - x, p.z - z) < p.r + it.r)) continue;
        it.obj.position.set(x, zoneSurfaceY(Z), z); placed.push({ x, z, r: it.r }); ok = true;
      }
    }
    it.obj.visible = ok;
  }
}

// ---------- Main ----------
export function buildRoom3D({ onCmd, reduced, onView, place }) {
  const root = document.documentElement;
  const holder = document.createElement("div");
  holder.id = "desk"; holder.setAttribute("aria-hidden", "true");
  document.body.prepend(holder);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  holder.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090a);
  scene.fog = new THREE.Fog(0x07090a, 2.5, 5);
  const camera = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, 0.05, 20);

  // Lights: dim blue moonlight from the window, warm lamp, green screen glow
  const hemi = new THREE.HemisphereLight(0x9aa888, 0x2a1d10, 0.9); scene.add(hemi);
  const fill = new THREE.PointLight(0xd8e4c0, 0.5, 4, 1.2);   // soft screen spill from where you sit
  fill.position.set(0, 1.15, 0.55); scene.add(fill);
  const moon = new THREE.DirectionalLight(0x9fb6d8, 0.7);
  moon.position.set(-1.6, 2.4, -0.2); moon.target.position.set(0.2, 0.7, -0.3);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 6 });
  moon.shadow.bias = -0.0005; scene.add(moon, moon.target);

  const room = buildRoom(scene);
  const glow = screenGlow(scene);
  let kb = null, kbBox = null, deskMouse = null, mouseCable = null;
  let clickables = [...room.clickables];

  // Lamp light (moves to wherever the lamp lands)
  const lampLight = new THREE.SpotLight(0xffc27a, 6, 2.2, 0.75, 0.6, 1.4);
  lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -0.0008;
  scene.add(lampLight, lampLight.target);
  let lampOn = true;
  try { lampOn = localStorage.getItem("lamp") !== "off"; } catch (e) {}
  const applyLamp = () => { lampLight.visible = lampOn; setDaylight(); };

  // ----- Props from src/props.js -----
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const placed = [
    { x: 0, z: -0.42, r: 0.3 },      // monitor
    { x: 0, z: -0.08, r: 0.24 },     // keyboard
    { x: 0.33, z: -0.06, r: 0.07 },  // mouse
    { x: 0.72, y: 1.22, r: 0.26, wall: true }, // cork board
    { x: -0.86, y: 1.4, r: 0.36, wall: true }, // window
  ];
  const chosen = PROPS.filter((p) => Math.random() < (p.chance ?? 1));
  let clockParts = null;

  const mug = buildMug(); mug.rotation.y = rand(0, Math.PI * 2);
  let disks = null;
  // The computer (src/props.js RIG). If a part fails to load, the built-in version stands in.
  const rigLoaded = Promise.all([
    loadPart(loader, RIG.monitor).then((m) => placeMonitor(scene, m, RIG.monitor, clickables)).catch(() => clickables.push(...buildMonitor(scene).clickables)),
    (RIG.keyboard.kind === "us104" ? Promise.resolve(placeUSKeyboard()) :
      loadPart(loader, RIG.keyboard).then((k) => placeOnDesk(scene, k, RIG.keyboard))).catch(() => { kb = buildKeyboard(scene); }),
    loadPart(loader, RIG.mouse).then((m) => { deskMouse = placeOnDesk(scene, m, RIG.mouse); }).catch(() => {}),
  ]).then(() => { addRigCables(); dirty = true; });

  function placeUSKeyboard() {
    const k = buildUSKeyboard({ width: RIG.keyboard.w });
    k.group.position.set(RIG.keyboard.at[0], DESK_Y, RIG.keyboard.at[1]);
    k.group.rotation.x = 0.05;
    scene.add(k.group);
    kb = k; kbBox = new THREE.Box3().setFromObject(k.group);
  }

  const loaded = Promise.all([rigLoaded, ...chosen.map((p) => loader.loadAsync("models/" + p.file).then((gltf) => {
    const obj = gltf.scene;
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
    const s = p.h ? p.h / size.y : p.w ? p.w / Math.max(size.x, size.z) : 1;
    obj.scale.setScalar(s);
    // Sit the model on its base and centre it.
    const c = box.getCenter(new THREE.Vector3());
    const inner = new THREE.Group(); inner.add(obj);
    obj.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    if (p.wall) obj.position.set(-c.x * s, -c.y * s, -box.min.z * s);
    const holderObj = new THREE.Group(); holderObj.add(inner);
    holderObj.rotation.y = (p.face || 0) + (p.wall ? 0 : rand(-(p.yaw ?? 0.6), p.yaw ?? 0.6));
    const r = p.r || Math.max(size.x, size.z) * s * 0.55;
    if (p.cmd) holderObj.traverse((o) => (o.userData = { cmd: p.cmd, title: p.title, root: holderObj }));
    if (p.kind === "clock" && p.hands) clockParts = clockHands(obj, p.hands);
    return { p, obj: holderObj, r, wall: !!p.wall };
  }).catch(() => null))]).then(([, ...list]) => {
    list = list.filter(Boolean);
    // Big things first, so small ones fill the gaps.
    list.sort((a, b) => (a.p.id === "lamp" ? -1 : b.p.id === "lamp" ? 1 : b.r - a.r));
    const items = list.map((it) => ({ obj: it.obj, zones: it.p.zones, r: it.r, wall: it.wall }));
    items.push({ obj: mug, zones: ["deskLeft", "deskRight"], r: 0.06 });
    placeAll(items, placed);
    list.forEach((it) => { scene.add(it.obj); if (it.p.cmd) clickables.push(it.obj); });
    list.forEach((it) => { if (it.p.cable && it.obj.visible) { it.obj.updateMatrixWorld(true); propCable(it.obj); } });
    scene.add(mug);
    const lamp = list.find((it) => it.p.id === "lamp");
    const lp = lamp && lamp.obj.visible ? lamp.obj.position : new THREE.Vector3(-0.6, DESK_Y, -0.4);
    const toward = Math.sign(-lp.x) || 1;
    lampLight.position.set(lp.x + toward * 0.12, DESK_Y + 0.42, lp.z + 0.06);
    lampLight.target.position.set(lp.x + toward * 0.3, DESK_Y, lp.z + 0.18);
    // Lamp click is handled here, not by the terminal.
    if (lamp) lamp.obj.traverse((o) => (o.userData = { action: "lamp", title: "Lamp on/off", root: lamp.obj }));
    if (lamp) clickables.push(lamp.obj);
    applyLamp(); setClock();
    dirty = true;
  });

  // Cables: keyboard, mouse and monitor go behind the monitor; tower and speaker go to the wall.
  let monBox = null;
  function addRigCables() {
    monBox = new THREE.Box3();
    scene.traverse((o) => { if (o.userData.monitor) monBox.expandByObject(o); });
    if (monBox.isEmpty()) monBox.set(new THREE.Vector3(-0.3, DESK_Y, -0.6), new THREE.Vector3(0.3, DESK_Y + 0.5, -0.2));
    const behind = monBox.min.z + 0.08;
    if (kbBox) {
      const kz = kbBox.min.z, kx = kbBox.max.x - 0.12;
      const out = kbBox.max.x + 0.03;     // out of the back right corner, round the side of the keyboard
      addCable(scene, [[kx, DESK_Y + 0.016, kz + 0.004], [kx + 0.02, ON, kz - 0.012], [out - 0.02, ON, kz - 0.02], [out, ON, kz - 0.06],
        [out - 0.01, ON, behind], ...DROP(out - 0.02)]);
    }
    addCable(scene, [[0.02, DESK_Y + 0.09, monBox.min.z + 0.06], [0.03, ON, monBox.min.z + 0.02], [-0.05, ON, WALL_Z + 0.1], ...DROP(-0.08)], 0.0045);
    if (deskMouse) { mouseHome = deskMouse.position.clone(); updateMouseCable(); }
  }
  let mouseHome = null;
  function mouseCablePoints() {
    const p = deskMouse.position, front = p.z - 0.05;
    const kz = kbBox ? kbBox.min.z : -0.15, side = (kbBox ? kbBox.max.x : 0.23) + 0.06, back = (monBox ? monBox.min.z : -0.5) + 0.08;
    return [[p.x, DESK_Y + 0.012, front + 0.004], [p.x, ON, front - 0.025], [(p.x + side) / 2, ON, Math.min(front - 0.06, kz - 0.02)],
      [side, ON, kz - 0.1], [side - 0.01, ON, back], ...DROP(side - 0.02)];
  }
  function updateMouseCable() {
    if (!deskMouse) return;
    const geo = cableGeo(mouseCablePoints());
    if (mouseCable) { mouseCable.geometry.dispose(); mouseCable.geometry = geo; }
    else { mouseCable = new THREE.Mesh(geo, cableMat); mouseCable.castShadow = true; scene.add(mouseCable); }
  }
  // The desk mouse follows the visitor's mouse (small moves around its home spot).
  let mouseT = 0;
  function moveDeskMouse(fx, fy) {
    if (!deskMouse || !mouseHome) return;
    deskMouse.position.set(mouseHome.x + fx * 0.09, mouseHome.y, mouseHome.z + fy * 0.07);
    const now = performance.now();
    if (now - mouseT > 33) { mouseT = now; updateMouseCable(); }
    dirty = true;
  }
  function propCable(obj) {
    const b = new THREE.Box3().setFromObject(obj), x = (b.min.x + b.max.x) / 2;
    const out = Math.sign(x) * 0.03;
    addCable(scene, [[x, DESK_Y + 0.04, b.min.z + 0.01], [x + out, ON, b.min.z - 0.02], [x + out * 1.5, ON, WALL_Z + 0.1], ...DROP(x + out * 2)]);
  }

  // Wall clock shows the visitor's local time (time zone from the IP guess, else the browser's).
  let tz = "";
  function setClock() {
    if (!clockParts) return;
    const t = timeIn(tz);
    const turn = (part, frac) => { if (part) part.pivot.rotation.z = -(frac * 360 - part.rest) * Math.PI / 180; };
    turn(clockParts.second, t.s / 60);
    turn(clockParts.minute, (t.m + t.s / 60) / 60);
    turn(clockParts.hour, ((t.h % 12) + t.m / 60) / 12);
    dirty = true;
  }
  // Window view and moonlight follow the visitor's local time of day.
  const views = { night: null, dusk: null, day: null };
  function setDaylight() {
    const t = timeIn(tz), w = dayMix(t.h + t.m / 60);
    const have = [true, !!views.dusk, !!views.day];
    // A missing picture hands its share to the nearest one we have.
    if (!have[1]) { if (have[2]) { w[2] += w[1] * 0.5; w[0] += w[1] * 0.5; } else w[0] += w[1]; w[1] = 0; }
    if (!have[2]) { if (have[1]) w[1] += w[2]; else w[0] += w[2]; w[2] = 0; }
    room.night.material.uniforms.mixW.value.set(w[0], w[1], w[2]);
    const sun = w[2] + w[1] * 0.5;
    moon.color.setHex(0x9fb6d8).lerp(new THREE.Color(0xffe1b0), sun);
    moon.intensity = (lampOn ? 0.7 : 1.0) + sun * 1.1;
    hemi.intensity = 0.9 + sun * 0.5;
    dirty = true;
  }
  setInterval(setClock, reduced ? 30000 : 1000);
  setInterval(() => setDaylight(), 60000);

  // View out of the window: a landmark from the visitor's city or country.
  const texLoader = new THREE.TextureLoader();
  let view = null;
  function setPlace(pl) {
    if (!pl) return;
    if (pl.tz) { tz = pl.tz; setClock(); setDaylight(); }
    const w = pickWindow(pl);
    if (!w || (view && view.id === w.id)) return;
    view = w;
    const u = room.night.material.uniforms;
    [["night", ""], ["dusk", "-dusk"], ["day", "-day"]].forEach(([k, suffix]) => {
      texLoader.load("images/window/" + w.id + suffix + ".webp?v=2", (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        u[k].value = tex; views[k] = tex; setDaylight();
      }, undefined, () => {});
    });
  }
  if (place) Promise.resolve(place).then(setPlace).catch(() => {});

  // ----- Camera, parallax, render on demand -----
  let dirty = true, mx = 0, my = 0, cx = 0, cy = 0, raf = 0, base = CAM16.clone();
  function frame() {
    raf = 0;
    cx += (mx - cx) * 0.08; cy += (my - cy) * 0.08;
    const moving = Math.abs(mx - cx) + Math.abs(my - cy) > 0.0005;
    camera.position.set(base.x + cx * 0.08, base.y - cy * 0.03, base.z);
    camera.lookAt(AIM);
    renderer.render(scene, camera);
    dirty = false;
    if (onView) onView();
    if (moving) kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const tick = () => { if (dirty) kick(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  addEventListener("mousemove", (e) => {
    const fx = e.clientX / innerWidth - 0.5, fy = e.clientY / innerHeight - 0.5;
    moveDeskMouse(fx, fy);
    if (!reduced) { mx = fx; my = fy; }
    kick();
  });

  // ----- Pointer: hover and click -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered = null;
  function hit(e) {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(clickables, true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.cmd && !o.userData.action) o = o.parent; if (o) return o.userData.root || o; }
    return null;
  }
  // Tooltip that follows the pointer over things you can click.
  const tip = document.createElement("div");
  tip.id = "desk-tip"; tip.setAttribute("role", "tooltip"); holder.after(tip);
  function setHover(o, e) {
    if (o !== hovered) {
      hovered = o;
      renderer.domElement.style.cursor = o ? "pointer" : "";
      tip.textContent = o ? (o.userData.title || "") : "";
      tip.classList.toggle("on", !!(o && o.userData.title));
    }
    if (o && e) tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - tip.offsetWidth - 8)}px, ${e.clientY + 18}px)`;
  }
  renderer.domElement.addEventListener("pointermove", (e) => setHover(hit(e), e));
  renderer.domElement.addEventListener("pointerleave", () => setHover(null));
  renderer.domElement.addEventListener("click", (e) => {
    const o = hit(e);
    if (o && o.userData.action === "lamp") {
      lampOn = !lampOn; try { localStorage.setItem("lamp", lampOn ? "on" : "off"); } catch (er) {}
      applyLamp(); onCmd(null); return;
    }
    onCmd(o ? o.userData.cmd : null);
  });
  // Keys on the desk keyboard go down while the visitor holds them.
  // (capture phase: the terminal's input stops key events from bubbling)
  document.addEventListener("keydown", (e) => { if (kb && root.classList.contains("desk") && kb.press(e.code || e.key)) dirty = true; }, true);
  document.addEventListener("keyup", (e) => { if (kb && kb.release(e.code || e.key)) dirty = true; }, true);
  addEventListener("blur", () => { if (kb && kb.releaseAll) { kb.releaseAll(); dirty = true; } });

  // ----- Public -----
  const corner = new THREE.Vector3();
  const proj = (x, y) => {
    corner.set(x, y, GLASS.z).project(camera);
    return [(corner.x + 1) / 2 * innerWidth, (1 - corner.y) / 2 * innerHeight];
  };
  return {
    loaded,
    setPlace,
    layout() {
      renderer.setSize(innerWidth, innerHeight);
      camera.aspect = innerWidth / innerHeight;
      // Keep the monitor the same share of the window on wide and tall screens.
      base = camBase(camera.aspect);
      camera.updateProjectionMatrix();
      camera.position.copy(base); camera.lookAt(AIM); camera.updateMatrixWorld();
      dirty = true;
    },
    // Glass corners in window pixels: top-left, top-right, bottom-left, bottom-right.
    screenCorners() {
      camera.updateMatrixWorld();
      const hw = GLASS.w * INSET / 2, hh = GLASS.h * INSET / 2;
      const L = GLASS.x - hw, R = GLASS.x + hw, T = GLASS.y + hh, B = GLASS.y - hh;
      return [proj(L, T), proj(R, T), proj(L, B), proj(R, B)];
    },
    setProjects(list) {
      if (disks || !list.length) return;
      disks = buildDisks(list);
      loaded.then(() => {
        placeAll([{ obj: disks.group, zones: ["deskLeft", "deskRight"], r: 0.08 }], placed);
        disks.group.position.y += 0.0005;
        scene.add(disks.group); clickables.push(...disks.disks); dirty = true;
      });
    },
    render() { dirty = true; },
  };
}

// CSS matrix3d that maps a w x h box onto four points (TL, TR, BL, BR).
export function quadTransform(w, h, q) {
  const [[x0, y0], [x1, y1], [x3, y3], [x2, y2]] = q;   // a=TL b=TR c=BR d=BL
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3, f = y0;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${c},${f},0,1)`;
}

// Full-size US keyboard (104 keys) built in code, so every key has its legend and moves on its own.
// press(code) / release(code) take KeyboardEvent.code values ("KeyA", "Digit1", "ShiftLeft", ...).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// One row per line: [code, legend, width in key units, (optional) height in units, (optional) x override]
// x runs from 0 (left edge of Esc) in key units; "gap" entries only move x.
const ROWS = [
  [["Escape", "Esc"], ["gap", "", 1], ["F1", "F1"], ["F2", "F2"], ["F3", "F3"], ["F4", "F4"], ["gap", "", 0.5],
   ["F5", "F5"], ["F6", "F6"], ["F7", "F7"], ["F8", "F8"], ["gap", "", 0.5], ["F9", "F9"], ["F10", "F10"], ["F11", "F11"], ["F12", "F12"],
   ["PrintScreen", "PrtSc", 1, 1, 15.25], ["ScrollLock", "ScrLk"], ["Pause", "Pause"]],
  [["Backquote", "~\n`"], ["Digit1", "!\n1"], ["Digit2", "@\n2"], ["Digit3", "#\n3"], ["Digit4", "$\n4"], ["Digit5", "%\n5"],
   ["Digit6", "^\n6"], ["Digit7", "&\n7"], ["Digit8", "*\n8"], ["Digit9", "(\n9"], ["Digit0", ")\n0"], ["Minus", "_\n-"], ["Equal", "+\n="],
   ["Backspace", "Backspace", 2],
   ["Insert", "Ins", 1, 1, 15.25], ["Home", "Home"], ["PageUp", "PgUp"],
   ["NumLock", "Num", 1, 1, 18.5], ["NumpadDivide", "/"], ["NumpadMultiply", "*"], ["NumpadSubtract", "-"]],
  [["Tab", "Tab", 1.5], ["KeyQ", "Q"], ["KeyW", "W"], ["KeyE", "E"], ["KeyR", "R"], ["KeyT", "T"], ["KeyY", "Y"], ["KeyU", "U"],
   ["KeyI", "I"], ["KeyO", "O"], ["KeyP", "P"], ["BracketLeft", "{\n["], ["BracketRight", "}\n]"], ["Backslash", "|\n\\", 1.5],
   ["Delete", "Del", 1, 1, 15.25], ["End", "End"], ["PageDown", "PgDn"],
   ["Numpad7", "7", 1, 1, 18.5], ["Numpad8", "8"], ["Numpad9", "9"], ["NumpadAdd", "+", 1, 2]],
  [["CapsLock", "Caps Lock", 1.75], ["KeyA", "A"], ["KeyS", "S"], ["KeyD", "D"], ["KeyF", "F"], ["KeyG", "G"], ["KeyH", "H"],
   ["KeyJ", "J"], ["KeyK", "K"], ["KeyL", "L"], ["Semicolon", ":\n;"], ["Quote", "\"\n'"], ["Enter", "Enter", 2.25],
   ["Numpad4", "4", 1, 1, 18.5], ["Numpad5", "5"], ["Numpad6", "6"]],
  [["ShiftLeft", "Shift", 2.25], ["KeyZ", "Z"], ["KeyX", "X"], ["KeyC", "C"], ["KeyV", "V"], ["KeyB", "B"], ["KeyN", "N"],
   ["KeyM", "M"], ["Comma", "<\n,"], ["Period", ">\n."], ["Slash", "?\n/"], ["ShiftRight", "Shift", 2.75],
   ["ArrowUp", "↑", 1, 1, 16.25],
   ["Numpad1", "1", 1, 1, 18.5], ["Numpad2", "2"], ["Numpad3", "3"], ["NumpadEnter", "Ent", 1, 2]],
  [["ControlLeft", "Ctrl", 1.25], ["MetaLeft", "Win", 1.25], ["AltLeft", "Alt", 1.25], ["Space", "", 6.25],
   ["AltRight", "Alt", 1.25], ["MetaRight", "Win", 1.25], ["ContextMenu", "Menu", 1.25], ["ControlRight", "Ctrl", 1.25],
   ["ArrowLeft", "←", 1, 1, 15.25], ["ArrowDown", "↓"], ["ArrowRight", "→"],
   ["Numpad0", "0", 2, 1, 18.5], ["NumpadDecimal", "."]],
];
const MODS = /^(Escape|Tab|CapsLock|Shift|Control|Meta|Alt|ContextMenu|Backspace|Enter|NumpadEnter|F\d+|PrintScreen|ScrollLock|Pause|Insert|Home|PageUp|Delete|End|PageDown|Arrow|NumLock)/;
const WIDE_U = 22.5;   // keyboard width in key units, without the border

export function buildUSKeyboard({ width = 0.46, colors = {} } = {}) {
  const C = { body: 0xbcb5a0, cap: 0xdcd5c2, mod: 0xa39c88, ink: "#2c2a24", ...colors };
  const u = width / (WIDE_U + 0.9);           // metres per key unit
  const keys = [];
  ROWS.forEach((row, ri) => {
    let x = 0;
    for (const [code, label, w = 1, h = 1, at] of row) {
      if (at != null) x = at;
      if (code !== "gap") keys.push({ code, label, w, h, x, row: ri });
      x += w;
    }
  });

  // Legend atlas: 64 px per key unit, packed in rows.
  const PX = 64, AW = 2048;
  let ax = 0, ay = 0;
  keys.forEach((k) => {
    const w = Math.round(k.w * PX), h = Math.round(k.h * PX);
    if (ax + w > AW) { ax = 0; ay += PX * 2; }
    k.cell = [ax, ay, w, h]; ax += w;
  });
  const AH = THREE.MathUtils.ceilPowerOfTwo(ay + PX * 2);
  const canvas = document.createElement("canvas"); canvas.width = AW; canvas.height = AH;
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, AW, AH);
  g.fillStyle = C.ink; g.textBaseline = "middle";
  keys.forEach((k) => {
    const [x, y, w, h] = k.cell, lines = k.label.split("\n");
    if (lines.length === 2) {          // shifted symbol above, plain one below
      g.font = "bold 22px Arial, Helvetica, sans-serif"; g.textAlign = "center";
      g.fillText(lines[0], x + w / 2, y + h * 0.3); g.fillText(lines[1], x + w / 2, y + h * 0.7);
    } else if (lines[0].length <= 2) {
      g.font = "bold 28px Arial, Helvetica, sans-serif"; g.textAlign = "center";
      g.fillText(lines[0], x + w / 2, y + h / 2);
    } else {
      g.font = "bold 15px Arial, Helvetica, sans-serif"; g.textAlign = "left";
      g.fillText(lines[0], x + 9, y + h * 0.62);
    }
  });
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8;

  const group = new THREE.Group();
  const D = 6.5 * u;                                // depth of the key area (6 rows + gap under the F row)
  const body = new THREE.Mesh(new RoundedBoxGeometry((WIDE_U + 0.9) * u, 0.022, D + 0.9 * u, 3, 0.006),
    new THREE.MeshStandardMaterial({ color: C.body, roughness: 0.6 }));
  body.position.y = 0.011; body.castShadow = body.receiveShadow = true; group.add(body);
  const well = new THREE.Mesh(new THREE.BoxGeometry(WIDE_U * u + 0.004, 0.002, D + 0.004),
    new THREE.MeshStandardMaterial({ color: 0x3a372f, roughness: 0.9 }));
  well.position.y = 0.0215; group.add(well);

  const capMat = new THREE.MeshStandardMaterial({ color: C.cap, roughness: 0.5 });
  const modMat = new THREE.MeshStandardMaterial({ color: C.mod, roughness: 0.5 });
  // Legend planes: white atlas tinted with the cap colour, so only the ink shows.
  const inkFor = (color) => new THREE.MeshStandardMaterial({ map: atlas, color, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
  const inkCap = inkFor(C.cap), inkMod = inkFor(C.mod);
  const geoCache = {};
  const capGeo = (w, h) => geoCache[w + "x" + h] ||= new RoundedBoxGeometry(w * u - 0.12 * u, 0.009, h * u - 0.12 * u, 2, 0.0022);
  const byCode = {};
  const left = -WIDE_U * u / 2, back = -D / 2;
  keys.forEach((k) => {
    const key = new THREE.Group();
    const z = back + (k.row === 0 ? 0 : k.row + 0.5) * u + k.h * u / 2;
    key.position.set(left + (k.x + k.w / 2) * u, 0.027, z);
    const cap = new THREE.Mesh(capGeo(k.w, k.h), MODS.test(k.code) ? modMat : capMat);
    cap.castShadow = true; key.add(cap);
    if (k.label) {
      // Legend: a plane on the cap top, its UVs pointing at this key's atlas cell.
      const pw = k.w * u - 0.2 * u, ph = k.h * u - 0.2 * u;
      const geo = new THREE.PlaneGeometry(pw, ph); geo.rotateX(-Math.PI / 2);
      const [cx, cy, cw, ch] = k.cell, pad = 0.1 * PX;
      const u0 = (cx + pad) / AW, u1 = (cx + cw - pad) / AW, v1 = 1 - (cy + pad) / AH, v0 = 1 - (cy + ch - pad) / AH;
      geo.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v1, u1, v1, u0, v0, u1, v0], 2));
      const ink = new THREE.Mesh(geo, MODS.test(k.code) ? inkMod : inkCap);
      ink.position.y = 0.0046; key.add(ink);
    }
    group.add(key); byCode[k.code] = key;
  });

  const DOWN = 0.004;
  const down = new Set();
  const pressedCap = capMat.clone(), pressedMod = modMat.clone();
  pressedCap.color.multiplyScalar(0.8); pressedMod.color.multiplyScalar(0.8);
  const shade = (k, on) => { const cap = k.children[0]; cap.material = on ? (cap.material === modMat ? pressedMod : pressedCap) : (cap.material === pressedMod ? modMat : capMat); };
  return {
    group,
    depth: D + 0.9 * u,
    press(code) { const k = byCode[code]; if (!k || down.has(code)) return false; down.add(code); k.position.y -= DOWN; shade(k, true); return true; },
    release(code) { const k = byCode[code]; if (!k || !down.has(code)) return false; down.delete(code); k.position.y += DOWN; shade(k, false); return true; },
    releaseAll() { for (const c of [...down]) this.release(c); },
  };
}

// srmrox.com terminal. WebGL CRT screen with a small shell.
// CRT renderer: cool-retro-term-renderer by Remo H. Jansen (GPL-3.0).
// This file is GPL-3.0 too. Build: npm run build  ->  js/terminal.bundle.js
import { CRTTerminal } from "cool-retro-term-renderer";
import { Terminal } from "@xterm/xterm";
import { renderScene } from "./scene.js";
import { wantDesk, buildRoom3D, quadTransform } from "./room3d.js";
import { guessPlace } from "./place.js";

const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;

// ---------- Site data: read from the HTML pages, so there is one source ----------
const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
async function loadDoc(url) {
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw 0;
    return new DOMParser().parseFromString(await r.text(), "text/html");
  } catch (e) { return null; }
}
function readProjects(doc) {
  return [...doc.querySelectorAll(".project-item")].map((li) => {
    const a = li.querySelector("a");
    return {
      name: clean(a && a.textContent),
      url: a ? a.getAttribute("href") : "#",
      status: clean(li.querySelector(".status") && li.querySelector(".status").textContent),
      desc: clean(li.querySelector(".desc") && li.querySelector(".desc").textContent),
      tags: clean(li.querySelector(".tags") && li.querySelector(".tags").textContent),
    };
  });
}
const data = { intro: "", projects: [], about: [], log: [], links: [] };
function readHome(doc) {
  const intro = doc.querySelector("#about p");
  data.intro = clean(intro && intro.textContent);
  data.links = [...doc.querySelectorAll(".social a")].map((a) => ({
    name: a.getAttribute("aria-label"), url: a.getAttribute("href"),
  }));
  data.log = [...doc.querySelectorAll("#log .post-item")].map((li) => ({
    date: clean(li.querySelector("time").textContent),
    text: clean(li.querySelector("span").textContent),
  }));
  if (!data.projects.length) data.projects = readProjects(doc);
}
async function loadData() {
  readHome(document);
  const [p, a] = await Promise.all([loadDoc("projects.html"), loadDoc("about.html")]);
  if (p) { const list = readProjects(p); if (list.length) data.projects = list; }
  if (a) data.about = [...a.querySelectorAll("main > p")].map((x) => clean(x.textContent));
  if (!data.about.length) data.about = [data.intro];
}

// ---------- Screen ----------
const container = document.getElementById("term");
// ---------- Look: a dark "remote feed" monitor with a few colours (see STYLE.md) ----------
// The renderer draws one colour. With chromaColor = 1 it keeps the colour of each character,
// so PHOSPHOR is only a white tint and the real colours are in COLORS below.
const PHOSPHOR = "#f2fff8";
const SCREEN = "#020607";     // near-black glass with a blue-green tint
const BEZEL = [0.07, 0.075, 0.085]; // dark gunmetal plastic, matches css/terminal.css
// Text colours. ANSI codes in the output pick one: \x1b[3Xm (X = index below), \x1b[0m resets.
const COLORS = {
  text: "#c9d8d4",   // default output: pale grey
  0: "#3a4a4e",      // dim (unused slots, rules)
  1: "#ff5a4e",      // red: errors
  2: "#5cff8f",      // green: prompt and typed commands
  3: "#ffc947",      // amber: warnings, hints
  4: "#3cc4ff",      // cyan: frames, titles, numbers
  5: "#ff7ad9",      // pink: sunset scene
  6: "#ff9a4a",      // orange: sunset scene
  7: "#eef6f3",      // bright white
};
const DESK_FONT = 0.7;   // font size in the 3D room, relative to the renderer's default
const DESK_SHARP = 2;    // render resolution multiplier in the 3D room
// Dark frame around the text in the 3D room (renderer pixels; defaults are about 30, much too wide there).
const DESK_FRAME = { frame: 6, frameMargin: 0.08, margin: 0.15 };

// Big screens: draw the screen smaller and scale it up, so text stays readable
// (the renderer uses a fixed font size). Render resolution is raised to match, so it stays sharp.
const scale = () => Math.min(2, Math.max(1, innerWidth / 1400));
const realDpr = window.devicePixelRatio || 1;
let s = scale();
// sharp > 1 draws the screen at a higher resolution than the page (used in the 3D room, where it is small).
let sharp = 1;
try { Object.defineProperty(window, "devicePixelRatio", { configurable: true, get: () => realDpr * s * sharp }); } catch (e) {}
// Big screens: the monitor sits on a desk in a 3D room (src/room3d.js). Phones: full-screen CRT.
let desk = null, zoomed = false, pendingCmd = null;
try { zoomed = localStorage.getItem("zoom") === "1"; } catch (e) {}
let termBox = { w: 0, h: 0 };
// Fit the terminal canvas onto the 3D monitor glass (also called when the camera moves).
function placeTerm() {
  if (!desk || !root.classList.contains("desk") || !termBox.w) return;
  container.style.transform = quadTransform(termBox.w, termBox.h, desk.screenCorners());
}
if (wantDesk()) {
  try { desk = buildRoom3D({ reduced, onCmd: (c) => deskCmd(c), onView: placeTerm, place: guessPlace() }); } catch (e) { desk = null; }
}
function sizeTerm() {
  const onDesk = !!desk && !zoomed && wantDesk();
  root.classList.toggle("desk", onDesk);
  if (onDesk) {
    desk.layout();
    const q = desk.screenCorners();
    const w = q[1][0] - q[0][0], h = q[2][1] - q[0][1];
    s = Math.min(2, Math.max(1, w / 640));   // never below 1: the renderer breaks at a pixel ratio under 1
    termBox = { w: w / s, h: h / s };
    Object.assign(container.style, {
      left: "0px", top: "0px", right: "auto", bottom: "auto",
      width: termBox.w + "px", height: termBox.h + "px", transformOrigin: "0 0",
    });
    placeTerm();
    return;
  }
  // Thick plastic bezel around the glass (painted by CSS on the page behind it).
  const bar = touch ? 52 : 0;
  const b = Math.round(Math.max(10, Math.min(innerWidth, innerHeight) * (touch ? 0.03 : 0.045)));
  s = scale();
  Object.assign(container.style, {
    left: b + "px", top: b + "px", right: "auto", bottom: "auto",
    width: (innerWidth - 2 * b) / s + "px",
    height: (innerHeight - 2 * b - bar) / s + "px",
    transformOrigin: "0 0",
    transform: s !== 1 ? "scale(" + s + ")" : "",
  });
}
sizeTerm();
window.addEventListener("resize", sizeTerm); // runs before the renderer's own resize handler

// In the 3D room the screen is small: a smaller font (more columns) drawn at a higher resolution.
if (root.classList.contains("desk")) {
  globalThis.__crtFontScale = DESK_FONT;
  globalThis.__crtFrame = DESK_FRAME;
  sharp = DESK_SHARP;
}
// CRT: a remote video feed. Flatter glass, more static and sync wobble, colour fringes, scanlines.
const crt = new CRTTerminal({
  container,
  fontColor: PHOSPHOR,
  backgroundColor: SCREEN,
  chromaColor: 1,                // keep each character's own colour
  screenCurvature: 0.12,
  bloom: 0.75,
  brightness: 0.46,
  ambientLight: 0.04,
  rgbShift: 0,                   // any shift smears the small text badly
  flickering: reduced ? 0 : 0.07,
  horizontalSync: reduced ? 0 : 0.03,
  jitter: reduced ? 0 : 0.015,
  staticNoise: reduced ? 0.04 : 0.09,
  glowingLine: reduced ? 0 : 0.18,
  burnIn: 0.04,
  rasterizationMode: 1,          // scanlines
  rasterizationIntensity: 0.6,
  ...(globalThis.__crtTune || {}),   // for tuning from the browser console before load
});
// Paint the renderer's thin frame in the same khaki as the CSS bezel.
try { const f = desk ? [0.02, 0.025, 0.03] : BEZEL; crt.terminalFrame.uniforms.frameColor.value.set(f[0], f[1], f[2], 1); } catch (e) {}

const term = new Terminal({ cols: 80, rows: 24, scrollback: 1000, convertEol: true });
const hidden = document.createElement("div");
hidden.className = "xterm-hidden";
document.body.appendChild(hidden);
term.open(hidden);
crt.attachXTerm(term);
colourText(crt);

// Per-character colour. The library draws all text in white; this draws each cell in its ANSI colour.
function colourText(crt) {
  const tt = crt.getTerminalText(), con = crt.connector;
  if (!tt || !con) return;
  let colors = [];
  const cell = term.buffer.active.getNullCell();
  const pick = (c) => {
    if (c.isFgPalette()) { const n = c.getFgColor() % 8; return COLORS[n] || COLORS.text; }
    if (c.isFgRGB()) return "#" + c.getFgColor().toString(16).padStart(6, "0");
    return COLORS.text;
  };
  con.syncBuffer = function () {
    const b = this.xterm.buffer.active, rows = this.xterm.rows, out = [];
    colors = [];
    tt.updateSelectionViewport(b.viewportY);
    for (let r = 0; r < rows; r++) {
      const line = b.getLine(b.viewportY + r), row = [];
      if (line) for (let x = 0; x < line.length; x++) row.push(line.getCell(x, cell) ? pick(cell) : COLORS.text);
      colors.push(row);
      out.push(line ? line.translateToString(true) : "");
    }
    tt.setText(out.join("\n"));
  };
  tt.render = function () {
    const A = this.ctx, B = this.canvas, g = 12, fam = this.fontLoaded ? '"Terminus", monospace' : "monospace";
    const bg = "rgb(" + [this.backgroundColor.r, this.backgroundColor.g, this.backgroundColor.b].map((v) => Math.floor(v * 255)).join(",") + ")";
    const cw = this.charWidth * this.screenScaling, ch = this.charHeight * this.screenScaling, m = this.totalMargin;
    A.fillStyle = bg; A.fillRect(0, 0, B.width, B.height);
    A.font = g + "px " + fam; A.textBaseline = "top"; A.imageSmoothingEnabled = false;
    const lines = this.text.split("\n");
    const glyph = (e, x, y) => { A.save(); A.translate(x, y); A.scale(this.screenScaling, this.screenScaling); A.fillText(e, 0, 0); A.restore(); };
    for (let r = 0; r < this.rows; r++) {
      const L = lines[r] || "", y = m + r * ch, cr = colors[r] || [];
      for (let c = 0; c < this.cols; c++) {
        const x = m + c * cw, e = L[c] || "";
        if (this.isCellSelected(c, r)) { A.fillStyle = "#ffffff"; A.fillRect(x, y, cw, ch); if (e) { A.fillStyle = bg; glyph(e, x, y); } }
        else if (e && e !== " ") { A.fillStyle = cr[c] || COLORS.text; glyph(e, x, y); }
      }
    }
    if (this.cursorVisible && this.cursorBlinkState && this.cursorRow < this.rows) {
      const x = m + this.cursorCol * cw, y = m + this.cursorRow * ch;
      A.fillStyle = COLORS[2]; A.fillRect(x, y, cw, ch);
      const e = (lines[this.cursorRow] || "")[this.cursorCol];
      if (e) { A.fillStyle = bg; glyph(e, x, y); }
    }
    this.texture.needsUpdate = true;
  };
  con.syncBuffer(); tt.render();
}

// Tap or click the screen to type (opens the keyboard on phones).
container.addEventListener("click", () => crt.focus());
if (desk) document.getElementById("desk").addEventListener("click", () => crt.focus());
container.addEventListener("touchend", () => crt.focus());

// ---------- Output helpers ----------
const W = () => Math.max(20, term.cols - 1);
function wrap(text, indent = "") {
  const out = []; let line = indent;
  for (const word of text.split(" ")) {
    if ((line + word).length > W() && line.trim()) { out.push(line.replace(/\s+$/, "")); line = indent; }
    line += word + " ";
  }
  out.push(line.replace(/\s+$/, ""));
  return out.join("\n");
}
const say = (s = "") => term.write(s + "\n");
const pad = (s, n) => (s + " ".repeat(n)).slice(0, Math.max(n, s.length));
// Colour helpers (see COLORS): dim, red, green, amber, cyan, white.
const C = (n, t) => "\x1b[3" + n + "m" + t + "\x1b[0m";
const dim = (t) => C(0, t), red = (t) => C(1, t), grn = (t) => C(2, t), amb = (t) => C(3, t), cyn = (t) => C(4, t), wht = (t) => C(7, t);
const PROMPT = grn("guest@srmrox") + dim(":") + cyn("~") + dim("$ ") + "\x1b[32m";  // typed text is green
// Section title bar:  -- TITLE ------------
const title = (t) => say(cyn("\u2500\u2500 ") + wht(t.toUpperCase()) + cyn(" " + "\u2500".repeat(Math.max(2, W() - t.length - 4))));
const num = (i) => cyn("[" + String(i).padStart(2, "0") + "]");

// ---------- Commands ----------
const FILES = { "about.txt": "about", "projects.txt": "projects", "contact.txt": "contact", "log.txt": "log" };
const commands = {
  help: () => {
    title("commands");
    [["about", "who I am"], ["projects", "list my projects"], ["open <n>", "open project number n"],
     ["contact", "where to find me"], ["log", "recent updates"], ["ls / cat <file>", "browse files"],
     ["scene", "watch the sunset"], ["clear", "clear the screen"], ["gui", "switch to the plain website"]]
      .concat(desk ? [["zoom", "lean in to the screen (and back)"], ["credits", "who made the 3D models"]] : [])
      .forEach(([c, d]) => say(18 + d.length <= W() ? "  " + grn(pad(c, 16)) + d : "  " + grn(c) + "\n" + wrap(d, "    ")));
    if (touch) { say(); say(amb(wrap("Tip: tap the buttons below, or tap the screen to type."))); }
    if (root.classList.contains("desk")) { say(); say(amb(wrap("Tip: click things in the room: the cards on the wall, the disks and the notebook on the desk."))); }
  },
  about: () => { title("about"); data.about.forEach((p) => say(wrap(p)) || say()); },
  credits: () => {
    title("credits");
    say(wrap("Computer, keyboard, mouse, tower and speaker: \"CRT Monitor Retro\" by Ethica, CC-BY-4.0, https://sketchfab.com/3d-models/crt-monitor-retro-f0842cb117a343e6b0261cb2bf0d3399 (split into parts, logos removed)."));
    say(); say(wrap("Lamp, plants, clocks, books, frame, cassette player, camera, notebook and pot: Poly Haven, CC0, https://polyhaven.com"));
    say(); say(wrap("Views out of the window: made with Z-Image in ComfyUI. Code: GPL-3.0, cool-retro-term-renderer, three.js, xterm.js."));
  },
  whoami: () => say("guest. Shahrukh is the one who built this. Try 'about'."),
  projects: () => {
    title("projects");
    data.projects.forEach((p, i) => {
      say(num(i + 1) + " " + wht(p.name) + (p.status ? "  " + (p.status === "active" ? grn(p.status) : amb(p.status)) : ""));
      if (p.desc) say(wrap(p.desc, "     "));
    });
    say(); say(amb(wrap("Type 'open <number>' to visit one.")));
  },
  open: (arg) => {
    const n = parseInt(arg, 10);
    const p = n ? data.projects[n - 1] : data.projects.find((x) => x.name.toLowerCase() === (arg || "").toLowerCase());
    if (!p || !p.url || p.url === "#") return say(red("No such project.") + " Type 'projects' to see the list.");
    say("Opening " + cyn(p.url) + " ...");
    window.open(p.url, "_blank", "noopener");
  },
  contact: () => {
    title("contact");
    data.links.forEach((l) => say("  " + wht(pad(l.name, 10)) + cyn(l.url.replace(/^mailto:/, ""))));
    say("  " + wht(pad("Writing", 10)) + cyn("https://shahrukhmalik.com/"));
  },
  log: () => { title("log"); data.log.forEach((l) => say(cyn(l.date) + "  " + wrap(l.text, " ".repeat(l.date.length + 2)).trimStart())); },
  ls: () => say(Object.keys(FILES).map(cyn).join("   ")),
  cat: (arg) => (FILES[arg] ? commands[FILES[arg]]() : say(red(`cat: ${arg || ""}: No such file`))),
  clear: () => term.clear(),
  scene: async () => { await playScene(touch ? "tap to return" : "press any key"); },
  disk: (arg) => {
    const p = data.projects[parseInt(arg, 10) - 1];
    if (!p) return say(red("No disk in that slot."));
    title("disk " + arg);
    say("Reading disk ... " + wht(p.name) + " " + grn("OK"));
    if (p.status) say("  status  " + amb(p.status));
    if (p.desc) say(wrap(p.desc, "  "));
    if (p.tags) say(wrap(p.tags, "  "));
    say(); say(wrap("Type 'open " + arg + "' to visit it."));
  },
  zoom: () => {
    if (!desk) return say("Already as close as it gets.");
    // The renderer does not follow a live change of scale, so reload into the other view.
    try { localStorage.setItem("zoom", zoomed ? "0" : "1"); sessionStorage.setItem("skipScene", "1"); } catch (e) {}
    say(zoomed ? "Leaning back ..." : "Leaning in ...");
    setTimeout(() => location.reload(), reduced ? 0 : 400);
    return new Promise(() => {});
  },
  date: async () => {
    const pl = await guessPlace();
    let t = new Date().toString();
    try { t = new Date().toLocaleString("en-GB", { timeZone: pl.tz || undefined, dateStyle: "full", timeStyle: "short" }); } catch (e) {}
    say(t + (pl.city ? "  (" + pl.city + (pl.cc ? ", " + pl.cc : "") + ", roughly)" : ""));
  },
  echo: (arg) => say(arg || ""),
  sudo: () => say(red("Access denied.") + " Nice try."),
  gui: () => {
    try { localStorage.setItem("term", "off"); } catch (e) {}
    location.reload();
  },
};
commands.exit = commands.gui;
commands.contacts = commands.contact;

function run(line) {
  const [cmd, ...rest] = line.trim().split(/\s+/);
  if (!cmd) return;
  const fn = commands[cmd.toLowerCase()];
  if (fn) return fn(rest.join(" "));
  else say(red(`${cmd}: unrecognised command.`) + " Type 'help'.");
}

// ---------- Line editor ----------
let buf = "", hist = [], hi = 0, busy = true;
function prompt() { term.write("\n" + PROMPT); buf = ""; busy = false; runPending(); }
function runPending() { if (pendingCmd) { const c = pendingCmd; pendingCmd = null; setTimeout(() => typeCmd(c), 50); } }
// A click on a desk prop: type its command (after the boot or current command, if busy).
function deskCmd(c) {
  crt.focus();
  if (!c) return;
  if (stopScene() || busy) { pendingCmd = c; return; }
  typeCmd(c);
}
function replaceLine(s) { term.write("\b \b".repeat(buf.length)); buf = s; term.write(s); }
function submit(line) {
  busy = true; term.write("\x1b[0m\n");
  if (line.trim()) { hist.push(line); hi = hist.length; }
  Promise.resolve(run(line)).then(prompt, prompt);
}
term.onData((d) => {
  if (stopScene()) return;
  if (busy) return;
  if (d === "\r") return submit(buf);
  if (d === "\x7f" || d === "\b") { if (buf) { buf = buf.slice(0, -1); term.write("\b \b"); } return; }
  if (d === "\x03") { term.write("^C\x1b[0m"); return prompt(); }
  if (d === "\x0c") { term.clear(); return; }
  if (d === "\x1b[A") { if (hi > 0) replaceLine(hist[--hi]); return; }
  if (d === "\x1b[B") { hi = Math.min(hist.length, hi + 1); replaceLine(hist[hi] || ""); return; }
  if (d === "\t") {
    const words = Object.keys(commands).concat(Object.keys(FILES));
    const last = buf.split(" ").pop();
    const m = words.filter((w) => last && w.startsWith(last));
    if (m.length === 1) { const add = m[0].slice(last.length) + " "; buf += add; term.write(add); }
    return;
  }
  if (d.startsWith("\x1b")) return;
  const clean = d.replace(/[\x00-\x1f]/g, "");
  buf += clean; term.write(clean);
});

// Type a command as if the visitor typed it (used by boot and the touch buttons).
async function typeCmd(cmd) {
  if (busy) return;
  busy = true;
  replaceLine("");
  for (const ch of cmd) { buf += ch; term.write(ch); if (!reduced) await sleep(45); }
  submit(buf);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Touch buttons
const bar = document.getElementById("term-bar");
if (bar) bar.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-cmd]");
  if (b) typeCmd(b.dataset.cmd);
});

// ---------- ASCII scene (full screen, until a key or tap) ----------
let sceneOn = false, sceneDone = null;
// Hide the cursor block while the scene plays (the renderer draws it otherwise).
try {
  const tt = crt.getTerminalText(), setVis = tt.setCursorVisible.bind(tt);
  tt.setCursorVisible = (v) => setVis(sceneOn ? false : v);
} catch (e) {}
function playScene(caption) {
  return new Promise((resolve) => {
    sceneOn = true; sceneDone = resolve;
    term.write("\x1b[?1049h\x1b[?25l");              // alternate screen, hide cursor
    const t0 = performance.now();
    const frame = () => {
      if (!sceneOn) return;
      const t = reduced ? 3 : (performance.now() - t0) / 1000;
      const lines = renderScene(term.cols, term.rows, t, caption);
      // Dusk colours: pink sky, orange near the sun line, cyan water.
      const hz = Math.round(term.rows * 0.62);
      term.write("\x1b[H" + lines.map((l, y) => "\x1b[3" + (y < hz * 0.45 ? 5 : y < hz ? 6 : 4) + "m" + l).join("\r\n") + "\x1b[0m");
      if (!reduced) setTimeout(() => requestAnimationFrame(frame), 66);   // about 15 fps
    };
    frame();
  });
}
function stopScene() {
  if (!sceneOn) return false;
  sceneOn = false;
  term.write("\x1b[?25h\x1b[?1049l");               // back to the normal screen
  try { crt.getTerminalText().setCursorVisible(true); } catch (e) {}
  const done = sceneDone; sceneDone = null; if (done) done();
  return true;
}
container.addEventListener("click", stopScene);
// "Press any key" works before the visitor has clicked anything (the hidden input has no focus yet).
document.addEventListener("keydown", (e) => {
  if (sceneOn && !(e.target.closest && e.target.closest(".xterm-hidden"))) { stopScene(); crt.focus(); }
});
if (bar) bar.addEventListener("click", stopScene, true);

// ---------- Boot ----------
const BANNER = [
  "  ___ _ __ _ __ ___  _ __ _____  __",
  " / __| '__| '_ ` _ \\| '__/ _ \\ \\/ /",
  " \\__ \\ |  | | | | | | | | (_) >  < ",
  " |___/_|  |_| |_| |_|_|  \\___/_/\\_\\",
];
(async () => {
  const dataReady = loadData();
  root.classList.add("term-ready");
  if (!touch) crt.focus();
  let skip = false;
  try { skip = sessionStorage.getItem("skipScene") === "1"; sessionStorage.removeItem("skipScene"); } catch (e) {}
  if (!skip) await playScene(term.cols < 30 ? "tap to start" : touch ? "srmrox - tap to start" : "srmrox - press any key");
  await dataReady;
  const boot = [wht("SRMROX REMOTE LINK v2.0"), "Signal ......... " + grn("LOCKED"), "Memory test .... " + grn("OK"),
    "Projects ....... " + cyn(String(data.projects.length).padStart(2, "0")) + " found", ""];
  for (const l of boot) { say(l); if (!reduced) await sleep(180); }
  if (term.cols >= 38) BANNER.forEach((l, i) => say(C(i < 2 ? 6 : 5, l))); else say(C(6, "srmrox"));
  say();
  say(wrap(data.intro || "Welcome."));
  say(amb(wrap("Type 'help' to see what you can do.")));
  if (desk) desk.setProjects(data.projects);
  busy = false; buf = "";
  term.write("\n" + PROMPT);
  runPending();
  if (!touch) crt.focus();
  root.classList.add("term-ready");
})();

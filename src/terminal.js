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
// ---------- Look: phosphor-green CRT in a khaki plastic monitor ----------
const PHOSPHOR = "#c3ef7c";   // lime-green P1 phosphor
const SCREEN = "#0a0f05";     // dark olive glass
const BEZEL = [0.20, 0.22, 0.12]; // khaki plastic, matches css/terminal.css
const DESK_FONT = 0.7;   // font size in the 3D room, relative to the renderer's default
const DESK_SHARP = 2;    // render resolution multiplier in the 3D room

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
  sharp = DESK_SHARP;
}
const crt = new CRTTerminal({
  container,
  fontColor: PHOSPHOR,
  backgroundColor: SCREEN,
  screenCurvature: 0.3,
  bloom: 0.6,
  brightness: 0.58,
  ambientLight: 0.06,
  rgbShift: 0,
  flickering: reduced ? 0 : 0.04,
  horizontalSync: reduced ? 0 : 0.015,
  jitter: reduced ? 0 : 0.02,
  staticNoise: reduced ? 0.03 : 0.07,
  glowingLine: reduced ? 0 : 0.12,
  burnIn: 0.08,
  rasterizationMode: 2,          // dot-matrix pixels, like the reference
  rasterizationIntensity: 0.55,
});
// Paint the renderer's thin frame in the same khaki as the CSS bezel.
try { const f = desk ? [0.03, 0.035, 0.02] : BEZEL; crt.terminalFrame.uniforms.frameColor.value.set(f[0], f[1], f[2], 1); } catch (e) {}

const term = new Terminal({ cols: 80, rows: 24, scrollback: 1000, convertEol: true });
const hidden = document.createElement("div");
hidden.className = "xterm-hidden";
document.body.appendChild(hidden);
term.open(hidden);
crt.attachXTerm(term);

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
const PROMPT = "guest@srmrox:~$ ";

// ---------- Commands ----------
const FILES = { "about.txt": "about", "projects.txt": "projects", "contact.txt": "contact", "log.txt": "log" };
const commands = {
  help: () => {
    say("Commands:");
    [["about", "who I am"], ["projects", "list my projects"], ["open <n>", "open project number n"],
     ["contact", "where to find me"], ["log", "recent updates"], ["ls / cat <file>", "browse files"],
     ["scene", "watch the sunset"], ["clear", "clear the screen"], ["gui", "switch to the plain website"]]
      .forEach(([c, d]) => say(term.cols >= 40 ? "  " + pad(c, 16) + d : "  " + c + "\n" + wrap(d, "    ")));
    if (desk) say("  " + pad("zoom", 16) + "lean in to the screen (and back)");
    if (desk) say("  " + pad("credits", 16) + "who made the 3D models");
    if (touch) { say(); say(wrap("Tip: tap the buttons below, or tap the screen to type.")); }
    if (root.classList.contains("desk")) { say(); say(wrap("Tip: click things in the room: the cards on the wall, the disks and the notebook on the desk.")); }
  },
  about: () => { data.about.forEach((p) => say(wrap(p)) || say()); },
  credits: () => {
    say(wrap("Computer, keyboard, mouse, tower and speaker: \"CRT Monitor Retro\" by Ethica, CC-BY-4.0, https://sketchfab.com/3d-models/crt-monitor-retro-f0842cb117a343e6b0261cb2bf0d3399 (split into parts, logos removed)."));
    say(); say(wrap("Lamp, plants, clocks, books, frame, cassette player, camera, notebook and pot: Poly Haven, CC0, https://polyhaven.com"));
    say(); say(wrap("Views out of the window: made with Z-Image in ComfyUI. Code: GPL-3.0, cool-retro-term-renderer, three.js, xterm.js."));
  },
  whoami: () => say("guest. Shahrukh is the one who built this. Try 'about'."),
  projects: () => {
    data.projects.forEach((p, i) => {
      say(`[${i + 1}] ${p.name}${p.status ? "  (" + p.status + ")" : ""}`);
      if (p.desc) say(wrap(p.desc, "    "));
    });
    say(); say(wrap("Type 'open <number>' to visit one."));
  },
  open: (arg) => {
    const n = parseInt(arg, 10);
    const p = n ? data.projects[n - 1] : data.projects.find((x) => x.name.toLowerCase() === (arg || "").toLowerCase());
    if (!p || !p.url || p.url === "#") return say("No such project. Type 'projects' to see the list.");
    say("Opening " + p.url + " ...");
    window.open(p.url, "_blank", "noopener");
  },
  contact: () => {
    data.links.forEach((l) => say("  " + pad(l.name, 10) + l.url.replace(/^mailto:/, "")));
    say("  " + pad("Writing", 10) + "https://shahrukhmalik.com/");
  },
  log: () => data.log.forEach((l) => say(wrap(l.date + "  " + l.text))),
  ls: () => say(Object.keys(FILES).join("   ")),
  cat: (arg) => (FILES[arg] ? commands[FILES[arg]]() : say(`cat: ${arg || ""}: No such file`)),
  clear: () => term.clear(),
  scene: async () => { await playScene(touch ? "tap to return" : "press any key"); },
  disk: (arg) => {
    const p = data.projects[parseInt(arg, 10) - 1];
    if (!p) return say("No disk in that slot.");
    say("Reading disk ... " + p.name);
    if (p.status) say("  status  " + p.status);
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
  sudo: () => say("Nice try."),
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
  else say(`${cmd}: command not found. Type 'help'.`);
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
  busy = true; term.write("\n");
  if (line.trim()) { hist.push(line); hi = hist.length; }
  Promise.resolve(run(line)).then(prompt, prompt);
}
term.onData((d) => {
  if (stopScene()) return;
  if (busy) return;
  if (d === "\r") return submit(buf);
  if (d === "\x7f" || d === "\b") { if (buf) { buf = buf.slice(0, -1); term.write("\b \b"); } return; }
  if (d === "\x03") { term.write("^C"); return prompt(); }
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
      term.write("\x1b[H" + lines.join("\r\n"));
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
  const boot = ["SRMROX BIOS v1.0", "Memory test ... OK", "Loading projects ... " + data.projects.length + " found", ""];
  for (const l of boot) { say(wrap(l)); if (!reduced) await sleep(180); }
  if (term.cols >= 38) BANNER.forEach((l) => say(l)); else say("srmrox");
  say();
  say(wrap(data.intro || "Welcome."));
  say(wrap("Type 'help' to see what you can do."));
  if (desk) desk.setProjects(data.projects);
  busy = false; buf = "";
  term.write("\n" + PROMPT);
  runPending();
  if (!touch) crt.focus();
  root.classList.add("term-ready");
})();

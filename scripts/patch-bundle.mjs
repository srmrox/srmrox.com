// The CRT renderer has a fixed font scale and frame size. Let the site choose it (window.__crtFontScale)
// by turning that setting into a getter in the built bundle.
import { readFileSync, writeFileSync } from "node:fs";
const f = "js/terminal.bundle.js";
const src = readFileSync(f, "utf8");
const from = "fontScaling:1,lineSpacing";
if (!src.includes(from)) { console.error("patch-bundle: font setting not found, renderer changed?"); process.exit(1); }
// Same for the dark frame around the text (globalThis.__crtFrame = { margin, frameMargin, frame }):
// the defaults are fixed pixel sizes, far too wide on the small monitor in the 3D room.
const swaps = [
  [from, "get fontScaling(){return globalThis.__crtFontScale||1},lineSpacing"],
  ["_margin:.5,_frameMargin:.5", "get _margin(){return globalThis.__crtFrame?.margin??.5},get _frameMargin(){return globalThis.__crtFrame?.frameMargin??.5}"],
  ["frameMargin:30,", "get frameMargin(){return globalThis.__crtFrame?.frame??30},"],
];
let out = src;
for (const [a, b] of swaps) {
  if (!out.includes(a)) { console.error("patch-bundle: not found, renderer changed? " + a); process.exit(1); }
  out = out.replace(a, b);
}
writeFileSync(f, out);

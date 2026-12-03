// The CRT renderer has a fixed font scale. Let the site choose it (window.__crtFontScale)
// by turning that setting into a getter in the built bundle.
import { readFileSync, writeFileSync } from "node:fs";
const f = "js/terminal.bundle.js";
const src = readFileSync(f, "utf8");
const from = "fontScaling:1,lineSpacing";
if (!src.includes(from)) { console.error("patch-bundle: font setting not found, renderer changed?"); process.exit(1); }
writeFileSync(f, src.replace(from, "get fontScaling(){return globalThis.__crtFontScale||1},lineSpacing"));

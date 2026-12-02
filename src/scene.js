// Animated ASCII scene: a sunset over hills and water, drawn as characters.
// Method: each cell gets a brightness (0..1), which picks a character from a ramp.
const RAMP = " .,:;-=+*%#@";

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Brightness of the sky/land at (u, v): u 0..1 left to right, v 0..1 top to bottom. t in seconds.
function sky(u, v, t, aspect, horizon, sun) {
  // Sky: brighter near the horizon.
  let b = 0.5 * Math.pow(v / horizon, 4.0);
  // Sun disc with a soft glow (aspect keeps it round).
  const dx = (u - sun.x) * aspect, dy = v - sun.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  b += 1.0 - smooth(sun.r * 0.85, sun.r, d);            // disc
  b += 0.35 * Math.exp(-d * 9);                          // glow
  // Sun bands, like retro sunsets: dark stripes in the lower half of the disc.
  if (d < sun.r && dy > 0 && Math.sin((dy * 70) - t * 2) > 0.6) b -= 0.8;
  // Thin dark cloud streaks drifting across the sky.
  const c = Math.sin(u * 5 + t * 0.12 + Math.sin(v * 30)) * Math.sin(v * 48 + 1.0);
  if (v < horizon * 0.85 && c > 0.8) b *= 0.35;
  // Stars in the dark top.
  if (v < horizon * 0.35) {
    const h = Math.sin(Math.floor(u * 400) * 12.9898 + Math.floor(v * 120) * 78.233) * 43758.5453;
    const r = h - Math.floor(h);
    if (r > 0.985) b += 0.5 * (0.6 + 0.4 * Math.sin(t * 3 + r * 50));
  }
  return b;
}

function hills(u, t) {
  // Two layers of rolling hills (heights as a fraction of the screen).
  const far = 0.11 + 0.05 * Math.sin(u * 7.0 + 1.3) + 0.02 * Math.sin(u * 17.0);
  const near = 0.05 + 0.06 * Math.sin(u * 4.0 + 4.0) + 0.015 * Math.sin(u * 23.0 + 2.0);
  return { far, near };
}

export function renderScene(cols, rows, t, caption) {
  const aspect = (cols * 0.5) / rows;             // character cells are about twice as tall as wide
  const horizon = 0.62;
  const sun = { x: 0.68, y: horizon - 0.25 + 0.015 * Math.sin(t * 0.2), r: 0.15 };
  const lines = [];
  for (let y = 0; y < rows; y++) {
    const v = (y + 0.5) / rows;
    let line = "";
    for (let x = 0; x < cols; x++) {
      const u = (x + 0.5) / cols;
      let b;
      const h = hills(u, t);
      if (v < horizon) {
        b = sky(u, v, t, aspect, horizon, sun);
        if (v > horizon - h.far) b = 0.1;                                       // far hills: dim
        if (v > horizon - h.near) b = 0.0;                                  // near hills: dark
        // A small tree on the near hill, swaying.
        const tx = 0.22 + 0.004 * Math.sin(t * 1.3), top = horizon - h.near - 0.16;
        const ground = horizon - (0.05 + 0.06 * Math.sin(tx * 4.0 + 4.0) + 0.015 * Math.sin(tx * 23.0 + 2.0));
        if (Math.abs((u - tx) * aspect) < 0.006 && v > top + 0.05 && v < ground) b = 0.0;       // trunk
        const sway = 0.012 * Math.sin(t * 1.3 + v * 6);
        const cx = (u - tx - sway) * aspect, cy = (v - top - 0.04) * 1.2;
        if (cx * cx + cy * cy < 0.0035) b = 0.0;                                                   // leaves
      } else {
        // Water: mirror the sky, broken up by moving waves.
        const mv = horizon - (v - horizon) * 1.1;
        const wave = Math.sin(u * 70 + t * 2.2 + v * 40) * Math.sin(u * 23 - t * 1.4 + v * 90);
        const wob = 0.012 * wave;
        b = 0.55 * sky(u + wob, Math.max(0.0, mv), t, aspect, horizon, sun);
        b += 0.12 * wave;
        // Sun path on the water.
        const path = Math.exp(-Math.pow((u - sun.x) * aspect * 6, 2));
        if (wave > 0.2) b += 0.6 * path;
        b *= 0.6 + 0.4 * (1 - (v - horizon) / (1 - horizon));
      }
      line += RAMP[Math.round(clamp(b) * (RAMP.length - 1))];
    }
    lines.push(line);
  }
  if (caption) {
    const r = rows - 2, txt = " " + caption + " ";
    const start = Math.max(0, Math.floor((cols - txt.length) / 2));
    lines[r] = (lines[r].slice(0, start) + txt + lines[r].slice(start + txt.length)).slice(0, cols);
  }
  return lines;
}

# srmrox.com style

An original style. Two games were used as mood references only:
Last Call BBS (overall desktop look) and Duskers (CRT look). No assets, fonts or layouts were copied.

## Plain site: "after-hours desktop" (css/style.css)

- Desktop: dusk gradient `#231f2b` to `#4a3946`, with a striped sun line along the bottom
  (amber `#f2b24a`, orange `#ec8a45`, coral `#e0603e`, rose `#b8475a`). It matches the ASCII sunset in the terminal.
- Window: cream plastic frame `#ddd2bf` with a 2 px bevel, a dark title tab (`#1d1b2e`) and two small buttons.
  The page footer is the window's status strip.
- Panels: each `main > section` is an inset panel. Its first `.h1` is the tab label on the top edge.
- Type: body in JetBrains Mono. Labels, nav buttons, tags and titles in Silkscreen (pixel font, Google Fonts).
- Accents: teal `#2fb5a3` (links, active), amber `#f2b24a` (hover, sub-headings), coral `#e0603e` (close button).
- Desktop icons (1120 px and wider): 16x16 pixel SVGs in images/icons/, drawn by hand for this site.

## CRT: "remote video feed" (css/crt.css and src/terminal.js)

- Plain site overlay: fine scanlines, crawling grain (SVG noise), a slow rolling bright band,
  red/cyan text fringe, dark corners, a rare flicker. All switch off with reduced motion.
- Terminal: near-black glass `#020607`, flatter screen, more static and sync wobble, scanline raster.
  `rgbShift` stays 0: any shift smears the small text.
- Terminal colours (ANSI `\x1b[3Xm`, table `COLORS` in src/terminal.js):
  text pale grey, 2 green (prompt, typed text, OK), 4 cyan (titles, numbers, links),
  3 amber (hints), 1 red (errors), 5 pink and 6 orange (sunset and banner), 0 dim.
- The renderer draws one colour. src/terminal.js replaces its text drawing so each character keeps
  its own colour (`chromaColor: 1`).

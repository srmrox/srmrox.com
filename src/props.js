// Things that can appear in the 3D room. Each visit picks and places them at random inside their zones.
//
// Add an object:
//   1. Put a .glb file in models/ (CC0 models from polyhaven.com, kenney.nl, quaternius.com work well;
//      shrink it with: npx @gltf-transform/cli optimize in.gltf out.glb --compress meshopt --texture-compress webp --texture-size 512)
//   2. Add one line below.
//
// Fields:
//   file    model file in models/
//   zones   where it may go (see ZONES)
//   h / w   size in metres: target height (h) or width (w); the model is scaled to fit
//   chance  0..1, how often it shows up (1 = always)
//   yaw     random turn in radians around its base direction (default 0.6)
//   face    base direction in radians (0 = model's own front faces the viewer)
//   cmd     terminal command to run on click (optional)
//   title   hover text (optional)
//   r       footprint radius in metres, to keep things apart (default: from model size)
//   cable   true = a cable runs from its back to the wall
//   hands   clock only: { hour|minute|second: [node name, angle it points at in the model, degrees from 12] }
//           (optimize clocks with --join false so the hands stay separate)
// The computer: fixed spots, one model per part. Swap a part by changing its file
// (and, for the monitor, where its screen is in the model).
//   face    base direction in radians (turns the model's front to the viewer)
//   w       size in metres of the longest side across the desk
//   at      [x, z] spot on the desk, metres from the centre (z grows toward the viewer)
//   monitor.screen  centre [x, y, z], width and height of the glass in model units;
//                   the model is scaled and placed so this lines up with the terminal.
//   monitor.badge / monitor.power  optional spots (model units) for a name plate and the power button.
export const RIG = {
  monitor: {
    file: "pc_monitor.glb", face: -Math.PI / 2,
    screen: { center: [0.98, 13.77, 3.765], w: 5.87, h: 4.14 }, base: 9.38,   // base = model y of the stand's bottom
    badge: { center: [1.39, 10.77, 6.94], w: 1.7, h: 0.42 },
    power: { center: [1.39, 10.97, 5.725], r: 0.35 },
  },
  // kind "us104": a full US keyboard built in code (src/keyboard.js), so keys show legends and move when typed.
  // For a model instead: { file: "pc_keyboard.glb", face: -Math.PI / 2, w: 0.46, at: [0, -0.07] }
  keyboard: { kind: "us104", w: 0.46, at: [0, -0.07] },
  mouse: { file: "pc_mouse.glb", face: -Math.PI / 2, w: 0.09, at: [0.33, -0.06], yaw: 0.25 },
};

export const PROPS = [
  { id: "lamp", file: "desk_lamp_arm_01.glb", zones: ["deskLeft", "deskRight"], h: 0.46, chance: 1, cmd: "lamp", title: "Lamp on/off", face: -Math.PI / 2, yaw: 0.3, cable: true },
  { id: "succulent", file: "potted_plant_04.glb", zones: ["deskLeft", "deskRight", "sill"], h: 0.2, chance: 0.9 },
  { id: "alarm", file: "alarm_clock_01.glb", zones: ["deskLeft", "deskRight"], h: 0.11, chance: 0.6, cmd: "date", title: "What time is it?" },
  { id: "books", file: "book_encyclopedia_set_01.glb", zones: ["deskLeft", "deskRight"], w: 0.26, chance: 0.6, cmd: "log", title: "Log book" },
  { id: "cassette", file: "portable_cassette_player.glb", zones: ["deskLeft", "deskRight"], w: 0.16, chance: 0.5 },
  { id: "photo", file: "standing_picture_frame_01.glb", zones: ["deskLeft", "deskRight"], h: 0.17, chance: 0.6, cmd: "about", title: "About me", face: -Math.PI / 2, yaw: 0.4 },
  { id: "camcorder", file: "vintage_video_camera.glb", zones: ["deskLeft", "deskRight"], h: 0.13, chance: 0.4 },
  { id: "notebook", file: "binder_notebook.glb", zones: ["deskLeft", "deskRight"], w: 0.26, chance: 0.5, cmd: "projects", title: "Project notebook" },
  { id: "penpot", file: "ceramic_pot.glb", zones: ["deskLeft", "deskRight", "sill"], h: 0.09, chance: 0.5 },
  { id: "plant", file: "potted_plant_02.glb", zones: ["deskLeft", "deskRight"], h: 0.34, chance: 0.5 },
  { id: "tower", file: "pc_tower.glb", zones: ["deskLeft", "deskRight"], h: 0.3, chance: 0.6, face: -Math.PI / 2, yaw: 0.25, cmd: "scene", title: "Screensaver", cable: true },
  { id: "speaker", file: "pc_speaker.glb", zones: ["deskLeft", "deskRight"], h: 0.15, chance: 0.7, face: -Math.PI / 2, yaw: 0.3, cable: true },
  { id: "clock", file: "wall_clock.glb", zones: ["wallMid"], w: 0.19, chance: 0.9, wall: true, kind: "clock",
    hands: { hour: ["wall_clock_hours_hand", 306.8], minute: ["wall_clock_minute_hand", 57], second: ["wall_clock_second_hand", 170.5] } },
];

// Zones. Desk and floor zones are rectangles on the ground (x and z, metres);
// wall zones are rectangles on the back wall (x and y). The monitor, keyboard and cork board are kept clear.
export const ZONES = {
  deskLeft:  { y: "desk", x: [-0.74, -0.36], z: [-0.6, -0.16] },
  deskRight: { y: "desk", x: [0.36, 0.74], z: [-0.6, -0.16] },
  sill:      { y: "sill", x: [-0.9, -0.66], z: [-0.7, -0.66] },
  wallRight: { x: [0.62, 0.82], y: [1.55, 1.58] },
  wallTop:   { x: [-0.3, 0.3], y: [1.48, 1.56] },
  wallMid:   { x: [1.04, 1.06], y: [1.22, 1.28] },   // right of the cork board, in view on wide windows
};

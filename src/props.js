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
export const PROPS = [
  { id: "lamp", file: "desk_lamp_arm_01.glb", zones: ["deskLeft", "deskRight"], h: 0.46, chance: 1, cmd: "lamp", title: "Lamp on/off", face: -Math.PI / 2, yaw: 0.3 },
  { id: "succulent", file: "potted_plant_04.glb", zones: ["deskLeft", "deskRight", "sill"], h: 0.2, chance: 0.9 },
  { id: "alarm", file: "alarm_clock_01.glb", zones: ["deskLeft", "deskRight"], h: 0.11, chance: 0.6, cmd: "date", title: "What time is it?" },
  { id: "books", file: "book_encyclopedia_set_01.glb", zones: ["deskLeft", "deskRight"], w: 0.26, chance: 0.6, cmd: "log", title: "Log book" },
  { id: "cassette", file: "portable_cassette_player.glb", zones: ["deskLeft", "deskRight"], w: 0.16, chance: 0.5 },
  { id: "photo", file: "standing_picture_frame_01.glb", zones: ["deskLeft", "deskRight"], h: 0.17, chance: 0.6, cmd: "about", title: "About me", face: -Math.PI / 2, yaw: 0.4 },
  { id: "camcorder", file: "vintage_video_camera.glb", zones: ["deskLeft", "deskRight"], h: 0.13, chance: 0.4 },
  { id: "notebook", file: "binder_notebook.glb", zones: ["deskLeft", "deskRight"], w: 0.26, chance: 0.5, cmd: "projects", title: "Project notebook" },
  { id: "penpot", file: "ceramic_pot.glb", zones: ["deskLeft", "deskRight", "sill"], h: 0.09, chance: 0.5 },
  { id: "plant", file: "potted_plant_02.glb", zones: ["deskLeft", "deskRight"], h: 0.34, chance: 0.5 },
  { id: "clock", file: "wall_clock.glb", zones: ["wallRight", "wallTop"], w: 0.2, chance: 0.9, wall: true, kind: "clock" },
];

// Zones. Desk and floor zones are rectangles on the ground (x and z, metres);
// wall zones are rectangles on the back wall (x and y). The monitor, keyboard and cork board are kept clear.
export const ZONES = {
  deskLeft:  { y: "desk", x: [-0.74, -0.36], z: [-0.6, -0.16] },
  deskRight: { y: "desk", x: [0.36, 0.74], z: [-0.6, -0.16] },
  sill:      { y: "sill", x: [-0.9, -0.66], z: [-0.7, -0.66] },
  wallRight: { x: [0.62, 0.82], y: [1.58, 1.66] },
  wallTop:   { x: [-0.35, 0.35], y: [1.5, 1.6] },
};

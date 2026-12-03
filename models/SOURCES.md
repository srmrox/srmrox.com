# 3D models

## The computer (CC-BY-4.0, credit required)

pc_monitor.glb, pc_keyboard.glb, pc_mouse.glb, pc_tower.glb and pc_speaker.glb are parts of
"CRT Monitor Retro" (https://sketchfab.com/3d-models/crt-monitor-retro-f0842cb117a343e6b0261cb2bf0d3399)
by Ethica (https://sketchfab.com/Ethica), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).
Changes: split into one file per part, table and cables left out, brand logo on the tower painted over,
optimized as below (1024 px textures for the monitor and keyboard). The credit is shown on about.html
and by the terminal's `credits` command.

To swap a part: put the new .glb here and change its file in RIG in src/props.js. For a new monitor, also
measure where its screen is in the model (centre, width, height) and the bottom of its stand (base).

## Everything else (CC0)

These models are CC0 (public domain) from Poly Haven, https://polyhaven.com/models.
They were shrunk for the web with glTF-Transform (meshopt geometry, 512 px WebP textures):

    npx @gltf-transform/cli optimize in.gltf out.glb --compress meshopt --texture-compress webp --texture-size 512

| File | Poly Haven asset |
|---|---|
| desk_lamp_arm_01.glb | Desk Lamp Arm 01 |
| potted_plant_02.glb | Potted Plant 02 (simplified to 30 %) |
| potted_plant_04.glb | Potted Plant 04 |
| alarm_clock_01.glb | Alarm Clock 01 |
| book_encyclopedia_set_01.glb | Book Encyclopedia Set 01 (simplified to 30 %) |
| portable_cassette_player.glb | Portable Cassette Player |
| standing_picture_frame_01.glb | Standing Picture Frame 01 |
| vintage_video_camera.glb | Vintage Video Camera |
| binder_notebook.glb | Binder Notebook |
| ceramic_pot.glb | Ceramic Pot |
| wall_clock.glb | Wall Clock (optimized with --join false so the hands stay separate) |

The mug, floppy disks, cork board and room are built in code (src/room3d.js). A built-in monitor
and keyboard stand in if the computer models fail to load.

## Views out of the window

images/window/*.webp: night views of a landmark per city or country, made with Z-Image Turbo in ComfyUI.
<id>-dusk.webp and <id>-day.webp: the same views at sunset and midday, made from the night picture with
image-to-image (denoise 0.85) and a day or dusk version of the same prompt.
The visitor's city or country (a rough guess from their IP address, see src/place.js) picks one;
the list is in src/windows.js.
To add an object: put its .glb here and add one line to src/props.js.

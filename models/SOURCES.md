# 3D models

All models are CC0 (public domain) from Poly Haven, https://polyhaven.com/models.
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
| wall_clock.glb | Wall Clock |

The monitor, keyboard, mug, floppy disks, cork board and room are built in code (src/room3d.js).
To add an object: put its .glb here and add one line to src/props.js.

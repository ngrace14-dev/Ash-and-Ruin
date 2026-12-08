# Scales of Ruin — Custom Meshy .GLB Assets

Two zero-CORS ways to load rigged or static Meshy `.glb` models (`file://` and web server compatible):

1. **In-Game / Main Menu Asset Forge (Recommended)**:
   - Open **Settings & Rigged .GLB Asset Forge** on the Main Menu (or press `[G]` in-game).
   - Drag and drop your Meshy `.glb` files onto any slot, choose the default animation clip (`Idle`/`Walk`/`Fly`), and adjust rotation (`90°`).
   - Click **⬇️ Export `asset_manifest.js`** and overwrite `js/asset_manifest.js` in the repository, then commit & push to make those models available everywhere you open the app.
   - Click **✕ Remove** on any slot from any browser/machine to disable a baked model or delete a local drop.

2. **CLI Packer (`tools/pack_glb.js`)**:
   - Run `node tools/pack_glb.js path/to/model.glb <slot_id>` to generate `assets/<slot_id>.glb.js`.

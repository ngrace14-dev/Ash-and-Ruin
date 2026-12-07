/* ============================================================================
 * PACK_GLB.JS - Zero-CORS Wrapper Generator for file:// .GLB Default Assets
 * Usage: node tools/pack_glb.js path/to/model.glb slot_id
 * Output: assets/<slot_id>.glb.js (load via <script defer src="...">)
 * ============================================================================ */

const fs = require('fs');
const path = require('path');

const inputPath = process.argv[2];
const slotId = process.argv[3];

if (!inputPath || !slotId) {
    console.error('Usage: node tools/pack_glb.js <input.glb> <slot_id>');
    process.exit(1);
}

const outDir = path.join(__dirname, '..', 'assets');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const b64 = fs.readFileSync(inputPath).toString('base64');
const outPath = path.join(outDir, `${slotId}.glb.js`);
const payload = `window.GLB_ASSETS = window.GLB_ASSETS || {};\nwindow.GLB_ASSETS[${JSON.stringify(slotId)}] = ${JSON.stringify(b64)};\n`;
fs.writeFileSync(outPath, payload, 'utf8');
console.log(`Packed ${inputPath} -> ${outPath} (${(b64.length / 1024).toFixed(1)} KB Base64)`);

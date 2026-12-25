// Copies the CesiumJS runtime into public/.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = path.join(root, 'node_modules/cesium/Build/Cesium'), out = path.join(root, 'public/cesium');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); for (const f of ['Cesium.js', 'Assets', 'ThirdParty', 'Workers', 'Widgets']) fs.cpSync(path.join(src, f), path.join(out, f), { recursive: true }); console.log('assets ready');

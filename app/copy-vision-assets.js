import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const srcBase = path.join(__dirname, 'node_modules/@mediapipe/tasks-vision');
const destBase = path.join(__dirname, 'public/lib');

const filesToCopy = [
    { src: 'vision_bundle.mjs', dest: 'vision_bundle.js' }, // We can use the mjs as js for importScripts if we want, or just use the local copy
    { src: 'wasm/vision_wasm_internal.wasm', dest: 'wasm/vision_wasm_internal.wasm' },
    { src: 'wasm/vision_wasm_internal.js', dest: 'wasm/vision_wasm_internal.js' }
];

// Actually the bundle for importScripts should probably be the one that defines self.tasksVision
// Let's check if there is a UMD/IIFE bundle.
// vision_bundle.cjs is CommonJS.
// Let's see if we can find a bundle that works with importScripts.

function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

async function run() {
    ensureDir(destBase);
    ensureDir(path.join(destBase, 'wasm'));

    for (const f of filesToCopy) {
        const srcPath = path.join(srcBase, f.src);
        const destPath = path.join(destBase, f.dest);
        console.log(`Copying ${srcPath} to ${destPath}...`);
        fs.copyFileSync(srcPath, destPath);
    }
    console.log('All files copied successfully');
}

run().catch(console.error);

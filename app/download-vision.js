import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const files = [
    { url: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.js', dest: 'public/lib/vision_bundle.js' },
    { url: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm/vision_wasm_internal.wasm', dest: 'public/lib/wasm/vision_wasm_internal.wasm' },
    { url: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm/vision_wasm_internal.js', dest: 'public/lib/wasm/vision_wasm_internal.js' }
];

async function download(url, dest) {
    const fullPath = path.join(__dirname, dest);
    if (!fs.existsSync(path.dirname(fullPath))) {
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    }
    
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(fullPath);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(fullPath, () => {});
            reject(err);
        });
    });
}

async function run() {
    for (const f of files) {
        console.log(`Downloading ${f.url}...`);
        await download(f.url, f.dest);
    }
    console.log('All downloads completed');
}

run().catch(console.error);

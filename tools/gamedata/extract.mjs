// Downloads a few tables (and a list of art files) straight from GGG's public patch CDN.
// Runs only in GitHub Actions (see .github/workflows/gamedata.yml). Nothing here ships in the app.
import net from 'node:net';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve('node_modules/pathofexile-dat/dist');
const B = await import(pathToFileURL(path.join(root, 'bundles.js')).href);
const L = await import(pathToFileURL(path.join(root, 'cli/bundle-loaders.js')).href);
const out = path.resolve(process.argv[2] || 'out');
await fs.mkdir(path.join(out, 'raw'), { recursive: true });
await fs.mkdir(path.join(out, 'art'), { recursive: true });

function ask(host, port, bytes) {
  return new Promise((res) => {
    let buf = Buffer.alloc(0);
    const s = net.connect({ host, port });
    const done = () => { clearTimeout(t); s.destroy(); res(buf); };
    const t = setTimeout(done, 8000);
    s.on('connect', () => s.write(Buffer.from(bytes)));
    s.on('data', (d) => { buf = Buffer.concat([buf, d]); if (buf.length > 60) setTimeout(done, 300); });
    s.on('error', done);
  });
}
async function patchVersion() {
  if (process.env.PATCH) return process.env.PATCH;
  const tries = [['patch.pathofexile2.com', 13060, [1, 7]], ['patch.pathofexile2.com', 13060, [1, 6]], ['patch.pathofexile.com', 12995, [1, 7]]];
  for (const [h, p, b] of tries) {
    const buf = await ask(h, p, b);
    console.log(buf.toString('hex'));
    for (const txt of [buf.toString('utf16le'), buf.subarray(1).toString('utf16le'), buf.toString('latin1').replace(/\0/g, '')]) {
      const m = [...txt.matchAll(/(\d+\.\d+\.\d+\.\d+(?:\.\d+)?)/g)].map((x) => x[1]).find((v) => !v.startsWith('3.'));
      console.log(`${h}:${p} [${b}] -> ${buf.length} bytes ${m || ''}`);
      if (m) return m;
    }
  }
  throw new Error('No PoE2 patch version found');
}

const ver = await patchVersion();
console.log('PoE2 patch', ver);
const cdn = await L.CdnBundleLoader.create(path.resolve('.cache'), ver);
const loader = await B.FileLoader.create(cdn);

// ---- every file path, so we can find the World screen / Atlas art ----
const idxBin = await cdn.fetchFile('_.index.bin');
const idx = new Uint8Array(B.decompressedBundleSize(idxBin)); B.decompressSliceInBundle(idxBin, 0, idx);
const ib = B.readIndexBundle(idx);
const reps = new Uint8Array(B.decompressedBundleSize(ib.pathRepsBundle)); B.decompressSliceInBundle(ib.pathRepsBundle, 0, reps);
const all = [];
const walk = (dir) => { const c = B.getDirContent(dir, reps, ib.dirsInfo); for (const f of c.files) all.push(f); for (const d of c.dirs) walk(d); };
for (const d of B.getRootDirs(reps, ib.dirsInfo)) { try { walk(d); } catch (e) { console.log('skip', d, e.message); } }
console.log('files in game:', all.length);
const want = /worldmap|world_map|worldscreen|atlas|mappin|endgame|waypoint/i;
await fs.writeFile(path.join(out, 'paths.txt'), all.filter((p) => want.test(p)).join('\n'));
await fs.writeFile(path.join(out, 'version.txt'), ver);

// ---- tables, raw (parsed later with poe-tool-dev/dat-schema) ----
const tables = (process.env.TABLES || '').split(/[\s,]+/).filter(Boolean);
for (const t of tables) {
  const p = `Data/Balance/${t}.datc64`;
  const c = await loader.tryGetFileContents(p);
  console.log(t, c ? c.length + ' bytes' : 'MISSING');
  if (c) await fs.writeFile(path.join(out, 'raw', t + '.datc64'), c);
}
// ---- extra files (art etc.) asked for by name ----
for (const p of (process.env.FILES || '').split(/\n/).map((s) => s.trim()).filter(Boolean)) {
  const c = await loader.tryGetFileContents(p);
  console.log(p, c ? c.length + ' bytes' : 'MISSING');
  if (c) await fs.writeFile(path.join(out, 'art', p.replace(/[\\/]/g, '@')), c);
}

// Release builds only (GitHub Actions): makes the shipped code hard to read and copy.
//  1. main-process code -> V8 bytecode (.jsc) with bytenode, compiled by Electron's own V8
//  2. page scripts -> scrambled with javascript-obfuscator (light settings, so the app stays fast)
// Electron fuses (no ELECTRON_RUN_AS_NODE, no --inspect, asar integrity, app only from asar) are set in package.json.
// Your source in the repo is never changed by this; it only runs on the build machine's copy.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const step = process.argv[2];

if (step === 'renderer') {
  const JO = require('javascript-obfuscator');
  const dir = path.join(ROOT, 'renderer');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const file = path.join(dir, f), src = fs.readFileSync(file, 'utf8');
    const out = JO.obfuscate(src, {
      compact: true, target: 'browser', renameGlobals: false, identifierNamesGenerator: 'hexadecimal',
      stringArray: true, stringArrayThreshold: 0.6, stringArrayEncoding: [], rotateStringArray: true, shuffleStringArray: true,
      splitStrings: false, controlFlowFlattening: false, deadCodeInjection: false, selfDefending: false, debugProtection: false,
      transformObjectKeys: false, unicodeEscapeSequence: false, numbersToExpressions: false, simplify: true, sourceMap: false
    }).getObfuscatedCode();
    fs.writeFileSync(file, out);
    console.log('scrambled', f, src.length, '->', out.length);
  }
} else if (step === 'main') {
  // runs inside Electron (ELECTRON_RUN_AS_NODE=1) so the bytecode matches the app's V8
  const bytenode = require('bytenode');
  const dir = path.join(ROOT, 'src');
  const keep = new Set(['preload.js']); // the preload runs sandboxed and cannot load bytecode
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && !keep.has(x))) {
    const file = path.join(dir, f);
    bytenode.compileFile({ filename: file, output: file.replace(/\.js$/, '.jsc'), electron: false });
    console.log('compiled', f);
  }
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && !keep.has(x))) fs.unlinkSync(path.join(dir, f));
  // tiny loader: package.json "main" stays src/main.js
  fs.writeFileSync(path.join(dir, 'main.js'), "'use strict';\nrequire('bytenode');\nrequire('./main.jsc');\n");
  console.log('main process is bytecode now');
} else {
  console.error('usage: node build/protect.js renderer | main'); process.exit(1);
}

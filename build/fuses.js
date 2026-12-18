// electron-builder afterPack hook: switches off Electron features the app never needs, so nobody can
// run the app as plain Node, attach a debugger or load code from outside the app's package.
'use strict';
const path = require('path');
exports.default = async function fuses(ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const { flipFuses, FuseVersion, FuseV1Options } = require('@electron/fuses');
  const exe = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.exe`);
  await flipFuses(exe, {
    version: FuseVersion.V1,
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    [FuseV1Options.OnlyLoadAppFromAsar]: true
  });
  console.log('  • fuses set on', path.basename(exe));
};

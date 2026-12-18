const { contextBridge, ipcRenderer } = require('electron');

const on = (channel) => (fn) => {
  const h = (_e, v) => fn(v);
  ipcRenderer.on(channel, h);
  return () => ipcRenderer.removeListener(channel, h);
};

contextBridge.exposeInMainWorld('api', {
  info: () => ipcRenderer.invoke('app:info'),
  getStore: () => ipcRenderer.invoke('store:get'),
  setStore: (patch) => ipcRenderer.invoke('store:set', patch),
  fetchBuilds: () => ipcRenderer.invoke('builds:fetch'),
  getTree: () => ipcRenderer.invoke('tree:get'),
  ai: {
    saved: () => ipcRenderer.invoke('ai:saved'),
    setKey: (provider, key) => ipcRenderer.invoke('ai:setKey', { provider, key }),
    models: (provider, baseUrl) => ipcRenderer.invoke('ai:models', { provider, baseUrl }),
    chat: (req) => ipcRenderer.invoke('ai:chat', req),
    stop: (id) => ipcRenderer.invoke('ai:stop', id),
    onChunk: on('ai:chunk'),
    gptStatus: () => ipcRenderer.invoke('gpt:status'),
    gptSignIn: () => ipcRenderer.invoke('gpt:signIn'),
    gptSignOut: () => ipcRenderer.invoke('gpt:signOut')
  },
  copyText: (t) => ipcRenderer.invoke('clipboard:write', t),
  readClipboard: () => ipcRenderer.invoke('clipboard:read'),
  parsePob: (code) => ipcRenderer.invoke('pob:parse', code),
  getAtlas: () => ipcRenderer.invoke('atlas:get'),
  getItems: () => ipcRenderer.invoke('items:get'),
  getCraft: () => ipcRenderer.invoke('craft:get'),
  getWorld: () => ipcRenderer.invoke('world:get'),
  timerKeys: (keys) => ipcRenderer.invoke('timer:keys', keys),
  onTimerKey: on('timer:key'),
  kb: { search: (q, o) => ipcRenderer.invoke('kb:search', q, o), news: () => ipcRenderer.invoke('kb:news'), pack: () => ipcRenderer.invoke('kb:pack'), patchNotes: () => ipcRenderer.invoke('kb:patchNotes') },
  getExtras: () => ipcRenderer.invoke('extras:get'),
  ocr: (dataUrl) => ipcRenderer.invoke('ocr:read', dataUrl),
  pobFetch: (s) => ipcRenderer.invoke('pob:fetch', s),
  filterLatest: () => ipcRenderer.invoke('filter:latest'),
  onFilterSaved: on('filter:saved'),
  copyImage: (dataUrl) => ipcRenderer.invoke('clipboard:image', dataUrl),
  readClipboardImage: () => ipcRenderer.invoke('clipboard:readImage'),
  savePng: (o) => ipcRenderer.invoke('file:savePng', o),
  backup: () => ipcRenderer.invoke('data:export'),
  restore: () => ipcRenderer.invoke('data:import'),
  bugReport: () => ipcRenderer.invoke('app:bugReport'),
  mini: { toggle: (on) => ipcRenderer.invoke('mini:toggle', on), setKey: (k) => ipcRenderer.invoke('mini:key', k), onState: on('mini:state'), act: (k) => ipcRenderer.invoke('mini:act', k), resize: (h) => ipcRenderer.invoke('mini:resize', h) },
  keys: { status: () => ipcRenderer.invoke('keys:status'), activate: (k) => ipcRenderer.invoke('keys:activate', k), forget: () => ipcRenderer.invoke('keys:forget'), feedback: (text, contact) => ipcRenderer.invoke('keys:feedback', { text, contact }), devState: () => ipcRenderer.invoke('keys:devState'), connect: () => ipcRenderer.invoke('keys:connect'), admin: (p, body) => ipcRenderer.invoke('keys:admin', { p, body }), made: () => ipcRenderer.invoke('keys:made') },
  fontsList: () => ipcRenderer.invoke('fonts:list'),
  gptWeb: { signOut: () => ipcRenderer.invoke('gptweb:signOut'), paste: (id, text) => ipcRenderer.invoke('gptweb:paste', { id, text }) },
  patchNotes: () => ipcRenderer.invoke('app:notes'),
  setZoom: (f) => ipcRenderer.invoke('ui:zoom', f),
  overlay: { apply: () => ipcRenderer.invoke('overlay:apply'), hide: () => ipcRenderer.invoke('overlay:hide'), onState: (cb) => ipcRenderer.on('overlay:state', (_e, on) => cb(on)) },
  atlasBg: { paste: (id, dataUrl) => ipcRenderer.invoke('atlas:bgPaste', { id, dataUrl }), get: (id) => ipcRenderer.invoke('atlas:bgGet', id), pick: (id) => ipcRenderer.invoke('atlas:bgPick', id), clear: (id) => ipcRenderer.invoke('atlas:bgClear', id) },
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  ready: (ms) => ipcRenderer.send('renderer:ready', ms),
  logError: (msg) => ipcRenderer.send('renderer:error', String(msg).slice(0, 4000)),
  onUpdateAvailable: on('update:available'),
  onUpdateNone: on('update:none'),
  onUpdateProgress: on('update:progress'),
  onUpdateReady: on('update:ready'),
  onUpdateError: on('update:error'),
  onBuildsUpdated: on('builds:updated'),
  onSmokeView: on('smoke:view'),
  dev: {
    saveToken: (t) => ipcRenderer.invoke('dev:saveToken', t),
    checkToken: () => ipcRenderer.invoke('dev:checkToken'),
    releases: () => ipcRenderer.invoke('dev:releases'),
    test: (r) => ipcRenderer.invoke('dev:test', r),
    publish: (o) => ipcRenderer.invoke('dev:publish', o),
    rollback: (r) => ipcRenderer.invoke('dev:rollback', r),
    openFolder: () => ipcRenderer.invoke('dev:openFolder')
  }
});

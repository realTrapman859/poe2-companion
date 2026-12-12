// Simple JSON save file in the app's user-data folder. Holds settings, characters and saved builds.
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  settings: { theme: 'ember', accent: '', tray: false, lastVisit: 0, activeChar: 'main', density: 'comfy' },
  characters: [
    {
      id: 'main', name: 'Main', cls: 'Ranger', buildId: null, level: 1,
      acts: {}, tree: [], gear: [], notes: ''
    }
  ],
  savedBuilds: [],
  seenBuildIds: []
};

class Store {
  constructor(dir) {
    this.file = path.join(dir, 'poe2-companion-data.json');
    this.data = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.data = { ...this.data, ...raw, settings: { ...DEFAULTS.settings, ...(raw.settings || {}) } };
      if (!Array.isArray(this.data.characters) || !this.data.characters.length) this.data.characters = DEFAULTS.characters;
    } catch (_) { /* first run */ }
  }
  get() { return this.data; }
  set(patch) {
    this.data = { ...this.data, ...patch };
    this.save();
    return this.data;
  }
  save() {
    const tmp = this.file + '.tmp';
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
}

module.exports = { Store };

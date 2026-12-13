import { zones } from './rpg-content.js';

const lists = {
  ashroot: ['Rootmouth Cellar', 'Ashwell Cistern', 'Hollow Weir', 'Lantern Ossuary', 'Thornroot Vault', 'Broken Causeway', 'Bellkeeper’s Gaol', 'Briar Canopy', 'Saltroot Reliquary', 'The Nameless Barrow'],
  archive: ['Silt Stair Crypt', 'Inkbound Annex', 'Reedglass Tunnels', 'Floodgate Sepulchre', 'The Lantern Eel’s Bed', 'Drowned Reading Room', 'Brine Needle Tower', 'The Forgotten Quay', 'Gutter of the Index', 'The Last Ferry'],
  ember: ['Cinder Switchbacks', 'Scoria Winery', 'Emberwrit Forge', 'Slagwatch Tunnel', 'Charcoal Basilica', 'Vents of the Regent', 'Hearthbone Cellar', 'Brass Organ Vault', 'Obsidian Stair', 'Vault of Sealed Coals'],
  crown: ['Eclipse Gallery', 'Hollow Signpost', 'The Hanging Root', 'Quiet Throne Road', 'Crownless Church', 'Canopy of Ravens', 'Well Below the Sky', 'The Lightless Pier', 'The Unremembered Stair', 'Sepulchre of the Last Name'],
};

const raidNames = {
  ashroot: ['Siege of the First Lantern', 'The Thornbound Standard'],
  archive: ['The Flooded Procession', 'The Ferryman’s Conclave'],
  ember: ['The Choir of Furnace Stone', 'The Brass Canon'],
  crown: ['Eclipse at the End of Names', 'The Empty Crown'],
};

const profiles = [
  { tag: 'Thornwork', patterns: ['quick', 'sweep', 'open'], weakness: 'flame' },
  { tag: 'Deepward', patterns: ['heavy', 'track', 'open'], weakness: 'gloom', resist: 'steel' },
  { tag: 'Blight', patterns: ['blight', 'quick', 'open'], weakness: 'radiance', resist: 'gloom' },
  { tag: 'Cinder', patterns: ['heavy', 'sweep', 'open'], weakness: 'gloom', resist: 'flame' },
  { tag: 'Eclipse', patterns: ['track', 'blight', 'open'], weakness: 'radiance' },
];

const dungeonEntries = Object.entries(lists).flatMap(([zone, names], region) => names.map((name, index) => {
  const id = 'dungeon-' + (region * 10 + index + 1);
  return [id, { id, name, zone, kind: 'dungeon', floors: 2, profile: (region + index) % profiles.length,
    recommended: 1 + region * 15 + index * 3, difficulty: region * 7 + index, boss: name + ' Guardian' }];
}));

const raidEntries = Object.entries(raidNames).map(([zone, [name, boss]], region) => {
  const id = 'raid-' + zone;
  return [id, { id, name, zone, kind: 'raid', floors: 3, profile: region + 1,
    recommended: 25 + region * 23, difficulty: 14 + region * 9, boss, prerequisite: zones[zone].boss }];
});

const tower = { id: 'tower', name: 'The Rootspire', zone: 'ashroot', kind: 'tower', floors: 40, profile: 0,
  recommended: 12, difficulty: 5, prerequisite: 'bellkeeper', boss: 'Rootspire Warden' };

export const expeditions = Object.fromEntries([...dungeonEntries, ...raidEntries, [tower.id, tower]]);

const honorNames = {
  initiate: 'Lantern Initiate', bell: 'Bellbearer', delver: 'Deep Delver', raid: 'Raidbreaker',
  tower: 'Rootspire Ascendant', crown: 'Keeper of the Crown', apex: 'The Last Light',
};
export const honors = honorNames;

export function earnedHonors(state) {
  const possible = ['initiate'];
  if (state.cleared.includes('bellkeeper')) possible.push('bell');
  if (state.completed.some((id) => expeditions[id]?.kind === 'dungeon')) possible.push('delver');
  if (state.completed.some((id) => expeditions[id]?.kind === 'raid')) possible.push('raid');
  if (state.towerBest >= 40) possible.push('tower');
  if (state.ending) possible.push('crown');
  if (state.level >= 720) possible.push('apex');
  return possible;
}

export function expeditionFoe(entry, floor, level) {
  const raid = entry.kind === 'raid';
  const towerRun = entry.kind === 'tower';
  const elite = towerRun ? floor % 5 === 0 : floor === entry.floors;
  const profile = profiles[(entry.profile + (towerRun ? floor : floor - 1)) % profiles.length];
  const depth = towerRun ? Math.ceil(floor * 0.8) : entry.difficulty + floor;
  const scale = elite ? (raid ? 1.85 : 1.45) : 1;
  const rank = Math.min(160, Math.floor(level / 4));
  return {
    name: elite ? towerRun ? `Rootspire Warden · Floor ${floor}` : entry.boss : `${profile.tag} ${entry.kind === 'raid' ? 'Vanguard' : 'Sentinel'}`,
    zone: entry.zone, boss: elite, hp: Math.round((43 + depth * 8 + rank) * scale),
    attack: Math.round((8 + depth * 0.8 + rank * 0.17) * (raid ? 1.2 : 1)),
    poise: (elite ? 35 : 20) + Math.floor(depth / 2),
    ash: (raid ? 390 : 125) + depth * (elite ? 62 : 27) + Math.floor(level * level * (towerRun ? 0.085 : 0.04)),
    weakness: profile.weakness, resist: profile.resist, patterns: profile.patterns,
    phase: elite ? ['open', 'heavy', profile.patterns[1], 'track'] : undefined,
    loot: elite ? { iron: 3, core: depth > 12 ? 2 : 1 } : { iron: 1, leaf: 1 },
  };
}

import { gear, zones } from './rpg-content.js';

export const professions = {
  herbalism: { name: 'Herbalism', detail: 'Harvest Emberleaf and weaving fibers.', harvest: { leaf: 2, fiber: 1 } },
  mining: { name: 'Mining', detail: 'Mine Ashiron. Ember Court and Crown nodes also yield Veinheart Ore.', harvest: { iron: 2 } },
  skinning: { name: 'Skinning', detail: 'Dress the hide of a defeated beast once.' },
  fishing: { name: 'Fishing', detail: 'Catch Lanternfish at local waters.', harvest: { fish: 2 } },
  archaeology: { name: 'Archaeology', detail: 'Excavate relic fragments at regional ruins.', harvest: { fossil: 2 } },
  alchemy: { name: 'Alchemy', detail: 'Brew restorative potions.', recipes: ['salve', 'draught'] },
  blacksmithing: { name: 'Blacksmithing', detail: 'Forge, reinforce, temper, and masterwork weapons.', recipes: ['vowblade', 'ember-idol'] },
  enchanting: { name: 'Enchanting', detail: 'Bind a ward into an artifact.', recipes: ['ward-sigil'] },
  engineering: { name: 'Engineering', detail: 'Assemble recovery devices and portable heat.', recipes: ['lantern-dynamo', 'stone'] },
  inscription: { name: 'Inscription', detail: 'Copy warding scripts onto relic tablets and socketable runes.', recipes: ['oath-script', 'watch-rune', 'gale-rune'] },
  jewelcrafting: { name: 'Jewelcrafting', detail: 'Cut gems and shape gilded artifacts.', recipes: ['root-prism', 'gilded-bough', 'garnet', 'rootgem'] },
  leatherworking: { name: 'Leatherworking', detail: 'Sew gathered hide into durable boots.', recipes: ['hide-boots'] },
  tailoring: { name: 'Tailoring', detail: 'Weave fiber into protective cloth armor.', recipes: ['moonthread-cloak'] },
  cooking: { name: 'Cooking', detail: 'Prepare filling meals from your catch.', recipes: ['trail-stew'] },
  'first-aid': { name: 'First Aid', detail: 'Make bandages from clean weaving fiber.', recipes: ['field-bandage'] },
};

export const recipeProfessions = Object.fromEntries(Object.entries(professions).flatMap(([id, job]) => (job.recipes ?? []).map((key) => [key, id])));
export const tempers = {
  keen: { name: 'Keen Temper', detail: '+4 base weapon damage', material: 'iron', quantity: 2 },
  breaking: { name: 'Breaking Temper', detail: '+6 poise damage on weapon hits', material: 'iron', quantity: 3 },
  resonant: { name: 'Resonant Temper', detail: 'Weapon art costs 1 less Focus', material: 'core', quantity: 1 },
};
export const sockets = {
  gem: { garnet: '+3 weapon damage', rootgem: '+5 maximum Focus' },
  rune: { 'watch-rune': '+4% damage blocked while guarding', 'gale-rune': '+2 Stamina recovery' },
};
export const MAX_QUALITY = 100;

const safe = (value, max) => Number.isSafeInteger(value) ? Math.min(max, Math.max(0, value)) : 0;

export function restoreTrades(input, owned) {
  const xp = Object.fromEntries(Object.keys(professions).map((id) => [id, safe(input?.xp?.[id], 300)]));
  const ready = Object.fromEntries(Object.keys(zones).flatMap((zone) => Object.entries(professions).filter(([, job]) => job.harvest)
    .map(([id]) => [`${zone}-${id}`, safe(input?.ready?.[`${zone}-${id}`], 9_999_999_999_999)])));
  const weapons = Object.fromEntries(owned.filter((id) => gear[id].slot === 'weapon' && input?.weapons?.[id]).map((id) => {
    const forge = input.weapons[id];
    const temper = Object.hasOwn(tempers, forge.temper) ? forge.temper : null;
    return [id, { temper, grade: temper ? Math.max(1, safe(forge.grade, MAX_QUALITY)) : 0, master: safe(forge.master, MAX_QUALITY),
      gem: Object.hasOwn(sockets.gem, forge.gem) ? forge.gem : null, rune: Object.hasOwn(sockets.rune, forge.rune) ? forge.rune : null }];
  }));
  return { xp, ready, weapons };
}

export function jobRank(state, id) {
  return 1 + Math.min(4, Math.floor((state.trades.xp[id] ?? 0) / 12));
}

export function train(state, id, amount) {
  state.trades.xp[id] = Math.min(300, state.trades.xp[id] + amount);
}

export function masterworkCost(state) {
  const stage = state.trades.weapons[state.equipment.weapon]?.master ?? 0;
  return { stage, grade: Math.min(25, 5 + Math.floor(stage / 5)), cost: { iron: 2 + Math.floor(stage / 10), core: 1 + Math.floor(stage / 20) },
    ash: 250 + stage * 30 };
}

export function temperCost(weapon, id) {
  const grade = weapon?.temper === id ? weapon.grade ?? 1 : 0;
  const entry = tempers[id];
  return { grade, material: entry.material, quantity: entry.quantity + Math.floor(grade / 10), ash: 100 + grade * 10 };
}

export function qualityBonuses(weapon) {
  const grade = Math.max(0, (weapon?.grade ?? 1) - 1);
  const master = weapon?.master ?? 0;
  return {
    damage: (master ? 3 + Math.floor((master - 1) / 2) : 0) + (weapon?.temper === 'keen' ? 4 + Math.floor(grade / 3) : 0) + (weapon?.gem === 'garnet' ? 3 : 0),
    poise: weapon?.temper === 'breaking' ? 6 + Math.floor(grade / 4) : 0,
    artFocus: weapon?.temper === 'resonant' ? 1 + Math.floor(grade / 25) : 0,
    focus: weapon?.gem === 'rootgem' ? 5 : 0,
    guard: weapon?.rune === 'watch-rune' ? 0.04 : 0,
    recovery: weapon?.rune === 'gale-rune' ? 2 : 0,
  };
}

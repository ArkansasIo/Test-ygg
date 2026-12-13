export const effects = {
  renewal: { name: 'Renewal', type: 'Buff', subtype: 'Recovery', detail: 'Recover 4% maximum Health at the start of each turn.' },
  resolve: { name: 'Resolve', type: 'Buff', subtype: 'Defense', detail: 'Reduce incoming damage by 15%.' },
  withered: { name: 'Withered', type: 'Debuff', subtype: 'Blight', detail: 'Deal 15% less damage.' },
  marked: { name: 'Exposed', type: 'Debuff', subtype: 'Enemy vulnerability', detail: 'The enemy takes 10% more damage from your attacks.' },
};

export function restoreEffects(input) {
  return Object.fromEntries(Object.entries(input ?? {}).filter(([id, turns]) =>
    Object.hasOwn(effects, id) && Number.isSafeInteger(turns) && turns >= 1 && turns <= 4));
}

export function applyEffect(battle, id, turns) {
  battle.effects[id] = Math.max(battle.effects[id] ?? 0, turns + 1);
}

export function tickEffects(battle) {
  for (const id of Object.keys(battle.effects)) {
    battle.effects[id] -= 1;
    if (!battle.effects[id]) delete battle.effects[id];
  }
}

const paths = {
  astrologer: ['Star Reader', 'Lantern Sage', 'focus', 'spell'],
  vanguard: ['Shield Captain', 'Frontline Veteran', 'guard', 'health'],
  thorn: ['Hedge Runner', 'Thorn Assassin', 'stamina', 'weapon'],
  penitent: ['Votive Keeper', 'Flame Confessor', 'health', 'spell'],
  gravebreaker: ['Crypt Guardian', 'Tomb Crusher', 'guard', 'weapon'],
  duelist: ['Reed Fencer', 'Quay Champion', 'stamina', 'weapon'],
  knight: ['Oath Protector', 'Royal Challenger', 'guard', 'weapon'],
  scout: ['Pathfinder', 'Skirmisher', 'stamina', 'recovery'],
  cantor: ['Bell Singer', 'Crypt Scholar', 'focus', 'spell'],
  herald: ['Dawn Protector', 'Lightweaver', 'guard', 'spell'],
  warden: ['Grove Defender', 'Oldroot Keeper', 'health', 'recovery'],
  apothecary: ['Field Physician', 'Herbal Alchemist', 'health', 'focus'],
  smith: ['Forge Warden', 'Weapon Smith', 'guard', 'weapon'],
  veilblade: ['Mist Dancer', 'Gloom Adept', 'weapon', 'spell'],
  healer: ['Traveling Physician', 'Shrine Keeper', 'health', 'focus'],
  exile: ['Sable Wanderer', 'Bell Hunter', 'stamina', 'weapon'],
  templar: ['Dusk Guardian', 'Twilight Invoker', 'guard', 'spell'],
  wretch: ['Road Survivor', 'Wandering Champion', 'health', 'weapon'],
};

export const pathPerks = {
  health: { amount: 12, detail: '+12 maximum Health' },
  focus: { amount: 8, detail: '+8 maximum Focus' },
  guard: { amount: 0.05, detail: '+5% damage blocked' },
  stamina: { amount: 8, detail: '+8 maximum Stamina' },
  recovery: { amount: 2, detail: '+2 Stamina recovery per turn' },
  weapon: { amount: 4, detail: '+4 base weapon damage' },
  spell: { amount: 5, detail: '+5 base spell damage' },
};

export function classPaths(origin) {
  const [first, second, firstPerk, secondPerk] = paths[origin];
  return [{ name: first, perk: firstPerk }, { name: second, perk: secondPerk }];
}

const patrol = {
  ashroot: [['leaf', 1, 45], ['salve', 1, 15]],
  archive: [['crystal', 1, 45], ['draught', 1, 18]],
  ember: [['iron', 2, 36], ['core', 1, 12]],
  crown: [['core', 1, 38], ['stone', 1, 16]],
};

const bosses = {
  ashroot: [['iron', 2, 55], ['core', 1, 24]],
  archive: [['draught', 2, 50], ['core', 2, 26]],
  ember: [['iron', 3, 60], ['core', 2, 30]],
  crown: [['core', 2, 60], ['stone', 2, 32]],
};

export const discoveryBonus = (arcane) => Math.min(15, Math.max(0, Math.floor((arcane - 10) / 4)));

export function dropTable(foe, arcane) {
  return (foe.boss ? bosses : patrol)[foe.zone].map(([id, quantity, chance]) =>
    ({ id, quantity, chance: chance + discoveryBonus(arcane), rare: chance < 35 }));
}

export function rollLoot(state, foe) {
  const drops = {};
  for (const { id, quantity, chance } of dropTable(foe, state.ranks.arcane)) {
    // Loot saves its own RNG state so drops never advance a d20 attack or skill check.
    state.storage.lootSeed = (Math.imul(state.storage.lootSeed, 1664525) + 1013904223) >>> 0;
    if (state.storage.lootSeed / 0x100000000 < chance / 100) drops[id] = quantity;
  }
  return drops;
}

const thresholds = [0, 2, 5, 9, 14];

export const specializations = {
  focus: { name: 'Efficient Channel', cost: 1, detail: 'Weapon art costs 2 less Focus.' },
  poise: { name: 'Shatter Guard', cost: 2, detail: 'Weapon art inflicts 12 extra poise damage.' },
  power: { name: 'Keen Edge', cost: 2, detail: 'Weapon art deals 20% more damage.' },
};

export function masteryRecord(input) {
  const xp = Number.isInteger(input?.xp) ? Math.min(thresholds.at(-1), Math.max(0, input.xp)) : 0;
  const rank = thresholds.findLastIndex((threshold) => xp >= threshold) + 1;
  const active = (Array.isArray(input?.active) ? [...new Set(input.active)] : []).filter((id) => Object.hasOwn(specializations, id));
  return { xp, rank, next: thresholds[rank] ?? null, points: rank - 1, active,
    spent: active.reduce((total, key) => total + specializations[key].cost, 0) };
}

export function restoreSkillCore(input, owned) {
  const entries = [];
  for (const id of owned) {
    if (!Object.hasOwn(input ?? {}, id)) continue;
    const record = masteryRecord(input[id]);
    entries.push([id, { xp: record.xp, active: record.spent <= record.points ? record.active : [] }]);
  }
  return Object.fromEntries(entries);
}

export function awardMastery(state, amount) {
  const id = state.equipment.weapon;
  const record = masteryRecord(state.skillCore[id]);
  const next = masteryRecord({ xp: record.xp + amount, active: record.active });
  state.skillCore[id] = { xp: next.xp, active: next.active };
  return next.xp - record.xp;
}

export function specialize(state, id) {
  if (!Object.hasOwn(specializations, id)) return false;
  const weapon = state.equipment.weapon;
  const record = masteryRecord(state.skillCore[weapon]);
  if (!record.active.includes(id) && record.spent + specializations[id].cost > record.points) return false;
  const active = record.active.includes(id) ? record.active.filter((key) => key !== id) : [...record.active, id];
  state.skillCore[weapon] = { xp: record.xp, active };
  return true;
}

export function modifyArt(state, art) {
  const active = state.skillCore[state.equipment.weapon]?.active ?? [];
  return { ...art,
    cost: Math.max(1, art.cost - (active.includes('focus') ? 2 : 0)),
    power: art.power * (active.includes('power') ? 1.2 : 1),
    poise: art.poise + (active.includes('poise') ? 12 : 0),
  };
}

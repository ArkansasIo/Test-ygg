export const MAX_WORLD_TIER = 9;
export const rarities = ['Common', 'Sturdy', 'Uncommon', 'Rare', 'Epic', 'Heroic', 'Legendary', 'Mythic', 'Ascendant'];

export function restoreTiers(input) {
  const unlocked = Number.isInteger(input?.unlocked) ? Math.max(1, Math.min(MAX_WORLD_TIER, input.unlocked)) : 1;
  const selected = Number.isInteger(input?.selected) ? Math.max(1, Math.min(unlocked, input.selected)) : 1;
  return { selected, unlocked };
}

export const capstoneLevel = (tier) => 8 + 10 * (tier - 1);
export const tierScale = (tier) => 1 + 0.18 * (tier - 1);

export function capstoneFoe(state, tier = state.tiers.selected) {
  return { name: 'Lantern Ascendant · Tier ' + tier, zone: state.region, boss: true,
    hp: 168 + tier * 29, attack: 15 + tier * 2, poise: 37 + tier, ash: 330 + tier * 85, weakness: 'radiance', resist: 'gloom',
    patterns: ['heavy', 'track', 'open'], phase: ['blight', 'quick', 'heavy', 'open'], loot: { iron: 4, core: tier >= 3 ? 3 : 1 } };
}

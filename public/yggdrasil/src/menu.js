export const sections = [
  ['character', 'Character', 'person', [
    ['stats', 'Stats & Attributes', 'stats'],
    ['equipment', 'Equipment & Armaments', 'shield'],
    ['skills', 'Skills & Incantations', 'bolt'],
    ['inventory', 'Inventory', 'bag'],
    ['effects', 'Status Effects', 'health'],
    ['progression', 'Leveling & Progression', 'trend'],
    ['classes', 'Oaths & Specializations', 'person'],
    ['honor', 'Ranks & Titles', 'trend'],
  ]],
  ['world', 'World', 'world', [
    ['world', 'Open World', 'world'],
    ['travel', 'Regions & Travel', 'world'],
    ['journal', 'Quest Journal', 'book'],
    ['acts', 'Story Acts', 'book'],
    ['field-log', 'Field Log', 'stats'],
    ['lore', 'World Lore', 'book'],
    ['bestiary', 'Bestiary', 'book'],
    ['reference', 'Elden Ring Name Index', 'book'],
  ]],
  ['combat', 'Combat', 'fire', [
    ['combat-guide', 'Combat Overview', 'shield'],
    ['tiers', 'World Tiers', 'trend'],
    ['pve', 'PvE Expeditions', 'world'],
    ['arena', 'PvP Practice Arena', 'shield'],
    ['skill-core', 'Skill Core', 'bolt'],
    ['skills', 'Skills & Incantations', 'bolt'],
    ['rules', 'D20 Rules', 'stats'],
  ]],
  ['multiplayer', 'Guild & Party', 'party', [
    ['guild', 'Guild Hall', 'party'],
    ['party', 'Companions', 'party'],
    ['finder', 'Dungeon Finder', 'world'],
    ['contracts', 'Guild Contracts', 'book'],
    ['merchant', 'Lantern Market', 'bag'],
    ['auction', 'Auction House', 'hammer'],
    ['mail', 'Courier Mail', 'book'],
    ['vault', 'Ash Vault', 'shield'],
  ]],
  ['items', 'Items & Equipment', 'bag', [
    ['inventory', 'Inventory', 'bag'],
    ['backpack', 'Backpack', 'bag'],
    ['field-bag', 'Field Bag', 'bag'],
    ['item-vault', 'Item Vault', 'shield'],
    ['equipment', 'Equipment & Armaments', 'shield'],
    ['sets', 'Armor Sets', 'shield'],
    ['loadouts', 'Equipment Loadouts', 'shield'],
  ]],
  ['crafting', 'Crafting', 'hammer', [
    ['recipes', 'Crafting Recipes', 'hammer'],
    ['professions', 'Professions', 'hammer'],
    ['gathering', 'Gathering', 'bag'],
    ['materials', 'Materials', 'bag'],
    ['forge', 'Weapon Reinforcement', 'hammer'],
    ['sockets', 'Gems & Runes', 'hammer'],
  ]],
  ['settings', 'Game Settings', 'gear', [
    ['difficulty', 'Difficulty', 'sliders'],
    ['options', 'Options', 'gear'],
    ['soundtrack', 'Soundtrack', 'bolt'],
    ['version', 'Build & Version', 'book'],
    ['save-settings', 'Save Settings', 'save'],
  ]],
];

const paths = {
  person: '<circle cx="12" cy="7" r="4" fill="currentColor" stroke="none"/><path d="M4 20v-1a8 8 0 0 1 16 0v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" fill="currentColor" stroke="none"/>',
  world: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5.5 6.5h13m-13 11h13"/>',
  fire: '<path d="M12 2c.4 4.2-2.8 6.8-4.2 8.4-.7.8-1.1 1.4-1.6 2.5-.7-1.2-1-2.7-.8-4.4-2 2.2-3 4.4-2.7 6.6A9 9 0 0 0 12 22a8.6 8.6 0 0 0 8.9-8.8c0-4.2-2.7-8-8.9-11.2Zm-.4 17.2a3.1 3.1 0 0 1-3.1-3c0-1.4 1.5-3.3 3-4.8.5 2.1 3.2 3.1 3.2 4.9a3 3 0 0 1-3.1 2.9Z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
  party: '<circle cx="9" cy="8" r="3.5" fill="currentColor" stroke="none"/><circle cx="17" cy="8" r="2.6" fill="currentColor" stroke="none"/><path d="M2 19v-1a7 7 0 0 1 14 0v1Zm15 0v-1a8 8 0 0 0-2.3-5.7A5.4 5.4 0 0 1 22 17.4V19Z" fill="currentColor" stroke="none"/>',
  heart: '<path d="M12 21 4.3 13.4C-2.2 7.3 6.5.9 12 7.2 17.5.9 26.2 7.3 19.7 13.4Z" fill="currentColor" stroke="none"/>',
  drop: '<path d="M12 2c-1.4 2.9-6.7 8.5-6.7 12.8a6.7 6.7 0 0 0 13.4 0C18.7 10.5 13.4 4.9 12 2Z" fill="currentColor" stroke="none"/>',
  stamina: '<rect x="2" y="6" width="18" height="12" rx="3"/><rect x="4" y="8" width="14" height="8" rx="1" fill="currentColor" stroke="none"/><path d="M22 10v4"/>',
  chevron: '<path d="m6 9 6 6 6-6" stroke-width="3"/>',
  stats: '<path d="M4 20v-6m5 6V8m5 12V4m5 16V11" stroke-width="3"/>',
  shield: '<path d="M12 2 3 6v5c0 5.5 4.2 9 9 11 4.8-2 9-5.5 9-11V6Z" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M14 2 4 14h7l-1 8 10-12h-7Z" fill="currentColor" stroke="none"/>',
  bag: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V4h8v3M3 12h18m-11 0v2h4v-2"/>',
  health: '<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M8 6V3h8v3m-4 4v7m-3.5-3.5h7"/>',
  trend: '<path d="m3 18 6-6 4 4 7-8m-5 0h5v5"/>',
  book: '<path d="M12 5v15M3 4h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5v14h-5a5 5 0 0 0-4 2 5 5 0 0 0-4-2H3Z"/>',
  hammer: '<path d="m4 18 8-9 3 3-8 9H4Z" fill="currentColor" stroke="none"/><path d="m8 5 3-3 4 1 7 6-3 4-4-3-2-4Z" fill="currentColor" stroke="none"/>',
  gear: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.8"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2" stroke-width="3"/>',
  sliders: '<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM7 3v5h9V3"/><circle cx="12" cy="15" r="2.5"/>',
  checked: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7.5 12 3.2 3.2 5.8-6.4"/>',
  unchecked: '<rect x="3" y="3" width="18" height="18" rx="4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  back: '<path d="m12 5-7 7 7 7M5 12h14"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function iconSlot(name) {
  return `<span data-icon="${name}" aria-hidden="true">${icon(name)}</span>`;
}

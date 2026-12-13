const families = [
  ['Hound', 'flame', 'quick', 'sweep'],
  ['Hart', 'steel', 'track', 'open'],
  ['Gargoyle', 'gloom', 'heavy', 'quick'],
  ['Moth', 'flame', 'blight', 'sweep'],
  ['Spider', 'radiance', 'quick', 'blight'],
  ['Sentinel', 'gloom', 'track', 'heavy'],
  ['Boar', 'flame', 'heavy', 'sweep'],
  ['Basilisk', 'steel', 'blight', 'track'],
  ['Wyvern', 'radiance', 'sweep', 'heavy'],
  ['Wraith', 'radiance', 'blight', 'quick'],
];

const regional = {
  ashroot: ['Thornback', 'Lantern-Eyed', 'Mossbound', 'Golden-Leaved', 'Hedgerow', 'Alder', 'Tallow', 'Briarclad', 'Wickborn', 'Hollowroot'],
  archive: ['Brine-Eyed', 'Siltborn', 'Reedbound', 'Flooded', 'Quay', 'Marshglass', 'Inkveined', 'Waterlogged', 'Tideworn', 'Deepwater'],
  ember: ['Slagtooth', 'Emberveined', 'Sootclad', 'Basalt', 'Cinderforged', 'Copper', 'Ashfall', 'Coalback', 'Kilnheart', 'Furnaceborn'],
  crown: ['Skyroot', 'Silver-Crested', 'Eclipse', 'Pale-Crowned', 'Rootveil', 'Starborne', 'Ravenwing', 'Throneward', 'Moonlit', 'Nameless'],
};
const forageDrops = ['leaf', 'crystal', 'iron', 'core'];
const shades = [0, 13, 26, -12, 35, -23, 58, -38, 75, -55];

export const hunts = Object.fromEntries(Object.entries(regional).flatMap(([zone, variants], region) =>
  variants.flatMap((prefix, variant) => families.map(([family, weakness, first, second], index) => {
    const id = `hunt-${zone}-${variant * families.length + index + 1}`;
    const elite = variant >= 8;
    const resist = ['steel', 'flame', 'radiance', 'gloom'].find((element) => element !== weakness && element === ['gloom', 'steel', 'flame', 'radiance'][region]);
    return [id, { id, name: `${prefix} ${family}`, zone, boss: elite, family, index, variant, hue: shades[variant],
      weakness, resist, hp: 50 + region * 49 + variant * 8 + index * 3,
      attack: 9 + region * 5 + variant + Math.floor(index / 2),
      poise: 19 + variant * 3 + index, ash: 80 + region * 160 + variant * 15 + index * 3,
      patterns: [first, second, 'open'], phase: elite ? ['heavy', first, 'track', 'open'] : undefined,
      loot: { [forageDrops[region]]: elite ? 3 : 1 + variant % 2 },
    }];
  }))));

export const prologue = [
  { title: 'The Bell With No Tongue', text: 'On the night the world tree split, the royal bells rang without hands to pull them. By dawn, your name had vanished from every book that held it. You wrapped your keepsake in a strip of wool and followed the roots east.' },
  { title: 'A Light on the Causeway', text: 'Beneath Yggdrasil, even the roads have roots. A hound calls from the hedge, and something larger answers behind the Thorn Gate. Ahead, a lone lantern burns in a shelter built into the tree.' },
  { title: 'The First Lantern', speaker: 'Rook', text: 'Come in. Warm your hands. The Bellkeeper bars the gate, and the road beyond it leads to four stolen bells. I have kept the lantern lit this long. The road is yours to walk.' },
];

const actRows = [
  [1, 'ashroot', 'An Unnamed Arrival', 'Search the lantern causeway.', 'search:ashroot',
    'Under the Roots', 'You wake with your cheek against a root warm as a living hand. The roadside sign has been scraped clean of every letter, except the one that might have begun your name.',
    'Rook’s Lantern', 'Rook has been keeping the First Lantern for so long that the dust around it has grown a path. He does not ask who you are. He asks whether the road is still there.'],
  [2, 'ashroot', 'The Thorn That Hunts', 'Defeat a Bramble Hound.', 'kill:bramble',
    'Teeth in the Hedgerow', 'The tracks start with four prints and end with a tangle of roots. Somewhere between the two, the road-warden’s hound forgot the shape it had been born in.',
    'A Road for the Living', 'The first traveler comes through before you have washed the thorn sap from your hands. She has no name to offer in thanks, so she marks the gate with a small drawing of a dog.'],
  [3, 'ashroot', 'The Bell Behind the Gate', 'Defeat the Hollow Bellkeeper.', 'boss:bellkeeper',
    'Oath at the Gate', 'The keeper rests his head against the bell as if he can hear a sleeper inside. His orders were written on the reverse of his own name. He has never been able to turn the paper over.',
    'The First Note', 'When the bell rings, two routes answer. One sinks toward the archivists’ flood. The other climbs toward the forges. Neither answer sounds like surrender.'],
  [4, 'archive', 'A City Beneath Water', 'Search the drowned stacks.', 'search:archive',
    'Silt Stair', 'The stair descends below the line where waves used to reach. In the submerged doorways, empty signboards swing against the direction of the current.',
    'The Catalogue', 'Trapped air lifts strips of paper into the lantern light. The surviving catalogue contains no books, only the occupations of people the court refused to name.'],
  [5, 'archive', 'The Index Walks', 'Defeat a Drowned Indexer.', 'kill:silt',
    'The Debt Ledger', 'An indexer drags a rope of folios through the water. It searches for an entry the flood has dissolved and stops to count your footsteps instead.',
    'Wet Ink', 'In the seam of a ruined folio you find a list of gates opened from inside. The archivists knew precisely how much water it would take to bury the writs.'],
  [6, 'archive', 'The Tide Bell', 'Defeat the Hollow Ferryman.', 'boss:ferryman',
    'Fare for the Nameless', 'The ferryman asks for a thing you have forgotten. When you cannot answer, he lifts his hook and steers the boat into the same wind that drowned the archive.',
    'The Unclaimed Crossing', 'The Tide Bell rings under water without disturbing the surface. Ilex leaves a lamp on the quay for the passengers who now have no need to cross.'],
  [7, 'ember', 'The Road of Coals', 'Search the slag bridges.', 'search:ember',
    'Cooling Hearth', 'The crossing is patched with old armor. On the cold side, someone has laid out cups for the foundry workers who never came home.',
    'Brann’s Account', 'Brann tells you the regent broke a royal plate across her knee before she burned the writs. From that night on, he stopped using the court’s word for obedience.'],
  [8, 'ember', 'The Last Artisan', 'Defeat a Slagbound Artisan.', 'kill:slag',
    'A Hammer Without Hands', 'The forge has kept working long after its crew dispersed. The artisan sees your lantern and mistakes it for a signal to start the night shift.',
    'The Second Casting', 'Beneath the tools lies a mold for a bell made to ring at a lower pitch than the throne. The orders say to break it. Someone wrapped it in a worker’s apron instead.'],
  [9, 'ember', 'The Cinder Bell', 'Defeat the Cinder Regent.', 'boss:regent',
    'An Unfinished Abdication', 'The regent has forgotten the name she fed to her own furnace. She knows which promises were hers from the places where the royal armor has burned through.',
    'A Bell of Cold Iron', 'The fire goes quiet when you take the bell. It has been burning on borrowed names. In the pause, the regent’s armor sounds very much like someone sitting down.'],
  [10, 'crown', 'Where the Road Ends', 'Search the eclipse gallery.', 'search:crown',
    'The Last Signpost', 'At the signpost, the wind lifts salt from the sea you cannot see. The painted arrow points into empty air, toward a root you can cross only by leaving the road.',
    'A Shadow Across the Crown', 'The eclipse shows the throne as a series of empty seats. Every sovereign in the gallery wears the same crown and faces slightly away from the next.'],
  [11, 'crown', 'No Throne Without a Shadow', 'Defeat a Crownshade.', 'kill:crownshade',
    'The Spectator', 'On the highest root, a shadow rehearses the moment a subject kneels. Having forgotten the subject, it bows to the crown itself, over and over.',
    'The Last Scribe', 'The scribe remembers the rule the king erased from his own decree. A name takes two people: one who gives it and one who hears it. The king needed a witness.'],
  [12, 'crown', 'The Bells of the Nameless', 'Defeat the Unwritten King and choose what becomes of the bells.', 'ending',
    'The King Without a Name', 'He removed his name so no story could record his death. The names of his subjects make a sound beneath his armor, like many fingers trying the same latch.',
    'What the Living Keep', 'The three bells answer a last, unheard bell in the hollows of the tree. You have no debt to a throne. The next sound is yours to make.'],
];

export const acts = actRows.map(([number, zone, title, objective, trigger, first, firstText, second, secondText]) => ({
  id: 'act-' + number, number, zone, title, objective, trigger, reward: 65 + number * 48,
  chapters: [{ title: first, text: firstText }, { title: second, text: secondText }],
}));

const sideRows = [
  ['rook-stone', 'ashroot', 'A Stone for Rook', 'Craft a Hearthstone and give it to Rook at First Lantern.', 'rook', 150, 'Rook remembers the shape of a hearth better than he remembers the face beside it.'],
  ['road-medicine', 'ashroot', 'The Wounded Watch', 'Use a crafted or purchased restorative between encounters.', 'feat:remedy', 100, 'The roadside healer leaves salve where a traveler can reach it with one hand.'],
  ['first-contract', 'ashroot', 'Patrol Writ', 'Complete and claim a guild patrol contract.', 'feat:contract', 130, 'The guild pays for a road that people can walk twice.'],
  ['reed-uniform', 'archive', 'Uniform of the Reeds', 'Equip all four pieces of the Reedbound Watch set together.', 'feat:reedSet', 300, 'Ilex remembers the sound of reed cloth drying on the same line after a watch.'],
  ['price-of-ink', 'archive', 'The Price of Ink', 'Sell one item to the Lantern Market.', 'feat:sale', 100, 'The merchants still set the price of paper by what the flood left intact.'],
  ['ilex-quay', 'archive', 'A Place on the Quay', 'Recruit Ilex as your companion.', 'feat:ilex', 190, 'The quay is lonely now that its ferryman no longer comes.'],
  ['iron-oath', 'ember', 'Ashiron Oath', 'Reinforce any weapon to +5.', 'upgrade', 420, 'A smith can tell which oath will hold from the way you tend its edge.'],
  ['last-forge', 'ember', 'The Furnace Recipe', 'Craft a Vowkeeper Blade.', 'gear:vowblade', 540, 'It was the last order written in a ledger the court did not own.'],
  ['furnace-choir', 'ember', 'Company at the Foundry', 'Clear the Ember Court raid.', 'instance:raid-ember', 740, 'The furnace organ has been playing into an empty hall. Someone should hear the final verse.'],
  ['doors-in-dark', 'crown', 'Doors in the Dark', 'Clear any three dungeons.', 'dungeons', 600, 'The old roads are marked with the names of inns that are now below ground.'],
  ['canopy-lamps', 'crown', 'Lamps Above the Canopy', 'Clear floor five of the Rootspire tower.', 'tower', 640, 'A lamp at the next landing tells the village below how much of the tower is left.'],
  ['own-name', 'crown', 'A Name of Your Own', 'Equip an earned title from Ranks & Titles.', 'feat:title', 350, 'A title is useful only after the person wearing it has chosen what it means.'],
  ['road-remembers', 'ashroot', 'The Road Remembers', 'Scout four paths across the Shattered Realms.', 'paths:4', 280, 'Every trail leaves a way back. Rook marks the old routes with lantern signs so the next traveler can choose their own road.'],
];

export const sideQuests = sideRows.map(([id, zone, title, objective, trigger, reward, text]) => ({ id, zone, title, objective, trigger, reward, text }));
export const quests = Object.fromEntries([...acts, ...sideQuests].map((quest) => [quest.id, quest]));

export function objectiveMet(quest, state) {
  const [kind, value] = quest.trigger.split(':');
  switch (kind) {
    case 'search': return state.found.includes(value);
    case 'kill': return (state.bestiary[value]?.won ?? 0) > 0;
    case 'boss': return state.cleared.includes(value);
    case 'ending': return Boolean(state.ending);
    case 'rook': return state.rookQuest;
    case 'feat': return Boolean(state.feats[value]);
    case 'upgrade': return Object.values(state.upgrades).some((grade) => grade >= 5);
    case 'gear': return state.owned.includes(value);
    case 'instance': return state.completed.includes(value);
    case 'dungeons': return state.completed.filter((id) => id.startsWith('dungeon-')).length >= 3;
    case 'tower': return state.towerBest >= 5;
    case 'paths': return state.world.visited.length >= Number(value);
    default: return false;
  }
}

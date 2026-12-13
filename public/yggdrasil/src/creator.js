import { classes, defaultIdentity, gearArt, gifts, identityOf, portraitClass, races, statKeys } from './character.js';
import { gear, spells, stats } from './rpg-content.js';
import { translate as t } from './localization.js';
import { RPG, build } from './rpg.js';

const steps = ['Race', 'Class', 'Finish'];
const pageSize = 4;
const escape = (value) => String(value).replace(/[&<>"']/g, (symbol) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[symbol]));

export function makeCreator(element, onCancel, onBegin) {
  let draft = { ...defaultIdentity };
  let step = 0;
  let page = 0;

  function render(focusId) {
    const preview = new RPG(null, draft).state;
    const maximum = build(preview);
    const race = races[draft.race];
    const origin = classes[draft.origin];
    const options = [races, classes, gifts][step];
    const field = ['race', 'origin', 'gift'][step];
    const entries = Object.entries(options);
    const pages = Math.ceil(entries.length / pageSize);
    const summary = step === 0
      ? Object.entries(race.changes).map(([key, value]) => stats[key][0] + ' ' + (value > 0 ? '+' : '') + value).join(' · ') || 'Balanced attributes'
      : gear[origin.weapon].name + ' · ' + spells[origin.spell].name;
    const cards = entries.slice(page * pageSize, page * pageSize + pageSize).map(([id, item]) => {
      const selected = draft[field] === id;
      const art = step === 0 ? `<span class="ancestry-tile ${portraitClass(id)}" aria-hidden="true"></span>` :
        step === 1 && gearArt[item.weapon] !== undefined ? `<span class="gear-tile gear-cell-${gearArt[item.weapon]}" aria-hidden="true"></span>` : '';
      return `<button type="button" class="origin-choice" id="choose-${id}" data-choice="${id}" aria-pressed="${selected}">
        ${art}<span><strong>${escape(item.name)}</strong><small>${escape(item.lore ?? item.description)}</small></span>
      </button>`;
    }).join('');

    element.innerHTML = `
      <header class="creator-header"><button type="button" id="creator-exit" class="detail-action">${escape(t('Title Menu'))}</button><h1>${escape(t('Create Character'))}</h1></header>
      <div class="creator-body">
        <aside class="creator-preview">
          <div class="creator-portrait ancestry-tile ${portraitClass(draft.race)}" role="img" aria-label="${race.name} portrait"></div>
          <div class="creator-summary"><b>${race.name}</b><strong>${origin.name}</strong><span>${escape(summary)}</span>
            <div class="creator-resources"><span><b>${maximum.health}</b> HP</span><span><b>${maximum.focus}</b> FP</span><span><b>${maximum.stamina}</b> STA</span></div>
          </div>
          <dl class="creator-stats">${statKeys.map((key) => `<div><dt>${stats[key][0]}</dt><dd>${preview.ranks[key]}</dd></div>`).join('')}</dl>
        </aside>
        <section class="creator-form">
          <nav class="creator-steps" aria-label="Character creation steps">${steps.map((name, i) => `<button type="button" id="creator-step-${i}" data-step="${i}" class="detail-action ${i === step ? 'primary' : ''}" ${i === step ? 'aria-current="step"' : ''}>${name}</button>`).join('')}</nav>
          <h2>${step === 0 ? 'Choose a race' : step === 1 ? 'Choose a starting class' : 'Name and keepsake'}</h2>
          ${step === 2 ? `<label class="character-name">Character name <input id="character-name" autocomplete="off" maxlength="24" value="${escape(draft.name)}"></label>` : ''}
          ${pages > 1 ? `<div class="roster-pages"><button type="button" id="creator-prev" data-page="-1" class="detail-action"${page ? '' : ' disabled'}>Previous</button><span>${page + 1}/${pages} · ${entries.length} options</span><button type="button" id="creator-next" data-page="1" class="detail-action"${page + 1 < pages ? '' : ' disabled'}>Next</button></div>` : ''}
          <div class="origin-choices">${cards}</div>
          <div class="creator-bottom">${step ? `<button type="button" class="detail-action" id="creator-back">${escape(t('Back'))}</button>` : ''}
            <button type="button" id="creator-advance" class="detail-action primary">${escape(t(step === 2 ? 'Read Prologue' : 'Continue'))}</button>
          </div>
        </section>
      </div>`;
    if (focusId) {
      const button = element.querySelector('#' + focusId);
      if (button && !button.disabled) button.focus({ preventScroll: true });
    }
  }

  function go(next) {
    step = next;
    page = 0;
    render('creator-step-' + step);
    element.scrollTop = 0;
  }

  element.addEventListener('input', (event) => {
    if (event.target.id === 'character-name') draft.name = event.target.value;
  });
  element.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.id === 'creator-exit') onCancel();
    else if (button.id === 'creator-back') go(step - 1);
    else if (button.id === 'creator-advance' && step === 2) onBegin(identityOf(draft));
    else if (button.id === 'creator-advance') go(step + 1);
    else if (button.dataset.step !== undefined) go(Number(button.dataset.step));
    else if (button.dataset.page) {
      page += Number(button.dataset.page);
      render(button.id);
    } else if (button.dataset.choice) {
      const field = ['race', 'origin', 'gift'][step];
      draft[field] = button.dataset.choice;
      render(button.id);
    }
  });

  return {
    reset() { draft = { ...defaultIdentity }; go(0); },
    snapshot: () => ({ step, page, choices: { ...draft }, races: Object.keys(races).length, classes: Object.keys(classes).length }),
  };
}

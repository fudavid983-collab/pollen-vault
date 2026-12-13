// Render the expedition and its accessible controls.
import { describeCard, enemies, relics, roomKinds } from './catalog.js';
import { cardStats, currentIntent, intentText, MAX_HP, previewHit, roomOf } from './expedition.js';
import { drawChamber, drawGlyph } from './illustration.js';

export const $ = id => document.getElementById(id);
const inks = {Strike:'#ffc196',Guard:'#b4dbae',Seed:'#ead17a',Harvest:'#eac6ff'};
const labels = {
  reward:['SPECIMEN RECOVERY','Choose one card','Add a specimen to your deck or leave the collection as it is.'],
  relic:['WARDEN DEFEATED','Claim an artifact','Choose one permanent advantage for this expedition.'],
  cache:['SEALED SPECIMEN CACHE','A cabinet of relics','Choose one artifact to carry deeper into the vault.'],
  rest:['SAFE CHAMBER','The Grafting Bench','Recover vitality or graft an upgrade onto one card.'],
  map:['ROUTE OPEN','Choose a chamber','Follow either illuminated path on the room map.'],
  won:['EXPEDITION COMPLETE','The Vault Blooms','The Regent has fallen. Your collection will seed a new forest.'],
  lost:['EXPEDITION LOST','The Vault Goes Dark','Your lantern goes out among the roots. A new survey can reclaim the seed bank.']
};

export function cardMarkup(entry, action, index, run) {
  const card = cardStats(entry);
  const preview = run && card.harvest && run.battle.pollen ? previewHit(run,card).damage : null;
  const affordable = !run || card.cost <= run.battle.energy;
  const attributes = action ? `data-action="${action}" data-index="${index}"` : '';
  const tag = action ? 'button' : 'article';
  return `<${tag} class="card ${action ? '' : 'static'} ${affordable ? '' : 'unaffordable'}" data-kind="${card.kind}" ${attributes}>
    <span class="card-top"><span class="card-cost" aria-label="${card.cost} energy">${card.cost}</span><span class="card-kind">${card.kind}</span></span>
    <canvas width="80" height="56" data-glyph="${card.mark}" data-ink="${inks[card.kind]}" aria-hidden="true"></canvas>
    <strong>${card.name}</strong><span class="rules">${describeCard(card)}</span>
    ${preview === null ? '' : `<span class="preview">${preview} damage now</span>`}
    ${run ? `<kbd>${index+1}</kbd>` : ''}
  </${tag}>`;
}

export function paintCards(root = document) {
  root.querySelectorAll('canvas[data-glyph]').forEach(canvas => drawGlyph(canvas,canvas.dataset.glyph));
}

function renderChamber(run) {
  const room = roomOf(run);
  const enemy = enemies[room.enemy];
  const canvas = $('chamber-art');
  const species = room.enemy || (run.phase === 'cache' ? 'orchid' : 'lace');
  if (canvas.dataset.species !== species) {
    canvas.dataset.species = species;
    drawChamber(canvas,species);
  }
  const top = `<div class="topline"><div><span class="eyebrow">SECTOR ${String(room.depth+1).padStart(2,'0')} / 06</span><p>${enemy?.room || (room.kind === 'rest' ? 'Maintenance annex' : 'Specimen repository')}</p></div>
    <span class="tag">${run.phase === 'battle' ? `TURN ${String(run.battle.turn).padStart(2,'0')}` : roomKinds[room.kind].name.toUpperCase()}</span></div>`;
  if (run.phase === 'battle') {
    const battle = run.battle;
    const intent = currentIntent(run);
    $('chamber-content').innerHTML = top + `
      <div class="enemy-profile">
        <span class="eyebrow">${battle.enraged ? 'BOSS · ROYAL FURY' : enemy.sub}</span>
        <h1>${enemy.name}</h1>
        <div class="enemy-stats"><span>♥ <b data-value="enemy-hp">${battle.enemyHp}</b> / ${enemy.hp} HP</span>
          <span class="pollen">✳ <b data-value="pollen">${battle.pollen}</b> Pollen</span>${battle.enemyBlock ? `<span>⬡ ${battle.enemyBlock} block</span>` : ''}</div>
      </div>
      <div class="intent"><span class="intent-icon" aria-hidden="true">${intent.attack ? '✴' : '⬡'}</span>
        <div><span class="eyebrow">ENEMY INTENT · ${intent.label.toUpperCase()}</span><strong>${intentText(intent)}</strong></div></div>`;
    return;
  }
  const [label,title,detail] = labels[run.phase];
  const settled = ['won','lost'].includes(run.phase);
  $('chamber-content').innerHTML = top + `<div class="outcome">
    <span class="eyebrow">${label}</span><h1>${title}</h1><p>${detail}</p>
    ${settled ? `<div class="outcome-tally"><span>${run.tally.battles} ${run.tally.battles === 1 ? 'battle' : 'battles'}</span><span>${run.tally.elites} ${run.tally.elites === 1 ? 'elite' : 'elites'}</span><span>${run.tally.cards} cards played</span></div>` : ''}
  </div>`;
}

export function availableRooms(run) {
  return run.phase === 'map' ? roomOf(run).exits : [];
}

function renderMap(run) {
  const exits = availableRooms(run);
  const current = roomOf(run);
  $('depth').textContent = `${current.depth+1} / 6`;
  $('map').querySelector('.route-nodes').innerHTML = run.map.map(room => {
    const kind = roomKinds[room.kind];
    const available = exits.includes(room.id);
    const active = room.id === current.id;
    const visited = run.cleared.includes(room.id);
    const description = `${kind.name} at depth ${room.depth+1}${room.enemy ? ` · ${enemies[room.enemy].name}` : ''}`;
    return `<button class="node ${active ? 'current' : ''} ${available ? 'available' : ''} ${visited ? 'visited' : ''}"
      data-id="${room.id}" data-action="room" data-kind="${room.kind}" title="${description}" aria-label="${description}"
      ${active ? 'aria-current="step"' : ''} ${available ? '' : 'disabled'}
      style="--x:${16+room.lane*34}%;--y:${91-room.depth*16.4}%;--mx:${6+room.depth*17.6}%;--my:${17+room.lane*33}%">${kind.icon}</button>`;
  }).join('');
  $('map-legend').innerHTML = Object.values(roomKinds).map(kind => `<span><b aria-hidden="true">${kind.icon}</b> ${kind.name}</span>`).join('');
  paintRoutes(run);
}

export function paintRoutes(run) {
  const map = $('map');
  const canvas = map.querySelector('canvas');
  const width = map.clientWidth;
  const height = map.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(width*ratio);
  canvas.height = Math.floor(height*ratio);
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  ctx.scale(ratio,ratio);
  const base = map.getBoundingClientRect();
  const points = {};
  for (const node of map.querySelectorAll('.node')) {
    const rect = node.getBoundingClientRect();
    points[node.dataset.id] = [rect.left-base.left + rect.width/2,rect.top-base.top + rect.height/2];
  }
  const current = roomOf(run).id;
  const available = availableRooms(run);
  for (const room of run.map) {
    for (const to of room.exits) {
      const traveled = run.path.includes(room.id) && run.path.includes(to);
      const offered = room.id === current && available.includes(to);
      ctx.strokeStyle = offered ? '#d6e995' : traveled ? '#a6b378' : '#647157';
      ctx.lineWidth = offered || traveled ? 2.2 : 1.15;
      ctx.setLineDash(offered || traveled ? [] : [3,3]);
      ctx.beginPath();
      ctx.moveTo(...points[room.id]);
      ctx.lineTo(...points[to]);
      ctx.stroke();
    }
  }
}

function stat(label, value, detail = '', special = '') {
  return `<div class="stat ${special}"><span class="eyebrow">${label}</span><strong data-value="${label.toLowerCase()}">${value}</strong>${detail}</div>`;
}

function renderStatus(run) {
  const battle = run.phase === 'battle' ? run.battle : null;
  const energy = battle ? `${battle.energy}/${battle.maxEnergy}` : '—';
  const pips = battle ? `<span class="energy-pips" aria-hidden="true">${'◆'.repeat(battle.energy)}${'◇'.repeat(battle.maxEnergy-battle.energy)}</span>` : '';
  $('status').innerHTML = `<h2>Survey kit</h2><div class="stat-grid">
    ${stat('Vitality',`${run.hp}/${MAX_HP}`,`<span class="meter"><i style="width:${run.hp/MAX_HP*100}%"></i></span>`)}
    ${stat('Energy',energy,pips,'stat-energy')}
    ${stat('Block',battle?.block ?? 0)}
    ${stat('Relics',run.relics.length)}
  </div><div class="relic-bar">${run.relics.length ? run.relics.map((id,index)=>`<button data-action="relicInfo" data-index="${index}" title="${relics[id].effect}">◇ ${relics[id].name}</button>`).join('') : 'Relics are found in caches and elite rooms.'}</div>`;
}

function choice(action, label, title, detail, index = 0) {
  return `<button class="choice" data-action="${action}" data-index="${index}"><span class="eyebrow">${label}</span><strong>${title}</strong><small>${detail}</small></button>`;
}

function renderHand(run) {
  const battle = run.phase === 'battle' ? run.battle : null;
  $('piles').innerHTML = `<button data-action="deck" data-value="deck">Deck <b>${run.deck.length}</b></button>${battle ?
    `<button data-action="draw">Draw <b>${battle.draw.length}</b></button><button data-action="discard">Spent <b>${battle.discard.length}</b></button>` : ''}`;
  let heading, content, decision, columns;
  if (battle) {
    heading = 'Your hand';
    content = battle.hand.map((entry,index) => cardMarkup(entry,'card',index,run));
    columns = Math.max(5,content.length);
    if (!content.length) content = ['<p>Hand empty. End your turn to draw again.</p>'];
    decision = '<p>Plant <b>Pollen</b>, then spend it with a <b>Harvest</b> card.</p><button class="primary" data-action="end">End turn <kbd>Space</kbd></button>';
  } else if (run.phase === 'reward') {
    heading = 'Draft a card';
    columns = 3;
    content = run.options.map((id,index)=>cardMarkup({id,up:false},'reward',index));
    decision = '<p>Pick a specimen to add it to your deck for the rest of the run.</p><button class="primary" data-action="skip">Skip draft</button>';
  } else if (['relic','cache'].includes(run.phase)) {
    heading = 'Choose a relic';
    columns = run.options.length;
    content = run.options.map((id,index)=>choice('relic','ARTIFACT',relics[id].name,relics[id].effect,index));
    decision = '<p>Relics persist for the rest of this expedition.</p>';
  } else if (run.phase === 'rest') {
    heading = 'Use the bench';
    columns = 2;
    content = [choice('heal','REST','Recover','Restore up to 18 vitality.'),choice('graft','UPGRADE','Graft a card','Choose one card for a permanent upgrade.')];
    decision = '<p>The bench has resources for one action.</p>';
  } else if (run.phase === 'map') {
    heading = 'Plan your route';
    content = availableRooms(run).map((id,index)=>{
      const room = run.map.find(entry => entry.id===id);
      const enemy = enemies[room.enemy];
      return choice('exit',roomKinds[room.kind].name,enemy?.room || (room.kind==='rest' ? 'Grafting Bench' : 'Specimen Cache'),enemy?.name || (room.kind==='rest' ? 'Recover or upgrade' : 'Choose a relic'),index);
    });
    columns = content.length;
    decision = '<p>Choose a route here or use the highlighted nodes on the map.</p>';
  } else {
    heading = 'Survey record';
    columns = 2;
    content = [choice('retry','SAME SEED','Retry expedition','Keep the chambers and the starting shuffle.'),choice('fresh','NEW SEED','Chart a new route','Shuffle the vault, rewards and cards.')];
    decision = `<p>${run.tally.turns} turns · ${run.tally.damage} total damage · ${run.deck.length} cards in deck · ${run.relics.length} relics</p>`;
  }
  $('hand-heading').textContent = heading;
  $('hand-category').textContent = battle ? 'ACTIVE SPECIMENS' : 'EXPEDITION';
  $('hand').style.setProperty('--columns',columns);
  $('hand').innerHTML = content.join('');
  $('decision').innerHTML = decision;
  paintCards($('hand'));
}

export function render(run, muted) {
  document.body.dataset.phase = run.phase;
  $('seed').textContent = `EXPEDITION ${run.seed.toString(16).toUpperCase().padStart(8,'0')}`;
  $('sound').textContent = muted ? 'Sound off' : 'Sound on';
  $('sound').setAttribute('aria-pressed',String(!muted));
  renderChamber(run);
  renderMap(run);
  renderStatus(run);
  renderHand(run);
  const notes = run.log.length ? run.log.slice(0,3) : ['No combat activity in this chamber.'];
  $('journal').replaceChildren(...notes.map(note => {
    const item = document.createElement('li');
    item.textContent = note;
    return item;
  }));
}

export function guideContent() {
  return `<p>Delve through six chambers and defeat the Gilded Regent. Vitality carries between rooms. Winning a battle restores 4 vitality. A bench restores up to 18 or upgrades a single card.</p>
  <p><b>Combat.</b> Click a card or press <kbd>1</kbd>–<kbd>8</kbd>. Energy refills every turn. Unspent cards go to the discard pile, which shuffles into the draw pile when it runs out. Press <kbd>Space</kbd> or click End turn to resolve the enemy’s displayed intent.</p>
  <p><b>Build a combo.</b> Pollen stays on the enemy across turns, up to 12. Harvest spends every stack for bonus damage. Molt sheds Pollen. Block ends at the start of your next turn.</p>
  <p><b>Choose your route.</b> Wins offer a card draft. Elites also offer relics. A cache offers a relic without combat. Use <kbd>Tab</kbd> and <kbd>Enter</kbd> for buttons, <kbd>D</kbd> for your deck, and <kbd>?</kbd> for this guide.</p>`;
}

export function deckContent(entries, graft = false) {
  if (!entries.length) return '<p>This pile is empty.</p>';
  return `<div class="dialog-cards">${entries.map((entry,index) => cardMarkup(entry,graft && !entry.up ? 'upgrade' : '',index)).join('')}</div>`;
}

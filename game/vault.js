// Browser entry point: input, feedback and local saves.
import { relics } from './catalog.js';
import { chooseReward, DEFAULT_SEED, endTurn, enterRoom, newRun, playCard, takeRelic, useRest } from './expedition.js';
import { $, availableRooms, deckContent, guideContent, paintCards, paintRoutes, render } from './interface.js';

const saveKey = 'pollen-vault-v1';
const querySeed = new URLSearchParams(location.search).get('seed');
const explicitSeed = querySeed !== null && /^\d{1,10}$/.test(querySeed);
let run = explicitSeed ? newRun(Number(querySeed) >>> 0) : loadRun() ?? newRun(DEFAULT_SEED,true);
let muted = true;
let audio;

function loadRun() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    return saved?.version === 1 && saved.run?.map?.length && saved.run?.path?.length ? saved.run : null;
  } catch {
    return null;
  }
}

function saveRun() {
  if (explicitSeed) return;
  try { localStorage.setItem(saveKey,JSON.stringify({version:1,run})); } catch { /* Private storage can be unavailable. */ }
}

function sound(kind) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(()=>{});
  const tones = { hit:[198,128], grow:[523,698], turn:[330,245], fall:[220,130], clear:[392,523,659,784], toggle:[392,523] };
  const frequencies = tones[kind];
  if (!frequencies) return;
  const start = audio.currentTime;
  frequencies.forEach((frequency,index)=>{
    const time = start + index*.065;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = kind === 'hit' ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.001,time);
    envelope.gain.exponentialRampToValueAtTime(.09,time+.02);
    envelope.gain.exponentialRampToValueAtTime(.001,time+.19);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time+.2);
  });
}

function feedback(event, previous) {
  if (!event) return;
  sound(previous === 'battle' && ['reward','won'].includes(run.phase) ? 'clear' : event.kind);
  if (event.kind === 'hit' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const art = $('chamber-art');
    art.getAnimations().forEach(animation => animation.cancel());
    art.animate([{transform:'translateX(0)'},{transform:'translateX(4px)',filter:'brightness(1.16)'},
      {transform:'translateX(-2px)'},{transform:'translateX(0)'}],{duration:180});
  }
  const float = document.createElement('b');
  float.textContent = event.message;
  $('impact').replaceChildren(float);
  const clear = () => float.remove();
  float.addEventListener('animationend',clear,{once:true});
  setTimeout(clear,800);
}

function openDialog(title, body) {
  $('reference-title').textContent = title;
  $('reference-body').innerHTML = body;
  paintCards($('reference-body'));
  if (!$('reference').open) $('reference').showModal();
}

function start(fresh) {
  if ($('reference').open) $('reference').close();
  const seed = fresh ? crypto.getRandomValues(new Uint32Array(1))[0] : run.seed;
  run = newRun(seed,!fresh && run.curatedOpening);
  $('impact').replaceChildren();
}

function openPile(key,title) {
  const entries = key === 'deck' ? run.deck : run.battle?.[key] ?? [];
  const detail = key === 'draw' ? '<p>Remaining draw cards, grouped by name.</p>' : '';
  const list = key === 'draw' ? [...entries].sort((a,b)=>(a.id+Number(a.up)).localeCompare(b.id+Number(b.up))) : entries;
  openDialog(`${title} · ${entries.length}`,detail + deckContent(list));
}

function act(action, button) {
  const index = Number(button?.dataset.index);
  const previous = run.phase;
  const retainFocus = button && document.activeElement === button;
  let event;
  switch (action) {
    case 'card': event = playCard(run,index); break;
    case 'end': event = endTurn(run); break;
    case 'room': enterRoom(run,button.dataset.id); break;
    case 'exit': enterRoom(run,availableRooms(run)[index]); break;
    case 'reward': chooseReward(run,index); break;
    case 'skip': chooseReward(run,-1); break;
    case 'relic': takeRelic(run,index); break;
    case 'heal': useRest(run,-1); break;
    case 'upgrade': useRest(run,index); $('reference').close(); break;
    case 'retry': start(false); break;
    case 'fresh': start(true); break;
    case 'graft': return openDialog('Graft one card','<p>Gain +3 damage or block, +1 Pollen applied, and +1 bonus damage per Pollen as applicable.</p>' + deckContent(run.deck,true));
    case 'deck': return openPile('deck','Deck');
    case 'draw': return openPile('draw','Draw pile');
    case 'discard': return openPile('discard','Spent cards');
    case 'help': return openDialog('Field guide', guideContent());
    case 'reset': return openDialog('Start a new expedition?', '<p>The new survey replaces your current expedition.</p><div class="dialog-actions"><button class="primary" data-action="fresh">New seed</button><button class="primary" data-action="retry">Retry this seed</button></div>');
    case 'relicInfo': {
      const relic = relics[run.relics[index]];
      return openDialog(relic.name,`<p>${relic.effect}</p>`);
    }
    case 'sound':
      muted = !muted;
      sound('toggle');
      break;
    default: return;
  }
  render(run,muted);
  feedback(event,previous);
  if (retainFocus && !button.isConnected) {
    const target = previous === run.phase && action === 'card'
      ? document.querySelector(`[data-action="card"][data-index="${index}"]`) ?? document.querySelector('[data-action="end"]')
      : (run.phase === 'battle' ? document.querySelector('[data-action="end"]') : $('hand').querySelector('button'));
    target?.focus({preventScroll:true});
  }
  saveRun();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]:not(:disabled)');
  if (button) act(button.dataset.action,button);
});

document.addEventListener('keydown',event=>{
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || $('reference').open) return;
  if (event.key === '?' || (event.shiftKey && event.code === 'Slash') || event.key === 'F1') {
    event.preventDefault();
    act('help');
  } else if (event.key.toLowerCase() === 'd') {
    event.preventDefault();
    act('deck');
  } else if (run.phase === 'battle' && /^[1-8]$/.test(event.key)) {
    event.preventDefault();
    const card = document.querySelector(`[data-action="card"][data-index="${Number(event.key)-1}"]`);
    if (card) act('card',card);
  } else if (run.phase === 'battle' && event.code === 'Space') {
    event.preventDefault();
    act('end');
  }
});

new ResizeObserver(()=>paintRoutes(run)).observe($('map'));
render(run,muted);

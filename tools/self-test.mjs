import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { bestTurn, bestReward } from './test-strategy.mjs';
import {
  cardStats, chooseReward, DEFAULT_SEED, endTurn, enterRoom, newRun, playCard, roomOf, takeRelic, useRest
} from '../game/expedition.js';
import { staticServer } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const chrome = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const directory = resolve(process.env.GAME_DIR ?? 'game');
const server = staticServer(directory).listen(0,'127.0.0.1');
await once(server,'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const allowed = new Set(['/','/vault.css','/vault.js','/catalog.js','/expedition.js','/interface.js','/illustration.js']);
const browser = await chromium.launch({ executablePath:chrome, headless:true, args:['--no-proxy-server'] });
await mkdir('screenshots',{recursive:true});
const results = [];

async function shoot(page,name) {
  const path = join('screenshots',name);
  const viewport = page.viewportSize();
  assert(Math.min(viewport.width,viewport.height) >= 480);
  assert(Math.max(viewport.width,viewport.height) <= 1280);
  await page.screenshot({path,type:'jpeg',quality:91,animations:'disabled',scale:'css'});
  assert((await stat(path)).size <= 262144);
}

async function play({name,viewport,touch=false,lose=false,capture=false,opening=false,right=true,seed}) {
  const context = await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page = await context.newPage();
  const errors = [], requests = [], badResponses = [], runtimeRequests = [];
  let booted = false;
  const breadcrumbs = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{ if (message.type()==='error' || message.type()==='warning') errors.push(message.text()); });
  page.on('response',response=>{if (!response.ok()) badResponses.push(response.url());});
  page.on('requestfailed',request=>errors.push(`Failed resource: ${request.url()}`));
  await context.route('**/*',async route=>{
    const url = new URL(route.request().url());
    requests.push(url.pathname);
    if (booted) runtimeRequests.push(route.request().url());
    if (url.origin !== origin || !allowed.has(url.pathname)) return route.abort();
    return route.continue();
  });

  async function activate(selector) {
    const target = page.locator(selector);
    await (touch ? target.tap() : target.click());
  }

  async function verify(run) {
    assert.equal(await page.locator('body').getAttribute('data-phase'),run.phase);
    assert.equal(await page.locator('[data-value="vitality"]').textContent(),`${run.hp}/66`);
    assert.equal(await page.locator('[data-value="deck"] b').textContent(),String(run.deck.length));
    assert.equal(await page.locator('#map .current').getAttribute('data-id'),roomOf(run).id);
    if (run.phase !== 'battle') return;
    const battle = run.battle;
    assert.equal(await page.locator('[data-value="enemy-hp"]').textContent(),String(battle.enemyHp));
    assert.equal(await page.locator('[data-value="energy"]').textContent(),`${battle.energy}/${battle.maxEnergy}`);
    assert.equal(await page.locator('[data-value="pollen"]').textContent(),String(battle.pollen));
    const names = await page.locator('#hand .card strong').allTextContents();
    assert.deepEqual(names,battle.hand.map(entry=>cardStats(entry).name));
  }

  async function verifyLayout() {
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));
    assert(await page.locator('.intent strong').isVisible());
    assert(await page.locator('#map .node').count() === 12);
    assert(await page.locator('#hand .card').count() >= 5);
    for (const selector of ['#chamber-art','#map canvas','#hand .card:first-child canvas']) {
      assert(await page.locator(selector).evaluate(canvas => {
        const pixels = canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data;
        return pixels.some((channel,index) => index % 4 === 3 && channel !== 0);
      }), `Expected artwork in ${selector}`);
    }
  }

  try {
    const query = seed === undefined ? '' : `?seed=${seed}`;
    await page.goto(origin + '/' + query,{waitUntil:'networkidle'});
    booted = true;
    await context.setOffline(true);
    const run = newRun(seed ?? DEFAULT_SEED,seed === undefined);
    await verify(run);
    await verifyLayout();
    if (opening) await shoot(page,'01-nursery.jpg');

    if (!touch && !lose) {
      await page.keyboard.press('d');
      assert.equal(await page.locator('#reference').isVisible(),true);
      assert.equal(await page.locator('#reference .card').count(),run.deck.length);
      await page.keyboard.press('Escape');
      await page.keyboard.press('Shift+/');
      assert.match(await page.locator('#reference-title').textContent(),/Field guide/);
      await page.keyboard.press('Escape');
      await activate('[data-action="sound"]');
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
      await page.keyboard.press('3');
      playCard(run,2);
      await verify(run);
      assert.equal(run.battle.pollen,2);
    }

    let step = 0;
    while (!['lost','won'].includes(run.phase) && step++ < 150) {
      if (run.phase === 'battle') {
        const room = roomOf(run);
        if (capture && touch && room.kind === 'boss' && run.battle.turn===1) {
          await page.evaluate(()=>window.scrollTo(0,0));
          await shoot(page,'02-regent-mobile.jpg');
        }
        for (const index of lose ? [] : bestTurn(run)) {
          if (!touch && step % 2) await page.keyboard.press(String(index+1));
          else await activate(`#hand [data-action="card"][data-index="${index}"]`);
          playCard(run,index);
          await verify(run);
          if (run.phase !== 'battle') break;
        }
        if (run.phase === 'battle') {
          if (!touch && step % 2) await page.keyboard.press('Space');
          else await activate('[data-action="end"]');
          endTurn(run);
        } else breadcrumbs.push(`${room.id}:${run.hp}hp`);
      } else if (run.phase === 'reward') {
        const index = bestReward(run);
        if (index < 0) await activate('#decision [data-action="skip"]');
        else await activate(`#hand [data-action="reward"][data-index="${index}"]`);
        chooseReward(run,index);
      } else if (['relic','cache'].includes(run.phase)) {
        const order = ['comb','moss','bell','amber'];
        const pick = order.find(id=>run.options.includes(id));
        const index = run.options.indexOf(pick);
        await activate(`#hand [data-action="relic"][data-index="${index}"]`);
        takeRelic(run,index);
      } else if (run.phase === 'map') {
        const desired = right ? ['right','specimen','lower','forge','heart'] : ['left','restore','middle','atrium','heart'];
        const exits = roomOf(run).exits;
        const id = exits.find(exit=>desired.includes(exit));
        assert(id);
        if (touch) await activate(`[data-action="exit"][data-index="${exits.indexOf(id)}"]`);
        else await activate(`#map .available[data-id="${id}"]`);
        enterRoom(run,id);
      } else if (run.phase === 'rest') {
        if (right || run.hp < 46) {
          await activate('[data-action="heal"]');
          useRest(run,-1);
        } else {
          const index = run.deck.findIndex(entry=>entry.id==='snap');
          await activate('[data-action="graft"]');
          await activate(`#reference [data-action="upgrade"][data-index="${index}"]`);
          useRest(run,index);
          assert.equal(run.deck[index].up,true);
        }
      }
      await verify(run);
    }
    assert.equal(run.phase,lose ? 'lost' : 'won',breadcrumbs.join(' '));
    const upgrades = run.deck.filter(entry=>entry.up).length;
    if (!right && !lose) assert.equal(upgrades,1);
    if (capture && !touch) {
      await page.evaluate(()=>window.scrollTo(0,0));
      await shoot(page,lose ? '04-expedition-lost.jpg' : '03-vault-blooms.jpg');
    }

    if (lose) {
      await activate('[data-action="retry"]');
      await verify(newRun(run.seed,run.curatedOpening));
    } else if (seed === undefined) {
      booted = false;
      await context.setOffline(false);
      await page.reload({waitUntil:'networkidle'});
      booted = true;
      await verify(run);
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(badResponses,[]);
    assert.deepEqual(runtimeRequests,[]);
    assert.deepEqual([...new Set(requests)].sort(),[...allowed].sort());
    const row = { name, viewport, phase:run.phase, hp:run.hp, path:run.path, relics:run.relics, upgrades, tally:run.tally, localBootFiles:new Set(requests).size, gameplayRequests:runtimeRequests.length, consoleErrors:errors.length };
    console.log(JSON.stringify(row));
    results.push(row);
  } finally {
    if (errors.length || badResponses.length) console.error({errors,badResponses});
    await context.close();
  }
}

try {
  const capture = !process.argv.includes('--verify-only');
  await play({name:'Desktop keyboard and mouse victory',viewport:{width:1280,height:880},capture,opening:capture});
  await play({name:'Mobile touch victory and graft',viewport:{width:520,height:1080},capture,touch:true,right:false,seed:71218});
  await play({name:'Compact mobile touch victory',viewport:{width:390,height:844},touch:true,right:true,seed:81579});
  await play({name:'Desktop defeat and retry',viewport:{width:1280,height:880},capture,lose:true});
  await mkdir('.q18-tools',{recursive:true});
  await writeFile('.q18-tools/test-results.json',JSON.stringify(results,null,2)+'\n');
} finally {
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

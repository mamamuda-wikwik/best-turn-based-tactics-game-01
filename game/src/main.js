// EMBERFALL entry point: input, turn flow, abilities, enemy phase, staged shots.
import { isMuted, setMuted, sfx } from './audio.js';
import { planEnemyTurn } from './ai.js';
import { BUTTONS, draw, pixelToTile, tileCenter } from './render.js';
import {
  activeUnit, advanceTurn, applyDamage, checkEnd, combatPreview, createBattle,
  dist, key, living, log, pathTo, reachableTiles, terrainAt, unitAt, unitById,
} from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
let state = createBattle(seed);
let generation = 0;
const ui = { mouse: null, muted: false };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const inButton = (b, p) => p && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function banner(text, ms = 1500) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}
function floater(unit, text, color, size = 24) {
  const c = tileCenter(unit.x, unit.y);
  state.floaters.push({ x: c.x, y: c.y - 58, text, color, size, life: 1.25 });
}
function burst(unit, color, n = 16) {
  const c = tileCenter(unit.x, unit.y);
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2, v = 30 + state.rng() * 95;
    state.particles.push({
      x: c.x, y: c.y - 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55,
      life: 0.55 + state.rng() * 0.5, color, size: 1.8 + state.rng() * 2.8,
    });
  }
}

async function animateMove(unit, path, gen) {
  for (const step of path.slice(1)) {
    const fromX = unit.px, fromY = unit.py;
    const frames = 9;
    for (let i = 1; i <= frames; i++) {
      if (gen !== generation) return;
      unit.px = fromX + (step.x - fromX) * (i / frames);
      unit.py = fromY + (step.y - fromY) * (i / frames) - Math.sin((i / frames) * Math.PI) * 0.12;
      await sleep(16);
    }
    unit.x = step.x; unit.y = step.y; unit.px = step.x; unit.py = step.y;
  }
}

async function strike(attacker, defender, gen, isCounter = false) {
  const preview = combatPreview(state, attacker, defender);
  const ranged = dist(attacker, defender) > 1;
  if (ranged) {
    sfx.shoot();
    const a = tileCenter(attacker.x, attacker.y), b = tileCenter(defender.x, defender.y);
    const shot = { x1: a.x, y1: a.y - 18, x2: b.x, y2: b.y - 18, t: 0, color: attacker.color };
    state.projectiles.push(shot);
    for (let i = 0; i <= 10; i++) { shot.t = i / 10; await sleep(22); if (gen !== generation) return; }
    state.projectiles = state.projectiles.filter((p) => p !== shot);
  } else {
    sfx.swing();
    attacker.lungeX = Math.sign(defender.x - attacker.x) * 16;
    attacker.lungeY = Math.sign(defender.y - attacker.y) * 12;
    await sleep(150);
    attacker.lungeX = 0; attacker.lungeY = 0;
  }
  const roll = state.rng() * 100;
  if (roll > preview.hit) {
    sfx.miss();
    floater(defender, 'MISS', '#d9d2ea', 21);
    log(state, `${attacker.name} ${ranged ? 'shoots at' : 'swings at'} ${defender.name} — miss (${preview.hit}% to hit).`);
    await sleep(340);
    return;
  }
  const crit = state.rng() * 100 < preview.crit;
  const damage = crit ? Math.round(preview.damage * 1.5) : preview.damage;
  const result = applyDamage(state, defender, damage, attacker.name);
  sfx.hit();
  burst(defender, crit ? '#ffd76e' : '#ff8a70', crit ? 26 : 16);
  floater(defender, crit ? `CRIT -${damage}` : `-${damage}`, crit ? '#ffd76e' : '#ffffff', crit ? 28 : 24);
  if (result.absorbed) floater(defender, `⛨ absorbed ${result.absorbed}`, '#9adcff', 15);
  log(state, `${attacker.name} hits ${defender.name} for ${damage}${crit ? ' (crit!)' : ''}.`);
  if (attacker.classKey === 'hexer' && defender.alive) {
    defender.burn = Math.max(defender.burn, 2);
    floater(defender, '🔥 burning', '#ffb35c', 16);
  }
  if (result.killed) { sfx.down(); burst(defender, defender.color, 30); }
  await sleep(430);
  if (gen !== generation || checkEnd(state)) return;
  if (!isCounter && preview.canCounter && defender.alive) {
    log(state, `${defender.name} counters!`);
    banner(`${defender.name} counters!`, 800);
    await strike(defender, attacker, gen, true);
  }
}

async function maybeAutoEnd(gen) {
  const unit = activeUnit(state);
  if (unit && unit.team === 'hero' && unit.moved && (unit.acted || unit.abilityUsed)) {
    await sleep(320);
    if (gen === generation && state.mode === 'play') await finishTurn(gen);
  }
}

async function heroMove(unit, tile, budget, gen) {
  const reach = reachableTiles(state, unit, budget);
  const node = reach.get(key(tile.x, tile.y));
  if (!node || node.cost === 0) return false;
  state.busy = true;
  sfx.move();
  await animateMove(unit, pathTo(reach, tile.x, tile.y), gen);
  state.busy = false;
  state.pathPreview = [];
  if (terrainAt(unit.x, unit.y).burn) {
    unit.burn = Math.max(unit.burn, 1);
    floater(unit, '🔥 vent!', '#ffb35c', 17);
    log(state, `${unit.name} ends on an ember vent and catches fire.`);
  }
  log(state, `${unit.name} moves to ${terrainAt(unit.x, unit.y).name.toLowerCase()}.`);
  return true;
}

async function useAbilityOn(unit, targetTile, gen) {
  const target = targetTile ? unitAt(state, targetTile.x, targetTile.y) : null;
  if (unit.classKey === 'warden') {
    unit.shield += 8;
    let allies = 0;
    for (const ally of living(state, 'hero')) {
      if (ally.id !== unit.id && dist(unit, ally) === 1) { ally.shield += 4; allies++; floater(ally, '⛨ +4', '#9adcff', 17); }
    }
    floater(unit, '⛨ +8 shield', '#9adcff', 20);
    burst(unit, '#9adcff', 18);
    sfx.shield();
    log(state, `${unit.name} raises Shield Wall (+8${allies ? `, ${allies} ally covered` : ''}).`);
  } else if (unit.classKey === 'archer') {
    if (!target || target.team !== 'foe' || dist(unit, target) > 4) return false;
    state.busy = true;
    const a = tileCenter(unit.x, unit.y), b = tileCenter(target.x, target.y);
    const shot = { x1: a.x, y1: a.y - 20, x2: b.x, y2: b.y - 18, t: 0, color: '#ffb35c' };
    state.projectiles.push(shot); sfx.shoot();
    for (let i = 0; i <= 10; i++) { shot.t = i / 10; await sleep(22); }
    state.projectiles = state.projectiles.filter((p) => p !== shot);
    if (state.rng() * 100 <= 90) {
      applyDamage(state, target, 6, 'volley');
      if (target.alive) target.burn = Math.max(target.burn, 2);
      floater(target, '-6 🔥', '#ffb35c', 24);
      burst(target, '#ffb35c', 22); sfx.burn();
      log(state, `${unit.name}'s Ember Volley burns ${target.name} for 6.`);
    } else { floater(target, 'MISS', '#d9d2ea', 21); sfx.miss(); log(state, `${unit.name}'s volley misses ${target.name}.`); }
    state.busy = false;
  } else if (unit.classKey === 'tidecaller') {
    if (!target || target.team !== 'hero' || dist(unit, target) > 3) return false;
    const healed = Math.min(11, target.maxHp - target.hp);
    target.hp += healed;
    state.stats.heals += healed;
    floater(target, `+${healed} HP`, '#7dffb0', 23);
    burst(target, '#4fd8c8', 20); sfx.heal();
    log(state, `${unit.name} mends ${target.name} for ${healed} HP.`);
  } else if (unit.classKey === 'runner') {
    if (!targetTile) return false;
    const moved = await heroMove(unit, targetTile, 4, gen);
    if (!moved) return false;
    burst(unit, '#ffe066', 18);
    log(state, `${unit.name} spark-dashes across the isle.`);
  }
  unit.abilityUsed = true;
  unit.acted = unit.classKey !== 'runner';
  state.abilityMode = false;
  checkEnd(state);
  await maybeAutoEnd(gen);
  return true;
}

async function runEnemy(unit, gen) {
  state.busy = true;
  banner(`${unit.name} the ${unit.title} acts`, 950);
  sfx.turn();
  await sleep(520);
  if (gen !== generation || state.mode !== 'play') return;
  const plan = planEnemyTurn(state, unit);
  if (plan.dest.x !== unit.x || plan.dest.y !== unit.y) {
    const reach = reachableTiles(state, unit);
    if (reach.has(key(plan.dest.x, plan.dest.y))) {
      sfx.move();
      await animateMove(unit, pathTo(reach, plan.dest.x, plan.dest.y), gen);
      log(state, `${unit.name} advances to ${terrainAt(unit.x, unit.y).name.toLowerCase()}.`);
    }
  }
  unit.moved = true;
  await sleep(220);
  if (gen !== generation || state.mode !== 'play') return;
  const target = plan.target && plan.target.alive && dist(unit, plan.target) <= unit.rng
    ? plan.target
    : living(state, 'hero').filter((h) => dist(unit, h) <= unit.rng)
      .sort((a, b) => a.hp - b.hp)[0];
  if (target) await strike(unit, target, gen);
  else log(state, `${unit.name} cannot reach a lantern-keeper yet.`);
  unit.acted = true;
  state.busy = false;
  await sleep(300);
  if (gen === generation && state.mode === 'play') await finishTurn(gen);
}

async function finishTurn(gen) {
  if (state.mode !== 'play') return;
  const next = advanceTurn(state);
  state.inspectId = null;
  state.previewId = null;
  state.pathPreview = [];
  if (state.mode === 'victory') { sfx.win(); return; }
  if (state.mode === 'defeat') { sfx.lose(); return; }
  if (!next) return;
  if (next.team === 'foe') await runEnemy(next, gen);
  else {
    banner(`${next.name} — your move`, 950);
    sfx.turn();
  }
}

function startBattle() {
  generation++;
  const gen = generation;
  state = createBattle(seed);
  state.mode = 'play';
  const first = activeUnit(state);
  banner(`${first.name} acts first — speed wins`, 1600);
  if (first.team === 'foe') runEnemy(first, gen);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  ui.mouse = canvasPoint(event);
  const tile = pixelToTile(ui.mouse.x, ui.mouse.y);
  state.hover = tile;
  state.hoverUnit = tile ? unitAt(state, tile.x, tile.y) || null : null;
  const unit = activeUnit(state);
  state.pathPreview = [];
  if (tile && unit?.team === 'hero' && !unit.moved && !state.busy && state.mode === 'play') {
    const reach = reachableTiles(state, unit, state.abilityMode && unit.classKey === 'runner' ? 4 : unit.mov);
    if (reach.has(key(tile.x, tile.y))) state.pathPreview = pathTo(reach, tile.x, tile.y);
  }
});

canvas.addEventListener('click', async (event) => {
  const p = canvasPoint(event);
  const gen = generation;
  if (state.help) { state.help = false; return; }
  if (inButton(BUTTONS.mute, p)) {
    setMuted(!isMuted()); ui.muted = isMuted(); return;
  }
  if (inButton(BUTTONS.help, p)) { state.help = true; return; }
  if (state.mode === 'title') { if (inButton(BUTTONS.start, p)) startBattle(); return; }
  if (state.mode === 'victory' || state.mode === 'defeat') {
    if (inButton(BUTTONS.again, p)) startBattle();
    return;
  }
  const unit = activeUnit(state);
  if (!unit || unit.team !== 'hero' || state.busy) return;
  if (inButton(BUTTONS.end, p)) { sfx.select(); await finishTurn(gen); return; }
  if (inButton(BUTTONS.ability, p)) {
    if (unit.abilityUsed || unit.acted) return;
    sfx.select();
    if (unit.classKey === 'warden') await useAbilityOn(unit, null, gen);
    else {
      state.abilityMode = !state.abilityMode;
      banner(state.abilityMode ? `${unit.ability}: pick a target` : 'Ability cancelled', 1100);
    }
    return;
  }
  const tile = pixelToTile(p.x, p.y);
  if (!tile) return;
  const clicked = unitAt(state, tile.x, tile.y);
  if (state.abilityMode) {
    const ok = await useAbilityOn(unit, tile, gen);
    if (!ok) banner('Not a valid ability target', 900);
    return;
  }
  if (clicked && clicked.team === 'foe') {
    if (unit.acted) { banner('Already acted this turn', 900); return; }
    if (dist(unit, clicked) > unit.rng) {
      state.previewId = clicked.id;
      banner(`${clicked.name} is out of range — move first`, 1100);
      return;
    }
    state.busy = true;
    unit.acted = true;
    await strike(unit, clicked, gen);
    state.busy = false;
    if (checkEnd(state)) { sfx.win(); return; }
    await maybeAutoEnd(gen);
    return;
  }
  if (clicked && clicked.team === 'hero') {
    state.inspectId = clicked.id;
    sfx.select();
    return;
  }
  if (!unit.moved) {
    const moved = await heroMove(unit, tile, unit.mov, gen);
    if (moved) { unit.moved = true; await maybeAutoEnd(gen); }
    else banner('That tile is out of reach', 850);
  }
});

window.addEventListener('keydown', async (event) => {
  const gen = generation;
  const k = event.key.toLowerCase();
  if (k === 'tab') {
    event.preventDefault();
    const heroes = living(state, 'hero');
    if (!heroes.length) return;
    const idx = heroes.findIndex((h) => h.id === state.inspectId);
    state.inspectId = heroes[(idx + 1) % heroes.length].id;
    sfx.select();
  } else if (k === 'm') { setMuted(!isMuted()); ui.muted = isMuted(); }
  else if (k === 'h') state.help = !state.help;
  else if (k === 'escape') { state.help = false; state.abilityMode = false; state.inspectId = null; }
  else if (k === 'r') startBattle();
  else if (k === 'enter' || k === ' ') {
    event.preventDefault();
    if (state.mode !== 'play') startBattle();
    else if (activeUnit(state)?.team === 'hero' && !state.busy) await finishTurn(gen);
  } else if (k === 'e') {
    if (state.mode === 'play' && activeUnit(state)?.team === 'hero' && !state.busy) await finishTurn(gen);
  }
});

// --- staged scenes for screenshots: ?shot=title|battle|preview|victory&seed=7
function place(classKey, occurrence, x, y, hp) {
  const unit = state.units.filter((u) => u.classKey === classKey)[occurrence];
  unit.x = x; unit.y = y; unit.px = x; unit.py = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}
function setOrder(units) {
  state.order = units.map((u) => u.id);
  state.turnIndex = 0;
}
function stageBattle() {
  state.mode = 'play'; state.round = 3;
  const archer = place('archer', 0, 4, 4, 19);
  const warden = place('warden', 0, 5, 3, 27);
  const runner = place('runner', 0, 6, 5, 24);
  const tide = place('tidecaller', 0, 3, 6, 22);
  const brute = place('brute', 0, 5, 2, 26);
  const huskA = place('husk', 0, 6, 2, 14); huskA.burn = 2;
  const huskB = place('husk', 1, 3, 0, 9);
  const spitter = place('spitter', 0, 3, 1, 18);
  const shade = place('shade', 0, 8, 2, 15);
  const hexer = place('hexer', 0, 9, 1, 20);
  warden.shield = 6;
  setOrder([archer, shade, runner, spitter, tide, huskA, warden, hexer, huskB, brute]);
  state.hover = { x: brute.x, y: brute.y };
  state.hoverUnit = brute;
  state.previewId = brute.id;
  state.log = [
    'Bram raises Shield Wall on the lantern bridge.',
    'Sera\'s Ember Volley sets a Husk burning.',
    'The Cinder Brute lumbers toward the bridge…',
    'Sera to move — blue tiles, red weapon range.',
  ];
  floater(huskA, '-6 🔥', '#ffb35c', 22);
}
function stagePreview() {
  state.mode = 'play'; state.round = 4;
  const warden = place('warden', 0, 5, 3, 24);
  const archer = place('archer', 0, 1, 4, 17);
  const runner = place('runner', 0, 7, 4, 20);
  const tide = place('tidecaller', 0, 4, 6, 22);
  const brute = place('brute', 0, 5, 2, 7);
  const huskA = place('husk', 0, 6, 2, 11);
  const huskB = place('husk', 1, 2, 1, 16);
  const spitter = place('spitter', 0, 8, 1, 13);
  const shade = place('shade', 0, 9, 4, 15);
  const hexer = place('hexer', 0, 7, 1, 20);
  warden.moved = true; warden.shield = 4;
  setOrder([warden, shade, runner, spitter, archer, huskA, tide, hexer, huskB, brute]);
  state.hover = { x: brute.x, y: brute.y };
  state.hoverUnit = brute;
  state.previewId = brute.id;
  state.log = [
    'Pip spark-dashes behind the Gloam Shade.',
    'Nami mends Sera for 9 HP from the tide pool.',
    'Bram holds the bridge — the Brute is reeling.',
    'Preview checked: the next strike ends it.',
  ];
  floater(brute, 'HP 7', '#ffd76e', 20);
}
function stageVictory() {
  state.mode = 'victory'; state.round = 6;
  place('warden', 0, 5, 3, 18);
  place('archer', 0, 1, 4, 14);
  place('runner', 0, 6, 2, 20);
  place('tidecaller', 0, 4, 4, 22);
  for (const foe of living(state, 'foe')) { foe.alive = false; foe.hp = 0; }
  state.stats = { dealt: 118, taken: 46, kills: 6, heals: 21, turns: 34 };
  state.order = living(state, 'hero').map((u) => u.id);
  state.log = ['The last wraith gutters out like a candle.', 'Dawn reaches the Ashen Isles.'];
}
const shot = params.get('shot');
if (shot === 'battle') stageBattle();
else if (shot === 'preview') stagePreview();
else if (shot === 'victory') stageVictory();
else if (shot === 'play') { state.mode = 'play'; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt * 0.75; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3.2);
  draw(ctx, state, ui, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void unitById;

// Battle state and rules: initiative order, movement BFS, combat maths.
import { CLASSES, COLS, DEPLOYMENT, MAP_ROWS, ROWS, TERRAIN } from './config.js';
import { makeRng } from './rng.js';

export const key = (x, y) => `${x},${y}`;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (x, y) => TERRAIN[MAP_ROWS[y][x]];
export const tileChar = (x, y) => MAP_ROWS[y][x];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let nextId = 1;
export function makeUnit(classKey, team, x, y) {
  const c = CLASSES[classKey];
  return {
    id: nextId++, classKey, team, x, y, px: x, py: y,
    name: c.name, title: c.title, maxHp: c.hp, hp: c.hp,
    atk: c.atk, def: c.def, mov: c.mov, rng: c.rng, spd: c.spd,
    color: c.color, dark: c.dark, ability: c.ability, abilityText: c.abilityText,
    shield: 0, burn: 0, moved: false, acted: false, abilityUsed: false,
    alive: true, flash: 0, lungeX: 0, lungeY: 0,
  };
}

export function createBattle(seed = 7) {
  nextId = 1;
  const units = DEPLOYMENT.map(([k, team, x, y]) => makeUnit(k, team, x, y));
  const state = {
    seed, rng: makeRng(seed), units, round: 1, mode: 'title',
    order: [], turnIndex: 0, hover: null, hoverUnit: null,
    abilityMode: false, inspectId: null, busy: false, help: false,
    log: ['The ash wraiths cross the lantern bridge. Hold the isle!'],
    floaters: [], particles: [], projectiles: [], pathPreview: [],
    stats: { dealt: 0, taken: 0, kills: 0, heals: 0, turns: 0 },
    message: '', messageUntil: 0,
  };
  rebuildOrder(state);
  return state;
}

// Initiative: fastest acts first, heroes win ties, stable within a round.
export function rebuildOrder(state) {
  state.order = state.units.filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.team === b.team ? a.id - b.id : a.team === 'hero' ? -1 : 1))
    .map((u) => u.id);
  state.turnIndex = 0;
}

export const unitById = (state, id) => state.units.find((u) => u.id === id);
export const activeUnit = (state) => unitById(state, state.order[state.turnIndex]);
export const unitAt = (state, x, y) =>
  state.units.find((u) => u.alive && u.x === x && u.y === y);
export const living = (state, team) => state.units.filter((u) => u.alive && u.team === team);

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}

// Dijkstra over terrain costs; other units block, enemies also block passing.
export function reachableTiles(state, unit, budget = unit.mov) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(x, y);
      if (t.blocks) continue;
      const occupant = unitAt(state, x, y);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      const old = best.get(key(x, y));
      if (!old || cost < old.cost) {
        best.set(key(x, y), { x, y, cost, from: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  return best;
}

export function pathTo(reach, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && reach.has(k)) {
    const node = reach.get(k);
    path.unshift({ x: node.x, y: node.y });
    k = node.from;
  }
  return path;
}

// Tiles a unit could strike from where it stands (Manhattan ring, no friendly fire).
export function attackTiles(unit, fromX = unit.x, fromY = unit.y, range = unit.rng) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (d >= 1 && d <= range) tiles.push({ x, y });
  }
  return tiles;
}

// Cover: standing beside a rock or in a tide pool blunts incoming shots.
export function coverBonus(state, unit) {
  let bonus = terrainAt(unit.x, unit.y).def || 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = unit.x + dx, y = unit.y + dy;
    if (inBoard(x, y) && tileChar(x, y) === 'r') bonus += 1;
  }
  return bonus;
}

// The exact numbers the preview panel shows — combat rolls against these.
export function combatPreview(state, attacker, defender) {
  const high = terrainAt(attacker.x, attacker.y).atk || 0;
  const damage = Math.max(1, attacker.atk + high - defender.def - coverBonus(state, defender));
  const hit = Math.max(55, Math.min(97,
    84 + (terrainAt(attacker.x, attacker.y).hit || 0)
    - (terrainAt(defender.x, defender.y).def || 0) * 4
    - (dist(attacker, defender) > 1 ? 4 : 0)));
  const crit = 10;
  const canCounter = defender.alive && dist(attacker, defender) <= defender.rng && damage < defender.hp + defender.shield;
  const counterDamage = canCounter
    ? Math.max(1, Math.round((defender.atk - attacker.def - coverBonus(state, attacker)) / 2))
    : 0;
  return { damage, hit, crit, canCounter, counterDamage, lethal: damage >= defender.hp + defender.shield };
}

export function applyDamage(state, target, amount, sourceLabel) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const dealt = amount - absorbed;
  target.hp -= dealt;
  target.flash = 1;
  if (target.team === 'foe') state.stats.dealt += amount; else state.stats.taken += amount;
  if (target.hp <= 0 && target.alive) {
    target.hp = 0;
    target.alive = false;
    if (target.team === 'foe') state.stats.kills++;
    log(state, `${target.name} the ${target.title} is snuffed out.`);
    return { dealt, absorbed, killed: true };
  }
  return { dealt, absorbed, killed: false, sourceLabel };
}

export function checkEnd(state) {
  if (living(state, 'foe').length === 0) { state.mode = 'victory'; return true; }
  if (living(state, 'hero').length === 0) { state.mode = 'defeat'; return true; }
  return false;
}

// Advance initiative; a fresh round resets everyone and ticks burn/vents.
export function advanceTurn(state) {
  if (checkEnd(state)) return null;
  for (let guard = 0; guard < 40; guard++) {
    state.turnIndex++;
    if (state.turnIndex >= state.order.length) {
      state.round++;
      for (const u of state.units) { u.moved = false; u.acted = false; u.abilityUsed = false; }
      rebuildOrder(state);
      log(state, `— Round ${state.round} —`);
    }
    const unit = activeUnit(state);
    if (!unit || !unit.alive) continue;
    unit.moved = false; unit.acted = false; unit.abilityUsed = false;
    state.abilityMode = false;
    state.stats.turns++;
    if (unit.burn > 0) {
      unit.burn--;
      const r = applyDamage(state, unit, 3, 'burn');
      log(state, `${unit.name} burns for 3${r.killed ? ' and falls' : ''}.`);
      if (!unit.alive) { if (checkEnd(state)) return null; continue; }
    }
    if (terrainAt(unit.x, unit.y).burn && unit.alive) {
      log(state, `${unit.name} stands on an ember vent — move off it!`);
    }
    return unit;
  }
  return null;
}

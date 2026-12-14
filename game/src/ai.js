// Enemy brain: score every reachable tile against every hero it could hit,
// preferring kills, wounded targets, high ground and cover, avoiding vents.
import { combatPreview, dist, living, reachableTiles, terrainAt } from './state.js';

export function planEnemyTurn(state, unit) {
  const heroes = living(state, 'hero');
  if (!heroes.length) return { dest: { x: unit.x, y: unit.y }, target: null };
  const reach = reachableTiles(state, unit);
  let best = null;

  for (const tile of reach.values()) {
    const ghost = { ...unit, x: tile.x, y: tile.y };
    let tileScore = -tile.cost * 0.15;
    const t = terrainAt(tile.x, tile.y);
    if (t.atk) tileScore += 3;            // high ground
    if (t.def) tileScore += t.def * 1.4;  // cover / tide pool / bridge
    if (t.burn) tileScore -= 9;           // never camp on a vent
    // Drift toward the nearest hero even when nothing is in range yet.
    const nearest = Math.min(...heroes.map((h) => dist(ghost, h)));
    tileScore -= nearest * 1.6;

    let target = null;
    let targetScore = -Infinity;
    for (const hero of heroes) {
      if (dist(ghost, hero) > unit.rng) continue;
      const preview = combatPreview(state, ghost, hero);
      let s = preview.damage * (preview.hit / 100) * 2;
      if (preview.lethal) s += 40;
      s += (1 - hero.hp / hero.maxHp) * 8;         // finish the wounded
      if (hero.classKey === 'tidecaller') s += 4;  // silence the healer
      if (preview.canCounter) s -= preview.counterDamage * 0.8;
      if (s > targetScore) { targetScore = s; target = hero; }
    }
    const total = tileScore + (target ? 20 + targetScore : 0);
    if (!best || total > best.total) best = { total, dest: { x: tile.x, y: tile.y }, target };
  }
  return best;
}

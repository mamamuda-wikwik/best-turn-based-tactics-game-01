# 🔥 EMBERFALL — Lanterns of the Ashen Isles

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![make.fun rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mamamuda-wikwik/best-turn-based-tactics-game-01/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![make.fun reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mamamuda-wikwik/best-turn-based-tactics-game-01/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600/leaderboard)

A complete turn-based tactics game in vanilla JavaScript and canvas — no
libraries, no network, no build step. Four lantern-keepers hold a floating
isle against six ash wraiths. The map ends: snuff out the whole wraith force
before your heroes fall.

![Mid-battle: move range, weapon range and turn order](screenshots/1-battle.jpg)
![Damage preview before a lethal strike](screenshots/2-preview.jpg)
![Title screen](screenshots/3-title.jpg)
![Victory: the isle stays lit](screenshots/4-victory.jpg)

## How to play

Units act one at a time in **speed order** (the turn-order bar at the top).
On a hero's turn:

1. **Move** — click a blue tile. The white dots preview the exact path;
   terrain costs apply (tide pools cost 2, rocks and the ash channel block,
   the lantern bridge is the only crossing).
2. **Strike** — red tiles are weapon range. Hover a wraith to see the exact
   **damage / hit % / crit / counter** preview, then click to attack.
   You may attack first and move after, or move then attack.
3. **Ability** — one per turn: Bram's *Shield Wall*, Sera's *Ember Volley*
   (sets foes burning), Nami's *Lantern Mend* (heal), Pip's *Spark Dash*.
4. **End Turn** — button, `Enter`, or `E`. The wraiths then act with their
   own AI: they hunt wounded heroes, silence the healer, take high ground
   and cover, and avoid ember vents.

Terrain matters: high ground grants +2 ATK and +10 hit, tide pools and the
bridge grant DEF, standing beside a cover rock blunts damage, and ember
vents set you burning. Burning units take damage at the start of their turn.

Keys: `Tab` inspect hero · `E`/`Enter` end turn · `Esc` cancel ·
`M` mute · `R` restart · `H` help. Add `?seed=42` for a different battle;
the same seed always replays the same rolls.

## The forces

| Lantern-keepers | Role | Ash wraiths | Threat |
| --- | --- | --- | --- |
| Bram, Warden | Melee tank, shield wall | Cinder Brute | Slow, enormous hits |
| Sera, Ember Archer | Range 3, burning volley | Gloam Shade | Fast back-line hunter |
| Nami, Tidecaller | Healer, range 2 | Ash Spitter | Ranged |
| Pip, Spark Runner | Fastest, dash flank | Hex Lantern | Sets heroes burning |
|  |  | Ash Husk ×2 | Wraith infantry |

## Features

- Initiative turn order with a live portrait bar, round counter and objective
- Dijkstra movement over terrain costs, path preview, move + attack overlays
- Exact combat preview (damage, hit, crit, counter, lethal warning) and
  floating damage numbers, MISS feedback, particles and projectiles
- Four hero classes with distinct silhouettes, weapons and abilities;
  five wraith types with a scoring AI (kills, wounded targets, terrain)
- Status effects: shield, burning; terrain: high ground, tide pools,
  cover rocks, ember vents, ash channel, lantern bridge
- Combat log, unit inspector, help overlay, victory/defeat screens with stats
- Synthesised WebAudio SFX (no audio files), mute toggle
- Seeded RNG, staged screenshot scenes (`?shot=title|battle|preview|victory`)
- Hand-drawn canvas art: dusk sky, floating isles, glowing lanterns

## Run it

```sh
node serve.ts        # http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`.
`node main.ts` writes the make.fun hand-in (`game/`, `screenshots/`,
`dossier.json`) to `MAKEFUN_OUTPUT_DIR` or `/output`.

## Layout

- `game/src/config.js` — map, terrain rules, class roster
- `game/src/state.js` — initiative, movement BFS, combat maths
- `game/src/ai.js` — enemy planning (tile + target scoring)
- `game/src/render.js` — all canvas art and HUD
- `game/src/main.js` — input, turn flow, abilities, staged shots
- `game/src/audio.js`, `game/src/rng.js` — synth SFX, seeded RNG

MIT © 2026 ilham / mamamuda-wikwik

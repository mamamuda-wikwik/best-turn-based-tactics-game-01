// All canvas art: dusk sky, floating isle, terrain, unit figures and HUD.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { tileHash } from './rng.js';
import {
  activeUnit, attackTiles, combatPreview, key, living, reachableTiles,
  terrainAt, tileChar, unitAt, unitById,
} from './state.js';

export const PANEL_X = 744;
export const BUTTONS = {
  ability: { x: PANEL_X + 16, y: 268, w: 232, h: 46 },
  end: { x: PANEL_X + 260, y: 268, w: 232, h: 46 },
  start: { x: 490, y: 548, w: 300, h: 56 },
  again: { x: 490, y: 520, w: 300, h: 54 },
  mute: { x: 1152, y: 10, w: 44, h: 34 },
  help: { x: 1204, y: 10, w: 44, h: 34 },
};
export const tileCenter = (x, y) => ({
  x: BOARD_X + x * TILE + TILE / 2,
  y: BOARD_Y + y * TILE + TILE / 2,
});
export function pixelToTile(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

const INK = '#f5eedd';
const DIM = '#c9bfe0';
const PANEL = 'rgba(26,20,46,0.92)';
const GOLD = '#f2b04e';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = PANEL) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(242,176,78,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 15, color = INK, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size = 14, color = DIM, lh = 19) {
  ctx.font = `500 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = s.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`).width > maxW && line) {
      text(ctx, line, x, yy, size, color, 'left', 500); yy += lh; line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', 500);
  return yy + lh;
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#171233'); g.addColorStop(0.45, '#35245e');
  g.addColorStop(0.78, '#7a3b5e'); g.addColorStop(1, '#c96f4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  // stars + moon
  for (let i = 0; i < 90; i++) {
    const x = tileHash(i, 3) * 1280, y = tileHash(i, 7) * 300;
    ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(time / 900 + i));
    ctx.fillStyle = '#fff6dd';
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;
  const moon = ctx.createRadialGradient(1180, 66, 6, 1180, 66, 70);
  moon.addColorStop(0, 'rgba(255,240,200,0.95)'); moon.addColorStop(0.35, 'rgba(255,220,160,0.35)');
  moon.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(1180, 66, 70, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffeec4'; ctx.beginPath(); ctx.arc(1180, 66, 24, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(210,180,140,0.5)';
  ctx.beginPath(); ctx.arc(1171, 58, 5, 0, 7); ctx.arc(1189, 74, 4, 0, 7); ctx.fill();
  // distant floating isles
  for (const [x, y, w] of [[70, 96, 150], [1050, 150, 190], [560, 70, 110], [180, 660, 220], [980, 680, 260]]) {
    ctx.fillStyle = 'rgba(24,17,48,0.55)';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w * 0.18, y + w * 0.34); ctx.lineTo(x - w * 0.1, y + w * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,110,0.8)';
    ctx.fillRect(x - 3, y - 9, 6, 8);
  }
  // drifting embers
  for (let i = 0; i < 42; i++) {
    const speed = 12 + tileHash(i, 11) * 26;
    const x = (tileHash(i, 13) * 1280 + time / 60 * (4 + tileHash(i, 17) * 8)) % 1280;
    const y = 720 - ((tileHash(i, 19) * 720 + time / 1000 * speed) % 720);
    ctx.globalAlpha = 0.35 + 0.5 * tileHash(i, 23);
    ctx.fillStyle = i % 3 ? '#ffb35c' : '#ff7a59';
    ctx.beginPath(); ctx.arc(x, y, 1.4 + tileHash(i, 29) * 2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const TILE_FILL = {
  '.': ['#3d7a5c', '#357052'], h: ['#a9824f', '#9a7443'], w: ['#2b6f8e', '#25647f'],
  '^': ['#5c3a3a', '#523333'], r: ['#4a5d54', '#42544b'], '~': ['#241a2e', '#1e1628'],
  b: ['#8a6238', '#7d5830'],
};

function drawTile(ctx, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const ch = tileChar(x, y);
  const fills = TILE_FILL[ch];
  ctx.fillStyle = fills[(x + y) % 2];
  ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
  const h1 = tileHash(x, y, 1), h2 = tileHash(x, y, 2), h3 = tileHash(x, y, 3);
  if (ch === '.') {
    ctx.strokeStyle = 'rgba(190,255,190,0.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const gx = px + 8 + tileHash(x, y, 10 + i) * 48, gy = py + 14 + tileHash(x, y, 20 + i) * 40;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 7); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 6); ctx.stroke();
    }
    if (h1 > 0.62) { ctx.fillStyle = '#ffd9ec'; ctx.beginPath(); ctx.arc(px + 12 + h2 * 40, py + 12 + h3 * 40, 2.6, 0, 7); ctx.fill(); }
  } else if (ch === 'h') {
    ctx.fillStyle = 'rgba(255,226,160,0.5)';
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 50); ctx.lineTo(px + 32, py + 16); ctx.lineTo(px + 54, py + 50);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.moveTo(px + 25, py + 27); ctx.lineTo(px + 32, py + 16); ctx.lineTo(px + 39, py + 27); ctx.lineTo(px + 32, py + 31); ctx.closePath(); ctx.fill();
    text(ctx, '+ATK', px + 32, py + 57, 9, 'rgba(255,240,200,0.85)', 'center', 700);
  } else if (ch === 'w') {
    ctx.strokeStyle = 'rgba(180,240,255,0.65)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 16 + Math.sin(time / 500 + x + i) * 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy); ctx.quadraticCurveTo(px + 20, wy - 5, px + 32, wy);
      ctx.quadraticCurveTo(px + 44, wy + 5, px + 56, wy); ctx.stroke();
    }
  } else if (ch === '^') {
    const glow = ctx.createRadialGradient(px + 32, py + 34, 2, px + 32, py + 34, 30);
    glow.addColorStop(0, `rgba(255,${140 + Math.floor(50 * Math.sin(time / 220 + x))},40,0.95)`);
    glow.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = glow; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 46); ctx.lineTo(px + 26, py + 32); ctx.lineTo(px + 34, py + 42); ctx.lineTo(px + 50, py + 22);
    ctx.moveTo(px + 26, py + 32); ctx.lineTo(px + 22, py + 18); ctx.stroke();
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(255,110,60,0.55)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 20 + h1 * 24); ctx.lineTo(px + 24, py + 26 + h2 * 18); ctx.lineTo(px + 44, py + 18 + h3 * 26); ctx.lineTo(px + 60, py + 30);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,160,90,0.8)';
    ctx.beginPath(); ctx.arc(px + 14 + h2 * 36, py + 16 + h1 * 32, 1.8, 0, 7); ctx.fill();
  } else if (ch === 'b') {
    ctx.fillStyle = '#a87c46';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3, py + 5 + i * 15, TILE - 6, 11);
    ctx.strokeStyle = 'rgba(70,45,20,0.7)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) ctx.strokeRect(px + 3, py + 5 + i * 15, TILE - 6, 11);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(px + 8, py + 8, 3.4, 0, 7); ctx.arc(px + 56, py + 8, 3.4, 0, 7);
    ctx.arc(px + 8, py + 56, 3.4, 0, 7); ctx.arc(px + 56, py + 56, 3.4, 0, 7); ctx.fill();
  } else if (ch === 'r') {
    ctx.fillStyle = '#8d99a6';
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 52); ctx.lineTo(px + 18, py + 24); ctx.lineTo(px + 34, py + 12);
    ctx.lineTo(px + 50, py + 26); ctx.lineTo(px + 55, py + 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aeb9c4';
    ctx.beginPath();
    ctx.moveTo(px + 18, py + 24); ctx.lineTo(px + 34, py + 12); ctx.lineTo(px + 40, py + 34); ctx.lineTo(px + 26, py + 40);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,60,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px + 34, py + 12); ctx.lineTo(px + 34, py + 50); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawBoard(ctx, state, time) {
  const bw = COLS * TILE, bh = ROWS * TILE;
  // island cliff + shadow
  ctx.fillStyle = 'rgba(10,6,24,0.45)';
  ctx.beginPath(); ctx.ellipse(BOARD_X + bw / 2, BOARD_Y + bh + 44, bw * 0.46, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a4a';
  ctx.beginPath();
  ctx.moveTo(BOARD_X - 6, BOARD_Y + bh - 4); ctx.lineTo(BOARD_X + bw + 6, BOARD_Y + bh - 4);
  ctx.lineTo(BOARD_X + bw * 0.72, BOARD_Y + bh + 40); ctx.lineTo(BOARD_X + bw * 0.5, BOARD_Y + bh + 52);
  ctx.lineTo(BOARD_X + bw * 0.26, BOARD_Y + bh + 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4c3860';
  ctx.beginPath();
  ctx.moveTo(BOARD_X - 6, BOARD_Y + bh - 4); ctx.lineTo(BOARD_X + bw * 0.5, BOARD_Y + bh - 4);
  ctx.lineTo(BOARD_X + bw * 0.5, BOARD_Y + bh + 52); ctx.lineTo(BOARD_X + bw * 0.26, BOARD_Y + bh + 38);
  ctx.closePath(); ctx.fill();
  rr(ctx, BOARD_X - 7, BOARD_Y - 7, bw + 14, bh + 14, 12);
  ctx.fillStyle = '#241a3e'; ctx.fill();
  ctx.strokeStyle = 'rgba(242,176,78,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, x, y, time);
  drawRanges(ctx, state, time);
}

function rangeOverlay(ctx, tiles, fill, stroke) {
  for (const t of tiles) {
    const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
    ctx.fillStyle = fill; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.6;
    ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
  }
}

function drawRanges(ctx, state, time) {
  const unit = activeUnit(state);
  if (state.mode !== 'play' || !unit || !unit.alive) return;
  if (unit.team === 'hero' && !state.busy) {
    if (state.abilityMode) {
      const range = unit.classKey === 'archer' ? 4 : unit.classKey === 'tidecaller' ? 3 : unit.classKey === 'runner' ? 4 : 0;
      if (range) rangeOverlay(ctx, attackTiles(unit, unit.x, unit.y, range),
        'rgba(190,110,255,0.30)', 'rgba(220,170,255,0.9)');
    } else {
      // Attack ring first (red), movement over it (bright cyan): overlap reads purple.
      if (!unit.acted) {
        rangeOverlay(ctx, attackTiles(unit), 'rgba(255,60,60,0.30)', 'rgba(255,110,100,0.95)');
      }
      if (!unit.moved) {
        const reach = reachableTiles(state, unit);
        const tiles = [...reach.values()].filter((t) => t.cost > 0);
        rangeOverlay(ctx, tiles, 'rgba(50,190,255,0.46)', 'rgba(170,235,255,0.98)');
        for (const t of tiles) {
          ctx.fillStyle = 'rgba(240,252,255,0.95)';
          ctx.beginPath(); ctx.arc(BOARD_X + t.x * TILE + TILE / 2, BOARD_Y + t.y * TILE + TILE - 9, 2.6, 0, 7); ctx.fill();
        }
      }
    }
  }
  // path preview dots
  if (state.pathPreview.length > 1) {
    ctx.fillStyle = '#ffffff';
    for (const p of state.pathPreview) {
      const c = tileCenter(p.x, p.y);
      ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, 7); ctx.fill();
    }
  }
  if (state.hover) {
    const px = BOARD_X + state.hover.x * TILE, py = BOARD_Y + state.hover.y * TILE;
    ctx.strokeStyle = `rgba(255,255,255,${0.65 + 0.3 * Math.sin(time / 160)})`;
    ctx.lineWidth = 2.6; ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
}

// One figure, drawn from shapes; silhouette + weapon carry the class.
export function drawFigure(ctx, unit, cx, cy, s = 1, time = 0) {
  const bob = Math.sin(time / 420 + unit.id * 1.7) * 1.6 * s;
  const big = unit.classKey === 'brute' ? 1.28 : unit.classKey === 'runner' || unit.classKey === 'shade' ? 0.92 : 1;
  const k = s * big;
  ctx.save();
  ctx.translate(cx, cy + bob);
  // lantern glow
  const glow = ctx.createRadialGradient(0, -8 * k, 2, 0, -8 * k, 40 * k);
  glow.addColorStop(0, unit.team === 'hero' ? 'rgba(255,205,110,0.42)' : 'rgba(190,130,255,0.34)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -8 * k, 40 * k, 0, 7); ctx.fill();
  // shadow + team ring
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 24 * k, 19 * k, 6 * k, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = unit.team === 'hero' ? '#57e6d9' : '#ff5d7a';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath(); ctx.ellipse(0, 23 * k, 20 * k, 7 * k, 0, 0, 7); ctx.stroke();
  // cloak body
  const body = ctx.createLinearGradient(0, -18 * k, 0, 24 * k);
  body.addColorStop(0, unit.color); body.addColorStop(1, unit.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-13 * k, 22 * k); ctx.quadraticCurveTo(-15 * k, -6 * k, -7 * k, -14 * k);
  ctx.lineTo(7 * k, -14 * k); ctx.quadraticCurveTo(15 * k, -6 * k, 13 * k, 22 * k);
  ctx.quadraticCurveTo(0, 27 * k, -13 * k, 22 * k); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,30,0.55)'; ctx.lineWidth = 1.4 * s; ctx.stroke();
  // belt + lantern at the hip
  ctx.fillStyle = 'rgba(30,20,40,0.75)'; ctx.fillRect(-11 * k, 6 * k, 22 * k, 4 * k);
  ctx.fillStyle = '#ffe9a8'; rr(ctx, 9 * k, 9 * k, 7 * k, 9 * k, 2 * k); ctx.fill();
  ctx.strokeStyle = '#6e4a16'; ctx.stroke();
  // head
  ctx.fillStyle = unit.team === 'hero' ? '#f2c49b' : '#d9d2ea';
  ctx.beginPath(); ctx.arc(0, -21 * k, 9.5 * k, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,30,0.5)'; ctx.stroke();
  const eye = unit.team === 'hero' ? '#2b2038' : '#ffdf6b';
  ctx.fillStyle = eye;
  ctx.beginPath(); ctx.arc(-3.4 * k, -21 * k, 1.5 * k, 0, 7); ctx.arc(3.4 * k, -21 * k, 1.5 * k, 0, 7); ctx.fill();
  drawClassGear(ctx, unit, k);
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -4 * k, 24 * k, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawClassGear(ctx, unit, k) {
  ctx.lineCap = 'round';
  const steel = '#cfd8e3', wood = '#7a5230';
  switch (unit.classKey) {
    case 'warden': // horned helm, tower shield, sword
      ctx.fillStyle = '#9aa7b5';
      ctx.beginPath(); ctx.arc(0, -24 * k, 10.5 * k, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(-9 * k, -27 * k); ctx.quadraticCurveTo(-17 * k, -30 * k, -16 * k, -37 * k);
      ctx.moveTo(9 * k, -27 * k); ctx.quadraticCurveTo(17 * k, -30 * k, 16 * k, -37 * k); ctx.stroke();
      ctx.fillStyle = '#b8641e'; rr(ctx, -24 * k, -12 * k, 15 * k, 30 * k, 4 * k); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2 * k; ctx.stroke();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(-16.5 * k, 3 * k, 4 * k, 0, 7); ctx.fill();
      ctx.strokeStyle = steel; ctx.lineWidth = 3.4 * k;
      ctx.beginPath(); ctx.moveTo(13 * k, 2 * k); ctx.lineTo(24 * k, -18 * k); ctx.stroke();
      break;
    case 'archer': // hood + tall bow
      ctx.fillStyle = unit.dark;
      ctx.beginPath(); ctx.moveTo(-11 * k, -16 * k); ctx.quadraticCurveTo(0, -38 * k, 11 * k, -16 * k);
      ctx.quadraticCurveTo(0, -24 * k, -11 * k, -16 * k); ctx.fill();
      ctx.strokeStyle = wood; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.arc(17 * k, -8 * k, 17 * k, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2 * k;
      const bx = 17 * k + Math.cos(1.25) * 17 * k, by = Math.sin(1.25) * 17 * k;
      ctx.beginPath(); ctx.moveTo(bx, -8 * k - by); ctx.lineTo(bx, -8 * k + by); ctx.stroke();
      ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 2.4 * k;
      ctx.beginPath(); ctx.moveTo(4 * k, -8 * k); ctx.lineTo(26 * k, -8 * k); ctx.stroke();
      break;
    case 'tidecaller': // circlet, wave hair, staff with orb
      ctx.strokeStyle = '#2b8f9e'; ctx.lineWidth = 5 * k;
      ctx.beginPath(); ctx.moveTo(-9 * k, -27 * k); ctx.quadraticCurveTo(-14 * k, -8 * k, -10 * k, 6 * k);
      ctx.moveTo(9 * k, -27 * k); ctx.quadraticCurveTo(14 * k, -8 * k, 10 * k, 6 * k); ctx.stroke();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6 * k;
      ctx.beginPath(); ctx.arc(0, -26 * k, 9 * k, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(16 * k, 20 * k); ctx.lineTo(19 * k, -26 * k); ctx.stroke();
      const orb = ctx.createRadialGradient(19 * k, -31 * k, 1, 19 * k, -31 * k, 10 * k);
      orb.addColorStop(0, '#d8fff8'); orb.addColorStop(1, 'rgba(79,216,200,0.15)');
      ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(19 * k, -31 * k, 9 * k, 0, 7); ctx.fill();
      break;
    case 'runner': // cap, scarf, dagger
      ctx.fillStyle = unit.dark;
      ctx.beginPath(); ctx.arc(0, -25 * k, 10 * k, Math.PI, 0); ctx.fill();
      ctx.fillRect(2 * k, -27 * k, 13 * k, 3.4 * k);
      ctx.strokeStyle = '#ff7a59'; ctx.lineWidth = 4.4 * k;
      ctx.beginPath(); ctx.moveTo(-6 * k, -13 * k); ctx.quadraticCurveTo(-20 * k, -8 * k, -24 * k, 2 * k); ctx.stroke();
      ctx.strokeStyle = steel; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(13 * k, 4 * k); ctx.lineTo(23 * k, -6 * k); ctx.stroke();
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, -2 * k, 4.4 * k, 0, 7); ctx.fill();
      break;
    case 'brute': // horns, pauldrons, maul
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4 * k;
      ctx.beginPath(); ctx.moveTo(-8 * k, -28 * k); ctx.quadraticCurveTo(-20 * k, -34 * k, -19 * k, -44 * k);
      ctx.moveTo(8 * k, -28 * k); ctx.quadraticCurveTo(20 * k, -34 * k, 19 * k, -44 * k); ctx.stroke();
      ctx.fillStyle = '#5e2a2a';
      ctx.beginPath(); ctx.arc(-15 * k, -12 * k, 8 * k, 0, 7); ctx.arc(15 * k, -12 * k, 8 * k, 0, 7); ctx.fill();
      ctx.strokeStyle = wood; ctx.lineWidth = 3.6 * k;
      ctx.beginPath(); ctx.moveTo(15 * k, 6 * k); ctx.lineTo(26 * k, -16 * k); ctx.stroke();
      ctx.fillStyle = '#8d99a6'; rr(ctx, 19 * k, -26 * k, 15 * k, 12 * k, 3 * k); ctx.fill();
      break;
    case 'spitter': // acid sac + snout
      ctx.fillStyle = '#c6f28a';
      ctx.beginPath(); ctx.arc(-13 * k, -16 * k, 8 * k, 0, 7); ctx.fill();
      ctx.fillStyle = '#9be15d';
      ctx.beginPath(); ctx.moveTo(4 * k, -18 * k); ctx.lineTo(17 * k, -14 * k); ctx.lineTo(4 * k, -10 * k); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eaffb0'; ctx.beginPath(); ctx.arc(18 * k, -14 * k, 3 * k, 0, 7); ctx.fill();
      break;
    case 'shade': // pointed hood, twin blades
      ctx.fillStyle = unit.dark;
      ctx.beginPath(); ctx.moveTo(-11 * k, -14 * k); ctx.lineTo(0, -42 * k); ctx.lineTo(11 * k, -14 * k);
      ctx.quadraticCurveTo(0, -22 * k, -11 * k, -14 * k); ctx.fill();
      ctx.strokeStyle = steel; ctx.lineWidth = 2.8 * k;
      ctx.beginPath(); ctx.moveTo(-13 * k, 4 * k); ctx.lineTo(-23 * k, -8 * k);
      ctx.moveTo(13 * k, 4 * k); ctx.lineTo(23 * k, -8 * k); ctx.stroke();
      break;
    case 'hexer': // lantern hat + cursed flame
      ctx.fillStyle = '#3a2a4a'; rr(ctx, -9 * k, -42 * k, 18 * k, 14 * k, 3 * k); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8 * k; ctx.stroke();
      ctx.fillStyle = '#ff9de2'; ctx.beginPath(); ctx.arc(0, -35 * k, 4.6 * k, 0, 7); ctx.fill();
      ctx.strokeStyle = wood; ctx.lineWidth = 2.8 * k;
      ctx.beginPath(); ctx.moveTo(15 * k, 18 * k); ctx.lineTo(18 * k, -20 * k); ctx.stroke();
      ctx.fillStyle = '#ff6ec7'; ctx.beginPath(); ctx.arc(18 * k, -25 * k, 5.4 * k, 0, 7); ctx.fill();
      break;
    default: // husk: tattered hood + claws
      ctx.fillStyle = unit.dark;
      ctx.beginPath(); ctx.moveTo(-12 * k, -12 * k); ctx.quadraticCurveTo(-10 * k, -36 * k, 2 * k, -34 * k);
      ctx.quadraticCurveTo(13 * k, -30 * k, 11 * k, -12 * k); ctx.quadraticCurveTo(0, -20 * k, -12 * k, -12 * k); ctx.fill();
      ctx.strokeStyle = '#e6def5'; ctx.lineWidth = 2.4 * k;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * 13 * k, 4 * k); ctx.lineTo(sx * 20 * k, 12 * k);
        ctx.moveTo(sx * 13 * k, 8 * k); ctx.lineTo(sx * 19 * k, 17 * k); ctx.stroke();
      }
  }
}

function drawUnit(ctx, state, unit, time) {
  if (!unit.alive) return;
  const c = tileCenter(unit.px, unit.py);
  const active = activeUnit(state)?.id === unit.id && state.mode === 'play';
  if (active) {
    ctx.strokeStyle = `rgba(255,215,110,${0.75 + 0.25 * Math.sin(time / 180)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 24, 27, 10, 0, 0, 7); ctx.stroke();
    text(ctx, '▼', c.x, c.y - 52 + Math.sin(time / 200) * 3, 17, '#ffd76e', 'center', 800);
  }
  ctx.globalAlpha = unit.acted && !active ? 0.72 : 1;
  drawFigure(ctx, unit, c.x + unit.lungeX, c.y + unit.lungeY, 1, time);
  ctx.globalAlpha = 1;
  // HP bar + status pips
  const w = 46, x = c.x - w / 2, y = c.y - 46;
  rr(ctx, x - 1, y - 1, w + 2, 9, 4); ctx.fillStyle = 'rgba(12,8,24,0.85)'; ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  rr(ctx, x, y, w * frac, 7, 3);
  ctx.fillStyle = unit.team === 'hero' ? (frac > 0.35 ? '#57e6a9' : '#ffb35c') : '#ff5d7a';
  ctx.fill();
  if (unit.shield > 0) text(ctx, `⛨${unit.shield}`, c.x - 16, y - 9, 11, '#9adcff', 'center', 800);
  if (unit.burn > 0) text(ctx, '🔥', c.x + 17, y - 9, 11, '#ffb35c', 'center', 800);
  if (unit.acted && state.mode === 'play') text(ctx, '✓', c.x + 24, c.y + 18, 15, '#a9f2c8', 'center', 800);
}

function drawTopBar(ctx, state, ui) {
  panel(ctx, 16, 8, 1248, 44, 'rgba(20,15,40,0.9)');
  text(ctx, '🔥 EMBERFALL', 34, 31, 21, GOLD, 'left', 800);
  text(ctx, 'Lanterns of the Ashen Isles', 196, 31, 14, DIM, 'left', 600);
  const foes = living(state, 'foe').length, heroes = living(state, 'hero').length;
  text(ctx, foes > 0
    ? `Objective: defeat all ${foes} ash wraiths  ·  Heroes standing: ${heroes}/4`
    : `Objective complete — the isle stays lit  ·  Heroes standing: ${heroes}/4`,
    640, 31, 15.5, INK, 'center', 700);
  text(ctx, `ROUND ${state.round}`, 1032, 31, 16, '#ffd76e', 'center', 800);
  drawButton(ctx, BUTTONS.mute, ui.muted ? '🔇' : '🔊', ui.mouse, false, 16);
  drawButton(ctx, BUTTONS.help, '?', ui.mouse, false, 17);
}

function drawInitiative(ctx, state, time) {
  text(ctx, 'TURN ORDER', 24, 66, 11.5, DIM, 'left', 800);
  const units = state.order.map((id) => unitById(state, id)).filter(Boolean);
  const chipW = 116, gap = 5, x0 = 24, y = 74;
  units.forEach((unit, i) => {
    const x = x0 + i * (chipW + gap);
    const isActive = i === state.turnIndex && state.mode === 'play';
    const done = i < state.turnIndex;
    rr(ctx, x, y, chipW, 32, 9);
    ctx.fillStyle = isActive ? 'rgba(122,82,20,0.95)' : unit.team === 'hero' ? 'rgba(24,58,66,0.92)' : 'rgba(74,28,48,0.92)';
    ctx.globalAlpha = !unit.alive ? 0.35 : done ? 0.62 : 1;
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = isActive ? '#ffd76e' : unit.team === 'hero' ? '#57e6d9' : '#ff5d7a';
    ctx.lineWidth = isActive ? 2.6 : 1.4; ctx.stroke();
    ctx.fillStyle = unit.color;
    ctx.beginPath(); ctx.arc(x + 17, y + 16, 11, 0, 7); ctx.fill();
    text(ctx, unit.name[0], x + 17, y + 17, 13, '#241a3e', 'center', 800);
    text(ctx, unit.alive ? unit.name : `${unit.name} ✝`, x + 33, y + 11, 13.5, INK, 'left', 750);
    text(ctx, `SPD ${unit.spd} · HP ${unit.hp}`, x + 33, y + 24, 10.5, DIM, 'left', 600);
    if (isActive) text(ctx, '▶', x + chipW - 11, y + 16, 13, '#ffd76e', 'center', 800);
  });
  void time;
}

export function drawButton(ctx, b, label, mouse, disabled = false, size = 16) {
  const hover = mouse && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  rr(ctx, b.x, b.y, b.w, b.h, 11);
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (disabled) { g.addColorStop(0, '#4a425e'); g.addColorStop(1, '#38304c'); }
  else if (hover) { g.addColorStop(0, '#ffb35c'); g.addColorStop(1, '#e07f35'); }
  else { g.addColorStop(0, '#8a5a24'); g.addColorStop(1, '#6e451a'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(255,255,255,0.18)' : '#ffd76e';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, size, disabled ? '#9a92b5' : '#fff6e0', 'center', 800);
}

function statChip(ctx, x, y, label, value) {
  rr(ctx, x, y, 74, 34, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
  text(ctx, label, x + 37, y + 10, 10, DIM, 'center', 800);
  text(ctx, String(value), x + 37, y + 24, 16, INK, 'center', 800);
}

function drawPanel(ctx, state, ui, time) {
  panel(ctx, PANEL_X, BOARD_Y, 512, 594);
  const unit = activeUnit(state);
  const shown = (state.inspectId && unitById(state, state.inspectId)) || unit;
  if (!shown) return;
  // active / inspected unit card
  const grad = ctx.createLinearGradient(PANEL_X, BOARD_Y, PANEL_X + 512, BOARD_Y + 148);
  grad.addColorStop(0, shown.dark); grad.addColorStop(1, 'rgba(26,20,46,0.2)');
  rr(ctx, PANEL_X + 10, BOARD_Y + 10, 492, 140, 12); ctx.fillStyle = grad; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(PANEL_X + 66, BOARD_Y + 76, 52, 0, 7); ctx.clip();
  ctx.fillStyle = 'rgba(20,14,40,0.65)'; ctx.fillRect(PANEL_X + 10, BOARD_Y + 20, 112, 112);
  drawFigure(ctx, shown, PANEL_X + 66, BOARD_Y + 84, 1.55, time);
  ctx.restore();
  ctx.strokeStyle = shown.color; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(PANEL_X + 66, BOARD_Y + 76, 52, 0, 7); ctx.stroke();
  const phase = state.mode !== 'play' ? '' : unit?.team === 'foe' ? ' · ENEMY TURN'
    : shown.id === unit?.id ? ' · YOUR MOVE' : ' · inspecting (Tab)';
  text(ctx, `${shown.name} — ${shown.title}${phase}`, PANEL_X + 132, BOARD_Y + 34, 20, INK, 'left', 800);
  text(ctx, shown.team === 'hero' ? 'Lantern-keeper' : 'Ash wraith', PANEL_X + 132, BOARD_Y + 56, 13, shown.color, 'left', 700);
  // HP bar
  const hpX = PANEL_X + 132, hpW = 356;
  rr(ctx, hpX, BOARD_Y + 68, hpW, 17, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  rr(ctx, hpX, BOARD_Y + 68, hpW * Math.max(0, shown.hp / shown.maxHp), 17, 8);
  ctx.fillStyle = shown.team === 'hero' ? '#57e6a9' : '#ff5d7a'; ctx.fill();
  text(ctx, `HP ${shown.hp} / ${shown.maxHp}${shown.shield ? `   ⛨ shield ${shown.shield}` : ''}${shown.burn ? '   🔥 burning' : ''}`,
    hpX + hpW / 2, BOARD_Y + 77, 13, '#171233', 'center', 800);
  const stats = [['ATK', shown.atk], ['DEF', shown.def], ['MOV', shown.mov], ['RNG', shown.rng], ['SPD', shown.spd]];
  stats.forEach(([label, v], i) => statChip(ctx, PANEL_X + 132 + i * 74, BOARD_Y + 94, label, v));
  text(ctx, `Standing on: ${terrainAt(shown.x, shown.y).name}`, PANEL_X + 20, BOARD_Y + 140, 12.5, DIM, 'left', 600);

  const myTurn = state.mode === 'play' && unit?.team === 'hero' && !state.busy;
  drawButton(ctx, BUTTONS.ability,
    unit ? `✦ ${unit.ability}${unit.abilityUsed ? ' (used)' : ''}` : '✦ Ability',
    ui.mouse, !myTurn || unit.abilityUsed || unit.acted, 15.5);
  drawButton(ctx, BUTTONS.end, 'End Turn  ⏎ / E', ui.mouse, !myTurn, 16);
  if (unit?.team === 'hero') {
    text(ctx, unit.abilityText, PANEL_X + 16, 330, 12.5, DIM, 'left', 550);
  }
  drawPreviewBox(ctx, state);
  drawLog(ctx, state);
  drawLegend(ctx);
}

function drawPreviewBox(ctx, state) {
  const x = PANEL_X + 16, y = 344, w = 480, h = 128;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(12,9,28,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,120,110,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  const unit = activeUnit(state);
  const target = state.hoverUnit && state.hoverUnit.team !== unit?.team ? state.hoverUnit
    : state.previewId ? unitById(state, state.previewId) : null;
  if (state.abilityMode && unit) {
    text(ctx, `✦ ${unit.ability}`, x + 18, y + 26, 19, '#e3b3ff', 'left', 800);
    wrap(ctx, `${unit.abilityText} Click a highlighted tile or unit. Esc cancels.`,
      x + 18, y + 54, w - 36, 15, INK, 21);
    return;
  }
  if (unit && target && target.alive && unit.team === 'hero') {
    const p = combatPreview(state, unit, target);
    const inRange = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y) <= unit.rng;
    text(ctx, '⚔ DAMAGE PREVIEW', x + 18, y + 24, 14, '#ffb3a3', 'left', 800);
    text(ctx, `${unit.name} → ${target.name} the ${target.title}`, x + 18, y + 50, 18, INK, 'left', 800);
    const cols = [
      ['DAMAGE', String(p.damage), '#ffd76e'],
      ['HIT', `${p.hit}%`, '#a9f2c8'],
      ['CRIT', `${p.crit}% ×1.5`, '#ffb35c'],
      ['COUNTER', p.canCounter ? String(p.counterDamage) : 'none', '#ff9db0'],
    ];
    cols.forEach(([label, v, color], i) => {
      const cx = x + 18 + i * 118;
      text(ctx, label, cx, y + 78, 10.5, DIM, 'left', 800);
      text(ctx, v, cx, y + 100, 21, color, 'left', 800);
    });
    const note = !inRange ? 'Out of range — move closer (blue tiles), then strike.'
      : p.lethal ? '☠ LETHAL — this strike snuffs the wraith. Click to attack!'
        : `Target HP ${target.hp}${target.shield ? ` + ⛨${target.shield}` : ''} → ${Math.max(0, target.hp + target.shield - p.damage)} if it lands. Click to attack.`;
    text(ctx, note, x + 18, y + 118, 12.5, p.lethal && inRange ? '#ffd76e' : DIM, 'left', 650);
    return;
  }
  text(ctx, 'HOW THIS TURN WORKS', x + 18, y + 24, 14, GOLD, 'left', 800);
  const lines = unit?.team === 'foe'
    ? ['The wraith is moving… watch its path, then plan your reply.',
      'Cover rocks and tide pools blunt damage. High ground hits harder.']
    : ['1  Click a blue tile to move (path + cost preview on hover).',
      '2  Hover a wraith in red range to preview damage, click to strike.',
      '3  Or spend the turn on your ✦ ability, then End Turn.'];
  lines.forEach((line, i) => text(ctx, line, x + 18, y + 52 + i * 25, 14.5, INK, 'left', 600));
}

function drawLog(ctx, state) {
  const x = PANEL_X + 16, y = 484;
  text(ctx, 'COMBAT LOG', x, y, 12, GOLD, 'left', 800);
  state.log.slice(-5).forEach((line, i) => {
    text(ctx, `• ${line}`, x, y + 22 + i * 21, 13.5, i === 4 ? INK : DIM, 'left', 550);
  });
}

function drawLegend(ctx) {
  const x = PANEL_X + 16, y = 612;
  text(ctx, 'TERRAIN', x, y, 12, GOLD, 'left', 800);
  const items = [
    ['#a9824f', 'High +2 ATK'], ['#2b6f8e', 'Tide pool +2 DEF'], ['#8d99a6', 'Rock = cover'],
    ['#5c3a3a', 'Vent burns'], ['#a87c46', 'Bridge +1 DEF'], ['#241a2e', 'Ash channel'],
  ];
  items.forEach(([color, label], i) => {
    const ix = x + (i % 3) * 162, iy = y + 20 + Math.floor(i / 3) * 26;
    rr(ctx, ix, iy - 8, 16, 16, 4); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();
    text(ctx, label, ix + 22, iy, 12, DIM, 'left', 600);
  });
}

function drawHintBar(ctx, state) {
  panel(ctx, 16, 640, 712, 66, 'rgba(20,15,40,0.9)');
  const hoverInfo = state.hover
    ? `${terrainAt(state.hover.x, state.hover.y).name} (${state.hover.x + 1},${state.hover.y + 1})`
      + (unitAt(state, state.hover.x, state.hover.y)
        ? ` — ${unitAt(state, state.hover.x, state.hover.y).name}, HP ${unitAt(state, state.hover.x, state.hover.y).hp}` : '')
    : 'Hover a tile for terrain details';
  text(ctx, hoverInfo, 34, 660, 14.5, '#ffd76e', 'left', 700);
  text(ctx, 'Click blue = move · Click wraith = attack · Tab inspect · E end turn · Esc cancel · M mute · R restart · H help',
    34, 688, 13, DIM, 'left', 600);
}

function drawEffects(ctx, state, time) {
  for (const p of state.projectiles) {
    const t = Math.min(1, p.t);
    const x = p.x1 + (p.x2 - p.x1) * t;
    const y = p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * 34;
    ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - (p.x2 - p.x1) * 0.06, y + 4); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `800 ${f.size || 22}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(18,10,30,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (state.message && time < state.messageUntil) {
    panel(ctx, 252, 566, 480, 46, 'rgba(20,14,42,0.94)');
    text(ctx, state.message, 492, 590, 20, '#ffd76e', 'center', 800);
  }
}

function drawTitle(ctx, state, ui, time) {
  ctx.fillStyle = 'rgba(12,8,28,0.58)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 250, 84, 780, 552, 'rgba(24,17,48,0.96)');
  text(ctx, '🔥', 640, 140, 40, GOLD, 'center', 800);
  text(ctx, 'EMBERFALL', 640, 192, 64, '#ffd76e', 'center', 900);
  text(ctx, 'Lanterns of the Ashen Isles', 640, 234, 21, '#ffb3a3', 'center', 700);
  wrap(ctx, 'Four lantern-keepers hold a floating isle against six ash wraiths. '
    + 'Units act in speed order — move on blue tiles, preview every strike, '
    + 'use the bridge, high ground and tide pools, and snuff out the whole wraith force.',
    330, 272, 620, 15.5, INK, 22);
  const heroes = living(state, 'hero');
  heroes.forEach((hero, i) => {
    const x = 392 + i * 166;
    drawFigure(ctx, hero, x, 392, 1.35, time);
    text(ctx, hero.name, x, 440, 16, INK, 'center', 800);
    text(ctx, hero.title, x, 460, 12.5, hero.color, 'center', 700);
    text(ctx, `✦ ${hero.ability}`, x, 479, 11.5, DIM, 'center', 600);
  });
  text(ctx, 'Click blue tile = move · Hover wraith = damage preview · Click = attack · E = end turn',
    640, 516, 13.5, DIM, 'center', 650);
  drawButton(ctx, BUTTONS.start, '▶  BEGIN THE DEFENCE', ui.mouse, false, 20);
}

function drawEnd(ctx, state, ui, time) {
  const won = state.mode === 'victory';
  ctx.fillStyle = won ? 'rgba(20,26,18,0.55)' : 'rgba(30,10,20,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 320, 108, 640, 504, 'rgba(24,17,48,0.97)');
  text(ctx, won ? '🏮' : '🌑', 640, 172, 46, GOLD, 'center', 800);
  text(ctx, won ? 'THE ISLE STAYS LIT' : 'THE LANTERNS FALL', 640, 228, 42, won ? '#ffd76e' : '#ff9db0', 'center', 900);
  text(ctx, won ? 'Every ash wraith is snuffed out. The bridge holds until dawn.'
    : 'The wraiths cross the bridge. Relight the lanterns and try again.',
    640, 266, 15.5, INK, 'center', 600);
  const heroes = living(state, 'hero');
  heroes.forEach((hero, i) => drawFigure(ctx, hero, 640 + (i - (heroes.length - 1) / 2) * 120, 348, 1.3, time));
  const rows = [
    ['Rounds', state.round], ['Wraiths snuffed', `${state.stats.kills} / 6`],
    ['Damage dealt', state.stats.dealt], ['Damage taken', state.stats.taken],
    ['Healing done', state.stats.heals], ['Heroes standing', `${heroes.length} / 4`],
  ];
  rows.forEach(([label, v], i) => {
    const x = 420 + (i % 3) * 190, y = 414 + Math.floor(i / 3) * 52;
    text(ctx, label.toUpperCase(), x, y, 11, DIM, 'center', 800);
    text(ctx, String(v), x, y + 22, 24, '#ffd76e', 'center', 800);
  });
  drawButton(ctx, BUTTONS.again, won ? '↻  PLAY AGAIN' : '↻  TRY AGAIN', ui.mouse, false, 19);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,7,24,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 300, 92, 680, 536, 'rgba(24,17,48,0.98)');
  text(ctx, 'HOW TO PLAY', 640, 140, 34, '#ffd76e', 'center', 900);
  const lines = [
    ['Turn order', 'Fastest unit acts first (bar at the top). Each turn: move once, then attack or use an ability.'],
    ['Moving', 'Blue tiles are reachable — terrain costs apply. Tide pools cost 2; rocks and the ash channel block.'],
    ['Attacking', 'Red tiles are weapon range. Hover a wraith for the exact damage / hit / counter preview, click to strike.'],
    ['Terrain', 'High ground: +2 ATK, +10 hit. Tide pool & bridge: +DEF. Beside a rock: +1 DEF. Ember vents burn.'],
    ['Abilities', 'Shield Wall, Ember Volley (burn), Lantern Mend (heal), Spark Dash. One ability per turn.'],
    ['Winning', 'Snuff out all six wraiths before your four lantern-keepers fall. The map ends — no reinforcements.'],
    ['Keys', 'Tab inspect · Enter/E end turn · Esc cancel · M mute · R restart · H help'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 190 + i * 56;
    text(ctx, head, 348, y, 16, GOLD, 'left', 800);
    wrap(ctx, body, 348, y + 20, 584, 13.5, INK, 18);
  });
  text(ctx, 'Click anywhere or press H / Esc to close', 640, 606, 13, DIM, 'center', 600);
}

export function draw(ctx, state, ui, time) {
  drawSky(ctx, time);
  drawBoard(ctx, state, time);
  const sorted = [...state.units].sort((a, b) => a.py - b.py);
  for (const unit of sorted) drawUnit(ctx, state, unit, time);
  drawEffects(ctx, state, time);
  drawTopBar(ctx, state, ui);
  drawInitiative(ctx, state, time);
  drawPanel(ctx, state, ui, time);
  drawHintBar(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state, ui, time);
  if (state.mode === 'victory' || state.mode === 'defeat') drawEnd(ctx, state, ui, time);
  if (state.help) drawHelp(ctx);
  void key;
}

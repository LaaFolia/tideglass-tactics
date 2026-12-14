// Tideglass Tactics — all drawing. Canvas only, generated art, no images.
// Visual identity: deep-teal sea, pale glass-sand tiles, amber heroes vs pale foes,
// so the grid, range highlights and health bars read instantly at thumbnail size.
import { COLS, ROWS, BATTLES } from './data.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function seaBackground(ctx, G) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#0a3d4a');
  grad.addColorStop(0.55, '#072c38');
  grad.addColorStop(1, '#041e28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Drifting light caustics.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = '#9fe8ff';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const yBase = 40 + i * 82;
    for (let x = 0; x <= 1280; x += 32) {
      const y = yBase + Math.sin(x / 130 + G.time * 0.7 + i * 1.7) * 12;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Rising bubbles.
  ctx.save();
  ctx.fillStyle = 'rgba(180,240,255,0.35)';
  for (let i = 0; i < 26; i++) {
    const bx = (i * 173) % 1280;
    const by = 720 - ((G.time * (14 + (i % 5) * 6) + i * 97) % 760);
    ctx.beginPath();
    ctx.arc(bx, by, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTile(ctx, G, env, x, y) {
  const { TILE, BOARD_X, BOARD_Y, terrainAt } = env;
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const t = terrainAt(x, y);
  const checker = (x + y) % 2 === 0;
  let fill;
  if (t.block) fill = '#274b5c';
  else if (t.shallow) fill = G.flooded ? '#1466a8' : '#2a7fa8';
  else if (t.high) fill = checker ? '#e8d9a8' : '#ddca92';
  else if (t.cover) fill = checker ? '#7fb069' : '#74a35e';
  else if (t.shrine) fill = '#c9a7eb';
  else fill = checker ? '#cfe3d8' : '#bfd8cb';
  ctx.fillStyle = fill;
  rr(ctx, px + 1.5, py + 1.5, TILE - 3, TILE - 3, 7);
  ctx.fill();
  // Glass bevel: bright top edge, shaded bottom edge.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, px + 3, py + 3, TILE - 6, 5, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,40,50,0.18)';
  rr(ctx, px + 3, py + TILE - 9, TILE - 6, 5, 3);
  ctx.fill();

  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (t.block) {
    // Crystal spire cluster.
    for (const [ox, hgt, wdt, col] of [[-13, 34, 13, '#5fd4e8'], [2, 46, 16, '#8fe8f7'], [16, 28, 11, '#3fa8c4']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx + ox - wdt / 2, py + TILE - 10);
      ctx.lineTo(cx + ox, py + TILE - 10 - hgt);
      ctx.lineTo(cx + ox + wdt / 2, py + TILE - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(cx + ox, py + TILE - 10 - hgt);
      ctx.lineTo(cx + ox + wdt / 2, py + TILE - 10);
      ctx.lineTo(cx + ox, py + TILE - 10);
      ctx.closePath();
      ctx.fill();
    }
  } else if (t.shallow) {
    ctx.strokeStyle = G.flooded ? 'rgba(255,255,255,0.9)' : 'rgba(220,250,255,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      const wy = cy - 8 + i * 16 + Math.sin(G.time * 2.4 + x + y) * 2;
      ctx.moveTo(px + 10, wy);
      ctx.quadraticCurveTo(px + 24, wy - 7, px + 38, wy);
      ctx.quadraticCurveTo(px + 50, wy + 6, px + 58, wy);
      ctx.stroke();
    }
    text(ctx, G.flooded ? '🌊' : '~', px + TILE - 12, py + 13, 13, '#eafcff', 'center');
  } else if (t.high) {
    text(ctx, '▲', px + TILE - 13, py + 14, 15, '#8a6d1f', 'center');
    ctx.fillStyle = 'rgba(138,109,31,0.25)';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + TILE - 8);
    ctx.lineTo(cx, py + 16);
    ctx.lineTo(px + TILE - 8, py + TILE - 8);
    ctx.closePath();
    ctx.fill();
  } else if (t.cover) {
    for (const [ox, oy] of [[-16, 8], [0, -4], [16, 10], [-7, 16], [10, -14]]) {
      ctx.fillStyle = '#2f6b3a';
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57a05e';
      ctx.beginPath();
      ctx.arc(cx + ox - 2, cy + oy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, '🛡', px + TILE - 12, py + 13, 12, '#eaffea', 'center');
  } else if (t.shrine) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(G.time * 0.6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -20); ctx.lineTo(5, -5); ctx.lineTo(-5, -5);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    text(ctx, '✚', cx, cy, 16, '#5b2a8f', 'center');
  }
}

function drawUnit(ctx, G, env, u) {
  const { TILE, BOARD_X, BOARD_Y } = env;
  if (u.hp <= 0) return;
  const cx = BOARD_X + u.px * TILE + TILE / 2;
  const cy = BOARD_Y + u.py * TILE + TILE / 2 + Math.sin(G.time * 2.6 + u.bob) * 2;
  const spent = u.side === 'hero' && u.moved && u.acted;
  ctx.save();
  if (spent) ctx.globalAlpha = 0.55;
  // Shadow + team ring.
  ctx.fillStyle = 'rgba(0,30,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = u.side === 'hero' ? '#ffb454' : '#ff5a4e';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 23, 23, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Body: rounded shield-token with a role glyph — readable at any size.
  const bodyGrad = ctx.createLinearGradient(cx, cy - 26, cx, cy + 22);
  bodyGrad.addColorStop(0, u.flash > 0 ? '#ffffff' : u.color);
  bodyGrad.addColorStop(1, u.flash > 0 ? '#ffd9d9' : u.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy - 18);
  ctx.quadraticCurveTo(cx - 20, cy + 14, cx, cy + 24);
  ctx.quadraticCurveTo(cx + 20, cy + 14, cx + 20, cy - 18);
  ctx.quadraticCurveTo(cx, cy - 30, cx - 20, cy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.stroke();
  // Weapon tick showing reach: long lance for range 2+, orb for casters.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (u.range >= 3) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx + 19, cy - 16, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(cx + 19, cy - 16, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (u.range === 2) {
    ctx.beginPath(); ctx.moveTo(cx + 12, cy + 12); ctx.lineTo(cx + 27, cy - 24); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx + 14, cy + 8); ctx.lineTo(cx + 25, cy - 12); ctx.stroke();
  }
  text(ctx, u.glyph, cx, cy - 3, 24, '#ffffff', 'center', '900');
  ctx.restore();
  // Health bar + numbers (always visible — judges and players both need them).
  const bw = 52, bx = cx - bw / 2, by = cy - 42;
  ctx.fillStyle = 'rgba(4,26,34,0.85)';
  rr(ctx, bx - 2, by - 2, bw + 4, 13, 4);
  ctx.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#57e389' : frac > 0.25 ? '#ffd23e' : '#ff5a4e';
  if (frac > 0) { rr(ctx, bx, by, bw * frac, 9, 3); ctx.fill(); }
  text(ctx, `${u.hp}`, cx, by + 4.5, 10, '#06222b', 'center', '900');
  if (G.selected === u) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -G.time * 26;
    rr(ctx, BOARD_X + u.x * TILE + 3, BOARD_Y + u.y * TILE + 3, TILE - 6, TILE - 6, 9);
    ctx.stroke();
    ctx.restore();
    text(ctx, '▼', cx, by - 16 + Math.sin(G.time * 5) * 3, 17, '#ffffff', 'center', '900');
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5,34,44,0.88)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,220,240,0.45)';
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function button(ctx, b, active = true, accent = '#ffb454') {
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, active ? accent : '#5a6b72');
  grad.addColorStop(1, active ? '#d97c1e' : '#3c4a50');
  ctx.fillStyle = grad;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, '#fff8ec', 'center', '900');
}

function drawBattle(ctx, G, env) {
  const { TILE, BOARD_X, BOARD_Y, BUTTONS, terrainAt, unitAt, attackTargets, rangeOf } = env;
  // Header: title, battle, round, tide meter.
  text(ctx, 'TIDEGLASS TACTICS', 28, 34, 27, '#ffe1a8', 'left', '900');
  text(ctx, BATTLES[G.battleIndex].title, 28, 64, 16, '#9fd8e8', 'left', '700');
  const tideIn = G.flooded ? 0 : 3 - (G.round % 3 === 0 ? 3 : G.round % 3);
  panel(ctx, 760, 14, 492, 62);
  text(ctx, `ROUND ${G.round}`, 786, 36, 21, '#ffffff', 'left', '900');
  text(ctx, G.phase === 'player' ? '● YOUR TURN' : '● ENEMY TURN', 786, 60, 14,
    G.phase === 'player' ? '#8affc1' : '#ff9d9d', 'left', '800');
  text(ctx, G.flooded ? '🌊 TIDE SURGE — shallows flooded!' : tideIn === 0 ? '⚠ Tide surges after this round!' : `🌊 Tide surge in ${tideIn} round${tideIn === 1 ? '' : 's'}`,
    1090, 36, 17, G.flooded ? '#6fd8ff' : '#ffd23e', 'center', '900');
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = G.flooded || i < (3 - tideIn) ? '#2a9fd8' : 'rgba(255,255,255,0.18)';
    rr(ctx, 1006 + i * 56, 52, 48, 12, 6);
    ctx.fill();
  }
  if (G.chain > 0) text(ctx, `⛓ CHAIN x${G.chain}`, 640, 36, 19, '#ffd23e', 'center', '900');

  // Turn-order strip: heroes then foes, dimmed when spent/dead.
  text(ctx, 'TURN ORDER', 28, 96, 12, '#7fb8c9', 'left', '800');
  const order = [...G.units.filter(u => u.side === 'hero'), ...G.units.filter(u => u.side === 'foe')];
  order.forEach((u, i) => {
    const x = 112 + i * 40, y = 96;
    ctx.save();
    if (u.hp <= 0) ctx.globalAlpha = 0.25;
    else if (u.side === 'hero' && u.moved && u.acted) ctx.globalAlpha = 0.5;
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = G.selected === u ? 3.4 : 1.6;
    ctx.strokeStyle = G.selected === u ? '#ffffff' : (u.side === 'hero' ? '#ffb454' : '#ff5a4e');
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.stroke();
    text(ctx, u.glyph, x, y + 1, 15, '#ffffff', 'center', '900');
    ctx.restore();
  });

  // Board frame + tiles.
  ctx.fillStyle = 'rgba(3,24,32,0.75)';
  rr(ctx, BOARD_X - 12, BOARD_Y - 12, COLS * TILE + 24, ROWS * TILE + 24, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,84,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, BOARD_X - 12, BOARD_Y - 12, COLS * TILE + 24, ROWS * TILE + 24, 18);
  ctx.stroke();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, G, env, x, y);

  // Move-range highlights (blue) with cost pips.
  if (G.selected && G.phase === 'player') {
    for (const [k, cost] of G.reachable) {
      const [x, y] = k.split(',').map(Number);
      if (x === G.selected.x && y === G.selected.y) continue;
      ctx.fillStyle = 'rgba(46,140,255,0.42)';
      rr(ctx, BOARD_X + x * TILE + 4, BOARD_Y + y * TILE + 4, TILE - 8, TILE - 8, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,215,255,0.95)';
      ctx.lineWidth = 1.8;
      rr(ctx, BOARD_X + x * TILE + 4, BOARD_Y + y * TILE + 4, TILE - 8, TILE - 8, 8);
      ctx.stroke();
      text(ctx, String(cost), BOARD_X + x * TILE + 13, BOARD_Y + y * TILE + TILE - 12, 12, '#eaf6ff', 'center', '900');
    }
    // Attack-range ring on every foe the selected hero can hit right now.
    if (!G.selected.acted && G.selected.side === 'hero') {
      for (const foe of attackTargets(G.selected)) {
        const cx = BOARD_X + foe.x * TILE + TILE / 2, cy = BOARD_Y + foe.y * TILE + TILE / 2;
        ctx.save();
        ctx.strokeStyle = '#ff3b30';
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 6]);
        ctx.lineDashOffset = -G.time * 30;
        ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        text(ctx, '⚔', cx + 26, cy - 28, 19, '#ff6b5e', 'center', '900');
      }
      // Heal targets glow green for Sable.
      if (G.selected.id === 'caller') {
        for (const ally of G.units) {
          if (ally.side !== 'hero' || ally === G.selected || ally.hp <= 0 || ally.hp >= ally.maxHp) continue;
          if (Math.abs(ally.x - G.selected.x) + Math.abs(ally.y - G.selected.y) > 3) continue;
          const cx = BOARD_X + ally.x * TILE + TILE / 2, cy = BOARD_Y + ally.y * TILE + TILE / 2;
          ctx.strokeStyle = '#57e389';
          ctx.lineWidth = 3.4;
          ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
          text(ctx, '✚', cx + 25, cy - 27, 18, '#57e389', 'center', '900');
        }
      }
    }
  }
  // Hover + keyboard cursor.
  const focus = G.hover || G.cursor;
  if (focus) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.2;
    rr(ctx, BOARD_X + focus.x * TILE + 2, BOARD_Y + focus.y * TILE + 2, TILE - 4, TILE - 4, 8);
    ctx.stroke();
  }

  // Units sorted by row so lower units overlap correctly.
  [...G.units].sort((a, b) => a.py - b.py).forEach(u => drawUnit(ctx, G, env, u));

  // Particles + floating combat text.
  for (const p of G.particles) {
    ctx.save();
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const f of G.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5);
    ctx.font = `900 ${f.big ? 27 : 20}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(4,26,34,0.9)';
    const fy = f.y - f.t * 42;
    ctx.strokeText(f.text, f.x, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, fy);
    ctx.restore();
  }

  drawSidePanels(ctx, G, env);
  drawBanner(ctx, G);
  if (G.help) drawHelp(ctx);
}

function drawSidePanels(ctx, G, env) {
  const { BUTTONS, terrainAt, unitAt, rangeOf } = env;
  // Left: selected unit card + roster.
  panel(ctx, 20, 118, 252, 300);
  const sel = G.selected;
  if (sel) {
    ctx.fillStyle = sel.color;
    ctx.beginPath(); ctx.arc(58, 158, 24, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = sel.side === 'hero' ? '#ffb454' : '#ff5a4e';
    ctx.beginPath(); ctx.arc(58, 158, 24, 0, Math.PI * 2); ctx.stroke();
    text(ctx, sel.glyph, 58, 159, 25, '#ffffff', 'center', '900');
    text(ctx, sel.name, 94, 146, 24, '#ffffff', 'left', '900');
    text(ctx, sel.role + (sel.side === 'foe' ? ' · ENEMY' : ''), 94, 170, 14, sel.side === 'hero' ? '#ffd98a' : '#ff9d9d', 'left', '800');
    const frac = Math.max(0, sel.hp / sel.maxHp);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, 38, 196, 216, 17, 6); ctx.fill();
    ctx.fillStyle = frac > 0.5 ? '#57e389' : frac > 0.25 ? '#ffd23e' : '#ff5a4e';
    if (frac > 0) { rr(ctx, 38, 196, 216 * frac, 17, 6); ctx.fill(); }
    text(ctx, `HP ${sel.hp} / ${sel.maxHp}`, 146, 205, 14, '#06222b', 'center', '900');
    const stats = [
      ['⚔ Damage', sel.dmg], ['◎ Range', rangeOf(sel)], ['➤ Move', sel.move],
      ['⌖ Tile', terrainAt(sel.x, sel.y).name],
    ];
    stats.forEach(([label, value], i) => {
      const y = 238 + i * 27;
      text(ctx, label, 38, y, 15, '#9fd8e8', 'left', '700');
      text(ctx, String(value), 254, y, 15, '#ffffff', 'right', '900');
    });
    if (sel.skill) {
      text(ctx, '★ ' + sel.skill, 38, 356, 15, '#ffd23e', 'left', '900');
      wrapText(ctx, sel.skillText, 38, 378, 216, 13, '#cfe8ef', 17);
    } else if (sel.blurb) {
      wrapText(ctx, sel.blurb, 38, 356, 216, 13, '#cfe8ef', 17);
    }
    if (sel.side === 'hero') {
      text(ctx, sel.moved ? '✓ moved' : '• can move', 38, 404, 13, sel.moved ? '#8affc1' : '#ffd98a', 'left', '800');
      text(ctx, sel.acted ? '✓ acted' : '• can act', 150, 404, 13, sel.acted ? '#8affc1' : '#ffd98a', 'left', '800');
    }
  } else {
    text(ctx, 'Select a hero', 146, 240, 19, '#9fd8e8', 'center', '800');
    text(ctx, 'Click a hero token, press 1–4,', 146, 272, 14, '#cfe8ef', 'center', '600');
    text(ctx, 'or Tab to cycle.', 146, 294, 14, '#cfe8ef', 'center', '600');
  }
  // Roster mini-bars.
  panel(ctx, 20, 430, 252, 168);
  text(ctx, 'SQUAD', 38, 452, 13, '#7fb8c9', 'left', '900');
  G.units.filter(u => u.side === 'hero').forEach((u, i) => {
    const y = 478 + i * 29;
    ctx.save();
    if (u.hp <= 0) ctx.globalAlpha = 0.35;
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(50, y, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, u.glyph, 50, y + 1, 11, '#fff', 'center', '900');
    text(ctx, u.name, 68, y, 14, '#ffffff', 'left', '800');
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, 128, y - 6, 88, 12, 5); ctx.fill();
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#57e389' : frac > 0.25 ? '#ffd23e' : '#ff5a4e';
    if (frac > 0) { rr(ctx, 128, y - 6, 88 * frac, 12, 5); ctx.fill(); }
    text(ctx, `${u.hp}`, 248, y, 13, '#ffffff', 'right', '900');
    ctx.restore();
  });
  const foesLeft = G.units.filter(u => u.side === 'foe' && u.hp > 0).length;
  text(ctx, `Enemies left: ${foesLeft}`, 38, 584, 14, '#ff9d9d', 'left', '800');

  // Right: objective, combat log, buttons.
  panel(ctx, 1012, 118, 252, 118);
  text(ctx, 'OBJECTIVE', 1030, 140, 13, '#7fb8c9', 'left', '900');
  wrapText(ctx, BATTLES[G.battleIndex].objective, 1030, 166, 218, 14, '#ffe9c4', 19);
  panel(ctx, 1012, 248, 252, 296);
  text(ctx, 'COMBAT LOG', 1030, 270, 13, '#7fb8c9', 'left', '900');
  let ly = 298;
  for (const entry of G.log.slice(0, 6)) {
    ly += wrapText(ctx, entry.text, 1030, ly, 218, 13.5, entry.color, 18) + 7;
    if (ly > 528) break;
  }
  button(ctx, BUTTONS.wait, G.phase === 'player' && !!G.selected, '#2a9fd8');
  button(ctx, BUTTONS.endTurn, G.phase === 'player');
  text(ctx, 'Click hero → blue tile = move · red ring = attack', 640, 648, 15, '#cfe8ef', 'center', '700');
  text(ctx, 'Keys: 1–4 select · Tab cycle · WASD/arrows cursor · Enter confirm · E end turn · H help · M mute',
    640, 674, 13.5, '#7fb8c9', 'center', '600');
  // Hovered tile readout.
  const focus = G.hover || G.cursor;
  if (focus) {
    const t = terrainAt(focus.x, focus.y);
    const occ = unitAt(focus.x, focus.y);
    const hints = {
      'Glass Sand': 'plain ground', 'High Glass': '+2 damage, +1 ranged range',
      'Crystal Spire': 'blocks movement', 'Shallow Pool': G.flooded ? 'FLOODED: cost 3' : 'cost 2 · floods on surge!',
      'Reef Cover': '−3 damage taken', 'Tide Shrine': 'heals 4 each round',
    };
    text(ctx, `${t.name} — ${hints[t.name] || ''}${occ ? ' · ' + occ.name + ' ' + occ.hp + ' HP' : ''}`,
      640, 700, 14, '#ffe9c4', 'center', '700');
  }
}

function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = `600 ${size}px ${FONT}`;
  const words = String(str).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, y + lines * lineHeight, size, color, 'left', '600');
      line = word; lines++;
    } else line = test;
  }
  if (line) { text(ctx, line, x, y + lines * lineHeight, size, color, 'left', '600'); lines++; }
  return lines * lineHeight;
}

function drawBanner(ctx, G) {
  if (!G.banner || G.banner.t > G.banner.dur) return;
  const fade = Math.min(1, G.banner.t / 0.18, Math.max(0, (G.banner.dur - G.banner.t) / 0.3));
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(4,26,34,0.72)';
  ctx.fillRect(0, 268, 1280, 128);
  ctx.fillStyle = '#ffb454';
  ctx.fillRect(0, 268, 1280, 3);
  ctx.fillRect(0, 393, 1280, 3);
  text(ctx, G.banner.text, 640, 318, 46, '#ffffff', 'center', '900');
  if (G.banner.sub) text(ctx, G.banner.sub, 640, 362, 19, '#ffe9c4', 'center', '700');
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(3,20,28,0.92)';
  rr(ctx, 340, 110, 600, 500, 18); ctx.fill();
  ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 2;
  rr(ctx, 340, 110, 600, 500, 18); ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 152, 32, '#ffe1a8', 'center', '900');
  const lines = [
    'Each round: move + act with all 4 heroes, then END TURN (E).',
    'Blue tiles = move range (number = terrain cost).',
    'Red dashed ring = enemy you can attack right now.',
    '',
    '▲ High glass: +2 damage, +1 range for ranged units.',
    '🛡 Reef cover: −3 damage taken.  ✚ Shrine: heal 4/round.',
    '~ Shallows cost 2 — and FLOOD every 3rd round:',
    '   anyone standing in them takes 5 surge damage!',
    '⛓ Flank: attack a foe next to an ally for +3 chain damage.',
    '',
    'Mara guards allies · Juno reaches 2 · Sable heals allies',
    'Pip dashes after attacking. Clear 3 battles to win.',
    '',
    'Mouse or keys: 1–4 / Tab select, WASD cursor, Enter confirm.',
    'Press H to close.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 196 + i * 27, 17, '#eaf6ff', 'center', '600'));
}

function drawTitle(ctx, G, env) {
  // Decorative reef strip behind the title.
  for (let i = 0; i < 14; i++) {
    const x = 60 + i * 88, h = 60 + ((i * 53) % 90);
    ctx.fillStyle = i % 2 ? 'rgba(95,212,232,0.5)' : 'rgba(143,232,247,0.65)';
    ctx.beginPath();
    ctx.moveTo(x, 720); ctx.lineTo(x + 22, 720 - h); ctx.lineTo(x + 44, 720);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, '🌊', 640, 108, 54, '#ffffff', 'center');
  text(ctx, 'TIDEGLASS', 640, 178, 92, '#ffe1a8', 'center', '900');
  text(ctx, 'T A C T I C S', 640, 244, 44, '#8fe8f7', 'center', '900');
  text(ctx, 'Four tidewardens. Three battles. One flooding glass reef.', 640, 296, 21, '#eaf6ff', 'center', '700');
  // Hero cards.
  const heroes = [
    ['M', 'Mara · Warden', 'Guards allies', '#ffb454'],
    ['J', 'Juno · Lancer', 'Reach-2 lance', '#4fe3c1'],
    ['S', 'Sable · Tidecaller', 'Bolts + healing', '#b18cff'],
    ['P', 'Pip · Skirmisher', 'Dashes after hits', '#ff7d9c'],
  ];
  heroes.forEach(([glyph, name, desc, color], i) => {
    const x = 232 + i * 212;
    panel(ctx, x, 332, 192, 132);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + 96, 376, 27, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + 96, 376, 27, 0, Math.PI * 2); ctx.stroke();
    text(ctx, glyph, x + 96, 377, 28, '#ffffff', 'center', '900');
    text(ctx, name, x + 96, 422, 15.5, '#ffffff', 'center', '900');
    text(ctx, desc, x + 96, 444, 13.5, '#9fd8e8', 'center', '700');
  });
  text(ctx, 'Flank for chain damage · seize high glass · flee the shallows before the tide surges!',
    640, 494, 16, '#ffd98a', 'center', '700');
  button(ctx, env.BUTTONS.start);
  text(ctx, 'Mouse + keyboard · H for help · M for sound', 640, 618, 14, '#7fb8c9', 'center', '600');
}

function drawEnd(ctx, G, env, victory) {
  drawBattle(ctx, G, env);
  ctx.fillStyle = 'rgba(3,20,28,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, victory ? '🏆' : '🌊', 640, 150, 64, '#ffffff', 'center');
  text(ctx, victory ? 'THE REEF HOLDS!' : 'THE TIDE TAKES ALL', 640, 228, 58,
    victory ? '#ffe1a8' : '#9fd8e8', 'center', '900');
  text(ctx, victory
    ? 'All three battles won — the glass reef shines above the water once more.'
    : 'Your wardens fall beneath the glass. The reef will rise again — try once more.',
    640, 278, 19, '#eaf6ff', 'center', '700');
  panel(ctx, 440, 316, 400, 168);
  const rows = [
    ['Enemies defeated', G.stats.kills],
    ['Damage dealt', G.stats.damage],
    ['Healing done', G.stats.heals],
    ['Flank chains', G.stats.chains],
    ['Rounds fought', G.stats.rounds + G.round],
  ];
  rows.forEach(([label, value], i) => {
    const y = 348 + i * 29;
    text(ctx, label, 478, y, 17, '#9fd8e8', 'left', '700');
    text(ctx, String(value), 802, y, 17, '#ffffff', 'right', '900');
  });
  button(ctx, env.BUTTONS.again);
}

function drawClear(ctx, G, env) {
  drawBattle(ctx, G, env);
  ctx.fillStyle = 'rgba(3,20,28,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '⚔ BATTLE WON!', 640, 240, 56, '#ffe1a8', 'center', '900');
  text(ctx, 'Your squad mends +20 HP as the tide recedes… but worse things stir below.',
    640, 300, 19, '#eaf6ff', 'center', '700');
  text(ctx, `Next: ${BATTLES[G.battleIndex + 1].title}`, 640, 344, 21, '#8fe8f7', 'center', '900');
  text(ctx, BATTLES[G.battleIndex + 1].objective, 640, 380, 16, '#ffd98a', 'center', '700');
  button(ctx, env.BUTTONS.next);
}

export function draw(ctx, G, env) {
  seaBackground(ctx, G);
  if (G.screen === 'title') drawTitle(ctx, G, env);
  else if (G.screen === 'victory') drawEnd(ctx, G, env, true);
  else if (G.screen === 'defeat') drawEnd(ctx, G, env, false);
  else if (G.screen === 'clear') drawClear(ctx, G, env);
  else drawBattle(ctx, G, env);
}

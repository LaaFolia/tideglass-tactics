// Tideglass Tactics — game state, rules, enemy AI and input.
// A four-hero squad holds a flooding glass reef across three battles.
// Signature systems: the Tide Surge (shallows flood every 3rd round), high-glass
// elevation, reef cover, flanking chain damage, and four heroes with unique skills.
import { COLS, ROWS, TERRAIN, HEROES, FOES, BATTLES } from './data.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { draw } from './render.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7) >>> 0;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

export const W = 1280, H = 720;
export const TILE = 68;
export const BOARD_X = 292, BOARD_Y = 118;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export const G = {
  screen: 'title', // title | battle | clear | victory | defeat
  battleIndex: 0,
  map: [],
  units: [],
  round: 1,
  phase: 'player', // player | enemy | anim
  selected: null,
  cursor: { x: 0, y: 3 },
  hover: null,
  reachable: new Map(),
  log: [],
  floats: [],
  particles: [],
  banner: null,
  flooded: false,
  chain: 0,
  stats: { kills: 0, damage: 0, heals: 0, rounds: 0, chains: 0 },
  time: 0,
  help: false,
  aiQueue: [],
  aiTimer: 0,
  message: '',
};

function tileAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
  return G.map[y][x];
}
export function terrainAt(x, y) { return TERRAIN[tileAt(x, y)]; }
export function unitAt(x, y) { return G.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null; }
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function log(text, color = '#cfe8ef') {
  G.log.unshift({ text, color });
  G.log = G.log.slice(0, 7);
  statusEl.textContent = text;
}

function makeUnit(def, side, x, y) {
  return {
    ...def, side, x, y, px: x, py: y, hp: def.hp, maxHp: def.hp,
    moved: false, acted: false, flash: 0, bob: rng() * Math.PI * 2, dead: false,
  };
}

export function startBattle(index, keepHp = null) {
  const battle = BATTLES[index];
  G.battleIndex = index;
  G.map = battle.map.map(row => row.split(''));
  G.units = [];
  battle.heroes.forEach(([x, y], i) => {
    const u = makeUnit(HEROES[i], 'hero', x, y);
    if (keepHp && keepHp[i] != null) u.hp = keepHp[i] <= 0 ? Math.ceil(u.maxHp * 0.75) : Math.min(u.maxHp, keepHp[i] + 20); // mend between battles; the fallen return at half strength
    G.units.push(u);
  });
  battle.foes.forEach(([kind, x, y]) => G.units.push(makeUnit(FOES[kind], 'foe', x, y)));
  G.round = 1;
  G.phase = 'player';
  G.flooded = false;
  G.chain = 0;
  G.selected = null;
  G.reachable = new Map();
  G.floats = [];
  G.screen = 'battle';
  G.banner = { text: battle.title, sub: battle.objective, t: 0, dur: SHOT ? 999 : 2.6 };
  log(battle.title + ' — your move, Warden.', '#ffd98a');
  log('Click a hero, then a blue tile to move. Red rings = attackable.', '#9fd8e8');
  selectUnit(G.units.find(u => u.side === 'hero'));
}

function startCampaign() {
  G.stats = { kills: 0, damage: 0, heals: 0, rounds: 0, chains: 0 };
  startBattle(0);
  sfx.turn();
}

// --- Movement: Dijkstra over terrain costs; flooded shallows cost 3, spires block. ---
function moveCost(x, y, self) {
  const t = terrainAt(x, y);
  if (t.block) return 99;
  const occ = unitAt(x, y);
  if (occ && occ !== self) return occ.side === self.side ? 1 : 99; // pass through allies, not foes
  if (t.shallow && G.flooded) return 3;
  return t.cost;
}

export function computeReachable(unit) {
  const best = new Map();
  const key = (x, y) => x + ',' + y;
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  best.set(key(unit.x, unit.y), 0);
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = moveCost(nx, ny, unit);
      if (step >= 99) continue;
      const total = cur.c + step;
      if (total > unit.move) continue;
      if (best.has(key(nx, ny)) && best.get(key(nx, ny)) <= total) continue;
      best.set(key(nx, ny), total);
      queue.push({ x: nx, y: ny, c: total });
    }
  }
  // Cannot end on an occupied tile (except own start).
  for (const k of [...best.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(x, y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

export function rangeOf(unit) {
  return unit.range + (terrainAt(unit.x, unit.y).high && unit.range > 1 ? 1 : 0);
}

export function attackTargets(unit) {
  const r = rangeOf(unit);
  return G.units.filter(u => u.hp > 0 && u.side !== unit.side && dist(unit, u) <= r && dist(unit, u) >= 1);
}
function healTargets(unit) {
  if (unit.id !== 'caller') return [];
  return G.units.filter(u => u.hp > 0 && u.side === 'hero' && u !== unit && u.hp < u.maxHp && dist(unit, u) <= 3);
}

function selectUnit(unit) {
  G.selected = unit;
  G.cursor = { x: unit.x, y: unit.y };
  G.reachable = (!unit.moved && G.phase === 'player' && unit.side === 'hero')
    ? computeReachable(unit) : new Map();
  sfx.select();
}

function floatText(x, y, text, color, big = false) {
  G.floats.push({ x, y, text, color, t: 0, big });
}
function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = 40 + rng() * 130;
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.5 + rng() * 0.4, color, r: 2 + rng() * 3 });
  }
}
export const tileCenter = (x, y) => ({ x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 });

// Damage pipeline: base + elevation + flank chain − reef cover − warden bulwark.
function damageCalc(attacker, defender) {
  let dmg = attacker.dmg;
  const notes = [];
  if (terrainAt(attacker.x, attacker.y).high) { dmg += 2; notes.push('high glass +2'); }
  const flankers = G.units.filter(u => u.hp > 0 && u.side === attacker.side && u !== attacker && dist(u, defender) === 1);
  if (attacker.side === 'hero' && flankers.length) { dmg += 3; notes.push('FLANK +3'); }
  if (terrainAt(defender.x, defender.y).cover) { dmg -= 3; notes.push('reef cover −3'); }
  if (defender.side === 'hero') {
    const warden = G.units.find(u => u.id === 'warden' && u.hp > 0 && u !== defender && dist(u, defender) === 1);
    if (warden) { dmg -= 3; notes.push('bulwark −3'); }
  }
  return { dmg: Math.max(1, dmg), flank: flankers.length > 0 && attacker.side === 'hero', notes };
}

function applyDamage(attacker, defender) {
  const { dmg, flank, notes } = damageCalc(attacker, defender);
  defender.hp -= dmg;
  defender.flash = 0.35;
  const c = tileCenter(defender.x, defender.y);
  floatText(c.x, c.y - 34, '-' + dmg, flank ? '#ffd23e' : '#ff8a7a', flank);
  if (flank) {
    G.chain += 1;
    G.stats.chains += 1;
    floatText(c.x, c.y - 62, 'CHAIN x' + G.chain + '!', '#ffd23e', true);
    sfx.crit();
  } else sfx.hit();
  burst(c.x, c.y, defender.color, flank ? 22 : 13);
  log(`${attacker.name} hits ${defender.name} for ${dmg}${notes.length ? ' (' + notes.join(', ') + ')' : ''}.`,
    attacker.side === 'hero' ? '#ffe1a8' : '#ffb3a3');
  if (attacker.side === 'hero') G.stats.damage += dmg;
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.dead = true;
    floatText(c.x, c.y - 10, 'DOWN', '#ffffff', true);
    burst(c.x, c.y, '#ffffff', 26);
    sfx.die();
    log(defender.name + ' is down!', defender.side === 'foe' ? '#8affc1' : '#ff9d9d');
    if (defender.side === 'foe') G.stats.kills += 1;
  }
  return dmg;
}

function checkEnd() {
  const heroesAlive = G.units.some(u => u.side === 'hero' && u.hp > 0);
  const foesAlive = G.units.some(u => u.side === 'foe' && u.hp > 0);
  if (!heroesAlive) {
    G.screen = 'defeat';
    sfx.lose();
    return true;
  }
  if (!foesAlive) {
    if (G.battleIndex >= BATTLES.length - 1) {
      G.screen = 'victory';
      sfx.win();
    } else {
      G.screen = 'clear';
      sfx.win();
    }
    return true;
  }
  return false;
}

export function heroMove(unit, x, y) {
  unit.x = x; unit.y = y;
  unit.moved = true;
  G.reachable = new Map();
  sfx.move();
  const t = terrainAt(x, y);
  log(`${unit.name} moves to ${t.name}${t.high ? ' (+2 dmg)' : ''}${t.cover ? ' (−3 dmg taken)' : ''}.`);
}

export function heroAttack(unit, target) {
  applyDamage(unit, target);
  unit.acted = true;
  G.reachable = new Map();
  if (checkEnd()) return;
  // Pip's Riposte Dash: a bonus move after attacking.
  if (unit.id === 'skirm' && unit.hp > 0) {
    const saved = unit.move;
    unit.move = 3;
    unit.moved = false;
    G.reachable = computeReachable(unit);
    unit.move = saved;
    log('Pip dashes — click a blue tile to slip away, or click Pip to stay.', '#ffb7c9');
  }
}

export function heroHeal(unit, target) {
  const amount = Math.min(14, target.maxHp - target.hp);
  target.hp += amount;
  unit.acted = true;
  G.stats.heals += amount;
  const c = tileCenter(target.x, target.y);
  floatText(c.x, c.y - 34, '+' + amount, '#8affc1', true);
  burst(c.x, c.y, '#8affc1', 16);
  sfx.heal();
  log(`Sable mends ${target.name} for ${amount}.`, '#b6ffd2');
}

function heroWait(unit) {
  unit.moved = true;
  unit.acted = true;
  G.reachable = new Map();
  log(unit.name + ' holds position.');
  advanceSelection();
}

function advanceSelection() {
  const next = G.units.find(u => u.side === 'hero' && u.hp > 0 && (!u.moved || !u.acted));
  if (next) selectUnit(next);
}

// --- Enemy AI: advance toward the nearest hero, prefer finishing blows and soft targets. ---
function aiPlan(unit) {
  const heroes = G.units.filter(u => u.side === 'hero' && u.hp > 0);
  if (!heroes.length) return null;
  const reach = computeReachable(unit);
  let best = null;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    const probe = { ...unit, x, y };
    const r = rangeOf(probe);
    for (const hero of heroes) {
      const d = dist(probe, hero);
      if (d >= 1 && d <= r) {
        const { dmg } = damageCalc(probe, hero);
        let score = dmg * 3 + (dmg >= hero.hp ? 60 : 0) + (hero.maxHp - hero.hp) * 0.4;
        if (terrainAt(x, y).cover) score += 4;
        if (terrainAt(x, y).shallow && G.round % 3 === 2) score -= 14; // fear the coming surge
        if (!best || score > best.score) best = { x, y, target: hero, score };
      }
    }
  }
  if (best) return best;
  // No attack available: close distance to the nearest hero, avoid flooded shallows.
  let bestTile = { x: unit.x, y: unit.y }, bestScore = Infinity;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    const nearest = Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y)));
    let score = nearest * 10;
    if (terrainAt(x, y).shallow) score += G.flooded ? 25 : 6;
    if (terrainAt(x, y).cover) score -= 3;
    if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  return { ...bestTile, target: null };
}

export function endPlayerTurn() {
  if (G.phase !== 'player' || G.screen !== 'battle') return;
  G.phase = 'enemy';
  G.selected = null;
  G.reachable = new Map();
  G.banner = { text: 'ENEMY TURN', sub: 'The drowned court advances…', t: 0, dur: 1.1 };
  log('— Enemy turn —', '#ff9d9d');
  sfx.turn();
  G.aiQueue = G.units.filter(u => u.side === 'foe' && u.hp > 0);
  G.aiTimer = 0.9;
}

function stepAI() {
  const unit = G.aiQueue.shift();
  if (!unit) { startPlayerRound(); return; }
  if (unit.hp <= 0) { G.aiTimer = 0.05; return; }
  const plan = aiPlan(unit);
  if (plan) {
    unit.x = plan.x; unit.y = plan.y;
    if (plan.target && plan.target.hp > 0) {
      applyDamage(unit, plan.target);
      if (checkEnd()) return;
    }
  }
  G.aiTimer = 0.55;
}

function startPlayerRound() {
  G.round += 1;
  G.stats.rounds += 1;
  // Tide Surge: at the end of every 3rd round the shallows flood for the next round.
  const wasFlooded = G.flooded;
  G.flooded = (G.round % 3 === 1 && G.round > 1);
  if (G.flooded && !wasFlooded) {
    G.banner = { text: '🌊 TIDE SURGE!', sub: 'The shallows flood — anyone standing in them takes 5 damage!', t: 0, dur: 1.8 };
    sfx.tide();
    for (const u of G.units) {
      if (u.hp > 0 && terrainAt(u.x, u.y).shallow) {
        u.hp = Math.max(0, u.hp - 5);
        u.flash = 0.4;
        const c = tileCenter(u.x, u.y);
        floatText(c.x, c.y - 34, '🌊 -5', '#6fd8ff', true);
        burst(c.x, c.y, '#6fd8ff', 18);
        log(`The surge catches ${u.name} for 5!`, '#8fd8ff');
        if (u.hp <= 0) { u.dead = true; if (u.side === 'foe') G.stats.kills += 1; log(u.name + ' is swept away!', '#8fd8ff'); }
      }
    }
    if (checkEnd()) return;
  } else if (G.round % 3 === 0) {
    log('⚠ The tide surges after this round — clear the shallows (~)!', '#ffd23e');
  }
  // Tide shrine mending.
  for (const u of G.units) {
    if (u.hp > 0 && terrainAt(u.x, u.y).shrine && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + 4);
      const c = tileCenter(u.x, u.y);
      floatText(c.x, c.y - 34, '+4 shrine', '#8affc1');
    }
  }
  for (const u of G.units) { u.moved = false; u.acted = false; }
  G.phase = 'player';
  G.chain = 0;
  if (!G.banner || G.banner.t > G.banner.dur) {
    G.banner = { text: 'ROUND ' + G.round + ' — YOUR TURN', sub: G.flooded ? 'Shallows are flooded (cost 3).' : 'Move, flank, strike.', t: 0, dur: 1.1 };
  }
  sfx.turn();
  const first = G.units.find(u => u.side === 'hero' && u.hp > 0);
  if (first) selectUnit(first);
}

// --- Input ---
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}
function tileFromPos(p) {
  const x = Math.floor((p.x - BOARD_X) / TILE);
  const y = Math.floor((p.y - BOARD_Y) / TILE);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}

// Buttons are defined in render.js layout; hit-test the same rectangles here.
export const BUTTONS = {
  start: { x: 490, y: 520, w: 300, h: 62, label: '⚔  BEGIN THE DEFENSE' },
  endTurn: { x: 1032, y: 618, w: 216, h: 52, label: 'END TURN  (E)  ▶' },
  wait: { x: 1032, y: 556, w: 216, h: 48, label: 'WAIT  (W)' },
  next: { x: 490, y: 500, w: 300, h: 60, label: 'NEXT BATTLE  ▶' },
  again: { x: 490, y: 520, w: 300, h: 60, label: '↻  PLAY AGAIN' },
};
const inBtn = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function handleClick(p) {
  if (G.screen === 'title') { if (inBtn(p, BUTTONS.start)) startCampaign(); return; }
  if (G.screen === 'clear') {
    if (inBtn(p, BUTTONS.next)) {
      const hp = G.units.filter(u => u.side === 'hero').map(u => u.hp);
      startBattle(G.battleIndex + 1, hp);
    }
    return;
  }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    if (inBtn(p, BUTTONS.again)) startCampaign();
    return;
  }
  if (G.phase !== 'player') return;
  if (inBtn(p, BUTTONS.endTurn)) { endPlayerTurn(); return; }
  if (inBtn(p, BUTTONS.wait) && G.selected) { heroWait(G.selected); return; }
  const tile = tileFromPos(p);
  if (!tile) return;
  G.cursor = tile;
  clickTile(tile.x, tile.y);
}

export function clickTile(x, y) {
  const clicked = unitAt(x, y);
  const sel = G.selected;
  if (sel && sel.side === 'hero' && !sel.acted && clicked && clicked.side === 'foe'
      && attackTargets(sel).includes(clicked)) {
    heroAttack(sel, clicked);
    if (G.screen === 'battle' && sel.id !== 'skirm') advanceSelection();
    return;
  }
  if (sel && sel.side === 'hero' && !sel.acted && clicked && clicked.side === 'hero'
      && healTargets(sel).includes(clicked)) {
    heroHeal(sel, clicked);
    advanceSelection();
    return;
  }
  if (clicked && clicked.side === 'hero') {
    if (sel === clicked && clicked.moved && !clicked.acted) { heroWait(clicked); return; }
    if (sel === clicked && clicked.acted) { advanceSelection(); return; }
    selectUnit(clicked);
    return;
  }
  if (sel && sel.side === 'hero' && !sel.moved && G.reachable.has(x + ',' + y)) {
    heroMove(sel, x, y);
    if (sel.acted) advanceSelection();
    return;
  }
  if (clicked) { G.selected = clicked; G.reachable = new Map(); sfx.select(); return; }
  sfx.deny();
}

canvas.addEventListener('pointerdown', e => handleClick(canvasPos(e)));
canvas.addEventListener('pointermove', e => {
  const p = canvasPos(e);
  G.hover = tileFromPos(p);
  G.hoverPos = p;
});

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); log(isMuted() ? 'Sound off.' : 'Sound on.'); return; }
  if (k === 'h') { G.help = !G.help; return; }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startCampaign(); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && k === 'enter') { startCampaign(); return; }
  if (G.screen === 'clear' && k === 'enter') {
    startBattle(G.battleIndex + 1, G.units.filter(u => u.side === 'hero').map(u => u.hp));
    return;
  }
  if (G.screen !== 'battle' || G.phase !== 'player') return;
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k] && !(k === 'w' && e.shiftKey)) {
    // W is both "up" and Wait only when cursor is already on the selected unit.
    if (k === 'w' && G.selected && G.cursor.x === G.selected.x && G.cursor.y === G.selected.y) { heroWait(G.selected); return; }
    G.cursor.x = Math.max(0, Math.min(COLS - 1, G.cursor.x + dirs[k][0]));
    G.cursor.y = Math.max(0, Math.min(ROWS - 1, G.cursor.y + dirs[k][1]));
    e.preventDefault();
    return;
  }
  if (k === 'enter' || k === ' ') { clickTile(G.cursor.x, G.cursor.y); e.preventDefault(); return; }
  if (k === 'e') { endPlayerTurn(); return; }
  if (k === 'tab') {
    e.preventDefault();
    const heroes = G.units.filter(u => u.side === 'hero' && u.hp > 0);
    const idx = heroes.indexOf(G.selected);
    selectUnit(heroes[(idx + 1) % heroes.length]);
    return;
  }
  if (['1', '2', '3', '4'].includes(k)) {
    const hero = G.units.filter(u => u.side === 'hero')[Number(k) - 1];
    if (hero && hero.hp > 0) selectUnit(hero);
  }
  if (k === 'escape') { G.selected = null; G.reachable = new Map(); }
});

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = (W * scale) + 'px';
  canvas.style.height = (H * scale) + 'px';
  canvas.style.left = ((innerWidth - W * scale) / 2) + 'px';
  canvas.style.top = ((innerHeight - H * scale) / 2) + 'px';
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', resize);
resize();

// --- Screenshot staging (?shot=start|battle|mid|victory) — deterministic real gameplay frames. ---
function stageShot(name) {
  if (name === 'start') { G.screen = 'title'; return; }
  if (name === 'battle') {
    startBattle(0);
    G.banner = null;
    const juno = G.units[1];
    selectUnit(juno);
    G.cursor = { x: 3, y: 3 };
    G.hover = { x: 3, y: 3 };
    log('Juno selected — blue tiles are her move range.', '#9fd8e8');
    return;
  }
  if (name === 'mid') {
    startBattle(1);
    G.banner = null;
    G.round = 3;
    // A believable mid-fight: heroes advanced, damage on both sides, flank set up.
    const [mara, juno, sable, pip] = G.units.filter(u => u.side === 'hero');
    Object.assign(mara, { x: 6, y: 3, px: 6, py: 3, hp: 24 });
    Object.assign(juno, { x: 6, y: 2, px: 6, py: 2, hp: 19 });
    Object.assign(sable, { x: 4, y: 4, px: 4, py: 4, hp: 22 });
    Object.assign(pip, { x: 7, y: 4, px: 7, py: 4, hp: 15 });
    const foes = G.units.filter(u => u.side === 'foe');
    foes[0].hp = 17; // brute, flanked by Mara + Pip
    foes[1].hp = 6; foes[2].hp = 8; foes[4].hp = 11;
    G.chain = 1;
    G.stats = { kills: 2, damage: 63, heals: 9, rounds: 5, chains: 2 };
    selectUnit(mara);
    const c = tileCenter(foes[0].x, foes[0].y);
    floatText(c.x, c.y - 40, '-12', '#ffd23e', true);
    floatText(c.x, c.y - 70, 'FLANK +3 · CHAIN x1', '#ffd23e', true);
    burst(c.x, c.y, '#e0655a', 16);
    G.floats.forEach(f => { f.t = 0.25; });
    log('Mara flanks the Reef Brute for 12! (high glass +2, FLANK +3)', '#ffe1a8');
    log('⚠ The tide surges after this round — clear the shallows (~)!', '#ffd23e');
    return;
  }
  if (name === 'victory') {
    startBattle(2);
    G.units.filter(u => u.side === 'foe').forEach(u => { u.hp = 0; u.dead = true; });
    G.units.filter(u => u.side === 'hero').forEach((u, i) => { u.hp = [30, 22, 26, 16][i]; u.x = 6 + (i % 2); u.y = 2 + i; u.px = u.x; u.py = u.y; });
    G.stats = { kills: 18, damage: 214, heals: 27, rounds: 17, chains: 6 };
    G.banner = null;
    G.screen = 'victory';
  }
}
if (SHOT) stageShot(SHOT);

// Exposed for local playtesting/automation; harmless in normal play.
window.__tideglass = { G, startCampaign, startBattle, clickTile, endPlayerTurn, selectUnit, computeReachable, attackTargets };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  if (G.banner) G.banner.t += dt;
  for (const u of G.units) {
    u.px += (u.x - u.px) * Math.min(1, dt * 9);
    u.py += (u.y - u.py) * Math.min(1, dt * 9);
    if (u.flash > 0) u.flash -= dt;
  }
  G.floats = G.floats.filter(f => (f.t += dt) < 1.5);
  G.particles = G.particles.filter(p => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    return p.t < p.life;
  });
  if (G.screen === 'battle' && G.phase === 'enemy') {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) stepAI();
  }
  draw(ctx, G, { TILE, BOARD_X, BOARD_Y, BUTTONS, terrainAt, unitAt, attackTargets, rangeOf, tileCenter });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

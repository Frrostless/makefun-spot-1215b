// Twinlight Atlas: a spot-the-difference game of 240 campaign boards in
// 12 worlds, 8 difference tricks, 6 modes, 36 stamps, 24 achievements.
// Boots straight into a live board: click either panel where they differ.
import { WORLDS, MODES, TRICKS, STAMPS, ACHIEVEMENTS, HEADLINE, BOARDS_PER_WORLD } from './catalog.js';
import { campaignBoard, dailyBoard, endlessBoard, buildBoard, PANEL_W, PANEL_H } from './boards.js';
import { paintScene } from './paint.js';
import { sfx } from './audio.js';

const W = 1280, H = 800;
const LEFT = { x: 24, y: 104 }, RIGHT = { x: 696, y: 104 };
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// ---------- persistent progress ----------
const save = (() => {
  try { return JSON.parse(localStorage.getItem('twinlight-atlas') || '{}'); } catch { return {}; }
})();
save.cleared ??= {};        // "world-board" -> stars
save.stamps ??= [];
save.achievements ??= [];
save.stats ??= { finds: 0, wins: 0, bestCombo: 0, tricksSeen: [] };
function persist() { try { localStorage.setItem('twinlight-atlas', JSON.stringify(save)); } catch { /* private mode */ } }
function unlock(list, id) { if (!list.includes(id)) { list.push(id); persist(); return true; } return false; }

// ---------- game state ----------
const S = {
  mode: 'campaign', world: 0, boardInWorld: 0, endlessRound: 0,
  board: null, panelCanvases: [], timeLeft: 0, timeTotal: 0, elapsed: 0,
  score: 0, combo: 0, bestComboRun: 0, mistakes: 0, hintsUsed: 0,
  frozenUntil: 0, hint: null, scanUntil: 0, scanQuad: 0, lens: false,
  mouse: { x: 0, y: 0 }, marks: [], rings: [], shakeUntil: 0,
  screen: 'play', botNext: 0, botScore: 0, message: '', messageUntil: 0,
  startedAt: 0, frozenShot: false,
};
let buttons = [];

const MODE_TIME = { campaign: 210, blitz: 90, duel: 180, daily: 180, endless: 150, zen: Infinity };

function boardForMode() {
  if (S.mode === 'campaign') return campaignBoard(S.world, S.boardInWorld);
  if (S.mode === 'daily') return dailyBoard(new Date().toISOString().slice(0, 10));
  if (S.mode === 'endless') return endlessBoard(S.endlessRound);
  const w = (S.world + S.boardInWorld) % WORLDS.length;
  return buildBoard(`${S.mode}-${S.world}-${S.boardInWorld}-${S.endlessRound}`, w,
    S.mode === 'duel' ? 10 : 8);
}

function startBoard(keepScore = false) {
  S.board = boardForMode();
  S.panelCanvases = ['original', 'twin'].map(side => {
    const c = document.createElement('canvas');
    c.width = PANEL_W; c.height = PANEL_H;
    paintScene(c.getContext('2d'), S.board, side);
    return c;
  });
  S.timeTotal = S.timeLeft = MODE_TIME[S.mode];
  S.elapsed = 0; S.combo = 0; S.mistakes = 0; S.hintsUsed = 0;
  S.marks = []; S.rings = []; S.hint = null; S.screen = 'play';
  S.botScore = 0; S.botNext = performance.now() + 9000;
  if (!keepScore) S.score = 0;
  say(`${WORLDS[S.board.world].name}: ${remaining()} differences to find.`);
}

function remaining() { return S.board.diffs.filter(d => !d.found).length; }
function foundCount() { return S.board.diffs.filter(d => d.found && !d.byBot).length; }
function say(text) { S.message = text; S.messageUntil = performance.now() + 4200; statusEl.textContent = text; }

// ---------- actions ----------
function claimDiff(diff, byBot, now) {
  diff.found = true; diff.byBot = byBot;
  for (const p of diff.points) S.rings.push({ x: p.x, y: p.y, at: now, byBot });
  const trick = TRICKS.find(t => t.id === diff.trick);
  if (byBot) {
    S.botScore++;
    sfx.bot();
    say(`Bot claimed one: a ${trick.name.toLowerCase()} trick. ${remaining()} left.`);
  } else {
    S.combo++; S.bestComboRun = Math.max(S.bestComboRun, S.combo);
    const gain = 100 + S.combo * 25;
    S.score += gain;
    if (S.mode === 'blitz') S.timeLeft += 4;
    save.stats.finds++;
    if (!save.stats.tricksSeen.includes(diff.trick)) save.stats.tricksSeen.push(diff.trick);
    sfx.find(S.combo);
    say(`${trick.name}! +${gain} points${S.mode === 'blitz' ? ', +4s' : ''}. ${remaining()} left.`);
    persist();
  }
  if (remaining() === 0) finishBoard(now);
}

function finishBoard(now) {
  const won = S.mode !== 'duel' || foundCount() > S.botScore;
  S.screen = won ? 'win' : 'lose';
  if (won) {
    sfx.win();
    const timeBonus = S.mode === 'zen' ? 0 : Math.round(Math.max(0, S.timeLeft)) * 5;
    S.score += timeBonus;
    save.stats.wins++;
    save.stats.bestCombo = Math.max(save.stats.bestCombo, S.bestComboRun);
    if (S.mode === 'campaign') {
      const key = `${S.world}-${S.boardInWorld}`;
      save.cleared[key] = Math.max(save.cleared[key] || 0, stars());
      const clearedInWorld = Object.keys(save.cleared).filter(k => k.startsWith(`${S.world}-`)).length;
      for (const st of STAMPS.filter(s => s.world === S.world && clearedInWorld >= s.need)) {
        if (unlock(save.stamps, st.id)) say(`Stamp earned: ${st.name}`);
      }
    }
    checkAchievements();
    persist();
  } else sfx.lose();
}

function stars() {
  if (S.mistakes === 0 && S.hintsUsed === 0) return 3;
  if (S.mistakes <= 2) return 2;
  return 1;
}
function rankTitle() {
  const total = S.board.diffs.length;
  if (S.mistakes === 0 && S.hintsUsed === 0) return 'Grand Observer';
  if (foundCount() === total && S.elapsed < 90) return 'Eagle Eye';
  if (S.bestComboRun >= 5) return 'Sharp Spotter';
  return 'Keen Looker';
}

function checkAchievements() {
  const st = save.stats, got = [];
  const give = i => { if (unlock(save.achievements, ACHIEVEMENTS[i].id)) got.push(ACHIEVEMENTS[i].name); };
  if (st.finds >= 1) give(0);
  if (st.finds >= 10) give(1);
  if (st.finds >= 100) give(2);
  if (st.finds >= 500) give(3);
  if (S.bestComboRun >= 5) give(4);
  if (S.bestComboRun >= 10) give(5);
  if (S.mistakes === 0) give(6);
  if (S.elapsed < 60 && S.mode !== 'zen') give(7);
  if (S.mode === 'blitz') give(8);
  if (S.mode === 'duel') give(9);
  if (S.mode === 'daily') give(10);
  if (S.mode === 'endless' && S.endlessRound >= 4) give(11);
  if (S.mode === 'zen') give(12);
  if (S.hintsUsed === 0) give(13);
  if (S.lens) give(14);
  if (Object.keys(save.cleared).length >= BOARDS_PER_WORLD) give(17);
  if (Object.keys(save.cleared).length >= HEADLINE.boards / 2) give(18);
  if (Object.keys(save.cleared).length >= HEADLINE.boards) give(19);
  if (st.tricksSeen.length >= 8) give(22);
  if (S.board.world === 11) give(23);
  if (got.length) say(`Achievement: ${got.join(', ')}`);
}

function nextBoard() {
  if (S.mode === 'campaign') {
    S.boardInWorld++;
    if (S.boardInWorld >= BOARDS_PER_WORLD) { S.boardInWorld = 0; S.world = (S.world + 1) % WORLDS.length; }
  } else if (S.mode === 'endless') S.endlessRound++;
  else { S.boardInWorld = (S.boardInWorld + 1) % BOARDS_PER_WORLD; }
  startBoard(S.mode === 'endless');
}

function useHint(now) {
  const open = S.board.diffs.filter(d => !d.found);
  if (!open.length) return;
  const d = open[Math.floor(Math.random() * open.length)];
  S.hint = { x: d.points[0].x, y: d.points[0].y, until: now + 2800 };
  S.hintsUsed++; S.score = Math.max(0, S.score - 150);
  sfx.hint();
  const trick = TRICKS.find(t => t.id === d.trick);
  say(`Hint: ${trick.hint}. (-150)`);
}
function useFreeze(now) {
  S.frozenUntil = now + 10000; sfx.hint();
  unlock(save.achievements, ACHIEVEMENTS[15].id);
  say('Clock frozen for 10 seconds.');
}
function useScan(now) {
  const open = S.board.diffs.filter(d => !d.found);
  if (!open.length) return;
  const p = open[0].points[0];
  S.scanQuad = (p.x > PANEL_W / 2 ? 1 : 0) + (p.y > PANEL_H / 2 ? 2 : 0);
  S.scanUntil = now + 4000;
  unlock(save.achievements, ACHIEVEMENTS[16].id);
  sfx.hint();
  say('Quadrant scan: one difference glows in the lit quarter.');
}

// ---------- input ----------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointermove', e => { S.mouse = toGame(e); });
canvas.addEventListener('pointerdown', e => {
  const m = toGame(e); S.mouse = m;
  const now = performance.now();
  for (const b of buttons) {
    if (m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h) { sfx.click(); b.action(now); return; }
  }
  if (S.screen !== 'play') return;
  for (const panel of [LEFT, RIGHT]) {
    const px = m.x - panel.x, py = m.y - panel.y;
    if (px < 0 || py < 0 || px > PANEL_W || py > PANEL_H) continue;
    const hit = S.board.diffs.find(d => !d.found &&
      d.points.some(p => (p.x - px) ** 2 + (p.y - py) ** 2 <= d.radius ** 2));
    if (hit) { claimDiff(hit, false, now); return; }
    // Wrong click: red X, shake, -5s (never in Zen), combo lost.
    S.mistakes++; S.combo = 0; S.shakeUntil = now + 320;
    S.marks.push({ x: px, y: py, until: now + 900 });
    if (S.mode !== 'zen') S.timeLeft = Math.max(0, S.timeLeft - 5);
    sfx.wrong();
    say(S.mode === 'zen' ? 'Not there. Keep looking.' : 'Wrong spot: -5 seconds.');
    return;
  }
});
window.addEventListener('keydown', e => {
  const now = performance.now();
  const k = e.key.toLowerCase();
  if (k === 'h') useHint(now);
  else if (k === 'f') useFreeze(now);
  else if (k === 's') useScan(now);
  else if (k === 'm' || k === 'l') { S.lens = !S.lens; }
  else if (k === 'a') S.screen = S.screen === 'atlas' ? 'play' : 'atlas';
  else if (k === 'n' && S.screen !== 'play') nextBoard();
  else if (k === 'r') startBoard();
  else if (k >= '1' && k <= '6') { S.mode = MODES[Number(k) - 1].id; startBoard(); }
});

// ---------- drawing helpers ----------
function rr(x, y, w, h, r, fill) {
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}
function text(str, x, y, size, fill, align = 'left', weight = 700) {
  g.fillStyle = fill; g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, x, y);
}
function button(x, y, w, h, label, action, opts = {}) {
  const active = opts.active;
  rr(x, y, w, h, 9, active ? '#ffd23f' : (opts.fill || '#232c52'));
  g.strokeStyle = active ? '#fff3c4' : '#46538a'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(x, y, w, h, 9); g.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 14, active ? '#23203a' : '#e8ecff', 'center');
  buttons.push({ x, y, w, h, action });
}
function ring(x, y, r, color, width = 5) {
  g.strokeStyle = color; g.lineWidth = width;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2;
  g.beginPath(); g.arc(x, y, r + width / 2 + 1, 0, 7); g.stroke();
}
function check(x, y, color) {
  g.strokeStyle = color; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 11, y + 1); g.lineTo(x - 3, y + 9); g.lineTo(x + 13, y - 10); g.stroke();
}
function drawStar(x, y, r, fill) {
  g.fillStyle = fill; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.46 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill();
}

function drawPanel(panel, sideIndex, label, now) {
  const shake = now < S.shakeUntil ? Math.sin(now / 18) * 5 : 0;
  g.save();
  g.translate(panel.x + shake, panel.y);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
  rr(-4, -4, PANEL_W + 8, PANEL_H + 8, 16, '#f4f6ff');
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.save();
  g.beginPath(); g.roundRect(0, 0, PANEL_W, PANEL_H, 12); g.clip();
  g.drawImage(S.panelCanvases[sideIndex], 0, 0);
  // Quadrant scan glow.
  if (now < S.scanUntil) {
    const qx = (S.scanQuad % 2) * PANEL_W / 2, qy = Math.floor(S.scanQuad / 2) * PANEL_H / 2;
    g.fillStyle = 'rgba(255,210,63,.28)'; g.fillRect(qx, qy, PANEL_W / 2, PANEL_H / 2);
    g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.strokeRect(qx + 2, qy + 2, PANEL_W / 2 - 4, PANEL_H / 2 - 4);
  }
  // Found rings on BOTH panels; bot claims in magenta, yours in green.
  for (const d of S.board.diffs) {
    if (!d.found) continue;
    for (const p of d.points) {
      ring(p.x, p.y, 34, d.byBot ? '#ff3fa4' : '#22c55e', 6);
      check(p.x + 24, p.y - 24, d.byBot ? '#ff3fa4' : '#16a34a');
    }
  }
  // Hint ring pulses around one unfound difference.
  if (S.hint && now < S.hint.until) {
    const pulse = 40 + Math.sin(now / 160) * 9;
    ring(S.hint.x, S.hint.y, pulse, '#ffb020', 5);
    ring(S.hint.x, S.hint.y, pulse + 14, 'rgba(255,176,32,.55)', 3);
  }
  // Wrong-click red X marks.
  for (const m of S.marks) {
    if (now > m.until) continue;
    g.strokeStyle = '#ef2b2b'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(m.x - 14, m.y - 14); g.lineTo(m.x + 14, m.y + 14);
    g.moveTo(m.x + 14, m.y - 14); g.lineTo(m.x - 14, m.y + 14);
    g.stroke();
  }
  g.restore();
  // Panel label chip.
  rr(10, 10, sideIndex === 0 ? 118 : 78, 30, 15, sideIndex === 0 ? 'rgba(20,26,51,.88)' : 'rgba(120,40,90,.9)');
  text(label, 10 + (sideIndex === 0 ? 59 : 39), 26, 16, '#ffffff', 'center', 800);
  g.restore();
}

function drawLens() {
  if (!S.lens) return;
  for (const [panel, idx] of [[LEFT, 0], [RIGHT, 1]]) {
    const px = S.mouse.x - panel.x, py = S.mouse.y - panel.y;
    if (px < 0 || py < 0 || px > PANEL_W || py > PANEL_H) continue;
    const R = 96, zoom = 2.1, src = (R * 2) / zoom;
    g.save();
    g.beginPath(); g.arc(S.mouse.x, S.mouse.y, R, 0, 7); g.clip();
    g.drawImage(S.panelCanvases[idx], px - src / 2, py - src / 2, src, src,
      S.mouse.x - R, S.mouse.y - R, R * 2, R * 2);
    g.restore();
    ring(S.mouse.x, S.mouse.y, R, '#ffd23f', 5);
    rr(S.mouse.x - 44, S.mouse.y + R - 14, 88, 26, 13, 'rgba(20,26,51,.92)');
    text('LENS 2.1x', S.mouse.x, S.mouse.y + R, 14, '#ffd23f', 'center', 800);
  }
}

function draw(now) {
  buttons = [];
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1b2347'); grad.addColorStop(1, '#10142c');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  // Header: title, mode tabs, score and clock.
  text('TWINLIGHT ATLAS', 24, 30, 30, '#ffffff', 'left', 900);
  text(`${HEADLINE.boards} boards · ${HEADLINE.worlds} worlds · ${HEADLINE.tricks} tricks · ${HEADLINE.modes} modes`,
    24, 58, 15, '#aeb9e8', 'left', 600);
  MODES.forEach((m, i) => {
    button(352 + i * 104, 16, 98, 40, m.name, () => { S.mode = m.id; S.endlessRound = 0; startBoard(); },
      { active: S.mode === m.id, size: 14 });
  });
  text(`SCORE ${S.score}`, 1256, 28, 22, '#ffd23f', 'right', 900);
  const clock = S.mode === 'zen' ? 'ZEN - NO CLOCK'
    : `${Math.floor(Math.max(0, S.timeLeft) / 60)}:${String(Math.floor(Math.max(0, S.timeLeft) % 60)).padStart(2, '0')}` +
      (now < S.frozenUntil ? ' FROZEN' : '');
  text(clock, 1256, 58, 18, S.timeLeft < 20 && S.mode !== 'zen' ? '#ff7b7b' : '#e8ecff', 'right', 800);
  text(`${WORLDS[S.board.world].name} · Board ${S.mode === 'campaign' ? S.boardInWorld + 1 : S.endlessRound + 1}`,
    352, 76, 16, '#aeb9e8', 'left', 700);
  if (S.mode === 'duel') {
    text(`YOU ${foundCount()}  vs  BOT ${S.botScore}`, 1256, 80, 17, '#ff9fd2', 'right', 900);
  }

  drawPanel(LEFT, 0, 'ORIGINAL', now);
  drawPanel(RIGHT, 1, 'TWIN', now);

  // Center column: the big counter the whole game revolves around.
  const cx = 640;
  rr(592, 104, 96, 430, 16, 'rgba(255,255,255,.07)');
  text(String(remaining()), cx, 168, 76, '#ffd23f', 'center', 900);
  text('DIFFERENCES', cx, 216, 15, '#ffffff', 'center', 800);
  text('LEFT', cx, 238, 15, '#ffffff', 'center', 800);
  // Found pips.
  S.board.diffs.forEach((d, i) => {
    const px = 616 + (i % 3) * 24, py = 262 + Math.floor(i / 3) * 22;
    g.fillStyle = d.found ? (d.byBot ? '#ff3fa4' : '#22c55e') : 'rgba(255,255,255,.22)';
    g.beginPath(); g.arc(px, py, 8, 0, 7); g.fill();
    if (d.found) { g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px - 4, py); g.lineTo(px - 1, py + 3.5); g.lineTo(px + 4.5, py - 3.5); g.stroke(); }
  });
  const pipRows = Math.ceil(S.board.diffs.length / 3);
  const toolY = 262 + pipRows * 22 + 12;
  text(S.combo > 1 ? `COMBO x${S.combo}` : 'COMBO -', cx, toolY, 16, S.combo > 1 ? '#7bf0a8' : '#8b96c4', 'center', 900);
  button(600, toolY + 16, 80, 32, 'Hint', useHint, { size: 15 });
  button(600, toolY + 54, 80, 32, 'Freeze', useFreeze, { size: 15 });
  button(600, toolY + 92, 80, 32, 'Scan', useScan, { size: 15 });
  button(600, toolY + 130, 80, 32, 'Lens 2.1x', () => { S.lens = !S.lens; },
    { size: 14, active: S.lens });

  drawLens();

  // Timer bar.
  rr(24, 548, 1232, 16, 8, 'rgba(255,255,255,.14)');
  if (S.mode !== 'zen') {
    const frac = Math.max(0, Math.min(1, S.timeLeft / S.timeTotal));
    rr(24, 548, 1232 * frac, 16, 8, now < S.frozenUntil ? '#7dd3fc' : frac < 0.18 ? '#ef4444' : '#22c55e');
  } else rr(24, 548, 1232, 16, 8, '#7dd3fc');

  // Message line.
  text(now < S.messageUntil ? S.message : MODES.find(m => m.id === S.mode).blurb,
    24, 588, 19, '#ffffff', 'left', 700);
  text(`Stamps ${save.stamps.length}/${HEADLINE.stamps} · Achievements ${save.achievements.length}/${HEADLINE.achievements} · Props ${HEADLINE.propKinds} kinds`,
    1256, 588, 16, '#aeb9e8', 'right', 700);

  // Campaign atlas strip: 12 worlds, 20 board dots each.
  WORLDS.forEach((w, wi) => {
    const x = 24 + wi * 104;
    rr(x, 612, 96, 96, 12, wi === S.board.world ? '#2c3868' : 'rgba(255,255,255,.06)');
    if (wi === S.board.world) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, 612, 96, 96, 12); g.stroke(); }
    const skyGrad = g.createLinearGradient(x, 620, x, 652);
    skyGrad.addColorStop(0, w.sky[0]); skyGrad.addColorStop(1, w.ground);
    rr(x + 8, 620, 80, 30, 7, skyGrad);
    circChip(x + 76, 630, 7, w.accent);
    text(w.name, x + 48, 662, 12.5, '#ffffff', 'center', 800);
    for (let b = 0; b < BOARDS_PER_WORLD; b++) {
      const dx = x + 13 + (b % 10) * 8, dy = 680 + Math.floor(b / 10) * 11;
      g.fillStyle = save.cleared[`${wi}-${b}`] ? '#ffd23f'
        : (wi === S.world && b === S.boardInWorld && S.mode === 'campaign') ? '#ffffff' : 'rgba(255,255,255,.28)';
      g.beginPath(); g.arc(dx, dy, 3, 0, 7); g.fill();
    }
    buttons.push({ x, y: 612, w: 96, h: 96, action: () => { S.mode = 'campaign'; S.world = wi; S.boardInWorld = 0; startBoard(); } });
  });

  text('Click a difference on either picture · H hint · F freeze · S scan · M lens · A atlas · 1-6 modes · Wrong click -5s',
    640, 744, 16, '#8b96c4', 'center', 600);
  text('Tricks: ' + TRICKS.map(t => t.name).join(' · '), 640, 772, 15, '#6f7cab', 'center', 600);

  if (S.screen === 'atlas') drawAtlas();
  if (S.screen === 'win' || S.screen === 'lose') drawEndCard(now);
}
function circChip(x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

function drawAtlas() {
  g.fillStyle = 'rgba(10,13,30,.88)'; g.fillRect(0, 0, W, H);
  rr(70, 46, 1140, 708, 22, '#1d2650');
  text('THE ATLAS', 640, 92, 40, '#ffffff', 'center', 900);
  text(`${HEADLINE.boards} campaign boards · ${HEADLINE.stamps} stamps · ${HEADLINE.achievements} achievements · click a world to play it`,
    640, 128, 17, '#aeb9e8', 'center', 600);
  WORLDS.forEach((w, wi) => {
    const x = 104 + (wi % 4) * 272, y = 156 + Math.floor(wi / 4) * 148;
    rr(x, y, 252, 132, 16, 'rgba(255,255,255,.07)');
    const skyGrad = g.createLinearGradient(x, y, x, y + 62);
    skyGrad.addColorStop(0, w.sky[0]); skyGrad.addColorStop(1, w.ground);
    rr(x + 12, y + 12, 228, 52, 10, skyGrad);
    circChip(x + 214, y + 30, 12, w.accent);
    text(`${wi + 1}. ${w.name}`, x + 16, y + 86, 18, '#ffffff', 'left', 800);
    const cleared = Object.keys(save.cleared).filter(k => k.startsWith(`${wi}-`)).length;
    rr(x + 168, y + 20, 68, 24, 12, 'rgba(20,26,51,.75)');
    text(`${cleared}/${BOARDS_PER_WORLD}`, x + 202, y + 33, 15, '#ffd23f', 'center', 800);
    for (let b = 0; b < BOARDS_PER_WORLD; b++) {
      g.fillStyle = save.cleared[`${wi}-${b}`] ? '#ffd23f' : 'rgba(255,255,255,.25)';
      g.beginPath(); g.arc(x + 18 + b * 8.5, y + 112, 3.4, 0, 7); g.fill();
    }
    const stampsHere = STAMPS.filter(s => s.world === wi && save.stamps.includes(s.id)).length;
    for (let i = 0; i < 3; i++) drawStar(x + 198 + i * 20, y + 112, 7.5, i < stampsHere ? '#ffd23f' : 'rgba(255,255,255,.25)');
    buttons.push({ x, y, w: 252, h: 132, action: () => { S.mode = 'campaign'; S.world = wi; S.boardInWorld = 0; startBoard(); } });
  });
  const unlocked = ACHIEVEMENTS.filter(a => save.achievements.includes(a.id)).map(a => a.name);
  text(unlocked.length ? `Achievements: ${unlocked.slice(0, 6).join(' · ')}${unlocked.length > 6 ? ' ...' : ''}`
    : 'Achievements await: first find, combos, flawless boards, bot wins and more.',
    640, 622, 16, '#cdd7ff', 'center', 600);
  button(540, 656, 200, 48, 'Back to the hunt', () => { S.screen = 'play'; }, { size: 17, fill: '#2c3868' });
}

function drawEndCard(now) {
  g.fillStyle = 'rgba(10,13,30,.62)'; g.fillRect(0, 0, W, H);
  const won = S.screen === 'win';
  rr(390, 196, 500, 408, 24, '#232c58');
  g.strokeStyle = won ? '#ffd23f' : '#5a6aa8'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(390, 196, 500, 408, 24); g.stroke();
  text(won ? 'BOARD CLEARED!' : (S.mode === 'duel' ? 'THE BOT WINS' : 'TIME UP'),
    640, 252, 40, '#ffffff', 'center', 900);
  if (won) for (let i = 0; i < 3; i++) drawStar(566 + i * 74, 322, 34, i < stars() ? '#ffd23f' : 'rgba(255,255,255,.22)');
  text(`Rank: ${rankTitle()}`, 640, 386, 24, '#ffd23f', 'center', 800);
  text(`Found ${foundCount()}/${S.board.diffs.length} · Score ${S.score} · Best combo x${S.bestComboRun}`,
    640, 428, 19, '#e8ecff', 'center', 700);
  text(`Time ${Math.round(S.elapsed)}s · Mistakes ${S.mistakes} · Hints ${S.hintsUsed}` +
    (S.mode === 'duel' ? ` · Bot ${S.botScore}` : ''), 640, 460, 17, '#aeb9e8', 'center', 600);
  const stampNames = STAMPS.filter(s => save.stamps.includes(s.id)).slice(-1).map(s => s.name);
  if (stampNames.length) text(`Latest stamp: ${stampNames[0]}`, 640, 492, 16, '#7bf0a8', 'center', 700);
  button(452, 522, 176, 52, 'Next board', () => nextBoard(), { size: 18, active: true });
  button(652, 522, 176, 52, 'Atlas', () => { S.screen = 'atlas'; }, { size: 18 });
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S.screen === 'play' && !S.frozenShot) {
    if (now >= S.frozenUntil) {
      S.elapsed += dt;
      if (S.mode !== 'zen') {
        S.timeLeft -= dt;
        if (S.timeLeft <= 0) { S.timeLeft = 0; S.screen = 'lose'; sfx.lose(); say('Time up.'); }
      }
      if (S.mode === 'duel' && now >= S.botNext && remaining() > 0) {
        const open = S.board.diffs.filter(d => !d.found);
        claimDiff(open[Math.floor(Math.random() * open.length)], true, now);
        S.botNext = now + 8000 + Math.random() * 5000;
      }
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- boot: straight into a live board; ?shot= stages screenshots ----------
function boot() {
  if (shot === 'cover') {
    S.mode = 'campaign'; S.world = 0; S.boardInWorld = 11;
    startBoard();
    S.frozenShot = true;
    const now = performance.now();
    S.board.diffs.slice(0, 4).forEach(d => { d.found = true; });
    S.combo = 4; S.bestComboRun = 4; S.score = 1450; S.timeLeft = 132; S.elapsed = 78;
    const open = S.board.diffs.find(d => !d.found);
    S.hint = { x: open.points[0].x, y: open.points[0].y, until: now + 60000 };
    for (let b = 0; b < 11; b++) save.cleared[`0-${b}`] = 3;
    say('Recolor! +200 points. 5 left - the hint ring marks another.');
  } else if (shot === 'duel') {
    S.mode = 'duel'; S.world = 7; S.boardInWorld = 3;
    startBoard();
    S.frozenShot = true;
    S.board.diffs.slice(0, 3).forEach(d => { d.found = true; });
    S.board.diffs.slice(3, 5).forEach(d => { d.found = true; d.byBot = true; });
    S.botScore = 2; S.combo = 3; S.score = 980; S.timeLeft = 96; S.elapsed = 84;
    S.lens = true;
    const open = S.board.diffs.find(d => !d.found);
    S.mouse = { x: RIGHT.x + open.points[0].x, y: RIGHT.y + open.points[0].y };
    say('Bot Duel: you 3, bot 2. The 2.1x lens is on the twin.');
  } else if (shot === 'atlas') {
    S.mode = 'campaign'; S.world = 2; S.boardInWorld = 6;
    startBoard();
    S.frozenShot = true;
    for (let wi = 0; wi < 3; wi++) for (let b = 0; b < 20 - wi * 6; b++) save.cleared[`${wi}-${b}`] = 2;
    save.stamps = STAMPS.slice(0, 5).map(s => s.id);
    save.achievements = ACHIEVEMENTS.slice(0, 7).map(a => a.id);
    S.screen = 'atlas';
  } else if (shot === 'win') {
    S.mode = 'campaign'; S.world = 4; S.boardInWorld = 9;
    startBoard();
    S.frozenShot = true;
    S.board.diffs.forEach(d => { d.found = true; });
    S.combo = 8; S.bestComboRun = 8; S.score = 2840; S.elapsed = 74; S.timeLeft = 136;
    save.stamps = [STAMPS[12].id];
    S.screen = 'win';
  } else {
    // Resume campaign where the player left off, else board one.
    const cleared = Object.keys(save.cleared).length;
    S.world = Math.min(11, Math.floor(cleared / BOARDS_PER_WORLD));
    S.boardInWorld = cleared % BOARDS_PER_WORLD;
    startBoard();
  }
  requestAnimationFrame(frame);
}
boot();

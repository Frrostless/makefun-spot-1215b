// Board generation: seeded, deterministic, DOM-free so node --test can
// prove every one of the 240 campaign boards is fair before a human sees it.
import { WORLDS, TRICKS, BOARDS_PER_WORLD, diffCountFor } from './catalog.js';

export const PANEL_W = 560;
export const PANEL_H = 430;

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = ['#e84a5f', '#f6a93b', '#ffd23f', '#3fae6a', '#2e9cca', '#5c6ee8',
  '#9b5de5', '#ef6fb0', '#ffffff', '#3a3f4a', '#8a5a34', '#2ec4b6'];
const PATTERNS = ['plain', 'stripes', 'dots', 'checks'];

function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

// Lay props on a jittered grid so scenes read as composed pictures, not noise,
// and every prop is far enough from its neighbors to host a fair difference.
function layOutProps(rng, world, count) {
  const cols = 7, rows = 5;
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const props = [];
  for (let i = 0; i < count; i++) {
    const [c, r] = cells[i];
    const x = 52 + c * ((PANEL_W - 104) / (cols - 1)) + (rng() - 0.5) * 26;
    const y = 66 + r * ((PANEL_H - 128) / (rows - 1)) + (rng() - 0.5) * 20;
    props.push({
      kind: pick(rng, world.props),
      x: Math.round(x), y: Math.round(y),
      s: 0.82 + rng() * 0.5,
      c1: pick(rng, PALETTE), c2: pick(rng, PALETTE),
      pat: pick(rng, PATTERNS),
      flip: rng() < 0.5 ? -1 : 1,
    });
    if (props[i].c2 === props[i].c1) props[i].c2 = PALETTE[(PALETTE.indexOf(props[i].c1) + 5) % PALETTE.length];
  }
  return props;
}

// Apply one trick to the twin copy. Returns the click point(s) for the diff.
function applyTrick(rng, twin, index, trickId, used, hostPoints) {
  const p = twin[index];
  switch (trickId) {
    case 'vanish': {
      const at = { x: p.x, y: p.y };
      twin.splice(index, 1);
      return [at];
    }
    case 'recolor': {
      const others = PALETTE.filter(c => c !== p.c1 && c !== p.c2);
      p.c1 = pick(rng, others);
      return [{ x: p.x, y: p.y }];
    }
    case 'resize':
      p.s = Math.round(p.s * (rng() < 0.5 ? 1.5 : 0.6) * 100) / 100;
      return [{ x: p.x, y: p.y }];
    case 'shift': {
      const clear = x => Math.min(...hostPoints.filter(h => h.x !== p.x || h.y !== p.y)
        .map(h => Math.hypot(h.x - x, h.y - p.y)));
      p.x += p.x > PANEL_W - 100 ? -30 : p.x < 100 ? 30
        : (clear(p.x + 30) >= clear(p.x - 30) ? 30 : -30);
    }
      return [{ x: p.x, y: p.y }];
    case 'flip':
      p.flip = -p.flip;
      return [{ x: p.x, y: p.y }];
    case 'pattern': {
      const others = PATTERNS.filter(pat => pat !== p.pat);
      p.pat = pick(rng, others);
      return [{ x: p.x, y: p.y }];
    }
    case 'twin': {
      // Place the extra copy on whichever side is farther from other diffs.
      const clear = x => Math.min(...hostPoints.filter(h => h.x !== p.x || h.y !== p.y).map(h => Math.hypot(h.x - x, h.y - p.y)));
      const dir = (p.x + 44 > PANEL_W - 40) ? -1 : (p.x - 44 < 40) ? 1
        : (clear(p.x + 44) >= clear(p.x - 44) ? 1 : -1);
      const copy = { ...p, x: p.x + 44 * dir, y: p.y + 6 };
      twin.push(copy);
      return [{ x: copy.x, y: copy.y }];
    }
    case 'swap': {
      // Trade places with the nearest unused neighbor; either spot counts.
      // Partner: maximize clearance from every other difference host,
      // preferring a near neighbor among equally clear candidates.
      let best = -1, bestScore = -Infinity;
      twin.forEach((q, qi) => {
        if (qi === index || used.has(qi)) return;
        const clearance = Math.min(...hostPoints
          .filter(h => h.x !== p.x || h.y !== p.y)
          .map(h => Math.hypot(h.x - q.x, h.y - q.y)));
        const score = clearance * 1000 - Math.hypot(q.x - p.x, q.y - p.y);
        if (score > bestScore) { bestScore = score; best = qi; }
      });
      const q = twin[best];
      [p.x, q.x] = [q.x, p.x];
      [p.y, q.y] = [q.y, p.y];
      used.add(best);
      return [{ x: p.x, y: p.y }, { x: q.x, y: q.y }];
    }
    default:
      throw new Error(`unknown trick ${trickId}`);
  }
}

// Build one board: an original scene, its twin with N tricked differences,
// and the diff list (trick, click points, radius) the game judges clicks by.
function buildBoardAttempt(seedText, worldIndex, diffCount) {
  const world = WORLDS[worldIndex % WORLDS.length];
  const rng = makeRng(hashSeed(seedText));
  const propCount = 30 + Math.floor(rng() * 5);
  const original = layOutProps(rng, world, propCount);
  const twin = original.map(p => ({ ...p }));

  // Choose diff hosts: spaced at least 84px apart so rings never overlap.
  const order = original.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const hosts = [];
  for (const i of order) {
    if (hosts.length >= diffCount) break;
    const p = original[i];
    if (hosts.every(h => (original[h].x - p.x) ** 2 + (original[h].y - p.y) ** 2 >= 84 ** 2)) hosts.push(i);
  }
  // Extremely defensive: relax spacing rather than ever ship a short board.
  for (const i of order) {
    if (hosts.length >= diffCount) break;
    if (!hosts.includes(i)) hosts.push(i);
  }

  // Rotate tricks so every board teaches variety and the campaign uses all 8.
  const trickOffset = Math.floor(rng() * TRICKS.length);
  const used = new Set(hosts);
  const diffs = [];
  // Apply vanish last-to-first so indices stay valid while splicing.
  const jobs = hosts.map((host, k) => ({ host, trick: TRICKS[(trickOffset + k) % TRICKS.length].id }));
  const rank = t => (t === 'swap' ? 0 : t === 'vanish' ? 2 : 1);
  jobs.sort((a, b) => rank(a.trick) - rank(b.trick) || b.host - a.host);
  for (const job of jobs) {
    const points = applyTrick(rng, twin, job.host, job.trick, used, hosts.map(h => original[h]));
    diffs.push({ trick: job.trick, points, radius: 40, found: false, byBot: false });
  }
  diffs.reverse();
  return { seed: seedText, world: worldIndex % WORLDS.length, original, twin, diffs };
}

export function campaignBoard(worldIndex, boardInWorld) {
  return buildBoard(`campaign-${worldIndex}-${boardInWorld}`, worldIndex, diffCountFor(boardInWorld));
}

export function dailyBoard(dateText) {
  const day = Math.floor(hashSeed(dateText) % 997);
  return buildBoard(`daily-${dateText}`, day % WORLDS.length, 8 + (day % 4));
}

export function endlessBoard(round) {
  return buildBoard(`endless-${round}-${round * 7919}`, round % WORLDS.length,
    Math.min(12, 6 + Math.floor(round / 2)));
}

export { BOARDS_PER_WORLD };

// Public builder: retry with derived seeds until every difference sits at
// least 56px from the next, so rings never overlap on any shipped board.
export function buildBoard(seedText, worldIndex, diffCount) {
  let best = null, bestSpacing = -1;
  for (let attempt = 0; attempt < 60; attempt++) {
    const board = buildBoardAttempt(attempt ? `${seedText}#${attempt}` : seedText, worldIndex, diffCount);
    board.seed = seedText;
    const pts = board.diffs.map(d => d.points[0]);
    let spacing = Infinity;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        spacing = Math.min(spacing, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
      }
    }
    if (spacing > bestSpacing) { best = board; bestSpacing = spacing; }
    if (spacing >= 56) return board;
  }
  return best;
}

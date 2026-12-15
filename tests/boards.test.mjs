import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEADLINE, WORLDS, TRICKS, MODES, STAMPS, ACHIEVEMENTS, PROP_KINDS, diffCountFor } from '../game/src/catalog.js';
import { campaignBoard, dailyBoard, PANEL_W, PANEL_H } from '../game/src/boards.js';

test('headline counts are real', () => {
  assert.equal(HEADLINE.boards, 240);
  assert.equal(WORLDS.length, 12);
  assert.equal(TRICKS.length, 8);
  assert.equal(MODES.length, 6);
  assert.equal(STAMPS.length, 36);
  assert.equal(ACHIEVEMENTS.length, 24);
  assert.equal(PROP_KINDS.length, 46);
  assert.equal(diffCountFor(0), 5);
  assert.equal(diffCountFor(19), 12);
  for (const w of WORLDS) for (const k of w.props) assert.ok(PROP_KINDS.includes(k), `${w.name} prop ${k}`);
});

test('all 240 campaign boards generate fair, spaced, genuinely different twins', () => {
  const tricksSeen = new Set();
  for (let wi = 0; wi < 12; wi++) {
    for (let b = 0; b < 20; b++) {
      const board = campaignBoard(wi, b);
      assert.equal(board.diffs.length, diffCountFor(b), `world ${wi} board ${b} diff count`);
      assert.notDeepEqual(board.twin, board.original, `world ${wi} board ${b} twin differs`);
      assert.ok(board.original.length >= 30, 'scene is populated');
      const pts = board.diffs.map(d => d.points[0]);
      for (const d of board.diffs) {
        tricksSeen.add(d.trick);
        for (const p of d.points) {
          assert.ok(p.x >= 14 && p.x <= PANEL_W - 14, `diff x in panel ${p.x}`);
          assert.ok(p.y >= 24 && p.y <= PANEL_H - 14, `diff y in panel ${p.y}`);
        }
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          assert.ok(dist >= 52, `world ${wi} board ${b} diffs ${i}/${j} spaced (${dist.toFixed(0)}px)`);
        }
      }
    }
  }
  assert.deepEqual([...tricksSeen].sort(), TRICKS.map(t => t.id).sort(), 'all 8 tricks occur');
});

test('daily board is deterministic per date', () => {
  assert.deepEqual(dailyBoard('2026-12-15'), dailyBoard('2026-12-15'));
  assert.notDeepEqual(dailyBoard('2026-12-15').original, dailyBoard('2026-12-16').original);
});

test('campaign generation is deterministic', () => {
  assert.deepEqual(campaignBoard(3, 7), campaignBoard(3, 7));
});

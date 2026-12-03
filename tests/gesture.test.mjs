import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readHand, GestureInput } from '../src/gesture-math.js';
import { FrameQuality, qualityRatios } from '../src/quality.js';

function hand(lift, x = .5, y = .5, sideways = .01) {
  const p = Array.from({ length: 21 }, () => ({ x: .5, y: .6 }));
  p[0] = { x: .5, y: .8 }; p[9] = { x: .5, y: .6 };
  p[5] = { x, y };
  p[6] = { x, y: y - .02 };
  p[8] = { x: x + sideways, y: p[6].y - lift };
  return p;
}
test('only upward index lift triggers fire, with a lower release threshold', () => {
  assert.equal(readHand(hand(.06)).raised, true);
  assert.equal(readHand(hand(.03)).raised, false);
  assert.equal(readHand(hand(.03), true).raised, true);
  assert.equal(readHand(hand(.01), true).raised, false);
  assert.equal(readHand(hand(-.08)).raised, false);
  assert.equal(readHand(hand(.06, .5, .5, .12)).raised, false);
});
test('mirror coordinates and reject missing, malformed, tiny hands', () => {
  assert.equal(readHand(hand(1, .15, .15)).x, 1);
  assert.ok(readHand(hand(1, .85, .85)).x < 1e-12);
  assert.equal(readHand(null), null); assert.equal(readHand([]), null);
  const p = hand(1); p[8].x = NaN; assert.equal(readHand(p), null);
  const tiny = hand(1); tiny[9] = tiny[0]; assert.equal(readHand(tiny), null);
});
test('release required on start, loss, stale input and restart', () => {
  const input = new GestureInput();
  input.update(hand(.08), 0); assert.equal(input.firing, false);
  input.update(hand(0), 40); input.update(hand(.08), 80); assert.equal(input.firing, true);
  input.update(hand(0), 100); assert.equal(input.firing, false);
  input.update(hand(.08), 110); assert.equal(input.firing, true);
  input.update(null, 120); assert.equal(input.firing, false);
  input.update(hand(.08), 160); assert.equal(input.firing, false);
  input.update(hand(0), 200); input.update(hand(.08), 240); input.expire(491);
  assert.equal(input.tracked, false); assert.equal(input.firing, false);
  input.update(hand(.08), 520); assert.equal(input.firing, false);
});
test('lifting the finger keeps aim stable and moving the hand responds in one frame', () => {
  const input = new GestureInput();
  input.update(hand(0, .7), 0); const start = input.x;
  input.update(hand(.08, .7), 33); assert.equal(input.x, start);
  assert.ok(input.firing);
  input.update(hand(.08, .3), 66);
  assert.ok(input.x > .6 && input.x < 1);
});
test('quality tiers never increase resolution on a low DPI display', () => {
  for (const dpr of [.75, 1, 1.5, 2, 3]) { const ratios = qualityRatios(dpr); assert.ok(ratios[0] >= ratios[1] && ratios[1] >= ratios[2]); assert.ok(ratios[0] <= dpr); }
});
function windowFrames(q, dt) { let r; for (let i = 0; i < Math.ceil(3.01 / dt); i++) r = q.sample(dt) || r; return r; }
test('quality degrades after sustained stalls, recovers slowly, respects manual mode', () => {
  const q = new FrameQuality(); windowFrames(q, .04); assert.equal(q.level, 0);
  const report = windowFrames(q, .04); assert.equal(q.level, 1); assert.ok(report.p95 >= 40);
  for (let i = 0; i < 5; i++) windowFrames(q, 1/60); assert.equal(q.level, 0);
  q.mode = '0'; for (let i = 0; i < 4; i++) windowFrames(q, .1); assert.equal(q.level, 0);
  q.sample(5); assert.equal(q.samples.length, 0);
});

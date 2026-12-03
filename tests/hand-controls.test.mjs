import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HandControls } from '../src/hand-controls.js';

class MockWorker {
  static instances = [];
  constructor() { MockWorker.instances.push(this); }
  postMessage(data) { if (data.type === 'init') queueMicrotask(() => this.onmessage?.({ data: { type: 'ready' } })); }
  terminate() { this.terminated = true; }
}
function setup(getUserMedia) {
  const events = {};
  globalThis.document = { hidden: false, hasFocus: () => true, addEventListener: (k, fn) => { events[k] = fn; } };
  globalThis.window = { isSecureContext: true, Worker: MockWorker, OffscreenCanvas: class {}, createImageBitmap: () => {}, addEventListener: (k, fn) => { events[k] = fn; } };
  globalThis.Worker = MockWorker;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia } } });
  const button = { addEventListener() {}, setAttribute(k,v) { this[k] = v; } };
  const video = { play: async () => {}, pause() {}, readyState: 2, currentTime: 1 };
  const status = {}, preview = { hidden: true };
  return { controls: new HandControls({ button, video, status, preview }), events, status, video, button, preview };
}
function stream() {
  const track = { stopped: false, stop() { this.stopped = true; }, addEventListener() {} };
  return { track, getTracks: () => [track], getVideoTracks: () => [track] };
}
test('camera rejection clears Worker and allows fallback', async () => {
  const s = setup(async () => { throw Object.assign(new Error(), { name: 'NotAllowedError' }); });
  await s.controls.start(); assert.equal(s.controls.enabled, false);
  assert.match(s.status.textContent, /未允許相機/); assert.equal(MockWorker.instances.at(-1).terminated, true);
});
test('cancel while permission is pending stops the late camera stream', async () => {
  let allow; const media = stream(); const s = setup(() => new Promise(resolve => { allow = resolve; }));
  const pending = s.controls.start(); s.controls.stop(); allow(media); await pending;
  assert.equal(media.track.stopped, true); assert.equal(s.video.srcObject, null); assert.equal(s.preview.hidden, true);
});
test('successful start, duplicate start, tab hide and restart release resources', async () => {
  let count = 0; const media = stream(); const s = setup(async () => { count++; return media; });
  await s.controls.start(); await s.controls.start(); assert.equal(count, 1); assert.equal(s.preview.hidden, false);
  document.hidden = true; s.events.visibilitychange();
  assert.equal(media.track.stopped, true); assert.equal(s.controls.enabled, false); assert.equal(s.video.srcObject, null);
  document.hidden = false; await s.controls.start(); assert.equal(count, 2); s.controls.stop();
});
test('inference timeout releases camera and disables shooting', async () => {
  const media = stream(); const s = setup(async () => media); await s.controls.start();
  s.controls.busy = true; s.controls.lastFrame = 0; s.controls.input.firing = true; s.controls.update(6000);
  assert.equal(s.controls.enabled, false); assert.equal(s.controls.input.firing, false); assert.equal(media.track.stopped, true);
});
test('blur disarms the trigger without closing camera', async () => {
  const s = setup(async () => stream()); await s.controls.start(); s.controls.input.firing = true;
  s.events.blur(); assert.equal(s.controls.input.firing, false); assert.equal(s.controls.enabled, true); s.controls.stop();
});

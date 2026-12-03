import { GestureInput } from './gesture-math.js?v=lift1';

export class HandControls {
  constructor({ button, video, status, preview }) {
    Object.assign(this, { button, video, status, preview });
    this.input = new GestureInput(); this.enabled = false; this.generation = 0;
    button.addEventListener('click', () => this.enabled ? this.stop() : this.start());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    window.addEventListener('pagehide', () => this.stop());
    window.addEventListener('blur', () => this.input.reset());
  }
  say(text) { if (this.status.textContent !== text) this.status.textContent = text; }
  async start() {
    if (this.enabled) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { this.say('相機需要 HTTPS 或 localhost；可繼續用滑鼠／觸控'); return; }
    if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) { this.say('此瀏覽器不支援手勢模式；請使用新版 Chrome／Edge'); return; }
    this.enabled = true; const generation = ++this.generation;
    this.button.textContent = '關閉手勢'; this.button.setAttribute('aria-pressed', 'true'); this.say('正在載入手勢模型與相機…');
    try {
      this.worker = new Worker(new URL('./hand-worker.js', import.meta.url));
      const worker = this.worker;
      const ready = new Promise((resolve, reject) => {
        this.rejectReady = reject;
        this.initTimer = setTimeout(() => { reject(new Error('模型載入逾時')); this.fail('模型載入逾時，請檢查網路後重試'); }, 30000);
        worker.onmessage = ({ data }) => {
          if (generation !== this.generation) return;
          if (data.type === 'ready') { clearTimeout(this.initTimer); this.rejectReady = null; resolve(); }
          if (data.type === 'error') { reject(new Error(data.message)); this.fail('手勢模型無法執行，請重試或使用滑鼠／觸控'); }
          if (data.type === 'result') {
            this.busy = false;
            if (document.hasFocus() && performance.now() - data.time <= 250) this.input.update(data.points, performance.now());
            else this.input.reset();
          }
        };
        worker.onerror = event => { if (generation !== this.generation) return; event.preventDefault(); reject(new Error(event.message)); this.fail('手勢載入失敗，請檢查網路後重試'); };
      });
      // Attach rejection before requesting camera permission, which can stay pending.
      ready.catch(() => {});
      worker.postMessage({ type: 'init' });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } }, audio: false });
      if (generation !== this.generation) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream;
      stream.getVideoTracks()[0].addEventListener('ended', () => { if (generation === this.generation) this.fail('相機已中斷；可重新啟用手勢'); });
      this.video.srcObject = stream; await this.video.play(); await ready;
      if (generation !== this.generation) return;
      this.preview.hidden = false; this.busy = false; this.lastFrame = -Infinity; this.lastVideoTime = -1;
      this.timer = setInterval(() => this.capture(), 33);
      this.say('移動手掌瞄準 · 食指上翹射擊');
    } catch (error) {
      if (generation === this.generation) this.fail(error.name === 'NotAllowedError' ? '未允許相機；可繼續用滑鼠／觸控' : error.name === 'NotFoundError' ? '找不到相機；可繼續用滑鼠／觸控' : '手勢啟動失敗，請檢查相機與網路後重試');
    }
  }
  async capture() {
    if (!this.enabled || this.busy || document.hidden || !document.hasFocus() || this.video.readyState < 2 || this.video.currentTime === this.lastVideoTime) return;
    const generation = this.generation, now = performance.now();
    this.busy = true; this.lastFrame = now; this.lastVideoTime = this.video.currentTime;
    try {
      const bitmap = await createImageBitmap(this.video);
      if (generation !== this.generation) { bitmap.close(); return; }
      this.worker.postMessage({ type: 'frame', bitmap, time: now }, [bitmap]);
    } catch { if (generation === this.generation) this.fail('相機影像無法讀取，請重新啟用手勢'); }
  }
  update(now) {
    this.input.expire(now);
    if (this.enabled && !this.preview.hidden) {
      if (this.busy && now - this.lastFrame > 5000) { this.fail('手勢辨識逾時，請重新啟用'); return; }
      this.say(this.input.tracked ? this.input.firing ? '● 射擊中 · 放下食指停止' : this.input.armed ? '已追蹤 · 食指上翹射擊' : '先放下食指，再上翹射擊' : '請將一隻手放入鏡頭');
    }
  }
  fail(message) { this.stop(); this.say(message); }
  stop() {
    this.enabled = false; ++this.generation; clearInterval(this.timer); clearTimeout(this.initTimer);
    this.rejectReady?.(new Error('Stopped')); this.rejectReady = null;
    this.worker?.terminate(); this.worker = null;
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null;
    this.video.pause(); this.video.srcObject = null; this.preview.hidden = true; this.input.reset();
    this.button.textContent = '啟用手勢'; this.button.setAttribute('aria-pressed', 'false'); this.say('移動手掌瞄準 · 食指上翹射擊');
  }
}

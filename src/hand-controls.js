import { GestureInput } from './gesture-math.js?v=dual1';
import { TwoHandInput } from './two-hand-input.js?v=trigger1';

export class HandControls {
  constructor({ button, video, status, preview, mode, calibrate }) {
    Object.assign(this, { button, video, status, preview, mode, calibrate });
    this.inputs = { single: new GestureInput(), dual: new TwoHandInput() };
    this.input = this.inputs[mode?.value] ?? this.inputs.single;
    this.enabled = false; this.generation = 0; this.calibratedUntil = 0; this.calibrateAt = 0;
    button.addEventListener('click', () => this.enabled ? this.stop() : this.start());
    mode?.addEventListener('change', () => {
      const restart = this.enabled;
      this.stop();
      this.input = this.inputs[mode.value];
      this.input.reset();
      this.say(this.instructions);
      if (restart) this.start();
    });
    calibrate?.addEventListener('click', () => {
      if (this.enabled && !this.preview.hidden) this.calibrateAt = performance.now() + 2000;
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    window.addEventListener('pagehide', () => this.stop());
    window.addEventListener('blur', () => this.input.reset());
  }
  get dual() { return this.input === this.inputs.dual; }
  get instructions() { return this.dual ? '右手食指扣下射擊 · 左手收回換彈' : '移動手掌瞄準 · 食指上翹射擊'; }
  say(text) { if (this.status.textContent !== text) this.status.textContent = text; }
  async start() {
    if (this.enabled) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { this.say('相機需要 HTTPS 或 localhost；可繼續用滑鼠／觸控'); return; }
    if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) { this.say('此瀏覽器不支援手勢模式；請使用新版 Chrome／Edge'); return; }
    this.enabled = true; const generation = ++this.generation;
    this.button.textContent = '關閉手勢'; this.button.setAttribute('aria-pressed', 'true'); this.say('正在載入手勢模型與相機…');
    try {
      this.worker = new Worker(new URL('./hand-worker.js?v=dual1', import.meta.url));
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
            const now = performance.now();
            if (!document.hasFocus() || now - data.time > 250) this.input.reset();
            else if (this.dual) this.input.updateHands(data.hands, now, this.video.videoWidth / this.video.videoHeight || 4 / 3);
            else this.input.update(data.points, now);
          }
        };
        worker.onerror = event => { if (generation !== this.generation) return; event.preventDefault(); reject(new Error(event.message)); this.fail('手勢載入失敗，請檢查網路後重試'); };
      });
      // Attach rejection before requesting camera permission, which can stay pending.
      ready.catch(() => {});
      worker.postMessage({ type: 'init', numHands: this.dual ? 2 : 1 });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } }, audio: false });
      if (generation !== this.generation) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream;
      stream.getVideoTracks()[0].addEventListener('ended', () => { if (generation === this.generation) this.fail('相機已中斷；可重新啟用手勢'); });
      this.video.srcObject = stream; await this.video.play(); await ready;
      if (generation !== this.generation) return;
      this.preview.hidden = false; this.busy = false; this.lastFrame = -Infinity; this.lastVideoTime = -1;
      this.timer = setInterval(() => this.capture(), 33);
      this.say(this.instructions);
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
    if (this.calibrate) this.calibrate.disabled = !this.enabled || this.preview.hidden;
    if (this.enabled && !this.preview.hidden) {
      if (this.busy && now - this.lastFrame > 5000) { this.fail('手勢辨識逾時，請重新啟用'); return; }
      if (this.calibrateAt) {
        if (now < this.calibrateAt) { this.say(`請擺好瞄準姿勢 · ${Math.ceil((this.calibrateAt - now) / 1000)} 秒後校正`); return; }
        if (this.input.calibrate()) {
          this.input.reset();
          this.calibrateAt = 0;
          this.calibratedUntil = now + 1300;
        } else if (now < this.calibrateAt + 4000) { this.say('請將手放回鏡頭，保持瞄準姿勢'); return; }
        else {
          this.calibrateAt = 0;
          this.calibratedUntil = now + 1300;
          this.calibrationMessage = '找不到瞄準姿勢，請再按校正準星';
          return;
        }
        this.calibrationMessage = '已將目前握姿設為準星中心';
      }
      if (now < this.calibratedUntil) this.say(this.calibrationMessage);
      else if (this.dual) {
        if (!this.input.tracked) this.say('請讓雙手同時入鏡，右手靠身體');
        else if (this.input.reloading) this.say('左手收回換彈 · 送回前方繼續');
        else if (!this.input.extension) this.say('左手在前、右手在後，讓雙手稍微錯開');
        else if (!this.input.indexReady) this.say('伸開右手食指，再扣下一發');
        else this.say(this.instructions);
      } else this.say(this.input.tracked ? this.input.firing ? '● 射擊中 · 放下食指停止' : this.input.armed ? '已追蹤 · 食指上翹射擊' : '先放下食指，再上翹射擊' : '請將一隻手放入鏡頭');
    }
  }
  fail(message) { this.stop(); this.say(message); }
  stop() {
    this.enabled = false; ++this.generation; clearInterval(this.timer); clearTimeout(this.initTimer);
    this.rejectReady?.(new Error('Stopped')); this.rejectReady = null;
    this.worker?.terminate(); this.worker = null;
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null;
    this.video.pause(); this.video.srcObject = null; this.preview.hidden = true; this.input.reset();
    this.calibratedUntil = this.calibrateAt = 0;
    this.button.textContent = '啟用手勢'; this.button.setAttribute('aria-pressed', 'false'); this.say(this.instructions);
  }
}

export const QUALITY_NAMES = ['精緻', '均衡', '流暢'];
export function qualityRatios(dpr = 1) {
  const maximum = Math.max(.5, Math.min(dpr, 1.75));
  return [maximum, Math.min(maximum, 1.25), Math.min(maximum, .85)];
}
export class FrameQuality {
  constructor() { this.reset(); this.level = 0; this.mode = 'auto'; }
  reset() { this.samples = []; this.elapsed = 0; this.badWindows = 0; this.goodWindows = 0; }
  sample(seconds) {
    if (!(seconds > 0) || seconds > 1) { this.reset(); return null; }
    this.samples.push(seconds * 1000); this.elapsed += seconds;
    if (this.elapsed < 3) return null;
    const sorted = this.samples.sort((a, b) => a - b);
    const report = { fps: sorted.length / this.elapsed, p95: sorted[Math.floor((sorted.length - 1) * .95)] };
    this.samples = []; this.elapsed = 0;
    if (this.mode === 'auto') {
      this.badWindows = report.p95 > 27 ? this.badWindows + 1 : 0;
      this.goodWindows = report.p95 < 19 ? this.goodWindows + 1 : 0;
      if (this.badWindows >= 2 && this.level < 2) { this.level++; this.badWindows = this.goodWindows = 0; }
      if (this.goodWindows >= 5 && this.level > 0) { this.level--; this.badWindows = this.goodWindows = 0; }
    }
    return report;
  }
}

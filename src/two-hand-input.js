import { GestureInput } from './gesture-math.js?v=dual1';

const palmSize = (p, aspect) => Math.max(
  Math.hypot(p[0].x - p[9].x, (p[0].y - p[9].y) / aspect),
  Math.hypot(p[5].x - p[17].x, (p[5].y - p[17].y) / aspect)
);

export class TwoHandInput extends GestureInput {
  reset() {
    super.reset();
    this.extension = null;
    this.pumped = false;
    this.pumpAt = this.reloadAt = this.tiltAt = this.tiltStarted = -Infinity;
    this.tilted = false;
    this.aimHeld = false;
  }

  updateHands(hands, now, aspect = 4 / 3) {
    const left = hands?.find(hand => hand.side === 'Left')?.points;
    const right = hands?.find(hand => hand.side === 'Right')?.points;
    if (left?.length !== 21 || right?.length !== 21) { this.reset(); return; }
    const leftSize = palmSize(left, aspect), rightSize = palmSize(right, aspect);
    if (!(leftSize > .02 && rightSize > .02)) { this.reset(); return; }

    const previousX = this.x, previousY = this.y, wasTracked = this.tracked;
    super.update(right, now);
    if (!this.tracked) return;
    this.firing = false;
    const dx = left[9].x - right[9].x;
    const dy = (right[9].y - left[9].y) / aspect;
    const gap = Math.hypot(dx, dy);
    const raised = dy > Math.max(rightSize * .65, Math.abs(dx) * (this.aimHeld ? .7 : 1.15));
    if (raised) {
      if (wasTracked) { this.x = previousX; this.y = previousY; }
      this.aimHeld = true;
      this.pumpAt = -Infinity;
      if (!Number.isFinite(this.tiltStarted)) this.tiltStarted = now;
      if (!this.tilted && this.extension && now - this.tiltStarted >= 130) {
        this.tilted = true;
        this.reloadAt = now;
      }
      return;
    }
    this.aimHeld = false;
    this.tilted = false;
    this.tiltStarted = -Infinity;

    // Wrist-relative landmark z is not scene depth. Relative hand size supplements screen motion.
    const reach = gap / rightSize;
    const ratio = leftSize / rightSize;
    if (!this.extension) {
      if (reach >= 1.15) this.extension = { reach, ratio };
      return;
    }
    const back = this.extension.reach - reach;
    const growth = ratio / this.extension.ratio;
    if (this.pumped) {
      if (back < .21 && growth < 1.14) this.pumped = false;
      return;
    }
    if (back >= .48 || (back > -.12 && growth >= 1.28)) {
      this.pumped = true;
      this.pumpAt = now;
    } else if (reach > this.extension.reach + .2) {
      this.extension = { reach, ratio };
    }
  }

  takeAction(action, now) {
    const key = action === 'pump' ? 'pumpAt' : 'reloadAt';
    const ready = now - this[key] <= 200;
    this[key] = -Infinity;
    return ready;
  }
}

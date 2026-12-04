import { GestureInput } from './gesture-math.js?v=dual1';

const palmSize = (p, aspect) => Math.max(
  Math.hypot(p[0].x - p[9].x, (p[0].y - p[9].y) / aspect),
  Math.hypot(p[5].x - p[17].x, (p[5].y - p[17].y) / aspect)
);

function indexBend(points, aspect, size) {
  const [base, joint, tip] = [points[5], points[6], points[8]];
  const axis = (a, b) => [b.x - a.x, (b.y - a.y) / aspect, (b.z ?? 0) - (a.z ?? 0)];
  const a = axis(base, joint), b = axis(joint, tip);
  const lengthA = Math.hypot(...a), lengthB = Math.hypot(...b);
  if (Math.min(lengthA, lengthB) < size * .12) return null;
  return (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (lengthA * lengthB);
}

export class TwoHandInput extends GestureInput {
  reset() {
    super.reset();
    this.extension = null;
    this.indexReady = false;
    this.reloading = false;
    this.shotAt = this.reloadAt = -Infinity;
  }

  updateHands(hands, now, aspect = 4 / 3) {
    const left = hands?.find(hand => hand.side === 'Left')?.points;
    const right = hands?.find(hand => hand.side === 'Right')?.points;
    if (left?.length !== 21 || right?.length !== 21) { this.reset(); return; }
    const leftSize = palmSize(left, aspect), rightSize = palmSize(right, aspect);
    if (!(leftSize > .02 && rightSize > .02)) { this.reset(); return; }

    super.update(right, now);
    if (!this.tracked) return;
    this.firing = false;
    const dx = left[9].x - right[9].x;
    const dy = (right[9].y - left[9].y) / aspect;
    const reach = Math.hypot(dx, dy) / rightSize;
    const ratio = leftSize / rightSize;
    if (!this.extension) {
      if (reach >= 1.15) this.extension = { reach, ratio };
    } else {
      const back = this.extension.reach - reach;
      // The front camera sees the left palm get smaller as it moves back toward the player.
      const scale = ratio / this.extension.ratio;
      if (this.reloading) {
        if (back < .24 && scale > .91) this.reloading = false;
      } else if (back >= .55 || (back > -.12 && scale <= .8)) {
        this.reloading = true;
        this.reloadAt = now;
        this.shotAt = -Infinity;
      } else if (reach > this.extension.reach + .2) {
        this.extension = { reach, ratio };
      }
    }

    const bend = indexBend(right, aspect, rightSize);
    if (bend === null || this.reloading) { this.indexReady = false; return; }
    if (bend >= .72) this.indexReady = true;
    else if (bend <= .32 && this.indexReady) {
      this.indexReady = false;
      this.shotAt = now;
    }
  }

  takeAction(action, now) {
    const key = action === 'shot' ? 'shotAt' : 'reloadAt';
    const ready = now - this[key] <= 200;
    this[key] = -Infinity;
    return ready;
  }
}

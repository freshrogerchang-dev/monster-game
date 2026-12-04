// Camera-independent input logic. Ratios use palm size, so distance to camera cancels out.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function handPitch(y, calibrated, min, max) {
  const offset = (.5 - y) * 2;
  return clamp(offset * (offset >= 0 ? max : -min) + (calibrated ? 0 : .035), min, max);
}
export function readHand(points, wasRaised = false) {
  if (!points || points.length !== 21 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const distance = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
  const palm = distance(0, 9);
  if (palm < .025) return null;
  const indexBase = points[5], indexJoint = points[6], indexTip = points[8];
  const rise = indexJoint.y - indexTip.y;
  // Require an upward direction and a visible lift. A lower release threshold prevents flicker.
  const raised = rise >= palm * (wasRaised ? .12 : .24)
    && rise >= distance(6, 8) * (wasRaised ? .36 : .58);
  return {
    x: clamp(.5 + (.5 - indexBase.x) / .56, 0, 1),
    y: clamp(.5 + (indexBase.y - .5) / .56, 0, 1),
    rawX: 1 - indexBase.x, rawY: indexBase.y,
    raised
  };
}

export class GestureInput {
  constructor() { this.reset(); }
  reset() { this.tracked = false; this.firing = false; this.armed = false; this.raised = false; this.lastSeen = -Infinity; this.x = .5; this.y = .5; }
  calibrate() {
    if (!this.tracked) return false;
    this.center = { x: this.rawX, y: this.rawY };
    this.x = this.y = .5;
    return true;
  }
  update(points, now) {
    const hand = readHand(points, this.raised);
    if (!hand) { this.reset(); return; }
    const first = !this.tracked;
    const blend = first ? 1 : 1 - Math.exp(-Math.min(now - this.lastSeen, 100) / 30);
    this.rawX = hand.rawX; this.rawY = hand.rawY;
    const x = this.center ? clamp(.5 + (hand.rawX - this.center.x) / .56, 0, 1) : hand.x;
    const y = this.center ? clamp(.5 + (hand.rawY - this.center.y) / .56, 0, 1) : hand.y;
    this.x += (x - this.x) * blend;
    this.y += (y - this.y) * blend;
    this.lastSeen = now; this.tracked = true; this.raised = hand.raised;
    // Lower the finger once after startup or tracking loss before accepting a trigger.
    if (!hand.raised) this.armed = true;
    this.firing = this.armed && hand.raised;
  }
  expire(now) { if (now - this.lastSeen > 250) this.reset(); }
}

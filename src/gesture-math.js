// Camera-independent input logic. Ratios use palm size, so distance to camera cancels out.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function readHand(points, wasPinching = false) {
  if (!points || points.length !== 21 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const distance = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
  const palm = distance(0, 9);
  if (palm < .025) return null;
  const ratio = distance(4, 8) / palm;
  return {
    x: clamp((1 - points[8].x - .15) / .7, 0, 1),
    y: clamp((points[8].y - .15) / .7, 0, 1),
    pinching: ratio < (wasPinching ? .52 : .34)
  };
}

export class GestureInput {
  constructor() { this.reset(); }
  reset() { this.tracked = false; this.firing = false; this.armed = false; this.pinching = false; this.lastSeen = -Infinity; this.x = .5; this.y = .5; }
  update(points, now) {
    const hand = readHand(points, this.pinching);
    if (!hand) { this.reset(); return; }
    const first = !this.tracked;
    const blend = first ? 1 : 1 - Math.exp(-Math.min(now - this.lastSeen, 100) / 65);
    this.x += (hand.x - this.x) * blend;
    this.y += (hand.y - this.y) * blend;
    this.lastSeen = now; this.tracked = true; this.pinching = hand.pinching;
    // Require an open hand after loss/start, so reacquiring a pinched hand cannot fire.
    if (!hand.pinching) this.armed = true;
    this.firing = this.armed && hand.pinching;
  }
  expire(now) { if (now - this.lastSeen > 250) this.reset(); }
}

const STATION_Z = [4.8, -8, -21];
const TRAVEL_SECONDS = 2.6;
const REDUCED_MOTION_SECONDS = .55;

export function stationZ(wave) { return STATION_Z[wave]; }

export function nextStation(wave, waveCount, queued, alive) {
  if (queued || alive) return 'fight';
  return wave + 1 < waveCount ? 'advance' : 'complete';
}

export function createTravel(wave, yaw, pitch, reducedMotion) {
  return { from: stationZ(wave), to: stationZ(wave + 1), yaw, pitch, reducedMotion, elapsed: 0, progress: 0, z: stationZ(wave), done: false };
}

export function stepTravel(travel, dt) {
  travel.elapsed += dt;
  const duration = travel.reducedMotion ? REDUCED_MOTION_SECONDS : TRAVEL_SECONDS;
  travel.progress = Math.min(1, travel.elapsed / duration);
  const { progress } = travel;
  const eased = travel.reducedMotion ? Number(progress >= .5) : progress * progress * (3 - 2 * progress);
  travel.z = travel.from + (travel.to - travel.from) * eased;
  travel.done = progress === 1;
  return eased;
}

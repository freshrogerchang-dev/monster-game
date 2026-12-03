import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS, STATION_NAMES } from '../src/levels.js';
import { createTravel, nextStation, stationZ, stepTravel } from '../src/route.js';

test('every wave has a station in both modes and waits for queued and living enemies', () => {
  LEVELS.forEach(({ waves }, level) => {
    for (const names of Object.values(STATION_NAMES)) assert.equal(names[level].length, waves.length);
    waves.forEach((_, wave) => {
      assert.ok(Number.isFinite(stationZ(wave)));
      assert.equal(nextStation(wave, waves.length, 1, 0), 'fight');
      assert.equal(nextStation(wave, waves.length, 0, 1), 'fight');
      assert.equal(nextStation(wave, waves.length, 0, 0), wave === waves.length - 1 ? 'complete' : 'advance');
    });
  });
});

test('both routes move forward without overshoot and land before the next fight', () => {
  for (let wave = 0; wave < 2; wave++) {
    const travel = createTravel(wave, .4, -.1, false);
    assert.equal(travel.z, stationZ(wave));
    stepTravel(travel, 1.3);
    assert.equal(travel.done, false);
    assert.ok(travel.z < stationZ(wave) && travel.z > stationZ(wave + 1));
    stepTravel(travel, 5);
    assert.equal(travel.done, true);
    assert.equal(travel.z, stationZ(wave + 1));
  }
});

test('reduced motion jumps to the same station midway through the fade', () => {
  const travel = createTravel(0, 0, 0, true);
  stepTravel(travel, .2);
  assert.equal(travel.z, stationZ(0));
  stepTravel(travel, .1);
  assert.equal(travel.z, stationZ(1));
  assert.equal(travel.done, false);
  stepTravel(travel, .3);
  assert.equal(travel.done, true);
});

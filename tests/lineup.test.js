import test from 'node:test';
import assert from 'node:assert/strict';

import { deriveTeamQualityFromLineup } from '../src/utils/lineup.js';

test('lineup team quality stays fair when filled teams are within 0.2 quality points on average', () => {
  const slots = [
    { id: 'red-gk', team: 'red', role: 'keeper', position: 'defender' },
    { id: 'red-att', team: 'red', role: 'attacker', position: 'attacker' },
    { id: 'blue-gk', team: 'blue', role: 'keeper', position: 'defender' },
    { id: 'blue-att', team: 'blue', role: 'attacker', position: 'attacker' },
  ];
  const assignments = {
    'red-gk': 'r1',
    'red-att': 'r2',
    'blue-gk': 'b1',
    'blue-att': 'b2',
  };
  const playersById = new Map([
    ['r1', { id: 'r1', attributeOverall: 72 }],
    ['r2', { id: 'r2', attributeOverall: 74 }],
    ['b1', { id: 'b1', attributeOverall: 71 }],
    ['b2', { id: 'b2', attributeOverall: 73 }],
  ]);

  const result = deriveTeamQualityFromLineup({ slots, assignments, playersById, threshold: 0.2 });

  assert.equal(result.teamQuality, 'fair');
  assert.equal(result.redAverage, 7.3);
  assert.equal(result.blueAverage, 7.2);
});

test('lineup team quality marks the higher average team as stronger once the gap exceeds 0.2 points', () => {
  const slots = [
    { id: 'red-gk', team: 'red', role: 'keeper', position: 'defender' },
    { id: 'red-att', team: 'red', role: 'attacker', position: 'attacker' },
    { id: 'blue-gk', team: 'blue', role: 'keeper', position: 'defender' },
    { id: 'blue-att', team: 'blue', role: 'attacker', position: 'attacker' },
  ];
  const assignments = {
    'red-gk': 'r1',
    'red-att': 'r2',
    'blue-gk': 'b1',
    'blue-att': 'b2',
  };
  const playersById = new Map([
    ['r1', { id: 'r1', attributeOverall: 100 }],
    ['r2', { id: 'r2', attributeOverall: 100 }],
    ['b1', { id: 'b1', attributeOverall: 70 }],
    ['b2', { id: 'b2', attributeOverall: 70 }],
  ]);

  const result = deriveTeamQualityFromLineup({ slots, assignments, playersById, threshold: 0.2 });

  assert.equal(result.teamQuality, 'red-better');
  assert.equal(result.redAverage, 10);
  assert.equal(result.blueAverage, 7);
});

test('lineup team quality does not auto-resolve until every on-pitch slot has a player', () => {
  const slots = [
    { id: 'red-gk', team: 'red', role: 'keeper', position: 'defender' },
    { id: 'red-att', team: 'red', role: 'attacker', position: 'attacker' },
    { id: 'blue-gk', team: 'blue', role: 'keeper', position: 'defender' },
    { id: 'blue-att', team: 'blue', role: 'attacker', position: 'attacker' },
  ];
  const assignments = {
    'red-gk': 'r1',
    'red-att': 'r2',
    'blue-gk': 'b1',
  };
  const playersById = new Map([
    ['r1', { id: 'r1', attributeOverall: 78 }],
    ['r2', { id: 'r2', attributeOverall: 80 }],
    ['b1', { id: 'b1', attributeOverall: 70 }],
  ]);

  const result = deriveTeamQualityFromLineup({ slots, assignments, playersById, threshold: 0.2 });

  assert.equal(result, null);
});

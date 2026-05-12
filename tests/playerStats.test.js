import test from 'node:test';
import assert from 'node:assert/strict';

import { buildAbsenceContext, getPlayerTimelineContext } from '../src/services/playerContextTimeline.js';

test('player context timeline splits rolling-sub goal context into on-pitch, off-pitch, and absent totals', () => {
  const weeks = [
    {
      date: '2026-01-01',
      redScore: 2,
      blueScore: 2,
      redCount: 5,
      blueCount: 5,
      redFormation: '1-2-1',
      blueFormation: '1-2-1',
      substitutionMode: 'rolling',
      pitchAssignments: {
        'red-gk': 1,
        'red-bench-0': 3,
      },
      players: [
        { playerId: 1, team: 'red', appearanceOnly: true },
        { playerId: 3, team: 'red', appearanceOnly: true },
      ],
      commentary: [
        { id: 'goal-1', minute: 20, type: 'goal', team: 'red', playerId: null, assistPlayerId: null, text: '' },
        { id: 'sub-off', minute: 30, type: 'substitution', team: 'red', playerId: 1, assistPlayerId: 3, text: '' },
        { id: 'goal-2', minute: 40, type: 'goal', team: 'blue', playerId: null, assistPlayerId: null, text: '' },
        { id: 'goal-3', minute: 60, type: 'goal', team: 'blue', playerId: null, assistPlayerId: null, text: '' },
        { id: 'sub-on', minute: 70, type: 'substitution', team: 'red', playerId: 3, assistPlayerId: 1, text: '' },
        { id: 'goal-4', minute: 80, type: 'goal', team: 'red', playerId: null, assistPlayerId: null, text: '' },
      ],
    },
    {
      date: '2026-01-08',
      redScore: 1,
      blueScore: 0,
      players: [
        { playerId: 3, team: 'red', appearanceOnly: true },
      ],
      commentary: [],
    },
  ];

  const context = getPlayerTimelineContext(weeks[0], 1, weeks[0].players[0]);
  const absence = buildAbsenceContext(weeks, 1, { joinedYear: 2026 });

  assert.equal(context.tracked, true);
  assert.equal(context.hasSubstitutions, true);
  assert.deepEqual({
    gf: context.onPitchGoalsFor,
    ga: context.onPitchGoalsAgainst,
    gd: context.onPitchGoalDiff,
  }, { gf: 2, ga: 0, gd: 2 });
  assert.deepEqual({
    gf: context.offPitchGoalsFor,
    ga: context.offPitchGoalsAgainst,
    gd: context.offPitchGoalDiff,
  }, { gf: 0, ga: 2, gd: -2 });
  assert.equal(context.unresolvedGoalsFor, 0);
  assert.equal(context.unresolvedGoalsAgainst, 0);

  assert.equal(absence.available, true);
  assert.equal(absence.team, 'red');
  assert.equal(absence.games, 1);
  assert.equal(absence.gf, 1);
  assert.equal(absence.ga, 0);
  assert.equal(absence.gd, 1);
  assert.equal(absence.wins, 1);
});

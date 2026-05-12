import test from 'node:test';
import assert from 'node:assert/strict';

import { buildCompetitiveSeasonInsights } from '../src/services/competitiveSeasonInsights.js';

test('season insights build a table and position history from matchdays and other fixtures', () => {
  const insights = buildCompetitiveSeasonInsights({
    name: 'Spring Season',
    opponents: [
      { id: 'opp-a', name: 'Falcons', badge: '🦅', color: '#ff8a80' },
      { id: 'opp-b', name: 'Wolves', badge: '🐺', color: '#8bd3ff' },
      { id: 'opp-c', name: 'Tigers', badge: '🐯', color: '#f6c343' },
      { id: 'opp-d', name: 'Lions', badge: '🦁', color: '#9be564' },
    ],
    matchdays: [
      {
        id: 'md-1',
        date: '2026-04-01',
        opponentId: 'opp-a',
        opponent: 'Falcons',
        redScore: 2,
        blueScore: 1,
        otherFixtures: [
          { id: 'f-1', homeOpponentId: 'opp-b', awayOpponentId: 'opp-c', homeScore: 0, awayScore: 0 },
          { id: 'f-2', homeOpponentId: 'opp-d', awayOpponentId: 'opp-b', homeScore: null, awayScore: null },
        ],
      },
      {
        id: 'md-2',
        date: '2026-04-08',
        opponentId: 'opp-b',
        opponent: 'Wolves',
        redScore: 1,
        blueScore: 1,
        otherFixtures: [
          { id: 'f-3', homeOpponentId: 'opp-a', awayOpponentId: 'opp-c', homeScore: 3, awayScore: 1 },
        ],
      },
    ],
  }, {
    id: 'our-team',
    name: 'Sharrow',
    badge: '🛡️',
    color: '#0f5bd8',
  });

  assert.equal(insights.table[0].name, 'Sharrow');
  assert.equal(insights.table[0].points, 4);
  assert.equal(insights.table[1].name, 'Falcons');
  assert.equal(insights.table[1].points, 3);
  assert.equal(insights.positionHistory.find((team) => team.teamName === 'Sharrow').positions.length, 2);
  assert.equal(insights.review.matchdayReviews.length, 2);
  assert.match(insights.review.summaryLines[0], /lead the table/i);
});

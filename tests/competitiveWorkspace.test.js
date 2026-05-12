import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCompetitivePlayerSummary,
  createCompetitiveMatchFromWeek,
  createCompetitiveWeekFromMatch,
  migrateCompetitiveData,
  normaliseCompetitiveData,
} from '../src/services/competitiveWorkspace.js';

test('competitive match conversion preserves ratings, roles, and notes through the week shape', () => {
  const week = createCompetitiveWeekFromMatch({
    id: 'match-1',
    date: '2026-04-02',
    opponent: 'Rivals FC',
    competition: 'Spring Cup',
    venue: 'away',
    teamScore: 3,
    opponentScore: 2,
    notes: 'Late winner after a strong second half.',
    playerEntries: [
      {
        playerId: 9,
        playerName: 'Omar',
        playerDefaultPosition: 'attacker',
        playerColor: '#ffd700',
        playerPhoto: '',
        role: 'starter',
        position: 'attacker',
        goals: 2,
        assists: 1,
        rating: 8.7,
        note: 'Man of the match',
      },
      {
        playerId: 4,
        playerName: 'Jay',
        playerDefaultPosition: 'defender',
        playerColor: '#64b5f6',
        playerPhoto: '',
        role: 'bench',
        position: 'defender',
        goals: 0,
        assists: 0,
        rating: 7.4,
        note: 'Closed the game out',
      },
    ],
  });

  const match = createCompetitiveMatchFromWeek(week);

  assert.equal(match.playerEntries.length, 2);
  assert.equal(match.playerEntries[0].rating, 8.7);
  assert.equal(match.playerEntries[0].role, 'starter');
  assert.equal(match.playerEntries[0].note, 'Man of the match');
  assert.equal(match.playerEntries[1].role, 'bench');
  assert.equal(match.notes, 'Late winner after a strong second half.');
  assert.equal(match.opponent, 'Rivals FC');
});

test('competitive player summary can still derive stats from week-style player entries', () => {
  const summary = buildCompetitivePlayerSummary([
    {
      id: 'week-1',
      date: '2026-04-02',
      players: [
        {
          playerId: 9,
          playerName: 'Omar',
          playerDefaultPosition: 'attacker',
          playerColor: '#ffd700',
          competitiveRole: 'starter',
          position: 'attacker',
          goals: 1,
          assists: 2,
          rating: 8.2,
          notes: 'Created everything',
        },
      ],
    },
  ]);

  assert.equal(summary['9'].appearances, 1);
  assert.equal(summary['9'].goals, 1);
  assert.equal(summary['9'].assists, 2);
  assert.equal(summary['9'].avgRating, 8.2);
});

test('legacy competitive match arrays migrate into the new competition and season structure', () => {
  const migrated = normaliseCompetitiveData(migrateCompetitiveData({
    teamName: 'Legacy Rovers',
    squad: [{ id: 9, name: 'Omar', defaultPosition: 'attacker' }],
    matches: [{
      id: 'legacy-match-1',
      date: '2026-03-30',
      opponent: 'Old Rivals',
      teamScore: 2,
      opponentScore: 1,
      playerEntries: [{
        playerId: 9,
        playerName: 'Omar',
        playerDefaultPosition: 'attacker',
        role: 'starter',
        position: 'attacker',
        goals: 1,
        assists: 0,
        rating: 8.1,
        note: 'Legacy winner',
      }],
    }],
  }));

  assert.equal(migrated.schemaVersion, 4);
  assert.equal(migrated.competitions.length, 1);
  assert.equal(migrated.competitions[0].seasons.length, 1);
  assert.equal(migrated.competitions[0].seasons[0].matchdays.length, 1);
  assert.equal(migrated.competitions[0].seasons[0].matchdays[0].playerEntries[0].rating, 8.1);
  assert.deepEqual(migrated.competitions[0].seasons[0].matchdays[0].otherFixtures, []);
});

test('competitive data refreshes stale squad-linked player snapshots in matchdays', () => {
  const data = normaliseCompetitiveData({
    teamName: 'Sharrow',
    squad: [
      {
        id: 'p-1',
        name: 'Kenny Bossut',
        defaultPosition: 'attacker',
        color: '#ffcc00',
        photo: 'kenny.png',
      },
    ],
    competitions: [
      {
        id: 'comp-1',
        name: 'League',
        format: '5v5',
        seasons: [
          {
            id: 'season-1',
            name: 'Spring',
            opponents: [],
            matchdays: [
              {
                id: 'week-1',
                date: '2026-04-02',
                opponent: 'Rivals',
                players: [
                  {
                    playerId: 'p-1',
                    playerName: 'Old Kenny',
                    playerDefaultPosition: 'defender',
                    playerColor: '#123456',
                    playerPhoto: '',
                    position: 'attacker',
                  },
                ],
                playerEntries: [
                  {
                    playerId: 'p-1',
                    playerName: 'Old Kenny',
                    playerDefaultPosition: 'defender',
                    playerColor: '#123456',
                    playerPhoto: '',
                    role: 'starter',
                    position: 'attacker',
                    goals: 1,
                    assists: 0,
                    rating: 8.5,
                    note: '',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });

  const matchday = data.competitions[0].seasons[0].matchdays[0];
  assert.equal(matchday.players[0].playerName, 'Kenny Bossut');
  assert.equal(matchday.players[0].playerDefaultPosition, 'attacker');
  assert.equal(matchday.players[0].playerColor, '#ffcc00');
  assert.equal(matchday.playerEntries[0].playerName, 'Kenny Bossut');
  assert.equal(matchday.playerEntries[0].playerDefaultPosition, 'attacker');
  assert.equal(matchday.playerEntries[0].playerPhoto, 'kenny.png');
});

test('competitive data refreshes stale opponent names from the season opponent list', () => {
  const data = normaliseCompetitiveData({
    teamName: 'Sharrow',
    squad: [],
    competitions: [
      {
        id: 'comp-1',
        name: 'League',
        format: '5v5',
        seasons: [
          {
            id: 'season-1',
            name: 'Spring',
            opponents: [
              {
                id: 'opp-1',
                name: 'Bossut FC',
                badge: 'B',
                color: '#44aa66',
                players: [],
              },
            ],
            matchdays: [
              {
                id: 'week-1',
                date: '2026-04-02',
                opponent: 'Old Opponent',
                opponentId: 'opp-1',
                players: [],
                playerEntries: [],
              },
            ],
          },
        ],
      },
    ],
  });

  assert.equal(data.competitions[0].seasons[0].matchdays[0].opponent, 'Bossut FC');
});

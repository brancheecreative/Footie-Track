import test from 'node:test';
import assert from 'node:assert/strict';

import { calcRating } from '../src/constants.js';
import { MATCH_KEYWORDS, PLAYER_KEYWORDS, parseRatingKeywordMod } from '../src/keywords.js';

function extractSignals(text, bank) {
  return bank
    .filter((keyword) => keyword.pattern.test(text))
    .map((keyword) => keyword.signal);
}

test('match commentary phrases are recognised by the shared match keyword bank', () => {
  const signals = extractSignals(
    'The side kept good pressure, made a body on the line block, but later gave away possession with an overhit pass.',
    MATCH_KEYWORDS
  );

  assert.ok(signals.includes('highPress'));
  assert.ok(signals.includes('importantBlocks'));
  assert.ok(signals.includes('wasteful'));
});

test('player commentary phrases are recognised by the shared player keyword bank', () => {
  const signals = extractSignals(
    'He tracked back, cut inside, played a hard ball across goal, then later passes the ball to nobody.',
    PLAYER_KEYWORDS
  );

  assert.ok(signals.includes('trackedBack'));
  assert.ok(signals.includes('dribbling'));
  assert.ok(signals.includes('goodCross'));
  assert.ok(signals.includes('sloppyPassing'));
});

test('new support-burden and progression phrases from the 2026-04-11 game are recognised', () => {
  const noteSignals = extractSignals(
    'Solid, helped push the team forwards. Created problems for opposition defence.',
    PLAYER_KEYWORDS
  );
  const commentarySignals = extractSignals(
    'He had no teammates for support, trying to do it all on his own. Teammates did not see the run and the pass was over hit.',
    PLAYER_KEYWORDS
  );

  assert.ok(noteSignals.includes('ballProgression'));
  assert.ok(noteSignals.includes('dangerous'));
  assert.ok(commentarySignals.includes('isolated'));
  assert.ok(commentarySignals.includes('runNotFound'));
});

test('new rebound-chaos and defensive-shape match phrases are recognised', () => {
  const signals = extractSignals(
    'Nobody in defence, bobbling ball, the ball comes back out and still found its way through.',
    MATCH_KEYWORDS
  );

  assert.ok(signals.includes('disorganised'));
  assert.ok(signals.includes('chaotic'));
});

test('rating keyword modifier is capped for stacked commentary phrases', () => {
  const positive = parseRatingKeywordMod('goal saving block body on the line good pressure closed down well on target half volley');
  const negative = parseRatingKeywordMod('passes the ball to nobody gives away possession overhit pass dragged it wide missed the target');

  assert.equal(positive, 0.45);
  assert.equal(negative, -0.45);
});

test('tracked matchday ratings get a small nudge from commentary text', () => {
  const baseEntry = {
    position: 'attacker',
    goals: 0,
    assists: 0,
    teamGoals: 1,
    teamResult: 'Draw',
    assessment: 'Average',
    notes: '',
    matchDesc: '',
    commentaryText: '',
  };

  const neutral = calcRating(baseEntry, 1);
  const positive = calcRating(
    {
      ...baseEntry,
      notes: 'Tracked back and made a goal saving block with his body on the line.',
      commentaryText: 'He put in good pressure and got a half volley on target.',
    },
    1
  );
  const negative = calcRating(
    {
      ...baseEntry,
      notes: 'Passes the ball to nobody and gives away possession.',
      commentaryText: 'He overhit a pass and dragged it wide.',
    },
    1
  );

  assert.ok(positive > neutral);
  assert.ok(negative < neutral);
});

test('shorthanded players are judged more softly for defensive overloads and errors', () => {
  const baseEntry = {
    position: 'defender',
    goals: 0,
    assists: 0,
    teamGoals: 1,
    teamResult: 'Loss',
    assessment: 'Average',
    notes: '',
    matchDesc: '',
    commentaryText: '',
  };

  const equalNoError = calcRating({ ...baseEntry, teamSide: 'Equal', errLeadToGoal: 0 }, 8);
  const equalWithErrors = calcRating({ ...baseEntry, teamSide: 'Equal', errLeadToGoal: 2 }, 8);
  const lessNoError = calcRating({ ...baseEntry, teamSide: 'Less', errLeadToGoal: 0 }, 8);
  const lessWithErrors = calcRating({ ...baseEntry, teamSide: 'Less', errLeadToGoal: 2 }, 8);

  assert.ok(lessNoError > equalNoError);
  assert.ok((equalNoError - equalWithErrors) > (lessNoError - lessWithErrors));
});

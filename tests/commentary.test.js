import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getPlayerCommentaryText,
  insertCommentaryEntry,
  moveCommentaryEntry,
  normaliseCommentary,
  resolveEntryMentionedPlayerIds,
  updateCommentaryEntry,
} from '../src/utils/commentary.js';

test('commentary minute updates move an entry to the top of its new minute group', () => {
  const entries = normaliseCommentary([
    { id: 'a', minute: 7, type: 'highlight', text: '' },
    { id: 'b', minute: 5, type: 'highlight', text: '' },
    { id: 'c', minute: 5, type: 'highlight', text: '' },
    { id: 'd', minute: 4, type: 'highlight', text: '' },
  ]);

  const movedToFive = updateCommentaryEntry(entries, 'a', { ...entries[0], minute: 5 });
  assert.deepEqual(movedToFive.map((entry) => `${entry.id}:${entry.minute}`), [
    'a:5',
    'b:5',
    'c:5',
    'd:4',
  ]);

  const movedToFour = updateCommentaryEntry(entries, 'a', { ...entries[0], minute: 4 });
  assert.deepEqual(movedToFour.map((entry) => `${entry.id}:${entry.minute}`), [
    'b:5',
    'c:5',
    'a:4',
    'd:4',
  ]);
});

test('commentary drag reordering adjusts the minute to match the new slot', () => {
  const entries = normaliseCommentary([
    { id: 'a', minute: 10, type: 'highlight', text: '' },
    { id: 'b', minute: 7, type: 'highlight', text: '' },
    { id: 'c', minute: 5, type: 'highlight', text: '' },
    { id: 'd', minute: 5, type: 'highlight', text: '' },
  ]);

  const betweenGroups = moveCommentaryEntry(entries, 'd', 'b', 'after');
  assert.deepEqual(betweenGroups.map((entry) => `${entry.id}:${entry.minute}`), [
    'a:10',
    'b:7',
    'd:6',
    'c:5',
  ]);

  const intoSameMinuteGroup = moveCommentaryEntry(entries, 'a', 'c', 'after');
  assert.deepEqual(intoSameMinuteGroup.map((entry) => `${entry.id}:${entry.minute}`), [
    'b:7',
    'c:5',
    'a:5',
    'd:5',
  ]);
});

test('commentary insertion uses the hovered slot to derive the new minute', () => {
  const entries = normaliseCommentary([
    { id: 'a', minute: 10, type: 'highlight', text: '' },
    { id: 'b', minute: 7, type: 'highlight', text: '' },
    { id: 'c', minute: 5, type: 'highlight', text: '' },
  ]);

  const insertedBetween = insertCommentaryEntry(entries, 2, {
    id: 'new',
    minute: null,
    type: 'highlight',
    text: '',
  });

  assert.deepEqual(insertedBetween.map((entry) => `${entry.id}:${entry.minute}`), [
    'a:10',
    'b:7',
    'new:6',
    'c:5',
  ]);
});

test('player commentary text only includes linked or name-matched entries', () => {
  const entries = normaliseCommentary([
    { id: 'a', minute: 20, type: 'importantBlock', playerId: 1, text: 'Andy Sinclair puts his body on the line.' },
    { id: 'b', minute: 18, type: 'chance', playerId: 2, text: 'Omar drives forward and shoots.' },
    { id: 'c', minute: 12, type: 'highlight', playerId: null, text: 'Andy makes a solid save.' },
  ]);

  const andyText = getPlayerCommentaryText(entries, { id: 1, name: 'Andy Sinclair' });

  assert.match(andyText, /body on the line/i);
  assert.match(andyText, /solid save/i);
  assert.doesNotMatch(andyText, /Omar drives/i);
});

test('commentary mention resolver prefers the right Dan from short text and team context', () => {
  const players = [
    { id: 1, name: 'Dan Swallow' },
    { id: 2, name: 'Dan Smith' },
    { id: 3, name: 'Omar Khan' },
    { id: 4, name: 'Junayd Ali' },
  ];
  const playerTeamMap = {
    '1': 'red',
    '2': 'blue',
    '3': 'blue',
    '4': 'red',
  };

  const explicitShort = normaliseCommentary([{
    id: 'a',
    minute: 10,
    type: 'highlight',
    team: 'red',
    text: 'Dan S and Fordy starting in net.',
  }])[0];
  const redAttack = normaliseCommentary([{
    id: 'b',
    minute: 8,
    type: 'goal',
    team: 'red',
    text: 'Dan puts an easy ball across, Junayd taps it in.',
  }])[0];
  const duelContext = normaliseCommentary([{
    id: 'c',
    minute: 7,
    type: 'chance',
    team: 'blue',
    playerId: 3,
    text: 'Omar vs Dan again. Omar gets the best of Dan and shoots.',
  }])[0];

  assert.deepEqual(resolveEntryMentionedPlayerIds(explicitShort, players, playerTeamMap), []);
  assert.deepEqual(resolveEntryMentionedPlayerIds(redAttack, players, playerTeamMap), [1, 4]);
  assert.deepEqual([...resolveEntryMentionedPlayerIds(duelContext, players, playerTeamMap)].sort(), [1, 3]);
});

test('locked mentioned player ids feed player commentary lookup directly', () => {
  const entries = normaliseCommentary([
    { id: 'a', minute: 20, type: 'highlight', text: 'Dan in net now.', mentionedPlayerIds: [7] },
    { id: 'b', minute: 18, type: 'chance', text: 'Omar drives forward and shoots.' },
  ]);

  const danText = getPlayerCommentaryText(entries, { id: 7, name: 'Dan Swallow' });

  assert.match(danText, /Dan in net now/i);
  assert.doesNotMatch(danText, /Omar drives/i);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  commitWorkspaceHistory,
  MAX_WORKSPACE_HISTORY,
  redoWorkspaceHistory,
  seedWorkspaceHistoryEntry,
  undoWorkspaceHistory,
} from '../src/services/workspaceHistory.js';

test('workspace history seeds the current state before the first edit', () => {
  const key = 'pickup:group-1';
  const original = { appName: 'Friday Football', players: [{ id: 1, name: 'Omar' }], weeks: [] };
  const edited = { ...original, appName: 'Friday Football FC' };

  let history = {};
  history = seedWorkspaceHistoryEntry(history, key, original);
  history = commitWorkspaceHistory(history, key, edited);

  const undone = undoWorkspaceHistory(history, key);

  assert.equal(undone.changed, true);
  assert.deepEqual(undone.nextPresent, original);
  assert.equal(undone.historyMap[key].future.length, 1);
  assert.deepEqual(undone.historyMap[key].future[0], edited);
});

test('workspace history does not create duplicate entries for identical saves', () => {
  const key = 'competitive:team-1';
  const original = { teamName: 'Rovers', squad: [], competitions: [] };

  let history = {};
  history = seedWorkspaceHistoryEntry(history, key, original);
  history = commitWorkspaceHistory(history, key, { ...original });

  assert.equal(history[key].past.length, 0);
  assert.deepEqual(history[key].present, original);
});

test('workspace history can redo after an undo', () => {
  const key = 'pickup:group-2';
  const original = { appName: 'Friday Football', players: [], weeks: [] };
  const edited = { ...original, players: [{ id: 7, name: 'Jay' }] };

  let history = {};
  history = seedWorkspaceHistoryEntry(history, key, original);
  history = commitWorkspaceHistory(history, key, edited);

  const undone = undoWorkspaceHistory(history, key);
  const redone = redoWorkspaceHistory(undone.historyMap, key);

  assert.equal(redone.changed, true);
  assert.deepEqual(redone.nextPresent, edited);
  assert.equal(redone.historyMap[key].past.length, 1);
  assert.deepEqual(redone.historyMap[key].past[0], original);
});

test('workspace history keeps only the latest ten undo states', () => {
  const key = 'pickup:group-3';

  let history = {};
  history = seedWorkspaceHistoryEntry(history, key, { version: 0 });

  for (let version = 1; version <= 12; version += 1) {
    history = commitWorkspaceHistory(history, key, { version });
  }

  assert.equal(history[key].past.length, MAX_WORKSPACE_HISTORY);
  assert.deepEqual(
    history[key].past.map((entry) => entry.version),
    [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  );
  assert.deepEqual(history[key].present, { version: 12 });
});

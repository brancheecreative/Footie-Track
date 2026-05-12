import test from 'node:test';
import assert from 'node:assert/strict';

import { createWorkspaceBackup, parseWorkspaceBackup } from '../src/services/workspaceBackups.js';

test('pickup backups export structured metadata and parse back into a preview', () => {
  const backup = createWorkspaceBackup({
    workspaceType: 'pickup',
    workspaceName: 'Friday Football',
    workspaceBadge: '⚽',
    data: {
      appName: 'Friday Football',
      appIcon: '⚽',
      players: [{ id: 1, name: 'Omar', defaultPosition: 'attacker' }],
      weeks: [{ id: 'w1', date: '2026-04-02', players: [] }],
      gameDays: [5],
      missedWeekReasons: {},
      playerAbsences: {},
    },
  });

  const preview = parseWorkspaceBackup(JSON.stringify(backup), 'pickup');

  assert.equal(preview.workspaceType, 'pickup');
  assert.equal(preview.workspaceName, 'Friday Football');
  assert.equal(preview.summary.players, 1);
  assert.equal(preview.summary.sessions, 1);
  assert.equal(preview.sourceLabel, 'Structured backup file');
});

test('backup parser rejects loading the wrong workspace type into a settings section', () => {
  const backup = createWorkspaceBackup({
    workspaceType: 'competitive',
    workspaceName: 'Rovers',
    workspaceBadge: '🛡️',
    data: {
      teamName: 'Rovers',
      teamBadge: '🛡️',
      squad: [],
      competitions: [],
      matches: [],
      notes: '',
    },
  });

  assert.throws(
    () => parseWorkspaceBackup(JSON.stringify(backup), 'pickup'),
    /Competitive/i,
  );
});

test('legacy pickup save files can still be previewed without backup metadata', () => {
  const preview = parseWorkspaceBackup(JSON.stringify({
    appName: 'Legacy Friday Football',
    appIcon: '⚽',
    players: [{ id: 1, name: 'Omar', defaultPosition: 'attacker' }],
    weeks: [],
    gameDays: [],
    missedWeekReasons: {},
    playerAbsences: {},
  }), 'pickup');

  assert.equal(preview.workspaceName, 'Legacy Friday Football');
  assert.equal(preview.summary.players, 1);
  assert.equal(preview.sourceLabel, 'Older save file');
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildBackupExportGroups,
  createBackupDownloadForOption,
  getCurrentWorkspaceExportId,
} from '../src/services/appBackups.js';

const sampleStore = {
  version: 1,
  hasSeenWelcome: true,
  currentSection: 'pickup',
  selectedWorkspace: { type: 'pickup', id: 'pickup-1' },
  pickupGroups: [
    {
      id: 'pickup-1',
      type: 'pickup',
      name: 'Friday Football',
      badge: '⚽',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
      data: {
        appName: 'Friday Football',
        appIcon: '⚽',
        players: [],
        weeks: [],
        gameDays: [],
        missedWeekReasons: {},
        playerAbsences: {},
      },
    },
  ],
  competitiveTeams: [
    {
      id: 'team-1',
      type: 'competitive',
      name: 'Rovers',
      badge: '🛡️',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
      data: {
        teamName: 'Rovers',
        teamBadge: '🛡️',
        teamColors: { primary: '#0f5bd8', secondary: '#f6c343' },
        squad: [],
        competitions: [],
        matches: [],
        notes: '',
      },
    },
  ],
};

test('backup export groups include whole app, collection, and named workspace options', () => {
  const groups = buildBackupExportGroups(sampleStore, { type: 'pickup', id: 'pickup-1' });
  const options = groups.flatMap((group) => group.options);

  assert.ok(options.find((option) => option.id === 'app:all'));
  assert.ok(options.find((option) => option.id === 'collection:pickup'));
  assert.ok(options.find((option) => option.id === 'collection:competitive'));
  assert.ok(options.find((option) => option.id === 'workspace:pickup:pickup-1' && /Friday Football/.test(option.label)));
  assert.ok(options.find((option) => option.id === 'workspace:competitive:team-1' && /Rovers/.test(option.label)));
});

test('backup downloads can be created for whole app and named workspace scopes', () => {
  const groups = buildBackupExportGroups(sampleStore, { type: 'pickup', id: 'pickup-1' });
  const options = groups.flatMap((group) => group.options);

  const appDownload = createBackupDownloadForOption(
    sampleStore,
    options.find((option) => option.id === 'app:all'),
  );
  const teamDownload = createBackupDownloadForOption(
    sampleStore,
    options.find((option) => option.id === 'workspace:competitive:team-1'),
  );

  assert.equal(appDownload.backup.backupKind, 'app');
  assert.equal(appDownload.backup.payload.pickupGroups.length, 1);
  assert.equal(teamDownload.backup.workspaceType, 'competitive');
  assert.equal(teamDownload.backup.workspaceName, 'Rovers');
});

test('current workspace export id points at the active named workspace', () => {
  assert.equal(
    getCurrentWorkspaceExportId({ type: 'competitive', id: 'team-1' }),
    'workspace:competitive:team-1',
  );
});

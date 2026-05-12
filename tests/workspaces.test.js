import test from 'node:test';
import assert from 'node:assert/strict';

import { LS_KEY } from '../src/services/api.js';
import {
  APP_SHELL_BACKUP_LS_KEY,
  APP_SHELL_LS_KEY,
  APP_SHELL_RECOVERY_LS_KEY,
  MAX_WORKSPACE_RESTORE_POINTS,
  createDefaultWorkspaceStore,
  getWorkspaceDataBackupStorageKey,
  getWorkspaceDataStorageKey,
  getWorkspaceHistoryStorageKey,
  loadWorkspaceStore,
  saveWorkspaceStore,
} from '../src/services/workspaces.js';

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

test.beforeEach(() => {
  globalThis.localStorage = createMockLocalStorage();
});

test.afterEach(() => {
  delete globalThis.localStorage;
});

test('workspace saves are normalised, revisioned, and mirrored to the backup key', () => {
  const store = {
    ...createDefaultWorkspaceStore(),
    pickupGroups: [{
      id: 'pickup-1',
      type: 'pickup',
      name: 'Friday Football',
      badge: 'ball',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
      data: {
        appName: 'Friday Football',
        appIcon: 'ball',
        players: [],
        weeks: [],
      },
    }],
    runtimeNotice: {
      title: 'Recovered your workspace data',
      message: 'This should never be persisted.',
    },
  };

  const saved = saveWorkspaceStore(store);
  const primaryRaw = localStorage.getItem(APP_SHELL_LS_KEY);
  const backupRaw = localStorage.getItem(APP_SHELL_BACKUP_LS_KEY);
  const workspacePrimaryRaw = localStorage.getItem(getWorkspaceDataStorageKey('pickup', 'pickup-1'));
  const workspaceBackupRaw = localStorage.getItem(getWorkspaceDataBackupStorageKey('pickup', 'pickup-1'));
  const historyRaw = localStorage.getItem(getWorkspaceHistoryStorageKey('pickup', 'pickup-1'));

  assert.equal(saved, true);
  assert.equal(primaryRaw, backupRaw);
  assert.equal(JSON.parse(primaryRaw).runtimeNotice, undefined);
  assert.equal(JSON.parse(primaryRaw).pickupGroups.length, 1);
  assert.equal(JSON.parse(primaryRaw).pickupGroups[0].data, undefined);
  assert.equal(workspacePrimaryRaw, workspaceBackupRaw);
  assert.equal(JSON.parse(workspacePrimaryRaw).data.appName, 'Friday Football');
  assert.equal(JSON.parse(workspacePrimaryRaw).revision, 1);
  assert.equal(JSON.parse(historyRaw).snapshots.length, 1);
});

test('workspace saves keep rolling restore points and stable revisions for unchanged data', () => {
  const makeStore = (playerCount) => ({
    ...createDefaultWorkspaceStore(),
    pickupGroups: [{
      id: 'pickup-1',
      type: 'pickup',
      name: 'Friday Football',
      badge: 'ball',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
      data: {
        appName: 'Friday Football',
        appIcon: 'ball',
        players: Array.from({ length: playerCount }, (_, index) => ({
          id: index + 1,
          name: `Player ${index + 1}`,
          defaultPosition: 'attacker',
        })),
        weeks: [],
      },
    }],
  });

  saveWorkspaceStore(makeStore(1));
  saveWorkspaceStore(makeStore(1));

  let envelope = JSON.parse(localStorage.getItem(getWorkspaceDataStorageKey('pickup', 'pickup-1')));
  let history = JSON.parse(localStorage.getItem(getWorkspaceHistoryStorageKey('pickup', 'pickup-1')));

  assert.equal(envelope.revision, 1);
  assert.equal(history.snapshots.length, 1);

  for (let index = 2; index <= MAX_WORKSPACE_RESTORE_POINTS + 3; index += 1) {
    saveWorkspaceStore(makeStore(index));
  }

  envelope = JSON.parse(localStorage.getItem(getWorkspaceDataStorageKey('pickup', 'pickup-1')));
  history = JSON.parse(localStorage.getItem(getWorkspaceHistoryStorageKey('pickup', 'pickup-1')));

  assert.equal(envelope.revision, MAX_WORKSPACE_RESTORE_POINTS + 3);
  assert.equal(history.snapshots.length, MAX_WORKSPACE_RESTORE_POINTS);
  assert.equal(history.snapshots.at(-1).revision, MAX_WORKSPACE_RESTORE_POINTS + 3);
});

test('workspace load falls back to the last good shell backup when the primary shell blob is corrupted', () => {
  const backupStore = {
    version: 3,
    hasSeenWelcome: true,
    currentSection: 'pickup',
    selectedWorkspace: { type: 'pickup', id: 'pickup-1' },
    pickupGroups: [{
      id: 'pickup-1',
      type: 'pickup',
      name: 'Friday Football',
      badge: 'ball',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
    }],
    competitiveTeams: [],
  };
  const pickupDataEnvelope = {
    formatVersion: 1,
    workspaceType: 'pickup',
    workspaceId: 'pickup-1',
    revision: 2,
    savedAt: '2026-04-02T10:00:00.000Z',
    data: {
      appName: 'Friday Football',
      appIcon: 'ball',
      players: [{ id: 1, name: 'Omar', defaultPosition: 'attacker' }],
      weeks: [],
    },
  };

  localStorage.setItem(APP_SHELL_LS_KEY, '{broken-json');
  localStorage.setItem(APP_SHELL_BACKUP_LS_KEY, JSON.stringify(backupStore));
  localStorage.setItem(getWorkspaceDataStorageKey('pickup', 'pickup-1'), JSON.stringify(pickupDataEnvelope));

  const loaded = loadWorkspaceStore();

  assert.equal(loaded.pickupGroups.length, 1);
  assert.equal(loaded.pickupGroups[0].data.players.length, 1);
  assert.equal(loaded.runtimeNotice?.title, 'Recovered your workspace data');
  assert.ok(localStorage.getItem(APP_SHELL_RECOVERY_LS_KEY));
});

test('workspace load prefers the newest valid workspace revision across primary and backup', () => {
  const shell = {
    version: 3,
    hasSeenWelcome: true,
    currentSection: 'competitive',
    selectedWorkspace: { type: 'competitive', id: 'team-1' },
    pickupGroups: [],
    competitiveTeams: [{
      id: 'team-1',
      type: 'competitive',
      name: 'Sharrow',
      badge: 'crest',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
    }],
  };
  const olderPrimary = {
    formatVersion: 1,
    workspaceType: 'competitive',
    workspaceId: 'team-1',
    revision: 2,
    savedAt: '2026-04-02T10:00:00.000Z',
    data: {
      teamName: 'Sharrow',
      teamBadge: 'crest',
      squad: [{ id: 'p1', name: 'Old Name', defaultPosition: 'defender' }],
      competitions: [],
      notes: '',
    },
  };
  const newerBackup = {
    formatVersion: 1,
    workspaceType: 'competitive',
    workspaceId: 'team-1',
    revision: 3,
    savedAt: '2026-04-02T11:00:00.000Z',
    data: {
      teamName: 'Sharrow',
      teamBadge: 'crest',
      squad: [{ id: 'p1', name: 'Kenny Bossut', defaultPosition: 'attacker' }],
      competitions: [],
      notes: '',
    },
  };

  localStorage.setItem(APP_SHELL_LS_KEY, JSON.stringify(shell));
  localStorage.setItem(getWorkspaceDataStorageKey('competitive', 'team-1'), JSON.stringify(olderPrimary));
  localStorage.setItem(getWorkspaceDataBackupStorageKey('competitive', 'team-1'), JSON.stringify(newerBackup));

  const loaded = loadWorkspaceStore();

  assert.equal(loaded.competitiveTeams[0].data.squad[0].name, 'Kenny Bossut');
  assert.equal(loaded.runtimeNotice?.title, 'Recovered some workspace data');
  assert.equal(Array.isArray(loaded.runtimeNotice?.details), true);
  assert.equal(loaded.runtimeNotice.details[0].label, 'Competitive: Sharrow');
  assert.match(loaded.runtimeNotice.details[0].message, /newest valid saved copy|backup copy/i);
});

test('workspace load does not show a recovery notice when primary and backup match', () => {
  const store = {
    ...createDefaultWorkspaceStore(),
    currentSection: 'competitive',
    selectedWorkspace: { type: 'competitive', id: 'team-1' },
    competitiveTeams: [{
      id: 'team-1',
      type: 'competitive',
      name: 'Sharrow',
      badge: 'crest',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
      data: {
        teamName: 'Sharrow',
        teamBadge: 'crest',
        squad: [{ id: 'p1', name: 'Kenny Bossut', defaultPosition: 'attacker' }],
        competitions: [],
        notes: '',
      },
    }],
  };

  saveWorkspaceStore(store);

  const loaded = loadWorkspaceStore();

  assert.equal(loaded.competitiveTeams[0].data.squad[0].name, 'Kenny Bossut');
  assert.equal(loaded.runtimeNotice, undefined);
});

test('workspace load can recover from a restore point when primary and backup are corrupted', () => {
  const shell = {
    version: 3,
    hasSeenWelcome: true,
    currentSection: 'competitive',
    selectedWorkspace: { type: 'competitive', id: 'team-1' },
    pickupGroups: [],
    competitiveTeams: [{
      id: 'team-1',
      type: 'competitive',
      name: 'Sharrow',
      badge: 'crest',
      createdAt: '2026-04-02T00:00:00.000Z',
      updatedAt: '2026-04-02T00:00:00.000Z',
    }],
  };
  const history = {
    formatVersion: 1,
    workspaceType: 'competitive',
    workspaceId: 'team-1',
    snapshots: [{
      formatVersion: 1,
      workspaceType: 'competitive',
      workspaceId: 'team-1',
      revision: 4,
      savedAt: '2026-04-02T12:00:00.000Z',
      data: {
        teamName: 'Sharrow',
        teamBadge: 'crest',
        squad: [{ id: 'p1', name: 'Kenny Bossut', defaultPosition: 'attacker' }],
        competitions: [],
        notes: '',
      },
    }],
  };

  localStorage.setItem(APP_SHELL_LS_KEY, JSON.stringify(shell));
  localStorage.setItem(getWorkspaceDataStorageKey('competitive', 'team-1'), '{broken-primary');
  localStorage.setItem(getWorkspaceDataBackupStorageKey('competitive', 'team-1'), '{broken-backup');
  localStorage.setItem(getWorkspaceHistoryStorageKey('competitive', 'team-1'), JSON.stringify(history));

  const loaded = loadWorkspaceStore();

  assert.equal(loaded.competitiveTeams[0].data.squad[0].name, 'Kenny Bossut');
  assert.equal(loaded.runtimeNotice?.title, 'Recovered some workspace data');
  assert.equal(loaded.runtimeNotice?.details?.[0]?.source, 'workspace-history');
  assert.ok(localStorage.getItem(APP_SHELL_RECOVERY_LS_KEY));
});

test('workspace load rebuilds from legacy pickup data when no valid workspace backup exists', () => {
  localStorage.setItem(APP_SHELL_LS_KEY, '{still-broken');
  localStorage.setItem(LS_KEY, JSON.stringify({
    appName: 'Legacy Friday Football',
    appIcon: 'ball',
    players: [{ id: 2, name: 'Legacy Omar', defaultPosition: 'attacker' }],
    weeks: [{ id: 'w1', date: '2026-03-27', players: [] }],
    gameDays: ['Friday'],
    missedWeekReasons: {},
    playerAbsences: {},
  }));

  const loaded = loadWorkspaceStore();

  assert.equal(loaded.pickupGroups.length, 1);
  assert.equal(loaded.pickupGroups[0].name, 'Legacy Friday Football');
  assert.equal(loaded.pickupGroups[0].data.weeks.length, 1);
  assert.equal(loaded.runtimeNotice?.title, 'Recovered from older pickup data');
});

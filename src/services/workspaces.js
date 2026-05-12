import { LS_KEY, loadFromStorage } from './api.js';
import { createCompetitiveTeam, normaliseCompetitiveData } from './competitiveWorkspace.js';
import { createPickupGroup, normalisePickupData } from './pickupWorkspace.js';

const APP_SHELL_LS_KEY = 'football-tracker-workspaces-v1';
const APP_SHELL_BACKUP_LS_KEY = 'football-tracker-workspaces-v1-backup';
const APP_SHELL_RECOVERY_LS_KEY = 'football-tracker-workspaces-v1-recovery';
const APP_WORKSPACE_LS_KEY_PREFIX = 'football-tracker-workspace-v1';
const APP_WORKSPACE_BACKUP_LS_KEY_PREFIX = 'football-tracker-workspace-v1-backup';
const APP_WORKSPACE_HISTORY_LS_KEY_PREFIX = 'football-tracker-workspace-v1-history';
const WORKSPACE_ENVELOPE_FORMAT_VERSION = 1;
const MAX_WORKSPACE_RESTORE_POINTS = 10;

function createDefaultWorkspaceStore() {
  return {
    version: 1,
    hasSeenWelcome: false,
    currentSection: null,
    selectedWorkspace: null,
    pickupGroups: [],
    competitiveTeams: [],
  };
}

function createRuntimeNotice(title, message, details = null) {
  return {
    level: 'warning',
    title,
    message,
    details: Array.isArray(details) ? details : null,
    createdAt: new Date().toISOString(),
  };
}

function attachRuntimeNotice(store, notice) {
  if (!notice) return store;
  return {
    ...store,
    runtimeNotice: notice,
  };
}

function stripRuntimeMetadata(store) {
  if (!store || typeof store !== 'object') {
    return createDefaultWorkspaceStore();
  }

  const {
    runtimeNotice,
    ...persisted
  } = store;

  return persisted;
}

function createShellWorkspaceEntry(type, workspace = {}) {
  const base = type === 'competitive'
    ? createCompetitiveTeam({ ...workspace, type: 'competitive' })
    : createPickupGroup({ ...workspace, type: 'pickup' });

  const { data, ...metadata } = base;
  return metadata;
}

function normaliseWorkspaceShell(raw) {
  const defaults = createDefaultWorkspaceStore();

  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const pickupGroups = Array.isArray(raw.pickupGroups)
    ? raw.pickupGroups.map((group) => createShellWorkspaceEntry('pickup', group))
    : [];
  const competitiveTeams = Array.isArray(raw.competitiveTeams)
    ? raw.competitiveTeams.map((team) => createShellWorkspaceEntry('competitive', team))
    : [];

  const validWorkspace = (() => {
    if (!raw.selectedWorkspace || typeof raw.selectedWorkspace !== 'object') return null;
    const collection = raw.selectedWorkspace.type === 'competitive' ? competitiveTeams : pickupGroups;
    const exists = collection.some((entry) => entry.id === raw.selectedWorkspace.id);
    return exists ? raw.selectedWorkspace : null;
  })();

  const currentSection = raw.currentSection === 'pickup' || raw.currentSection === 'competitive'
    ? raw.currentSection
    : defaults.currentSection;

  return {
    version: 1,
    hasSeenWelcome: Boolean(raw.hasSeenWelcome || pickupGroups.length || competitiveTeams.length),
    currentSection,
    selectedWorkspace: validWorkspace,
    pickupGroups,
    competitiveTeams,
  };
}

function normaliseWorkspaceStore(raw) {
  const defaults = createDefaultWorkspaceStore();

  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const pickupGroups = Array.isArray(raw.pickupGroups)
    ? raw.pickupGroups.map((group) => createPickupGroup(group))
    : [];
  const competitiveTeams = Array.isArray(raw.competitiveTeams)
    ? raw.competitiveTeams.map((team) => createCompetitiveTeam(team))
    : [];

  const validWorkspace = (() => {
    if (!raw.selectedWorkspace || typeof raw.selectedWorkspace !== 'object') return null;
    const collection = raw.selectedWorkspace.type === 'competitive' ? competitiveTeams : pickupGroups;
    const exists = collection.some((entry) => entry.id === raw.selectedWorkspace.id);
    return exists ? raw.selectedWorkspace : null;
  })();

  const currentSection = raw.currentSection === 'pickup' || raw.currentSection === 'competitive'
    ? raw.currentSection
    : defaults.currentSection;

  return {
    version: 1,
    hasSeenWelcome: Boolean(raw.hasSeenWelcome || pickupGroups.length || competitiveTeams.length),
    currentSection,
    selectedWorkspace: validWorkspace,
    pickupGroups,
    competitiveTeams,
  };
}

function buildStoreFromLegacyData() {
  const legacy = loadFromStorage();
  if (!legacy) return null;

  const group = createPickupGroup({
    name: legacy.appName || 'Friday Football',
    badge: legacy.appIcon || 'âš½',
    data: normalisePickupData(legacy),
  });

  return {
    version: 1,
    hasSeenWelcome: true,
    currentSection: 'pickup',
    selectedWorkspace: { type: 'pickup', id: group.id },
    pickupGroups: [group],
    competitiveTeams: [],
  };
}

function getPickupDataRichness(data) {
  if (!data || typeof data !== 'object') return 0;
  const weeks = Array.isArray(data.weeks) ? data.weeks.length : 0;
  const players = Array.isArray(data.players) ? data.players.length : 0;
  const gameDays = Array.isArray(data.gameDays) ? data.gameDays.length : 0;
  const missed = data.missedWeekReasons && typeof data.missedWeekReasons === 'object' ? Object.keys(data.missedWeekReasons).length : 0;
  const absences = data.playerAbsences && typeof data.playerAbsences === 'object' ? Object.keys(data.playerAbsences).length : 0;
  return (weeks * 1000) + (players * 10) + gameDays + missed + absences;
}

function mergeLegacyPickupIntoStore(store) {
  const legacyStore = buildStoreFromLegacyData();
  if (!legacyStore?.pickupGroups?.length) {
    return store;
  }

  const legacyGroup = legacyStore.pickupGroups[0];
  const existingIndex = (store.pickupGroups || []).findIndex((group) => group.name === legacyGroup.name);

  if (existingIndex === -1) {
    if ((store.pickupGroups || []).length === 0) {
      return {
        ...store,
        hasSeenWelcome: true,
        currentSection: store.currentSection || 'pickup',
        selectedWorkspace: store.selectedWorkspace || { type: 'pickup', id: legacyGroup.id },
        pickupGroups: [legacyGroup],
      };
    }
    return store;
  }

  const existingGroup = store.pickupGroups[existingIndex];
  const existingRichness = getPickupDataRichness(existingGroup?.data);
  const legacyRichness = getPickupDataRichness(legacyGroup?.data);

  if (legacyRichness <= existingRichness) {
    return store;
  }

  const replacement = {
    ...existingGroup,
    name: legacyGroup.name,
    badge: legacyGroup.badge,
    updatedAt: legacyGroup.updatedAt || existingGroup.updatedAt,
    data: legacyGroup.data,
  };

  return {
    ...store,
    hasSeenWelcome: true,
    currentSection: store.currentSection || 'pickup',
    pickupGroups: store.pickupGroups.map((group, index) => (index === existingIndex ? replacement : group)),
  };
}

function getWorkspaceDataStorageKey(type, id) {
  return `${APP_WORKSPACE_LS_KEY_PREFIX}:${type}:${id}`;
}

function getWorkspaceDataBackupStorageKey(type, id) {
  return `${APP_WORKSPACE_BACKUP_LS_KEY_PREFIX}:${type}:${id}`;
}

function getWorkspaceHistoryStorageKey(type, id) {
  return `${APP_WORKSPACE_HISTORY_LS_KEY_PREFIX}:${type}:${id}`;
}

function normaliseWorkspaceDataByType(type, data) {
  return type === 'competitive'
    ? normaliseCompetitiveData(data)
    : normalisePickupData(data);
}

function createDefaultWorkspaceData(type) {
  return normaliseWorkspaceDataByType(type, null);
}

function stashCorruptedWorkspaceBlob(raw, source, meta = {}) {
  if (!raw) return;
  try {
    localStorage.setItem(APP_SHELL_RECOVERY_LS_KEY, JSON.stringify({
      source,
      recoveredAt: new Date().toISOString(),
      raw,
      ...meta,
    }));
  } catch {}
}

function parseWorkspaceDataEnvelope(raw, type, id) {
  const parsed = JSON.parse(raw);
  if (
    parsed
    && typeof parsed === 'object'
    && parsed.data
    && parsed.workspaceType === type
    && String(parsed.workspaceId) === String(id)
  ) {
    return {
      formatVersion: Number.isFinite(Number(parsed.formatVersion))
        ? Number(parsed.formatVersion)
        : WORKSPACE_ENVELOPE_FORMAT_VERSION,
      workspaceType: type,
      workspaceId: id,
      revision: Number.isFinite(Number(parsed.revision)) ? Number(parsed.revision) : 1,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
      data: normaliseWorkspaceDataByType(type, parsed.data),
    };
  }

  return {
    formatVersion: WORKSPACE_ENVELOPE_FORMAT_VERSION,
    workspaceType: type,
    workspaceId: id,
    revision: 1,
    savedAt: null,
    data: normaliseWorkspaceDataByType(type, parsed),
  };
}

function parseWorkspaceHistory(raw, type, id) {
  const parsed = JSON.parse(raw);
  if (
    !parsed
    || typeof parsed !== 'object'
    || !Array.isArray(parsed.snapshots)
    || parsed.workspaceType !== type
    || String(parsed.workspaceId) !== String(id)
  ) {
    return [];
  }

  return parsed.snapshots
    .map((snapshot) => {
      try {
        return parseWorkspaceDataEnvelope(JSON.stringify(snapshot), type, id);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function serialiseWorkspaceHistory(type, id, snapshots) {
  return JSON.stringify({
    formatVersion: WORKSPACE_ENVELOPE_FORMAT_VERSION,
    workspaceType: type,
    workspaceId: id,
    snapshots: snapshots.map((snapshot) => ({
      formatVersion: snapshot.formatVersion || WORKSPACE_ENVELOPE_FORMAT_VERSION,
      workspaceType: type,
      workspaceId: id,
      revision: snapshot.revision,
      savedAt: snapshot.savedAt,
      data: snapshot.data,
    })),
  });
}

function getEnvelopeTimestampValue(envelope) {
  if (!envelope?.savedAt) return 0;
  const parsed = Date.parse(envelope.savedAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

function compareWorkspaceEnvelopes(a, b) {
  const leftRevision = Number.isFinite(Number(a?.revision)) ? Number(a.revision) : 0;
  const rightRevision = Number.isFinite(Number(b?.revision)) ? Number(b.revision) : 0;
  if (leftRevision !== rightRevision) {
    return leftRevision - rightRevision;
  }

  const leftSavedAt = getEnvelopeTimestampValue(a);
  const rightSavedAt = getEnvelopeTimestampValue(b);
  if (leftSavedAt !== rightSavedAt) {
    return leftSavedAt - rightSavedAt;
  }

  return 0;
}

function getWorkspaceSourcePriority(source) {
  if (source === 'workspace-primary') return 3;
  if (source === 'workspace-backup') return 2;
  if (source === 'workspace-history') return 1;
  return 0;
}

function compareWorkspaceCandidates(left, right) {
  const envelopeComparison = compareWorkspaceEnvelopes(left?.envelope, right?.envelope);
  if (envelopeComparison !== 0) return envelopeComparison;
  return getWorkspaceSourcePriority(left?.source) - getWorkspaceSourcePriority(right?.source);
}

function formatWorkspaceDetailLabel(type, name) {
  const safeName = typeof name === 'string' && name.trim() ? name.trim() : (type === 'competitive' ? 'Competitive team' : 'Pickup group');
  return `${type === 'competitive' ? 'Competitive' : 'Pickup'}: ${safeName}`;
}

function describeWorkspaceRecoverySource(source) {
  if (source === 'workspace-history') return 'Loaded from a recent restore point.';
  if (source === 'workspace-backup') return 'Loaded from the backup copy.';
  return 'Loaded from the newest valid saved copy.';
}

function createWorkspaceDataEnvelope(type, id, data, previousEnvelope = null) {
  const normalisedData = normaliseWorkspaceDataByType(type, data);
  const nextRevision = previousEnvelope && Number.isFinite(Number(previousEnvelope.revision))
    ? Number(previousEnvelope.revision) + 1
    : 1;

  return {
    formatVersion: WORKSPACE_ENVELOPE_FORMAT_VERSION,
    workspaceType: type,
    workspaceId: id,
    revision: nextRevision,
    savedAt: new Date().toISOString(),
    data: normalisedData,
  };
}

function getLatestWorkspaceEnvelope(type, id) {
  const candidates = [];
  const primaryRaw = localStorage.getItem(getWorkspaceDataStorageKey(type, id));
  const backupRaw = localStorage.getItem(getWorkspaceDataBackupStorageKey(type, id));
  const historyRaw = localStorage.getItem(getWorkspaceHistoryStorageKey(type, id));

  if (primaryRaw) {
    try {
      candidates.push(parseWorkspaceDataEnvelope(primaryRaw, type, id));
    } catch {}
  }
  if (backupRaw) {
    try {
      candidates.push(parseWorkspaceDataEnvelope(backupRaw, type, id));
    } catch {}
  }
  if (historyRaw) {
    try {
      candidates.push(...parseWorkspaceHistory(historyRaw, type, id));
    } catch {}
  }

  if (!candidates.length) return null;
  return candidates.sort(compareWorkspaceEnvelopes).at(-1) || null;
}

function loadWorkspaceData(type, id) {
  const primaryKey = getWorkspaceDataStorageKey(type, id);
  const backupKey = getWorkspaceDataBackupStorageKey(type, id);
  const historyKey = getWorkspaceHistoryStorageKey(type, id);
  const candidates = [];
  let corruptedCount = 0;

  const tryCandidate = (raw, key, source) => {
    if (!raw) return;
    try {
      candidates.push({
        source,
        key,
        envelope: parseWorkspaceDataEnvelope(raw, type, id),
      });
    } catch {
      corruptedCount += 1;
      stashCorruptedWorkspaceBlob(raw, source, {
        workspaceType: type,
        workspaceId: id,
        key,
      });
    }
  };

  tryCandidate(localStorage.getItem(primaryKey), primaryKey, 'workspace-primary');
  tryCandidate(localStorage.getItem(backupKey), backupKey, 'workspace-backup');

  const historyRaw = localStorage.getItem(historyKey);
  if (historyRaw) {
    try {
      const historySnapshots = parseWorkspaceHistory(historyRaw, type, id);
      historySnapshots.forEach((envelope) => {
        candidates.push({
          source: 'workspace-history',
          key: historyKey,
          envelope,
        });
      });
    } catch {
      corruptedCount += 1;
      stashCorruptedWorkspaceBlob(historyRaw, 'workspace-history', {
        workspaceType: type,
        workspaceId: id,
        key: historyKey,
      });
    }
  }

  if (!candidates.length) {
    return {
      data: createDefaultWorkspaceData(type),
      recovered: false,
      restoredFromHistory: false,
      reset: true,
      revision: 0,
      corrupted: corruptedCount > 0,
      selectedSource: null,
    };
  }

  candidates.sort(compareWorkspaceCandidates);
  const selected = candidates.at(-1);

  return {
    data: selected.envelope.data,
    recovered: selected.source !== 'workspace-primary',
    restoredFromHistory: selected.source === 'workspace-history',
    reset: false,
    revision: selected.envelope.revision,
    corrupted: corruptedCount > 0,
    selectedSource: selected.source,
  };
}

function hydrateWorkspaceEntries(entries, type) {
  let recoveredCount = 0;
  let restoredFromHistoryCount = 0;
  let resetCount = 0;
  let corruptedCount = 0;
  const details = [];

  const hydratedEntries = (Array.isArray(entries) ? entries : []).map((entry) => {
    const base = type === 'competitive'
      ? createCompetitiveTeam(entry)
      : createPickupGroup(entry);
    const loaded = loadWorkspaceData(type, base.id);
    if (loaded.recovered) recoveredCount += 1;
    if (loaded.restoredFromHistory) restoredFromHistoryCount += 1;
    if (loaded.reset) resetCount += 1;
    if (loaded.corrupted) corruptedCount += 1;
    if (loaded.recovered || loaded.restoredFromHistory || loaded.reset || loaded.corrupted) {
      details.push({
        workspaceType: type,
        workspaceId: base.id,
        label: formatWorkspaceDetailLabel(type, base.name),
        revision: loaded.revision,
        source: loaded.selectedSource,
        message: loaded.reset
          ? 'No valid saved copy was available, so the workspace was reset to a safe default state.'
          : describeWorkspaceRecoverySource(loaded.selectedSource),
        hadCorruption: loaded.corrupted,
      });
    }
    return {
      ...base,
      data: loaded.data,
    };
  });

  return {
    entries: hydratedEntries,
    recoveredCount,
    restoredFromHistoryCount,
    resetCount,
    corruptedCount,
    details,
  };
}

function hydrateWorkspaceStore(shellStore) {
  const pickup = hydrateWorkspaceEntries(shellStore.pickupGroups, 'pickup');
  const competitive = hydrateWorkspaceEntries(shellStore.competitiveTeams, 'competitive');

  return {
    store: {
      ...shellStore,
      pickupGroups: pickup.entries,
      competitiveTeams: competitive.entries,
    },
    recoveredCount: pickup.recoveredCount + competitive.recoveredCount,
    restoredFromHistoryCount: pickup.restoredFromHistoryCount + competitive.restoredFromHistoryCount,
    resetCount: pickup.resetCount + competitive.resetCount,
    corruptedCount: pickup.corruptedCount + competitive.corruptedCount,
    details: [...pickup.details, ...competitive.details],
  };
}

function createWorkspaceHydrationNotice(recoveredCount, restoredFromHistoryCount, resetCount, corruptedCount, details = []) {
  if (resetCount > 0) {
    return createRuntimeNotice(
      'Recovered some workspace data',
      'Some saved workspace records could not be read, so the app restored backups where it could and safe defaults where it had to.',
      details,
    );
  }
  if (restoredFromHistoryCount > 0) {
    return createRuntimeNotice(
      'Recovered some workspace data',
      'One or more workspace records were restored from a recent restore point.',
      details,
    );
  }
  if (recoveredCount > 0 || corruptedCount > 0) {
    return createRuntimeNotice(
      'Recovered some workspace data',
      'One or more workspace records were restored from the newest valid saved copy.',
      details,
    );
  }
  return null;
}

function hasEmbeddedWorkspaceData(raw) {
  const pickupHasData = Array.isArray(raw?.pickupGroups)
    && raw.pickupGroups.some((group) => group && typeof group === 'object' && 'data' in group);
  const competitiveHasData = Array.isArray(raw?.competitiveTeams)
    && raw.competitiveTeams.some((team) => team && typeof team === 'object' && 'data' in team);
  return pickupHasData || competitiveHasData;
}

function loadWorkspaceStoreFromKey(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return null;

  const parsed = JSON.parse(raw);
  if (hasEmbeddedWorkspaceData(parsed)) {
    return {
      raw,
      store: mergeLegacyPickupIntoStore(normaliseWorkspaceStore(parsed)),
      recoveredCount: 0,
      restoredFromHistoryCount: 0,
      resetCount: 0,
      corruptedCount: 0,
      details: [],
    };
  }

  const shell = normaliseWorkspaceShell(parsed);
  const hydrated = hydrateWorkspaceStore(shell);
  return {
    raw,
    store: mergeLegacyPickupIntoStore(hydrated.store),
    recoveredCount: hydrated.recoveredCount,
    restoredFromHistoryCount: hydrated.restoredFromHistoryCount,
    resetCount: hydrated.resetCount,
    corruptedCount: hydrated.corruptedCount,
    details: hydrated.details,
  };
}

function loadWorkspaceStore() {
  let hadCorruptedWorkspaceStore = false;
  try {
    const primary = loadWorkspaceStoreFromKey(APP_SHELL_LS_KEY);
    if (primary) {
      return attachRuntimeNotice(
        primary.store,
        createWorkspaceHydrationNotice(
          primary.recoveredCount,
          primary.restoredFromHistoryCount,
          primary.resetCount,
          primary.corruptedCount,
          primary.details,
        ),
      );
    }
  } catch {
    hadCorruptedWorkspaceStore = true;
    try {
      const primaryRaw = localStorage.getItem(APP_SHELL_LS_KEY);
      stashCorruptedWorkspaceBlob(primaryRaw, 'primary', { key: APP_SHELL_LS_KEY });
      const backup = loadWorkspaceStoreFromKey(APP_SHELL_BACKUP_LS_KEY);
      if (backup) {
        return attachRuntimeNotice(
          backup.store,
          createRuntimeNotice(
            'Recovered your workspace data',
            'The latest saved workspace data was unreadable, so the app restored the last good backup instead.',
          ),
        );
      }
    } catch {
      try {
        const backupRaw = localStorage.getItem(APP_SHELL_BACKUP_LS_KEY);
        stashCorruptedWorkspaceBlob(backupRaw, 'backup', { key: APP_SHELL_BACKUP_LS_KEY });
      } catch {}
    }
  }

  const migrated = buildStoreFromLegacyData();
  const fallback = migrated ? normaliseWorkspaceStore(migrated) : createDefaultWorkspaceStore();
  if (!hadCorruptedWorkspaceStore) {
    return fallback;
  }
  return attachRuntimeNotice(
    fallback,
    createRuntimeNotice(
      migrated
        ? 'Recovered from older pickup data'
        : 'Storage needed to be reset safely',
      migrated
        ? 'The workspace save could not be read, so the app rebuilt your data from the older pickup save.'
        : 'The workspace save could not be read, so the app started from a safe empty shell instead of risking broken data.',
    ),
  );
}

function createPersistedWorkspaceShell(store) {
  return {
    version: 3,
    hasSeenWelcome: Boolean(store?.hasSeenWelcome),
    currentSection: store?.currentSection === 'pickup' || store?.currentSection === 'competitive'
      ? store.currentSection
      : null,
    selectedWorkspace: store?.selectedWorkspace || null,
    pickupGroups: (store?.pickupGroups || []).map((group) => createShellWorkspaceEntry('pickup', group)),
    competitiveTeams: (store?.competitiveTeams || []).map((team) => createShellWorkspaceEntry('competitive', team)),
  };
}

function saveWorkspaceData(type, id, data) {
  const previousEnvelope = getLatestWorkspaceEnvelope(type, id);
  const normalisedData = normaliseWorkspaceDataByType(type, data);
  const serialisedData = JSON.stringify(normalisedData);

  if (previousEnvelope && JSON.stringify(previousEnvelope.data) === serialisedData) {
    const serialisedEnvelope = JSON.stringify(previousEnvelope);
    localStorage.setItem(getWorkspaceDataStorageKey(type, id), serialisedEnvelope);
    localStorage.setItem(getWorkspaceDataBackupStorageKey(type, id), serialisedEnvelope);
    return previousEnvelope;
  }

  const nextEnvelope = createWorkspaceDataEnvelope(type, id, normalisedData, previousEnvelope);
  const serialisedEnvelope = JSON.stringify(nextEnvelope);
  localStorage.setItem(getWorkspaceDataStorageKey(type, id), serialisedEnvelope);
  localStorage.setItem(getWorkspaceDataBackupStorageKey(type, id), serialisedEnvelope);

  const historyKey = getWorkspaceHistoryStorageKey(type, id);
  let historySnapshots = [];
  const existingHistoryRaw = localStorage.getItem(historyKey);
  if (existingHistoryRaw) {
    try {
      historySnapshots = parseWorkspaceHistory(existingHistoryRaw, type, id);
    } catch {
      stashCorruptedWorkspaceBlob(existingHistoryRaw, 'workspace-history', {
        workspaceType: type,
        workspaceId: id,
        key: historyKey,
      });
    }
  }

  const nextHistory = [...historySnapshots, nextEnvelope]
    .sort(compareWorkspaceEnvelopes)
    .slice(-MAX_WORKSPACE_RESTORE_POINTS);
  localStorage.setItem(historyKey, serialiseWorkspaceHistory(type, id, nextHistory));

  return nextEnvelope;
}

function listWorkspaceDescriptors(store) {
  const pickup = (store?.pickupGroups || []).map((group) => ({ type: 'pickup', id: group.id }));
  const competitive = (store?.competitiveTeams || []).map((team) => ({ type: 'competitive', id: team.id }));
  return [...pickup, ...competitive].filter((entry) => entry.id);
}

function readPersistedWorkspaceDescriptors() {
  const keys = [APP_SHELL_LS_KEY, APP_SHELL_BACKUP_LS_KEY];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (hasEmbeddedWorkspaceData(parsed)) {
        return listWorkspaceDescriptors(normaliseWorkspaceStore(parsed));
      }
      return listWorkspaceDescriptors(normaliseWorkspaceShell(parsed));
    } catch {}
  }

  return [];
}

function removeWorkspaceData(type, id) {
  try {
    localStorage.removeItem(getWorkspaceDataStorageKey(type, id));
    localStorage.removeItem(getWorkspaceDataBackupStorageKey(type, id));
    localStorage.removeItem(getWorkspaceHistoryStorageKey(type, id));
  } catch {}
}

function saveWorkspaceStore(store) {
  try {
    const normalised = normaliseWorkspaceStore(stripRuntimeMetadata(store));
    const previousDescriptors = readPersistedWorkspaceDescriptors();
    const currentDescriptors = listWorkspaceDescriptors(normalised);

    normalised.pickupGroups.forEach((group) => {
      saveWorkspaceData('pickup', group.id, group.data);
    });
    normalised.competitiveTeams.forEach((team) => {
      saveWorkspaceData('competitive', team.id, team.data);
    });

    const serialisedShell = JSON.stringify(createPersistedWorkspaceShell(normalised));
    localStorage.setItem(APP_SHELL_LS_KEY, serialisedShell);
    localStorage.setItem(APP_SHELL_BACKUP_LS_KEY, serialisedShell);

    const activeKeys = new Set(currentDescriptors.map((entry) => `${entry.type}:${entry.id}`));
    previousDescriptors.forEach((entry) => {
      const descriptorKey = `${entry.type}:${entry.id}`;
      if (!activeKeys.has(descriptorKey)) {
        removeWorkspaceData(entry.type, entry.id);
      }
    });

    return true;
  } catch (error) {
    console.warn('Football Tracker: workspace save failed.', error);
    return false;
  }
}

function clearLegacyPickupBlob() {
  try {
    localStorage.removeItem(LS_KEY);
  } catch {}
}

export {
  APP_SHELL_LS_KEY,
  APP_SHELL_BACKUP_LS_KEY,
  APP_SHELL_RECOVERY_LS_KEY,
  APP_WORKSPACE_LS_KEY_PREFIX,
  APP_WORKSPACE_BACKUP_LS_KEY_PREFIX,
  APP_WORKSPACE_HISTORY_LS_KEY_PREFIX,
  MAX_WORKSPACE_RESTORE_POINTS,
  clearLegacyPickupBlob,
  createDefaultWorkspaceStore,
  getWorkspaceDataBackupStorageKey,
  getWorkspaceDataStorageKey,
  getWorkspaceHistoryStorageKey,
  loadWorkspaceStore,
  normaliseWorkspaceStore,
  saveWorkspaceStore,
};

import { COMPETITIVE_SCHEMA_VERSION, normaliseCompetitiveData } from './competitiveWorkspace.js';
import { normalisePickupData, PICKUP_SCHEMA_VERSION } from './pickupWorkspace.js';

const WORKSPACE_BACKUP_FORMAT_VERSION = 1;

function detectWorkspaceType(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.workspaceType === 'pickup' || raw.workspaceType === 'competitive') {
    return raw.workspaceType;
  }
  if (raw.payload && typeof raw.payload === 'object') {
    return detectWorkspaceType(raw.payload);
  }
  if ('teamName' in raw || 'squad' in raw || 'competitions' in raw || 'matches' in raw) {
    return 'competitive';
  }
  if ('appName' in raw || 'players' in raw || 'weeks' in raw) {
    return 'pickup';
  }
  return null;
}

function summariseWorkspaceData(workspaceType, data) {
  if (workspaceType === 'competitive') {
    const competitions = Array.isArray(data?.competitions) ? data.competitions : [];
    const seasons = competitions.reduce((total, competition) => total + (Array.isArray(competition?.seasons) ? competition.seasons.length : 0), 0);
    const matches = competitions.reduce((total, competition) => total + (Array.isArray(competition?.seasons)
      ? competition.seasons.reduce((seasonTotal, season) => seasonTotal + (Array.isArray(season?.matchdays) ? season.matchdays.length : 0), 0)
      : 0), 0);
    return {
      players: Array.isArray(data?.squad) ? data.squad.length : 0,
      competitions: competitions.length,
      seasons,
      matches,
    };
  }

  return {
    players: Array.isArray(data?.players) ? data.players.length : 0,
    sessions: Array.isArray(data?.weeks) ? data.weeks.length : 0,
  };
}

function createWorkspaceBackup({ workspaceType, workspaceName, workspaceBadge, data }) {
  const normalised = workspaceType === 'competitive'
    ? normaliseCompetitiveData(data)
    : normalisePickupData(data);

  return {
    backupFormatVersion: WORKSPACE_BACKUP_FORMAT_VERSION,
    workspaceType,
    workspaceName: workspaceName || (workspaceType === 'competitive' ? normalised.teamName : normalised.appName),
    workspaceBadge: workspaceBadge || (workspaceType === 'competitive' ? normalised.teamBadge : normalised.appIcon),
    schemaVersion: normalised.schemaVersion || (workspaceType === 'competitive' ? COMPETITIVE_SCHEMA_VERSION : PICKUP_SCHEMA_VERSION),
    exportedAt: new Date().toISOString(),
    payload: normalised,
  };
}

function createBackupPreview(backup) {
  const workspaceType = backup.workspaceType;
  const payload = backup.payload;
  const summary = summariseWorkspaceData(workspaceType, payload);
  return {
    workspaceType,
    workspaceName: backup.workspaceName || (workspaceType === 'competitive' ? payload.teamName : payload.appName),
    workspaceBadge: backup.workspaceBadge || (workspaceType === 'competitive' ? payload.teamBadge : payload.appIcon),
    schemaVersion: backup.schemaVersion || payload.schemaVersion || null,
    exportedAt: backup.exportedAt || null,
    sourceLabel: backup.backupFormatVersion ? 'Structured backup file' : 'Older save file',
    summary,
    payload,
  };
}

function parseWorkspaceBackup(rawText, expectedType) {
  const parsed = JSON.parse(rawText);
  const isStructuredBackup = parsed && typeof parsed === 'object' && 'backupFormatVersion' in parsed && parsed.payload;
  const detectedType = detectWorkspaceType(parsed);
  const workspaceType = detectedType || expectedType || 'pickup';

  if (expectedType && workspaceType !== expectedType) {
    throw new Error(`That backup is for the ${workspaceType === 'competitive' ? 'Competitive' : 'Pick Up'} side, not this section.`);
  }

  const payload = workspaceType === 'competitive'
    ? normaliseCompetitiveData(isStructuredBackup ? parsed.payload : parsed)
    : normalisePickupData(isStructuredBackup ? parsed.payload : parsed);

  return createBackupPreview({
    backupFormatVersion: isStructuredBackup ? parsed.backupFormatVersion : null,
    workspaceType,
    workspaceName: isStructuredBackup ? parsed.workspaceName : undefined,
    workspaceBadge: isStructuredBackup ? parsed.workspaceBadge : undefined,
    schemaVersion: isStructuredBackup ? parsed.schemaVersion : payload.schemaVersion,
    exportedAt: isStructuredBackup ? parsed.exportedAt : null,
    payload,
  });
}

export {
  WORKSPACE_BACKUP_FORMAT_VERSION,
  createWorkspaceBackup,
  parseWorkspaceBackup,
  summariseWorkspaceData,
};

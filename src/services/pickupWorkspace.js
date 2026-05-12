import { normaliseCommentary } from '../utils/commentary.js';
import { normalisePlayerRecord, normalisePlayers } from '../utils/playerAttributes.js';

const PICKUP_SCHEMA_VERSION = 2;

function createDefaultPickupData(overrides = {}) {
  return {
    schemaVersion: PICKUP_SCHEMA_VERSION,
    players: [],
    weeks: [],
    appName: 'Friday Football',
    appIcon: '⚽',
    gameDays: [],
    missedWeekReasons: {},
    playerAbsences: {},
    ...overrides,
  };
}

function migratePickupData(data) {
  if (!data || typeof data !== 'object') {
    return createDefaultPickupData();
  }

  const version = Number.isFinite(Number(data.schemaVersion)) ? Number(data.schemaVersion) : 1;
  let migrated = { ...data };

  if (version < 2) {
    migrated = {
      ...migrated,
      schemaVersion: PICKUP_SCHEMA_VERSION,
    };
  }

  return migrated;
}

function normalisePickupData(data) {
  const defaults = createDefaultPickupData();
  const migrated = migratePickupData(data);

  if (!migrated || typeof migrated !== 'object') {
    return defaults;
  }

  return {
    schemaVersion: PICKUP_SCHEMA_VERSION,
    players: Array.isArray(migrated.players) ? normalisePlayers(migrated.players) : defaults.players,
    weeks: Array.isArray(migrated.weeks)
      ? migrated.weeks.map((week) => ({
          ...week,
          commentaryMode: week?.commentaryMode || (Array.isArray(week?.commentary) && week.commentary.length > 0 ? 'commentary' : 'description'),
          commentary: normaliseCommentary(week?.commentary),
        }))
      : defaults.weeks,
    appName: typeof migrated.appName === 'string' && migrated.appName.trim() ? migrated.appName : defaults.appName,
    appIcon: typeof migrated.appIcon === 'string' && migrated.appIcon ? migrated.appIcon : defaults.appIcon,
    gameDays: Array.isArray(migrated.gameDays) ? migrated.gameDays : defaults.gameDays,
    missedWeekReasons: migrated.missedWeekReasons && typeof migrated.missedWeekReasons === 'object'
      ? migrated.missedWeekReasons
      : defaults.missedWeekReasons,
    playerAbsences: migrated.playerAbsences && typeof migrated.playerAbsences === 'object'
      ? migrated.playerAbsences
      : defaults.playerAbsences,
  };
}

function createPickupGroup(partial = {}) {
  const now = new Date().toISOString();
  const data = normalisePickupData(partial.data);
  const name = partial.name || data.appName || 'Pickup Group';
  const badge = partial.badge || data.appIcon || '⚽';

  return {
    id: partial.id || `pickup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: 'pickup',
    name,
    badge,
    createdAt: partial.createdAt || now,
    updatedAt: partial.updatedAt || now,
    data,
  };
}

function normalisePickupPlayer(player) {
  return normalisePlayerRecord(player);
}

export {
  createDefaultPickupData,
  createPickupGroup,
  migratePickupData,
  normalisePickupData,
  normalisePickupPlayer,
  PICKUP_SCHEMA_VERSION,
};

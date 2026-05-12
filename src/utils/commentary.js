import { GOAL_TYPES, ASSIST_TYPES } from "../constants.js";

const COMMENTARY_EVENT_META = {
  goal: {
    label: "Goal",
    color: "#18c06b",
    tint: "rgba(24, 192, 107, 0.12)",
    border: "rgba(24, 192, 107, 0.35)",
  },
  ownGoal: {
    label: "Own Goal",
    color: "#ff7043",
    tint: "rgba(255, 112, 67, 0.12)",
    border: "rgba(255, 112, 67, 0.35)",
  },
  highlight: {
    label: "Highlight",
    color: "#e5b94b",
    tint: "rgba(229, 185, 75, 0.12)",
    border: "rgba(229, 185, 75, 0.35)",
  },
  chance: {
    label: "Chance",
    color: "#ffb300",
    tint: "rgba(255, 179, 0, 0.12)",
    border: "rgba(255, 179, 0, 0.35)",
  },
  importantBlock: {
    label: "Important Block",
    color: "#4caf50",
    tint: "rgba(76, 175, 80, 0.12)",
    border: "rgba(76, 175, 80, 0.35)",
  },
  importantSave: {
    label: "Important Save",
    color: "#64b5f6",
    tint: "rgba(100, 181, 246, 0.12)",
    border: "rgba(100, 181, 246, 0.35)",
  },
  substitution: {
    label: "Substitution",
    color: "#26c6da",
    tint: "rgba(38, 198, 218, 0.12)",
    border: "rgba(38, 198, 218, 0.35)",
  },
};

const COMMENTARY_EVENT_TYPES = [
  "goal",
  "ownGoal",
  "highlight",
  "chance",
  "importantBlock",
  "importantSave",
  "substitution",
];

const SHOT_MAP_WIDTH = 180;
const SHOT_MAP_HEIGHT = 112;
const SHOT_MAP_GEOMETRY = {
  pitchLeft: 8,
  pitchRight: 172,
  pitchTop: 8,
  pitchBottom: 104,
  halfwayY: 80,
  centerX: 90,
  goalLeft: 68,
  goalRight: 112,
  goalTop: 2,
  goalBottom: 8,
  penaltyLeft: 28,
  penaltyRight: 152,
  penaltyTop: 8,
  penaltyBottom: 42,
  sixYardLeft: 58,
  sixYardRight: 122,
  sixYardTop: 8,
  sixYardBottom: 23,
  penaltySpotX: 90,
  penaltySpotY: 28,
  dLeftX: 73,
  dRightX: 107,
  dY: 42,
  centerCircleR: 14,
  cornerRadius: 6,
};

const GOAL_TYPE_BY_ID = Object.fromEntries(GOAL_TYPES.map((type) => [type.id, type]));
const ASSIST_TYPE_BY_ID = Object.fromEntries(ASSIST_TYPES.map((type) => [type.id, type]));

const GOAL_TEXT_TYPE_PATTERNS = [
  { pattern: /\bpen(?:alty)?\b/i, type: "pen" },
  { pattern: /\bfree[\s-]?kick\b/i, type: "freekick" },
  { pattern: /\bheader|headed\b/i, type: "header" },
  { pattern: /\btap[\s-]?in\b/i, type: "tap_in" },
  { pattern: /\bvolley|half[\s-]?volley\b/i, type: "volley" },
  { pattern: /\bchip|dink(ed)?\b/i, type: "chip" },
  { pattern: /\bbackheel\b/i, type: "backheel" },
  { pattern: /\brabona\b/i, type: "rabona" },
  { pattern: /\boverhead|bicycle kick|scissor kick\b/i, type: "overhead" },
  { pattern: /\bdirect corner|olympico\b/i, type: "direct_corner" },
  { pattern: /\bmegs|nutmeg\b/i, type: "megs_goal" },
  { pattern: /\bsolo run|dribbled past|beat .* defender|beat .* man\b/i, type: "dribble_goal" },
];

const ASSIST_TEXT_TYPE_PATTERNS = [
  { pattern: /\bthrough ball\b/i, type: "through_ball" },
  { pattern: /\bcross(ed|ing)?\b/i, type: "cross" },
  { pattern: /\bcut[\s-]?back\b/i, type: "cutback" },
  { pattern: /\blay[\s-]?off\b/i, type: "layoff" },
  { pattern: /\bcorner\b/i, type: "corner" },
  { pattern: /\bfree[\s-]?kick\b/i, type: "freekick" },
  { pattern: /\bflick(ed)?\b|\bflick[\s-]?on\b/i, type: "flick" },
  { pattern: /\bback[\s-]?heel(ed)?\b/i, type: "backheel" },
  { pattern: /\bno[\s-]?look\b/i, type: "no_look" },
  { pattern: /\bskill(ful)?\b|\bpiece of skill\b/i, type: "skill" },
];

const FLAIR_TEXT_PATTERNS = [
  /\btop bins\b/i,
  /\btop corner\b/i,
  /\bbottom corner\b/i,
  /\broofed it\b/i,
  /\bupper 90\b/i,
  /\bpostage stamp\b/i,
  /\bworldie\b/i,
  /\bscreamer\b/i,
];

function clampPoint(point) {
  if (!point || typeof point !== "object") return null;
  const x = Number(point.x);
  const y = Number(point.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    x: Math.max(0, Math.min(SHOT_MAP_WIDTH, Math.round(x * 10) / 10)),
    y: Math.max(0, Math.min(SHOT_MAP_HEIGHT, Math.round(y * 10) / 10)),
  };
}

function normaliseShot(shot) {
  if (!shot || typeof shot !== "object") return null;
  const start = clampPoint(shot.start);
  const end = clampPoint(shot.end);
  if (!start || !end) return null;
  return { start, end };
}

function normaliseMinute(raw, fallback = null) {
  if (raw === "" || raw === null || raw === undefined) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

function normaliseMentionedPlayerIds(raw) {
  const values = Array.isArray(raw)
    ? raw
    : raw !== null && raw !== undefined && raw !== ""
      ? [raw]
      : [];
  const unique = [];
  values.forEach((value) => {
    if (value === null || value === undefined || value === "") return;
    if (unique.some((entry) => String(entry) === String(value))) return;
    unique.push(value);
  });
  return unique;
}

function createCommentaryId() {
  return `comm_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
}

function getSortableMinute(entry) {
  return Number.isFinite(entry?.minute) ? entry.minute : -1;
}

function getSortableOrder(entry, fallbackIndex = 0) {
  return Number.isFinite(entry?.sortOrder) ? entry.sortOrder : fallbackIndex;
}

function reindexCommentary(entries = []) {
  return entries.map((entry, index) => normaliseCommentaryEntry({
    ...entry,
    sortOrder: index,
  }, index));
}

function sortCommentary(entries) {
  const sorted = [...entries]
    .map((entry, index) => ({ entry, index }))
    .sort((left, right) => {
    const aMinute = getSortableMinute(left.entry);
    const bMinute = getSortableMinute(right.entry);
    const minuteDiff = bMinute - aMinute;
    if (minuteDiff !== 0) return minuteDiff;
    const orderDiff = getSortableOrder(left.entry, left.index) - getSortableOrder(right.entry, right.index);
    if (orderDiff !== 0) return orderDiff;
    return String(left.entry.id || "").localeCompare(String(right.entry.id || ""));
  })
    .map(({ entry }) => entry);
  return reindexCommentary(sorted);
}

function normaliseCommentaryEntry(entry = {}, index = 0) {
  const legacyOwnGoal = entry.type === "goal" && entry.goalTypeOverride === "own_goal";
  const legacyHighlight = entry.type === "assist" ? "highlight" : entry.type;
  const type = legacyOwnGoal ? "ownGoal" : (COMMENTARY_EVENT_META[legacyHighlight] ? legacyHighlight : "chance");
  return {
    id: entry.id || createCommentaryId(),
    minute: normaliseMinute(entry.minute, null),
    type,
    text: typeof entry.text === "string" ? entry.text : "",
    playerId: entry.playerId || null,
    assistPlayerId: entry.assistPlayerId || null,
    mentionedPlayerIds: normaliseMentionedPlayerIds(entry.mentionedPlayerIds),
    team: entry.team === "red" || entry.team === "blue" ? entry.team : null,
    shot: normaliseShot(entry.shot),
    goalTypeOverride: type === "ownGoal" ? null : (entry.goalTypeOverride || null),
    assistTypeOverride: entry.assistTypeOverride || null,
    createdFromStats: Boolean(entry.createdFromStats),
    sortOrder: getSortableOrder(entry, index),
  };
}

function normaliseCommentary(entries) {
  if (!Array.isArray(entries)) return [];
  return sortCommentary(entries.map((entry, index) => normaliseCommentaryEntry(entry, index)));
}

function getNextCommentaryMinute(entries) {
  const timed = normaliseCommentary(entries).filter((entry) => Number.isFinite(entry.minute));
  return (timed[0]?.minute || 0) + 1;
}

function createCommentaryEntry(entries = []) {
  return normaliseCommentaryEntry({
    minute: getNextCommentaryMinute(entries),
    type: "highlight",
    text: "",
    playerId: null,
    assistPlayerId: null,
    team: null,
    shot: null,
  });
}

function getCommentaryInsertIndexForMinute(entries, minute) {
  const targetMinute = Number.isFinite(minute) ? minute : -1;
  const index = entries.findIndex((entry) => getSortableMinute(entry) <= targetMinute);
  return index >= 0 ? index : entries.length;
}

function updateCommentaryEntry(entries = [], entryId, nextEntry) {
  const orderedEntries = normaliseCommentary(entries);
  const currentIndex = orderedEntries.findIndex((entry) => entry.id === entryId);
  if (currentIndex < 0) return orderedEntries;

  const currentEntry = orderedEntries[currentIndex];
  const mergedEntry = normaliseCommentaryEntry({
    ...currentEntry,
    ...nextEntry,
  }, currentIndex);

  if (currentEntry.minute === mergedEntry.minute) {
    return reindexCommentary(orderedEntries.map((entry) => (
      entry.id === entryId ? mergedEntry : entry
    )));
  }

  const remainingEntries = orderedEntries.filter((entry) => entry.id !== entryId);
  const insertIndex = getCommentaryInsertIndexForMinute(remainingEntries, mergedEntry.minute);
  return reindexCommentary([
    ...remainingEntries.slice(0, insertIndex),
    mergedEntry,
    ...remainingEntries.slice(insertIndex),
  ]);
}

function deriveCommentaryMinuteForPlacement(entries, index, fallbackMinute = null) {
  const previousEntry = index > 0 ? entries[index - 1] : null;
  const nextEntry = index < entries.length - 1 ? entries[index + 1] : null;
  const previousMinute = Number.isFinite(previousEntry?.minute) ? previousEntry.minute : null;
  const nextMinute = Number.isFinite(nextEntry?.minute) ? nextEntry.minute : null;

  if (previousMinute !== null && nextMinute !== null) {
    if (previousMinute === nextMinute) return previousMinute;
    if (previousMinute - nextMinute > 1) return previousMinute - 1;
    return previousMinute;
  }
  if (previousMinute !== null) return Math.max(1, previousMinute - 1);
  if (nextMinute !== null) return nextMinute + 1;
  return normaliseMinute(fallbackMinute, 1);
}

function moveCommentaryEntry(entries = [], entryId, targetEntryId, placement = "before") {
  const orderedEntries = normaliseCommentary(entries);
  const sourceIndex = orderedEntries.findIndex((entry) => entry.id === entryId);
  if (sourceIndex < 0) return orderedEntries;

  const movingEntry = orderedEntries[sourceIndex];
  const remainingEntries = orderedEntries.filter((entry) => entry.id !== entryId);
  const rawTargetIndex = targetEntryId
    ? remainingEntries.findIndex((entry) => entry.id === targetEntryId)
    : remainingEntries.length;
  const targetIndex = rawTargetIndex >= 0 ? rawTargetIndex : remainingEntries.length;
  const insertIndex = placement === "after" ? targetIndex + 1 : targetIndex;
  const nextEntries = [
    ...remainingEntries.slice(0, insertIndex),
    movingEntry,
    ...remainingEntries.slice(insertIndex),
  ];
  const nextMinute = deriveCommentaryMinuteForPlacement(nextEntries, insertIndex, movingEntry.minute);
  nextEntries[insertIndex] = {
    ...movingEntry,
    minute: nextMinute,
  };
  return reindexCommentary(nextEntries);
}

function insertCommentaryEntry(entries = [], targetIndex = 0, entry = null) {
  const orderedEntries = normaliseCommentary(entries);
  const boundedIndex = Math.max(0, Math.min(targetIndex, orderedEntries.length));
  const baseEntry = entry
    ? normaliseCommentaryEntry(entry, boundedIndex)
    : createCommentaryEntry(orderedEntries);
  const nextEntries = [
    ...orderedEntries.slice(0, boundedIndex),
    baseEntry,
    ...orderedEntries.slice(boundedIndex),
  ];
  nextEntries[boundedIndex] = {
    ...baseEntry,
    minute: deriveCommentaryMinuteForPlacement(nextEntries, boundedIndex, baseEntry.minute),
  };
  return reindexCommentary(nextEntries);
}

function createGoalCommentaryEntry(team = null, playerId = null) {
  return normaliseCommentaryEntry({
    minute: null,
    type: "goal",
    text: "",
    playerId,
    assistPlayerId: null,
    team,
    shot: null,
    createdFromStats: true,
  });
}

function resolveCommentaryTeams(entries, playerTeamMap = {}) {
  return normaliseCommentary(entries).map((entry) => ({
    ...entry,
    team: getEntryTeam(entry, playerTeamMap),
  }));
}

function isInsideBox(point, left, right, top, bottom) {
  return point.x >= left && point.x <= right && point.y >= top && point.y <= bottom;
}

function getShotContext(shot) {
  const normalised = normaliseShot(shot);
  if (!normalised) return null;

  const { start, end } = normalised;
  const g = SHOT_MAP_GEOMETRY;
  const sideThreshold = 10;
  const goalThird = (g.goalRight - g.goalLeft) / 3;

  let origin = "central area";
  if (start.y <= g.pitchTop + 10 && start.x <= g.penaltyLeft) origin = "left corner";
  else if (start.y <= g.pitchTop + 10 && start.x >= g.penaltyRight) origin = "right corner";
  else if (start.x <= g.penaltyLeft) origin = "left wing";
  else if (start.x >= g.penaltyRight) origin = "right wing";
  else if (start.x < g.centerX - 16) origin = "left side";
  else if (start.x > g.centerX + 16) origin = "right side";

  let distance = "from distance";
  if (isInsideBox(start, g.sixYardLeft, g.sixYardRight, g.sixYardTop, g.sixYardBottom)) {
    distance = "close range";
  } else if (isInsideBox(start, g.penaltyLeft, g.penaltyRight, g.penaltyTop, g.penaltyBottom)) {
    distance = "inside the box";
  } else if (start.y > g.halfwayY) {
    distance = "from own half";
  } else if (start.y >= g.halfwayY - 8) {
    distance = "very long shot";
  }

  let target = "central goal";
  if (end.x <= g.goalLeft + goalThird) target = "left side of goal";
  else if (end.x >= g.goalRight - goalThird) target = "right side of goal";

  let direction = "straight at goal";
  if ((origin === "left wing" || origin === "left corner" || origin === "left side") && target === "right side of goal") {
    direction = "across goal";
  } else if ((origin === "right wing" || origin === "right corner" || origin === "right side") && target === "left side of goal") {
    direction = "across goal";
  } else if (end.x < start.x - sideThreshold) {
    direction = "angled left";
  } else if (end.x > start.x + sideThreshold) {
    direction = "angled right";
  }

  const tags = [origin, distance, direction, target];
  return {
    origin,
    distance,
    direction,
    target,
    tags,
    summary: tags.join(" · "),
    reviewText: `shot from the ${origin}, ${distance}, ${direction}, towards the ${target}`,
  };
}

function getGoalTextType(text) {
  const source = String(text || "");
  const match = GOAL_TEXT_TYPE_PATTERNS.find(({ pattern }) => pattern.test(source));
  return match?.type || null;
}

function getAssistTextType(text) {
  const source = String(text || "");
  const match = ASSIST_TEXT_TYPE_PATTERNS.find(({ pattern }) => pattern.test(source));
  return match?.type || null;
}

function hasFlairText(text) {
  const source = String(text || "");
  return FLAIR_TEXT_PATTERNS.some((pattern) => pattern.test(source));
}

function deriveGoalType(entry) {
  if (entry.type === "ownGoal") return "own_goal";
  if (entry.goalTypeOverride === "own_goal") return "own_goal";
  if (entry.goalTypeOverride && GOAL_TYPE_BY_ID[entry.goalTypeOverride]) return entry.goalTypeOverride;
  const shotContext = getShotContext(entry.shot);
  const textType = getGoalTextType(entry.text);
  if (textType) return textType;
  if (shotContext?.distance === "from own half") return "own_half";
  if (shotContext?.distance === "from distance" || shotContext?.distance === "very long shot") return "longrange";
  return "normal";
}

function deriveAssistType(entry) {
  if (entry.assistTypeOverride && ASSIST_TYPE_BY_ID[entry.assistTypeOverride]) return entry.assistTypeOverride;
  return getAssistTextType(entry.text) || "normal";
}

function getGoalFlairBonus(entry) {
  const goalType = deriveGoalType(entry);
  return hasFlairText(entry.text) && !GOAL_TYPE_BY_ID[goalType]?.flair ? 1 : 0;
}

function sameId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function escapeRegExp(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getActiveCommentaryPlayers(players = [], playerTeamMap = {}) {
  const activeIds = new Set(
    Object.keys(playerTeamMap || {}).filter((key) => playerTeamMap[key] === "red" || playerTeamMap[key] === "blue")
  );
  if (!activeIds.size) return players;
  return players.filter((player) => activeIds.has(String(player.id)));
}

function getMentionNameShape(player) {
  const parts = String(player?.name || "").trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] || "";
  const lastName = parts[parts.length - 1] || "";
  const lastInitial = lastName ? lastName.charAt(0).toUpperCase() : "";
  return {
    firstName,
    lastName,
    lastInitial,
    fullName: parts.join(" "),
    shortLabel: firstName && lastInitial ? `${firstName} ${lastInitial}` : firstName,
  };
}

function resolveEntryMentionDetails(entry, players = [], playerTeamMap = {}) {
  const lockedIds = normaliseMentionedPlayerIds(entry?.mentionedPlayerIds);
  const text = String(entry?.text || "");
  const activePlayers = getActiveCommentaryPlayers(players, playerTeamMap)
    .filter((player) => String(player?.name || "").trim().length > 0);
  const details = lockedIds.map((playerId) => ({
    playerId,
    source: "locked",
    confidence: "locked",
    ambiguous: false,
    query: null,
    candidates: [],
  }));
  if (!text || !activePlayers.length) return details;

  const eventTeam = entry?.team || getPlayerTeam(entry?.playerId, playerTeamMap) || getPlayerTeam(entry?.assistPlayerId, playerTeamMap) || null;
  const oppositeTeam = eventTeam === "red" ? "blue" : eventTeam === "blue" ? "red" : null;
  const buckets = new Map();

  activePlayers.forEach((player) => {
    const shape = getMentionNameShape(player);
    if (shape.firstName.length < 3) return;
    const fullMatch = shape.fullName.length >= 5 && new RegExp(`\\b${escapeRegExp(shape.fullName)}\\b`, "i").test(text);
    const shortMatch = shape.shortLabel.length >= 4 && new RegExp(`\\b${escapeRegExp(shape.shortLabel)}\\b`, "i").test(text);
    const firstMatch = new RegExp(`\\b${escapeRegExp(shape.firstName)}\\b`, "i").test(text);
    if (!fullMatch && !shortMatch && !firstMatch) return;
    const key = fullMatch
      ? `full:${shape.fullName.toLowerCase()}`
      : shortMatch
        ? `short:${shape.shortLabel.toLowerCase()}`
        : `first:${shape.firstName.toLowerCase()}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({
      player,
      team: getPlayerTeam(player.id, playerTeamMap),
      shape,
      fullMatch,
      shortMatch,
      firstMatch,
    });
  });

  const resolved = [...details];
  buckets.forEach((matches, bucketKey) => {
    if (matches.length === 1) {
      const only = matches[0];
      if (!resolved.some((value) => sameId(value.playerId, only.player.id))) {
        resolved.push({
          playerId: only.player.id,
          source: only.fullMatch ? "full-name" : only.shortMatch ? "short-name" : "first-name",
          confidence: only.fullMatch || only.shortMatch ? "high" : "medium",
          ambiguous: false,
          query: only.shortMatch ? only.shape.shortLabel : only.shape.firstName,
          candidates: [],
        });
      }
      return;
    }
    if (String(bucketKey).startsWith("short:") && matches.every((match) => match.shortMatch && !match.fullMatch)) {
      resolved.push({
        playerId: null,
        source: "ambiguous-short",
        confidence: "needs-confirm",
        ambiguous: true,
        query: matches[0]?.shape?.shortLabel || null,
        candidates: matches.map((match) => match.player.id),
      });
      return;
    }

    const ranked = matches
      .map((match) => {
        const firstName = escapeRegExp(match.shape.firstName);
        let score = 0;
        if (match.fullMatch) score += 100;
        else if (match.shortMatch) score += 70;
        else if (match.firstMatch) score += 40;
        if (sameId(entry?.playerId, match.player.id) || sameId(entry?.assistPlayerId, match.player.id)) score += 90;
        if (match.team && eventTeam && match.team === eventTeam) score += 8;
        if (match.team && oppositeTeam && match.team === oppositeTeam) score += 2;

        const sameTeamAction = new RegExp(`\\b${firstName}\\b.*\\b(passes?|plays?|puts?|crosses?|waits?|taps?|finishes?|is in net|is out of net|in net now|starting in net)\\b|\\b(passes?|plays?|puts?)\\b.*\\b${firstName}\\b`, "i");
        const duelAction = new RegExp(`\\b(vs|v|against)\\s+${firstName}\\b|\\b${firstName}\\b.*\\b(again|stands?\\b|blocked|interception|stuck a leg out|clears?|go wider)\\b|\\b(best of|past|get past|gets past|goes past)\\s+${firstName}\\b`, "i");

        if (sameTeamAction.test(text)) {
          if (match.team && eventTeam && match.team === eventTeam) score += 20;
          if (match.team && oppositeTeam && match.team === oppositeTeam) score -= 6;
        }
        if (duelAction.test(text)) {
          if (match.team && oppositeTeam && match.team === oppositeTeam) score += 20;
          if (match.team && eventTeam && match.team === eventTeam) score -= 4;
        }
        return { ...match, score };
      })
      .sort((a, b) => b.score - a.score);

    const best = ranked[0];
    const second = ranked[1];
    if (!best) return;
    if (second && best.score - second.score < 8) {
      resolved.push({
        playerId: null,
        source: "ambiguous-context",
        confidence: "needs-confirm",
        ambiguous: true,
        query: best.shape.shortMatch ? best.shape.shortLabel : best.shape.firstName,
        candidates: ranked.slice(0, 3).map((match) => match.player.id),
      });
      return;
    }
    if (!resolved.some((value) => sameId(value.playerId, best.player.id))) {
      resolved.push({
        playerId: best.player.id,
        source: best.fullMatch ? "full-name" : best.shortMatch ? "short-name-context" : "first-name-context",
        confidence: best.score >= 100 ? "high" : "medium",
        ambiguous: false,
        query: best.shortMatch ? best.shape.shortLabel : best.shape.firstName,
        candidates: [],
      });
    }
  });

  return resolved;
}

function resolveEntryMentionedPlayerIds(entry, players = [], playerTeamMap = {}) {
  return resolveEntryMentionDetails(entry, players, playerTeamMap)
    .filter((detail) => !detail.ambiguous && detail.playerId !== null && detail.playerId !== undefined)
    .map((detail) => detail.playerId);
}

function isGoalEntry(entry) {
  return entry?.type === "goal" || entry?.type === "ownGoal";
}

function isOwnGoalEntry(entry) {
  return deriveGoalType(entry) === "own_goal";
}

function isRemovableAutoGoal(entry) {
  return Boolean(entry?.createdFromStats) && !entry?.minute && !entry?.text && !entry?.shot;
}

function getCommentaryText(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return "";
  return [...entries]
    .sort((a, b) => (Number(a.minute) || 0) - (Number(b.minute) || 0))
    .map((entry) => {
      const meta = COMMENTARY_EVENT_META[entry.type] || COMMENTARY_EVENT_META.chance;
      const shotContext = getShotContext(entry.shot);
      return [meta.label, shotContext?.reviewText || "", entry.text || ""].filter(Boolean).join(" ");
    })
    .join(" ");
}

function getPlayerCommentaryEntries(entries, playerRef = null, fallbackName = "", options = {}) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const opts = typeof fallbackName === "object" && fallbackName !== null && !Array.isArray(fallbackName)
    ? fallbackName
    : options;
  const resolvedFallbackName = typeof fallbackName === "string" ? fallbackName : "";
  const playerId = typeof playerRef === "object" ? (playerRef?.id ?? playerRef?.playerId) : playerRef;
  const playerName = typeof playerRef === "object"
    ? (playerRef?.name || playerRef?.playerName || resolvedFallbackName)
    : resolvedFallbackName;
  const nameParts = String(playerName || "")
    .toLowerCase()
    .split(/\s+/)
    .map((part) => part.replace(/[^a-z0-9'-]/g, ""))
    .filter((part) => part.length >= 3);
  const namePatterns = nameParts
    .slice(0, 2)
    .map((part) => new RegExp(`\\b${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"));

  const relatedEntries = normaliseCommentary(entries).filter((entry) => {
    if (playerId !== null && playerId !== undefined) {
      if (sameId(entry.playerId, playerId) || sameId(entry.assistPlayerId, playerId)) return true;
      const mentionIds = resolveEntryMentionedPlayerIds(entry, opts.players || [], opts.playerTeamMap || {});
      if (mentionIds.some((value) => sameId(value, playerId))) return true;
    }
    if (!entry.text || namePatterns.length === 0) return false;
    return namePatterns.some((pattern) => pattern.test(entry.text));
  });

  return relatedEntries;
}

function getPlayerCommentaryText(entries, playerRef = null, fallbackName = "", options = {}) {
  const relatedEntries = getPlayerCommentaryEntries(entries, playerRef, fallbackName, options);
  return getCommentaryText(relatedEntries);
}

function getPlayerTeam(playerId, playerTeamMap = {}) {
  if (playerId === null || playerId === undefined) return null;
  if (playerTeamMap[playerId] !== undefined) return playerTeamMap[playerId];
  const key = String(playerId);
  return playerTeamMap[key] !== undefined ? playerTeamMap[key] : null;
}

function getEntryTeam(entry, playerTeamMap = {}) {
  const scorerTeam = getPlayerTeam(entry.playerId, playerTeamMap);
  if (isOwnGoalEntry(entry) && scorerTeam) {
    return scorerTeam === "red" ? "blue" : "red";
  }
  if (scorerTeam) return scorerTeam;
  const linkedTeam = getPlayerTeam(entry.assistPlayerId, playerTeamMap);
  if (linkedTeam) return linkedTeam;
  return entry.team || null;
}

function parseGoalLimit(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

function countCommentaryGoalsByTeam(commentary, playerTeamMap = {}) {
  return resolveCommentaryTeams(commentary, playerTeamMap).reduce((counts, entry) => {
    if (!isGoalEntry(entry)) return counts;
    const team = getEntryTeam(entry, playerTeamMap);
    if (team === "red" || team === "blue") counts[team] += 1;
    return counts;
  }, { red: 0, blue: 0 });
}

function getGoalOverflowPriority(entry) {
  let priority = 0;
  if (isRemovableAutoGoal(entry)) priority += 100;
  if (!entry?.playerId) priority += 30;
  if (!entry?.assistPlayerId) priority += 10;
  if (!entry?.text) priority += 8;
  if (!entry?.shot) priority += 6;
  if (!Number.isFinite(entry?.minute)) priority += 4;
  return priority;
}

function enforceCommentaryGoalCaps({ commentary, playerTeamMap, redScore, blueScore }) {
  const normalised = resolveCommentaryTeams(commentary, playerTeamMap);
  const goals = normalised.filter(isGoalEntry).map((entry) => ({ ...entry }));
  const others = normalised.filter((entry) => !isGoalEntry(entry));
  const teamScores = {
    red: parseGoalLimit(redScore),
    blue: parseGoalLimit(blueScore),
  };

  ["red", "blue"].forEach((team) => {
    const maxGoals = teamScores[team];
    if (maxGoals === null) return;
    const teamEntries = goals.filter((entry) => getEntryTeam(entry, playerTeamMap) === team);
    const excess = teamEntries.length - maxGoals;
    if (excess <= 0) return;

    const toRemove = [...teamEntries]
      .sort((a, b) => {
        const priorityDiff = getGoalOverflowPriority(b) - getGoalOverflowPriority(a);
        if (priorityDiff !== 0) return priorityDiff;
        const aMinute = Number.isFinite(a.minute) ? a.minute : Number.POSITIVE_INFINITY;
        const bMinute = Number.isFinite(b.minute) ? b.minute : Number.POSITIVE_INFINITY;
        if (aMinute !== bMinute) return aMinute - bMinute;
        return String(a.id || "").localeCompare(String(b.id || ""));
      })
      .slice(0, excess);

    toRemove.forEach((entry) => {
      const index = goals.findIndex((goalEntry) => goalEntry.id === entry.id);
      if (index >= 0) goals.splice(index, 1);
    });
  });

  return sortCommentary([...others, ...goals]);
}

function syncCommentaryGoalsWithStats({ commentary, stats, selected, playerTeamMap, redScore, blueScore }) {
  const normalised = enforceCommentaryGoalCaps({ commentary, playerTeamMap, redScore, blueScore });
  const goals = normalised.filter(isGoalEntry).map((entry) => ({ ...entry }));
  const others = normalised.filter((entry) => !isGoalEntry(entry));
  const teamScores = { red: parseGoalLimit(redScore), blue: parseGoalLimit(blueScore) };

  [
    { team: "red", maxGoals: teamScores.red },
    { team: "blue", maxGoals: teamScores.blue },
    { team: null, maxGoals: null },
  ].forEach(({ team, maxGoals }) => {
    const desiredByPlayer = {};
    selected.forEach((pid) => {
      if (getPlayerTeam(pid, playerTeamMap) === team) desiredByPlayer[pid] = Math.max(0, stats[pid]?.goals || 0);
    });

    const teamGoalEntries = goals.filter((entry) => getEntryTeam(entry, playerTeamMap) === team && !isOwnGoalEntry(entry));
    const unassignedPool = [];

    teamGoalEntries.forEach((entry) => {
      const scorerId = entry.playerId;
      if (scorerId && desiredByPlayer[scorerId] > 0) {
        desiredByPlayer[scorerId] -= 1;
      } else {
        entry.playerId = null;
        entry.assistPlayerId = null;
        unassignedPool.push(entry);
      }
    });

    Object.entries(desiredByPlayer).forEach(([pid, count]) => {
      for (let index = 0; index < count; index += 1) {
        const entry = unassignedPool.shift() || createGoalCommentaryEntry(team, pid);
        entry.playerId = pid;
        entry.team = team;
        goals.push(entry);
      }
    });

    if (maxGoals !== null) {
      const teamEntriesNow = goals.filter((entry) => getEntryTeam(entry, playerTeamMap) === team);
      const excess = teamEntriesNow.length - maxGoals;
      if (excess > 0) {
        const removable = teamEntriesNow.filter(isRemovableAutoGoal).slice(0, excess);
        removable.forEach((entry) => {
          const idx = goals.findIndex((goalEntry) => goalEntry.id === entry.id);
          if (idx >= 0) goals.splice(idx, 1);
        });
      }
    }

    const desiredAssistByPlayer = {};
    selected.forEach((pid) => {
      if (getPlayerTeam(pid, playerTeamMap) === team) desiredAssistByPlayer[pid] = Math.max(0, stats[pid]?.assists || 0);
    });

    const assignableGoals = goals
      .filter((entry) => getEntryTeam(entry, playerTeamMap) === team && entry.playerId)
      .sort((a, b) => {
        const aMinute = Number.isFinite(a.minute) ? a.minute : -1;
        const bMinute = Number.isFinite(b.minute) ? b.minute : -1;
        return bMinute - aMinute;
      });

    assignableGoals.forEach((entry) => {
      const assistId = entry.assistPlayerId;
      if (assistId && desiredAssistByPlayer[assistId] > 0) {
        desiredAssistByPlayer[assistId] -= 1;
      } else {
        entry.assistPlayerId = null;
      }
    });

    Object.entries(desiredAssistByPlayer).forEach(([pid, count]) => {
      let remaining = count;
      assignableGoals.forEach((entry) => {
        if (!remaining || entry.assistPlayerId) return;
        if (sameId(entry.playerId, pid)) return;
        entry.assistPlayerId = pid;
        remaining -= 1;
      });
      if (remaining > 0) {
        assignableGoals.forEach((entry) => {
          if (!remaining || entry.assistPlayerId) return;
          entry.assistPlayerId = pid;
          remaining -= 1;
        });
      }
    });

    const scorerEntriesByPlayer = {};
    goals
      .filter((entry) => getEntryTeam(entry, playerTeamMap) === team && entry.playerId && !isOwnGoalEntry(entry))
      .forEach((entry) => {
        scorerEntriesByPlayer[entry.playerId] ||= [];
        scorerEntriesByPlayer[entry.playerId].push(entry);
      });

    Object.entries(scorerEntriesByPlayer).forEach(([pid, entriesForPlayer]) => {
      entriesForPlayer.forEach((entry, index) => {
        entry.goalTypeOverride = stats[pid]?.goalDetails?.[index]?.type || entry.goalTypeOverride || null;
      });
    });

    const assistEntriesByPlayer = {};
    goals
      .filter((entry) => getEntryTeam(entry, playerTeamMap) === team && entry.assistPlayerId)
      .forEach((entry) => {
        assistEntriesByPlayer[entry.assistPlayerId] ||= [];
        assistEntriesByPlayer[entry.assistPlayerId].push(entry);
      });

    Object.entries(assistEntriesByPlayer).forEach(([pid, entriesForPlayer]) => {
      entriesForPlayer.forEach((entry, index) => {
        entry.assistTypeOverride = stats[pid]?.assistDetails?.[index]?.type || entry.assistTypeOverride || null;
      });
    });
  });

  return sortCommentary([...others, ...goals]);
}

function syncStatsFromCommentaryGoals({ commentary, stats, selected, playerTeamMap }) {
  const nextStats = { ...stats };
  const commentaryGoals = resolveCommentaryTeams(commentary, playerTeamMap).filter(isGoalEntry);

  selected.forEach((pid) => {
    const current = nextStats[pid] || {};
    const ownGoalEvents = commentaryGoals.filter((entry) => sameId(entry.playerId, pid) && isOwnGoalEntry(entry));
    const goalEvents = commentaryGoals.filter((entry) => sameId(entry.playerId, pid) && !isOwnGoalEntry(entry));
    const assistEvents = commentaryGoals.filter((entry) => {
      if (!sameId(entry.assistPlayerId, pid)) return false;
      if (!isOwnGoalEntry(entry)) return true;
      const assistTeam = getPlayerTeam(pid, playerTeamMap);
      const scorerTeam = getPlayerTeam(entry.playerId, playerTeamMap);
      return Boolean(assistTeam && scorerTeam && assistTeam !== scorerTeam);
    });

    const nextGoalDetails = goalEvents.map((entry) => ({ type: deriveGoalType(entry) }));
    const nextAssistDetails = assistEvents.map((entry) => ({ type: deriveAssistType(entry) }));
    const derivedGoalFlair = nextGoalDetails.filter((detail) => GOAL_TYPE_BY_ID[detail.type]?.flair).length;
    const derivedAssistFlair = nextAssistDetails.filter((detail) => ASSIST_TYPE_BY_ID[detail.type]?.flair).length;
    const commentaryFlairBonus = goalEvents.reduce((sum, entry) => sum + getGoalFlairBonus(entry), 0);
    const nonOwnGoalErrors = (current.errorDetails || []).filter((detail) => detail !== "og");
    const nextErrorDetails = [...nonOwnGoalErrors, ...Array(ownGoalEvents.length).fill("og")];
    const previousDerived = (current.goalDetails || []).filter((detail) => GOAL_TYPE_BY_ID[detail?.type]?.flair).length
      + (current.assistDetails || []).filter((detail) => ASSIST_TYPE_BY_ID[detail?.type]?.flair).length
      + (current._autoCommentaryFlairCount || 0);
    const manualFlairRemainder = Math.max(0, (current.flairMoment || 0) - previousDerived);

    nextStats[pid] = {
      ...current,
      goals: goalEvents.length,
      assists: assistEvents.length,
      goalDetails: nextGoalDetails,
      assistDetails: nextAssistDetails,
      errLeadToGoal: nextErrorDetails.length,
      errorDetails: nextErrorDetails,
      ownGoals: ownGoalEvents.length,
      penaltiesGiven: nextErrorDetails.filter((detail) => detail === "pen").length,
      flairMoment: derivedGoalFlair + derivedAssistFlair + commentaryFlairBonus + manualFlairRemainder,
      _autoCommentaryFlairCount: commentaryFlairBonus,
      appearanceOnly: current.appearanceOnly && goalEvents.length === 0 && assistEvents.length === 0 && ownGoalEvents.length === 0 ? current.appearanceOnly : false,
    };
  });

  return nextStats;
}

export {
  COMMENTARY_EVENT_META,
  COMMENTARY_EVENT_TYPES,
  SHOT_MAP_WIDTH,
  SHOT_MAP_HEIGHT,
  SHOT_MAP_GEOMETRY,
  normaliseCommentaryEntry,
  normaliseCommentary,
  reindexCommentary,
  sortCommentary,
  createCommentaryEntry,
  createGoalCommentaryEntry,
  getNextCommentaryMinute,
  updateCommentaryEntry,
  moveCommentaryEntry,
  insertCommentaryEntry,
  resolveCommentaryTeams,
  countCommentaryGoalsByTeam,
  enforceCommentaryGoalCaps,
  getShotContext,
  deriveGoalType,
  deriveAssistType,
  getGoalFlairBonus,
  getEntryTeam,
  syncCommentaryGoalsWithStats,
  syncStatsFromCommentaryGoals,
  getCommentaryText,
  getPlayerCommentaryEntries,
  getPlayerCommentaryText,
  resolveEntryMentionDetails,
  resolveEntryMentionedPlayerIds,
};

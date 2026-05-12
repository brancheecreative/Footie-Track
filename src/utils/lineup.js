import { getAttributeSummary, getPlayerAttributeMode } from "./playerAttributes.js";

const FORMATIONS_BY_COUNT = {
  4: ["1-1-1", "2-1", "1-2"],
  5: ["1-2-1", "2-1-1", "1-1-2"],
  6: ["2-2-1", "1-3-1", "3-1-1"],
  7: ["2-3-1", "3-2-1", "2-2-2"],
  8: ["3-3-1", "2-3-2", "3-2-2"],
  9: ["3-3-2", "4-3-1", "3-2-3"],
  10: ["4-3-2", "3-4-2", "4-2-3"],
  11: ["4-4-2", "4-3-3", "3-5-2", "4-2-3-1"],
};

function parseSquadCount(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.min(11, parsed));
}

function formatSquadCount(raw) {
  const parsed = parseSquadCount(raw);
  return parsed === null ? "" : String(parsed);
}

function getFormationOptions(count) {
  const parsed = parseSquadCount(count);
  if (!parsed || parsed < 4) return [];
  return FORMATIONS_BY_COUNT[parsed] || [];
}

function getDefaultFormation(count) {
  return getFormationOptions(count)[0] || "";
}

function clampFormation(count, formation) {
  const options = getFormationOptions(count);
  if (!options.length) return "";
  return options.includes(formation) ? formation : options[0];
}

function deriveTeamSideFromCounts(redCount, blueCount, fallback = "equal") {
  const red = parseSquadCount(redCount);
  const blue = parseSquadCount(blueCount);
  if (red === null || blue === null) return fallback;
  if (red < blue) return "red-less";
  if (blue < red) return "blue-less";
  return "equal";
}

function getRoleForLine(lineIndex, totalLines) {
  if (totalLines <= 1) return "attacker";
  if (lineIndex === 0) return "defender";
  if (lineIndex === totalLines - 1) return "attacker";
  return "playmaker";
}

function getPositionForRole(role) {
  if (role === "defender" || role === "keeper") return "defender";
  if (role === "playmaker") return "playmaker";
  return "attacker";
}

function getSlotLabel(role, index) {
  const base = role === "keeper" ? "GK" : role === "defender" ? "DEF" : role === "playmaker" ? "MID" : "ATT";
  return `${base} ${index + 1}`;
}

function getLineYPositions(playersInLine) {
  const preset = {
    1: [50],
    2: [34, 66],
    3: [28, 50, 72],
    4: [22, 40, 60, 78],
    5: [18, 34, 50, 66, 82],
  }[playersInLine];
  if (preset) return preset;
  return Array.from({ length: playersInLine }, (_, index) => {
    const spread = playersInLine === 1 ? 0.5 : index / (playersInLine - 1);
    return 20 + spread * 60;
  });
}

function buildFormationSlots(team, count, formation) {
  const parsedCount = parseSquadCount(count);
  if (!parsedCount || parsedCount < 1) return [];

  const options = getFormationOptions(parsedCount);
  const activeFormation = options.includes(formation) ? formation : options[0] || "";
  const lines = activeFormation ? activeFormation.split("-").map(Number).filter(Boolean) : [];
  const outfieldCount = Math.max(0, parsedCount - 1);
  const normalisedLines = lines.reduce((sum, value) => sum + value, 0) === outfieldCount
    ? lines
    : outfieldCount > 0
      ? [outfieldCount]
      : [];

  const slots = [{
    id: `${team}-gk`,
    team,
    role: "keeper",
    position: "defender",
    label: "GK",
    x: team === "red" ? 10 : 90,
    y: 50,
  }];

  normalisedLines.forEach((playersInLine, lineIndex) => {
    const totalLines = normalisedLines.length;
    const role = getRoleForLine(lineIndex, totalLines);
    const depth = totalLines === 1 ? 0.5 : lineIndex / Math.max(1, totalLines - 1);
    const x = team === "red"
      ? 22 + depth * 24
      : 78 - depth * 24;
    const yPositions = getLineYPositions(playersInLine);

    for (let playerIndex = 0; playerIndex < playersInLine; playerIndex += 1) {
      slots.push({
        id: `${team}-l${lineIndex}-${playerIndex}`,
        team,
        role,
        position: getPositionForRole(role),
        label: getSlotLabel(role, playerIndex),
        x,
        y: yPositions[playerIndex] ?? 50,
      });
    }
  });

  return slots;
}

function buildBenchSlots(team, count = 0) {
  const parsedCount = parseSquadCount(count);
  if (!parsedCount || parsedCount < 1) return [];
  const benchCount = 5;
  const xPositions = team === "red"
    ? [12, 20, 28, 36, 44]
    : [56, 64, 72, 80, 88];
  const y = 92;
  return Array.from({ length: benchCount }, (_, index) => ({
    id: `${team}-bench-${index}`,
    team,
    role: "bench",
    position: "bench",
    label: `SUB ${index + 1}`,
    x: xPositions[index] ?? (team === "red" ? 12 + (index * 8) : 56 + (index * 8)),
    y,
  }));
}

function getAllLineupSlots({ redCount, blueCount, redFormation, blueFormation, benchSlotsPerTeam = 0 }) {
  return [
    ...buildFormationSlots("red", redCount, redFormation),
    ...(benchSlotsPerTeam > 0 ? buildBenchSlots("red", redCount).slice(0, benchSlotsPerTeam) : []),
    ...buildFormationSlots("blue", blueCount, blueFormation),
    ...(benchSlotsPerTeam > 0 ? buildBenchSlots("blue", blueCount).slice(0, benchSlotsPerTeam) : []),
  ];
}

function normalisePitchAssignments(assignments = {}, validSlotIds = null) {
  const valid = validSlotIds ? new Set(validSlotIds.map(String)) : null;
  return Object.entries(assignments || {}).reduce((next, [slotId, playerId]) => {
    if (playerId === null || playerId === undefined || playerId === "") return next;
    if (valid && !valid.has(String(slotId))) return next;
    next[String(slotId)] = playerId;
    return next;
  }, {});
}

function assignPlayerToSlot(assignments, slotId, playerId) {
  const next = { ...assignments };
  Object.keys(next).forEach((key) => {
    if (String(next[key]) === String(playerId)) delete next[key];
  });
  if (playerId === null || playerId === undefined || playerId === "") {
    delete next[String(slotId)];
  } else {
    next[String(slotId)] = playerId;
  }
  return next;
}

function getSlotLookup(slots) {
  return slots.reduce((map, slot) => {
    map[slot.id] = slot;
    return map;
  }, {});
}

function isBenchSlot(slot) {
  return Boolean(slot && (slot.role === "bench" || slot.position === "bench" || String(slot.id || "").includes("-bench-")));
}

function getPlayerQualityScore(player = {}, stats = {}) {
  if (typeof player?.attributeOverall === "number" && Number.isFinite(player.attributeOverall)) {
    return player.attributeOverall > 10 ? player.attributeOverall / 10 : player.attributeOverall;
  }
  const attributeMode = getPlayerAttributeMode(player || {});
  if (attributeMode === "advanced") {
    const summary = getAttributeSummary(player || {});
    if (typeof summary?.overall === "number" && Number.isFinite(summary.overall)) {
      return summary.overall > 10 ? summary.overall / 10 : summary.overall;
    }
  }
  const averageRating = stats?.[player?.id]?.avgRating ?? stats?.[String(player?.id)]?.avgRating;
  if (typeof averageRating === "number" && Number.isFinite(averageRating)) {
    return averageRating;
  }
  return 6;
}

function roundQualityAverage(value) {
  return Math.round(value * 10) / 10;
}

function deriveTeamQualityFromLineup({ slots = [], assignments = {}, playersById = new Map(), stats = {}, threshold = 0.2 } = {}) {
  const outfieldSlots = (slots || []).filter((slot) => !isBenchSlot(slot));
  const redSlots = outfieldSlots.filter((slot) => slot.team === "red");
  const blueSlots = outfieldSlots.filter((slot) => slot.team === "blue");
  if (!redSlots.length || !blueSlots.length) return null;

  const collectPlayers = (teamSlots) => teamSlots.map((slot) => {
    const playerId = assignments?.[slot.id];
    if (playerId === null || playerId === undefined || playerId === "") return null;
    return playersById instanceof Map ? playersById.get(String(playerId)) || null : null;
  });

  const redPlayers = collectPlayers(redSlots);
  const bluePlayers = collectPlayers(blueSlots);
  if (redPlayers.some((player) => !player) || bluePlayers.some((player) => !player)) return null;

  const redAverage = roundQualityAverage(
    redPlayers.reduce((sum, player) => sum + getPlayerQualityScore(player, stats), 0) / redPlayers.length
  );
  const blueAverage = roundQualityAverage(
    bluePlayers.reduce((sum, player) => sum + getPlayerQualityScore(player, stats), 0) / bluePlayers.length
  );
  const difference = roundQualityAverage(redAverage - blueAverage);

  let teamQuality = "fair";
  if (difference > threshold) teamQuality = "red-better";
  else if (difference < -threshold) teamQuality = "blue-better";

  return {
    teamQuality,
    redAverage,
    blueAverage,
    difference,
    threshold,
  };
}

export {
  FORMATIONS_BY_COUNT,
  parseSquadCount,
  formatSquadCount,
  getFormationOptions,
  getDefaultFormation,
  clampFormation,
  deriveTeamSideFromCounts,
  buildFormationSlots,
  buildBenchSlots,
  getAllLineupSlots,
  normalisePitchAssignments,
  assignPlayerToSlot,
  getSlotLookup,
  deriveTeamQualityFromLineup,
};

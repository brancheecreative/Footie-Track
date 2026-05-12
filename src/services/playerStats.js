// ─────────────────────────────────────────────────────────────────────
// services/playerStats.js  —  getPlayerStats & matchReport engine
// ─────────────────────────────────────────────────────────────────────
import {
  calcRating, defBoost, getContrib, getGoalsConceded,
  calcAge, GOAL_TYPES, MATCH_KEYWORDS, PLAYER_KEYWORDS, PHRASE_CHAINS,
} from '../constants.js';
import {
  SEASON_WEIGHT, calcSeasonRating, calcAppearanceRating, calcPlaystyleEnriched,
  calcMilestones, calcAgeAccolades, calcStreakAccolades, getLongestWinStreakFromHistory,
  experienceBadge, inactivityTag, applyInactivity, calcSpanYears,
  applyAgeTierToPlaystyle, applyAgeTierToBadge, getHeightBand, getPhysiqueDesc, getPhysiqueMatchLine,
} from '../utils/helpers.js';
import { formatDateKey } from '../utils/date.js';
import { pickStable } from '../utils/stableText.js';
import { getCommentaryText, getPlayerCommentaryEntries, getPlayerCommentaryText, resolveEntryMentionedPlayerIds } from '../utils/commentary.js';
import { buildAbsenceContext, getPlayerTimelineContext } from './playerContextTimeline.js';

function normaliseForPlayer(text) {
  return text
    .replace(/\b(I|me|my|myself)\b/g, "he")
    .replace(/\bI'm\b/gi, "he is")
    .replace(/\bI've\b/gi, "he has")
    .replace(/\bI'd\b/gi, "he would")
    .replace(/\bI was\b/gi, "he was")
    .replace(/\bI (got|scored|played|had|made|ran|worked|missed|hit|forced|created|should|didn't|did)\b/gi, "he $1");
}

function escapeRegExp(text = "") {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitNarrativeFragments(text = "") {
  return String(text)
    .split(/[\r\n]+|[.!?]+(?:\s+|$)/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function buildDirectionalAttackDuelPatterns(actorName, otherName) {
  var actor = escapeRegExp(actorName);
  var other = escapeRegExp(otherName);
  return [
    new RegExp("\\b" + actor + " .*?(?:gets?|got|managed) the best of " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?go(?:es|ing|ne) past (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?get(?:s|ting)? past (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?take(?:s|n)? it past (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?beat(?:s|ing)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?turn(?:ed|s|ing)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?nutmegg(?:ed|s)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?round(?:ed|s)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?left (?:" + other + "|him|her|them) behind\\b", "i"),
    new RegExp("\\b" + actor + " .*?scor(?:ed|es|ing)? past " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?(?:gets?|got) (?:the )?angle on " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?go(?:es|ing)? clear of " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?skip(?:ped|s) past " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?dribbl(?:ed|es|ing)? past " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?went by " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?to the byline\\b", "i"),
    new RegExp("\\b" + actor + " .*?gets? to the byline\\b", "i"),
  ];
}

function buildDirectionalStopDuelPatterns(actorName, otherName) {
  var actor = escapeRegExp(actorName);
  var other = escapeRegExp(otherName);
  return [
    new RegExp("\\b" + actor + " .*?block(?:ed|s|ing)? (?:" + other + "|" + other + "'s|his|her|their|the shot|it|the ball|the cross|the pass)\\b", "i"),
    new RegExp("\\bblock(?:ed|s) by " + actor + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?intercept(?:ed|s|ion)?\\b", "i"),
    new RegExp("\\binterception (?:from|by) " + actor + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?stuck? (?:a )?leg out\\b", "i"),
    new RegExp("\\b" + actor + " .*?clear(?:s|ed|ing)? (?:the )?(?:ball|it|the chance)\\b", "i"),
    new RegExp("\\b" + actor + " .*?head(?:ed|s)? (?:it |the ball )?clear\\b", "i"),
    new RegExp("\\b" + actor + " .*?stand(?:s|ing)? (?:up )?(?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?dispossess(?:ed|es|ing)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?tackl(?:ed|es|ing)? (?:" + other + "|him|her|them|cleanly)\\b", "i"),
    new RegExp("\\b" + actor + " .*?wo(?:n|ns) (?:the )?ball (?:from |off )?" + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?clos(?:ed|es|ing)? down " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?den(?:ied|ies|ying)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?stop(?:ped|s)? (?:" + other + "|him|her|them)\\b", "i"),
    new RegExp("\\b" + actor + " .*?(?:read|cut out) " + other + "'?s?\\b", "i"),
    new RegExp("\\b" + actor + " .*?held? (?:off|up) " + other + "\\b", "i"),
    new RegExp("\\b" + actor + " .*?(?:made|makes?) (?:" + other + "|him|her|them) go wider\\b", "i"),
    new RegExp("\\b" + actor + " .*?force(?:d|s)? (?:" + other + "|him|her|them) wide\\b", "i"),
    new RegExp("\\bgood defending from " + actor + " against " + other + "\\b", "i"),
    new RegExp("\\b" + other + " couldn'?t get past " + actor + "\\b", "i"),
    new RegExp("\\b" + other + " .*?(?:was|were) (?:stopped|denied|shut out|kept quiet) by " + actor + "\\b", "i"),
    new RegExp("\\b" + other + " .*?shot .*?blocked by " + actor + "\\b", "i"),
  ];
}

function createEmptyMatchupSide() {
  return {
    duelWinCount: 0,
    decisiveWinCount: 0,
    chanceWinCount: 0,
    goalWinCount: 0,
    defensiveStops: 0,
    highValueStopCount: 0,
    weightedWinScore: 0,
  };
}

function scoreDirectionalDuelEntry(entry, attackPatterns, stopPatterns) {
  var text = String(entry && entry.text || "");
  var type = entry && entry.type || null;
  var attack = attackPatterns.some(function(pattern) { return pattern.test(text); });
  var stop = stopPatterns.some(function(pattern) { return pattern.test(text); });
  var signalsGoal = type === "goal" || /\b(goal|scores?|tap in|finish(?:es|ed)?|slots? (?:it )?in|buries it|penalty shot)\b/i.test(text);
  var signalsChance = type === "chance" || /\b(1 ?v ?1|one on one|clear chance|shot|effort|opportunity|close again|takes a shot|shoots?)\b/i.test(text);
  var signalsHighValueStop = type === "importantBlock"
    || type === "importantSave"
    || /\b(off the line|goal[- ]saving|goal saving|big save|huge save|important save|important block|last[- ]ditch|point blank|stopped? what would have led to a 1 ?on ?1|stopped? what would have led to a 1 ?v ?1|stopped? a clear goal(?: scoring)? chance|denied? a clear goal(?: scoring)? chance|denied? a one on one|denied? a 1 ?v ?1)\b/i.test(text);
  var decisive = signalsGoal || signalsChance || type === "importantBlock" || type === "importantSave" || /\bpenalt(?:y|ies)|foul\b/i.test(text);
  var score = 0;
  if (attack) {
    score += 1;
    if (signalsGoal) score += 6;
    else if (signalsChance) score += 3;
  }
  if (stop) {
    score += 1;
    if (signalsHighValueStop) score += 6;
    else if (signalsGoal || signalsChance) score += 4;
    else score += 2;
  }
  if ((attack || stop) && decisive) score += 1;
  return {
    attack: attack,
    stop: stop,
    decisive: decisive,
    signalsGoal: signalsGoal,
    signalsChance: signalsChance,
    signalsHighValueStop: signalsHighValueStop,
    score: score,
  };
}

function buildSharedNameMatchupLedger(entries, leftPlayerName, rightPlayerName) {
  var safeEntries = Array.isArray(entries) ? entries : [];
  var leftFirstName = String(leftPlayerName || "").trim().split(/\s+/)[0] || "";
  var rightFirstName = String(rightPlayerName || "").trim().split(/\s+/)[0] || "";
  var empty = {
    duelCount: 0,
    leftMentionCount: 0,
    rightMentionCount: 0,
    left: createEmptyMatchupSide(),
    right: createEmptyMatchupSide(),
  };
  if (!safeEntries.length || leftFirstName.length < 3 || rightFirstName.length < 3) return empty;

  var leftEscaped = escapeRegExp(leftFirstName);
  var rightEscaped = escapeRegExp(rightFirstName);
  var leftRe = new RegExp("\\b" + leftEscaped + "\\b", "i");
  var rightRe = new RegExp("\\b" + rightEscaped + "\\b", "i");
  var leftReGlobal = new RegExp("\\b" + leftEscaped + "\\b", "gi");
  var rightReGlobal = new RegExp("\\b" + rightEscaped + "\\b", "gi");
  var pairVsSignal = new RegExp(
    "\\b(?:"
      + leftEscaped + "\\s+(?:v\\.?s?\\.?|against)\\s+" + rightEscaped
      + "|" + rightEscaped + "\\s+(?:v\\.?s?\\.?|against)\\s+" + leftEscaped
      + "|(?:v\\.?s?\\.?|against)\\s+" + leftEscaped
      + "|(?:v\\.?s?\\.?|against)\\s+" + rightEscaped
    + ")\\b",
    "i"
  );

  var normalisedEntries = safeEntries
    .map(function(entry) {
      if (typeof entry === "string") return { text: entry, type: null };
      return {
        text: String(entry && entry.text || ""),
        type: entry && entry.type || null,
      };
    })
    .filter(function(entry) { return Boolean(entry.text); });

  var leftMentionCount = 0;
  var rightMentionCount = 0;
  normalisedEntries.forEach(function(entry) {
    var text = entry.text || "";
    var leftMatches = text.match(leftReGlobal);
    var rightMatches = text.match(rightReGlobal);
    leftMentionCount += leftMatches ? leftMatches.length : 0;
    rightMentionCount += rightMatches ? rightMatches.length : 0;
  });

  var duelEntries = normalisedEntries.filter(function(entry) {
    var text = entry.text || "";
    return (leftRe.test(text) && rightRe.test(text)) || pairVsSignal.test(text);
  });

  var leftAttackPatterns = buildDirectionalAttackDuelPatterns(leftFirstName, rightFirstName);
  var leftStopPatterns = buildDirectionalStopDuelPatterns(leftFirstName, rightFirstName);
  var rightAttackPatterns = buildDirectionalAttackDuelPatterns(rightFirstName, leftFirstName);
  var rightStopPatterns = buildDirectionalStopDuelPatterns(rightFirstName, leftFirstName);

  var ledger = {
    duelCount: duelEntries.length,
    leftMentionCount: leftMentionCount,
    rightMentionCount: rightMentionCount,
    left: createEmptyMatchupSide(),
    right: createEmptyMatchupSide(),
  };

  duelEntries.forEach(function(entry) {
    var leftOutcome = scoreDirectionalDuelEntry(entry, leftAttackPatterns, leftStopPatterns);
    var rightOutcome = scoreDirectionalDuelEntry(entry, rightAttackPatterns, rightStopPatterns);
    if (leftOutcome.score <= 0 && rightOutcome.score <= 0) return;

    var winner = null;
    var winningOutcome = null;
    if (leftOutcome.score > rightOutcome.score) {
      winner = "left";
      winningOutcome = leftOutcome;
    } else if (rightOutcome.score > leftOutcome.score) {
      winner = "right";
      winningOutcome = rightOutcome;
    } else {
      return;
    }

    var side = winner === "left" ? ledger.left : ledger.right;
    side.duelWinCount += 1;
    side.weightedWinScore += winningOutcome.score;
    if (winningOutcome.decisive) side.decisiveWinCount += 1;
    if (winningOutcome.attack && winningOutcome.signalsChance && !winningOutcome.signalsGoal) side.chanceWinCount += 1;
    if (winningOutcome.attack && winningOutcome.signalsGoal) side.goalWinCount += 1;
    if (winningOutcome.stop) {
      side.defensiveStops += 1;
      if (winningOutcome.signalsHighValueStop) side.highValueStopCount += 1;
    }
  });

  return ledger;
}

function buildNameMatchupProfile(entries, playerName, opponentName) {
  var safeEntries = Array.isArray(entries) ? entries : [];
  var myFirstName = String(playerName || "").trim().split(/\s+/)[0] || "";
  var opponentFirstName = String(opponentName || "").trim().split(/\s+/)[0] || "";
  var empty = {
    mentionCount: 0,
    duelCount: 0,
    duelWinCount: 0,
    duelLossCount: 0,
    duelBalance: 0,
    duelTier: null,
    decisiveWinCount: 0,
    decisiveLossCount: 0,
    chanceWinCount: 0,
    chanceLossCount: 0,
    goalWinCount: 0,
    goalLossCount: 0,
    defensiveStops: 0,
    highValueStopCount: 0,
    weightedWinScore: 0,
    weightedLossScore: 0,
    weightedBalance: 0,
  };
  if (!safeEntries.length || myFirstName.length < 3 || opponentFirstName.length < 3) return empty;

  var ledger = buildSharedNameMatchupLedger(safeEntries, myFirstName, opponentFirstName);
  var duelCount = ledger.duelCount || 0;
  var duelWinCount = ledger.left.duelWinCount || 0;
  var duelLossCount = ledger.right.duelWinCount || 0;
  var weightedWinScore = ledger.left.weightedWinScore || 0;
  var weightedLossScore = ledger.right.weightedWinScore || 0;
  var duelBalance = duelWinCount - duelLossCount;
  var weightedBalance = weightedWinScore - weightedLossScore;
  var duelTier = duelCount >= 3 ? "repeated" : duelCount >= 2 ? "active" : duelCount >= 1 ? "contested" : null;

  return {
    mentionCount: ledger.rightMentionCount || 0,
    duelCount,
    duelWinCount,
    duelLossCount,
    duelBalance,
    duelTier,
    decisiveWinCount: ledger.left.decisiveWinCount || 0,
    decisiveLossCount: ledger.right.decisiveWinCount || 0,
    chanceWinCount: ledger.left.chanceWinCount || 0,
    chanceLossCount: ledger.right.chanceWinCount || 0,
    goalWinCount: ledger.left.goalWinCount || 0,
    goalLossCount: ledger.right.goalWinCount || 0,
    defensiveStops: ledger.left.defensiveStops || 0,
    highValueStopCount: ledger.left.highValueStopCount || 0,
    weightedWinScore,
    weightedLossScore,
    weightedBalance,
  };
}

function buildPairCommentaryEntries(entries, leftPlayer, rightPlayer, options = {}) {
  const commentary = Array.isArray(entries) ? entries : [];
  const players = Array.isArray(options.players) ? options.players : [];
  const playerTeamMap = options.playerTeamMap || {};
  const leftId = leftPlayer?.id ?? leftPlayer?.playerId ?? null;
  const rightId = rightPlayer?.id ?? rightPlayer?.playerId ?? null;
  const leftName = leftPlayer?.name || leftPlayer?.playerName || "";
  const rightName = rightPlayer?.name || rightPlayer?.playerName || "";
  const leftFirst = String(leftName).trim().split(/\s+/)[0] || "";
  const rightFirst = String(rightName).trim().split(/\s+/)[0] || "";
  const leftNameRe = leftFirst.length >= 3 ? new RegExp(`\\b${escapeRegExp(leftFirst)}\\b`, "i") : null;
  const rightNameRe = rightFirst.length >= 3 ? new RegExp(`\\b${escapeRegExp(rightFirst)}\\b`, "i") : null;

  return commentary
    .filter((entry) => {
      const resolvedMentionIds = resolveEntryMentionedPlayerIds(entry, players, playerTeamMap);
      const allIds = [
        entry?.playerId,
        entry?.assistPlayerId,
        ...(entry?.mentionedPlayerIds || []),
        ...resolvedMentionIds,
      ]
        .filter((value) => value !== null && value !== undefined && value !== "")
        .map((value) => String(value));

      const hasLeftId = leftId !== null && leftId !== undefined && allIds.includes(String(leftId));
      const hasRightId = rightId !== null && rightId !== undefined && allIds.includes(String(rightId));
      if (hasLeftId && hasRightId) return true;

      const text = String(entry?.text || "");
      const hasLeftName = leftNameRe ? leftNameRe.test(text) : false;
      const hasRightName = rightNameRe ? rightNameRe.test(text) : false;
      return hasLeftName && hasRightName;
    })
    .map((entry) => ({
      text: entry?.text || "",
      type: entry?.type || null,
      playerId: entry?.playerId ?? null,
      assistPlayerId: entry?.assistPlayerId ?? null,
      mentionedPlayerIds: entry?.mentionedPlayerIds || [],
    }));
}

// Detects positive/negative combination play between two teammates.
// Works per commentary entry — each entry where both names appear counts as one interaction.
function buildTeammateInteractionProfile(entries, playerName, teammateName, playerId = null, teammateId = null) {
  entries = entries || [];
  playerName = playerName || "";
  teammateName = teammateName || "";
  var myFirstName = String(playerName).trim().split(/\s+/)[0] || "";
  var mateFirstName = String(teammateName).trim().split(/\s+/)[0] || "";
  var empty = {
    comboCount: 0,
    positiveCount: 0,
    negativeCount: 0,
    interactionBalance: 0,
    interactionTier: null,
    mentionCount: 0,
    directGoalLinks: 0,
    suppliedCount: 0,
    finishedCount: 0,
    chanceCreationLinks: 0,
    buildLinks: 0,
    brokenLinks: 0,
  };
  if (!entries.length || myFirstName.length < 3 || mateFirstName.length < 3) return empty;

  var me = escapeRegExp(myFirstName);
  var mate = escapeRegExp(mateFirstName);
  var meRe = new RegExp("\\b" + me + "\\b", "i");
  var mateReG = new RegExp("\\b" + mate + "\\b", "gi");
  var mateRe = new RegExp("\\b" + mate + "\\b", "i");

  var normalisedEntries = entries.map(function(e) {
    if (typeof e === "string") return { text: e, type: null, playerId: null, assistPlayerId: null };
    return {
      text: String(e && e.text || ""),
      type: e && e.type || null,
      playerId: e && e.playerId !== undefined ? e.playerId : null,
      assistPlayerId: e && e.assistPlayerId !== undefined ? e.assistPlayerId : null,
    };
  }).filter(function(entry) { return Boolean(entry.text); });
  var entryTexts = normalisedEntries.map(function(entry) { return entry.text; });

  var mentionCount = entryTexts.reduce(function(sum, t) {
    var m = t.match(mateReG);
    return sum + (m ? m.length : 0);
  }, 0);

  // Entries where both names appear = potential interaction
  var relevant = normalisedEntries.filter(function(entry) {
    var directPair = playerId !== null && teammateId !== null && (
      (String(entry.playerId) === String(playerId) && String(entry.assistPlayerId) === String(teammateId))
      || (String(entry.playerId) === String(teammateId) && String(entry.assistPlayerId) === String(playerId))
    );
    return directPair || (meRe.test(entry.text) && mateRe.test(entry.text));
  });

  var positivePatterns = [
    new RegExp("\\b" + me + " (?:set up|found|picked out|teed up|fed|spotted|released|assisted) " + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " (?:set up|found|picked out|teed up|fed|spotted|released|assisted) " + me + "\\b", "i"),
    new RegExp("\\b" + me + " play(?:ed|s)? (?:in|through|it) (?:to )?" + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " play(?:ed|s)? (?:in|through|it) (?:to )?" + me + "\\b", "i"),
    new RegExp("\\b" + me + " (?:slip(?:ped|s)|thread(?:ed|s)|cut) (?:it )?(?:through )?to " + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " (?:slip(?:ped|s)|thread(?:ed|s)|cut) (?:it )?(?:through )?to " + me + "\\b", "i"),
    new RegExp("\\b" + me + " (?:laid|lays?) (?:it )?off (?:to )?" + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " (?:laid|lays?) (?:it )?off (?:to )?" + me + "\\b", "i"),
    // pass TO name
    new RegExp("\\bpass(?:es|ed)? (?:it |the ball )?to " + mate + "\\b", "i"),
    new RegExp("\\bpass(?:es|ed)? (?:it |the ball )?to " + me + "\\b", "i"),
    // plays a ball to
    new RegExp("\\bplay(?:s|ed)? (?:a ball|the ball|it) to " + mate + "\\b", "i"),
    new RegExp("\\bplay(?:s|ed)? (?:a ball|the ball|it) to " + me + "\\b", "i"),
    // Combined
    new RegExp("\\b" + me + " (?:and|&) " + mate + " combined?\\b", "i"),
    new RegExp("\\b" + mate + " (?:and|&) " + me + " combined?\\b", "i"),
    new RegExp("\\bcombine?d? (?:well )?(?:between|with) " + me + " (?:and|&) " + mate + "\\b", "i"),
    new RegExp("\\bcombine?d? (?:well )?(?:between|with) " + mate + " (?:and|&) " + me + "\\b", "i"),
    new RegExp("\\b(?:link.?up|one.?two|1.2) (?:between )?" + me + " (?:and|&) " + mate + "\\b", "i"),
    new RegExp("\\b" + me + " (?:and|&) " + mate + " (?:linked up|built up|worked well|pull(?:ed|s) strings)\\b", "i"),
    new RegExp("\\bgood (?:link|combination|combo|partnership) (?:play )?(?:from|between) " + me + "\\b", "i"),
    new RegExp("\\bgood (?:link|combination|combo|partnership) (?:play )?(?:from|between) " + mate + "\\b", "i"),
    // Got on end of
    new RegExp("\\b" + me + " (?:got on|got) the end of " + mate + "'?s?\\b", "i"),
    new RegExp("\\b" + mate + " (?:got on|got) the end of " + me + "'?s?\\b", "i"),
    new RegExp("\\b" + me + " (?:finish(?:es|ed)|converted?) " + mate + "'?s? (?:pass|cross|assist|ball|through ball|cut.back)\\b", "i"),
    new RegExp("\\b" + mate + " (?:finish(?:es|ed)|converted?) " + me + "'?s? (?:pass|cross|assist|ball|through ball|cut.back)\\b", "i"),
    // Support / overlap
    new RegExp("\\b" + me + " support(?:s|ed)? " + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " support(?:s|ed)? " + me + "\\b", "i"),
    new RegExp("\\b" + me + " made (?:a )?(?:run|overlap|movement) for " + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " made (?:a )?(?:run|overlap|movement) for " + me + "\\b", "i"),
  ];

  var negativePatterns = [
    new RegExp("\\b" + me + " couldn'?t find " + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " couldn'?t find " + me + "\\b", "i"),
    new RegExp("\\b" + me + " (?:and|&) " + mate + " (?:were|was) (?:disconnected?|out of sync|not linking|poor together)\\b", "i"),
    new RegExp("\\b" + me + " ignored? " + mate + "'?s? (?:run|movement)\\b", "i"),
    new RegExp("\\b" + mate + " ignored? " + me + "'?s? (?:run|movement)\\b", "i"),
    new RegExp("\\b" + me + " let down " + mate + "\\b", "i"),
    new RegExp("\\b" + mate + " let down " + me + "\\b", "i"),
  ];

  var positiveCount = 0;
  var negativeCount = 0;
  var directGoalLinks = 0;
  var suppliedCount = 0;
  var finishedCount = 0;
  var chanceCreationLinks = 0;
  var buildLinks = 0;
  var brokenLinks = 0;
  relevant.forEach(function(entry) {
    var t = entry.text || "";
    var isPositive = positivePatterns.some(function(p) { return p.test(t); });
    var isNegative = negativePatterns.some(function(p) { return p.test(t); }) || /\b(didn'?t see the run|late and not accurate|late pass|over ?hit|ruined a good attacking chance|miscontrolled it|another potential counter attack wasted)\b/i.test(t);
    var directPair = playerId !== null && teammateId !== null && (
      (String(entry.playerId) === String(playerId) && String(entry.assistPlayerId) === String(teammateId))
      || (String(entry.playerId) === String(teammateId) && String(entry.assistPlayerId) === String(playerId))
    );
    if (isPositive || directPair) positiveCount += 1;
    if (isNegative) {
      negativeCount += 1;
      brokenLinks += 1;
    }
    if (entry.type === "goal" && directPair) {
      directGoalLinks += 1;
      if (String(entry.playerId) === String(teammateId) && String(entry.assistPlayerId) === String(playerId)) suppliedCount += 1;
      if (String(entry.playerId) === String(playerId) && String(entry.assistPlayerId) === String(teammateId)) finishedCount += 1;
    }
    if ((entry.type === "chance" || entry.type === "highlight") && (isPositive || directPair)) {
      if (/\b(pass(?:es|ed)?|play(?:s|ed)?|cross(?:es|ed)?|ball across|through ball|one two|lay(?:s|ed)? it off|slip(?:s|ped)|picked out|found)\b/i.test(t)) {
        chanceCreationLinks += 1;
      } else {
        buildLinks += 1;
      }
    }
  });
  // Any entry where both names appear (even without a specific pattern) counts as a mention
  var comboCount = relevant.length;
  var interactionBalance = positiveCount - negativeCount;
  var interactionTier = comboCount >= 3 ? "frequent"
    : comboCount >= 2 ? "notable"
    : comboCount >= 1 ? "mentioned"
    : null;

  return {
    comboCount,
    positiveCount,
    negativeCount,
    interactionBalance,
    interactionTier,
    mentionCount,
    directGoalLinks,
    suppliedCount,
    finishedCount,
    chanceCreationLinks,
    buildLinks,
    brokenLinks,
  };
}

function extractPlayerSignals(notes) {
  if (!notes) return {};
  const normalised = normaliseForPlayer(notes);
  const signals = {};
  PLAYER_KEYWORDS.forEach(kw => {
    if (kw.pattern.test(normalised)) signals[kw.signal] = true;
  });
  return signals;
}

function extractSignals(desc) {
  if (!desc) return {};
  const signals = {};
  MATCH_KEYWORDS.forEach(kw => {
    if (kw.pattern.test(desc)) signals[kw.signal] = true;
  });
  return signals;
}

function getGameText(week) {
  return [week?.matchDesc || "", getCommentaryText(week?.commentary)].filter(Boolean).join(" ").trim();
}

function isPositiveAssessment(assessment) {
  return assessment === "Good"
    || assessment === "Top Performance"
    || assessment === "Best on team"
    || assessment === "Player of game";
}

function isPoorAssessment(assessment) {
  return assessment === "Below Average";
}

function findPlayerName(allPlayers = [], playerId, fallback = "") {
  return allPlayers.find((entry) => entry.id === playerId)?.name || fallback;
}

function buildMatchContext({ week, entry, allPlayers = [], player = null }) {
  const weekPlayers = Array.isArray(week?.players) ? week.players : [];
  const playerId = entry?.playerId || player?.id;
  const myEntry = weekPlayers.find((weekEntry) => String(weekEntry.playerId) === String(playerId)) || entry;
  const myTeam = myEntry?.team || entry?.team || null;
  const teamEntries = weekPlayers.filter((weekEntry) => weekEntry?.team && weekEntry.team === myTeam && !weekEntry.appearanceOnly);
  const opponentEntries = weekPlayers.filter((weekEntry) => weekEntry?.team && myTeam && weekEntry.team !== myTeam);

  const ratedTeamEntries = teamEntries
    .map((teamEntry) => {
      const name = findPlayerName(allPlayers, teamEntry.playerId, teamEntry.playerName || "");
      const conceded = getGoalsConceded(teamEntry, weekPlayers);
      const rating = String(teamEntry.playerId) === String(playerId) && Number.isFinite(Number(entry?.rating))
        ? Number(entry.rating)
        : calcRating({
          ...teamEntry,
          matchDesc: week?.matchDesc || "",
          commentaryText: getPlayerCommentaryText(week?.commentary, { id: teamEntry.playerId, name }),
        }, conceded);
      return { entry: teamEntry, name, rating: Number(rating) };
    })
    .filter((item) => Number.isFinite(item.rating));

  const teamAverage = ratedTeamEntries.length
    ? ratedTeamEntries.reduce((sum, item) => sum + item.rating, 0) / ratedTeamEntries.length
    : null;
  const sortedTeam = [...ratedTeamEntries].sort((a, b) => b.rating - a.rating);
  const teamRank = sortedTeam.findIndex((item) => String(item.entry.playerId) === String(playerId)) + 1;
  const rating = Number.isFinite(Number(entry?.rating)) ? Number(entry.rating) : null;
  const teamGoals = Number.isFinite(Number(entry?.teamGoals)) ? Number(entry.teamGoals) : null;
  const conceded = Number.isFinite(Number(entry?.conceded)) ? Number(entry.conceded) : null;
  const margin = teamGoals !== null && conceded !== null ? teamGoals - conceded : null;

  return {
    playerId,
    myEntry,
    myTeam,
    teamEntries,
    opponentEntries,
    ratedTeamEntries,
    teamAverage,
    teamRank,
    teamSize: teamEntries.length,
    opponentSize: opponentEntries.length,
    shorthanded: teamEntries.length > 0 && opponentEntries.length > teamEntries.length,
    overload: opponentEntries.length > teamEntries.length ? opponentEntries.length - teamEntries.length : 0,
    rating,
    aboveTeamAverage: rating !== null && teamAverage !== null && rating >= teamAverage + 0.25,
    belowTeamAverage: rating !== null && teamAverage !== null && rating <= teamAverage - 0.4,
    teamGoals,
    conceded,
    margin,
    heavyConcession: conceded !== null && conceded >= 7,
    heavyLoss: margin !== null && margin <= -4,
    tightGame: margin !== null && Math.abs(margin) <= 2,
  };
}

function getDominantOpponentContext({ week, entry, allPlayers = [] }) {
  const weekPlayers = Array.isArray(week?.players) ? week.players : [];
  const myTeam = entry?.team || null;
  if (!myTeam || !weekPlayers.length) return null;

  const opponents = weekPlayers
    .filter((weekEntry) => weekEntry?.team && weekEntry.team !== myTeam && !weekEntry.appearanceOnly)
    .map((weekEntry) => {
      const name = findPlayerName(allPlayers, weekEntry.playerId, weekEntry.playerName || "");
      const conceded = getGoalsConceded(weekEntry, weekPlayers);
      const rating = Number.isFinite(Number(weekEntry?.rating))
        ? Number(weekEntry.rating)
        : calcRating({
          ...weekEntry,
          matchDesc: week?.matchDesc || "",
          commentaryText: getPlayerCommentaryText(week?.commentary, { id: weekEntry.playerId, name }),
        }, conceded);
      const goals = Number(weekEntry?.goals) || 0;
      const assists = Number(weekEntry?.assists) || 0;
      const gi = goals + assists;
      const assessment = weekEntry?.assessment || "";
      const influenceScore =
        (goals * 3)
        + (assists * 2)
        + (Number.isFinite(rating) ? Math.max(0, rating - 6) : 0)
        + (assessment === "Player of game" ? 3 : 0)
        + (assessment === "Best on team" ? 2 : 0)
        + (assessment === "Top Performance" ? 1.5 : 0)
        + (assessment === "Good" ? 0.5 : 0);

      return {
        entry: weekEntry,
        name,
        goals,
        assists,
        gi,
        rating: Number.isFinite(rating) ? rating : null,
        assessment,
        influenceScore,
      };
    })
    .filter((item) => item.name && (item.gi > 0 || item.rating !== null || item.assessment));

  if (!opponents.length) return null;

  const dominant = [...opponents].sort((a, b) => {
    if (b.influenceScore !== a.influenceScore) return b.influenceScore - a.influenceScore;
    if ((b.gi || 0) !== (a.gi || 0)) return (b.gi || 0) - (a.gi || 0);
    return (b.rating || 0) - (a.rating || 0);
  })[0];

  if (!dominant) return null;

  const clearlyDominant =
    dominant.goals >= 3
    || dominant.gi >= 3
    || (dominant.gi >= 2 && (dominant.rating || 0) >= 7)
    || (dominant.rating || 0) >= 8.2
    || dominant.assessment === "Player of game"
    || dominant.assessment === "Best on team";

  return clearlyDominant ? dominant : null;
}

const ATTACK_EVIDENCE_SIGNALS = [
  "goodCross",
  "throughBalls",
  "linkUp",
  "ranChannels",
  "gotBehind",
  "createdChances",
  "keyPasses",
  "setUpGoals",
  "gotOnBall",
  "gotInvolved",
  "ballProgression",
  "influenced",
  "goodTouch",
  "dribbling",
  "shotsOnTarget",
  "forcedKeeper",
  "greatFinish",
  "shouldScored",
  "hitPost",
  "dangerous",
  "goodRuns",
  "movementCreatedChances",
  "chanceHub",
];

const DEFENCE_EVIDENCE_SIGNALS = [
  "importantBlocks",
  "intercepted",
  "trackedBack",
  "positioning",
  "clearances",
  "madeSaves",
  "notBlame",
  "coveredWell",
  "readGame",
  "putInTackles",
  "wonHeaders",
  "wonBall",
];

const POSSESSION_PROBLEM_SIGNALS = [
  "gaveAwayChronic",
  "wastefulPossession",
  "longBall",
  "ballToNobody",
  "badChoices",
  "refusedPass",
  "poorPass",
  "sloppyPassing",
  "sloppy",
  "poorShoot",
  "poorFinish",
  "shotShy",
  "missedSitter",
  "clearChance",
  "oneOnOne",
  "openNet",
  "gameChangingChance",
  "lostMan",
  "caughtOut",
];

function countSignals(signals = {}, keys = []) {
  return keys.reduce((total, key) => total + (signals?.[key] ? 1 : 0), 0);
}


// Detect which PHRASE_CHAINS are active given a player's combined signal set.
// Returns an array of { chain, phrase } objects for each fired chain.
// `seed` is passed to pickStable for deterministic phrase selection.
function detectPhraseChains(signals = {}, seed = []) {
  if (!PHRASE_CHAINS || !PHRASE_CHAINS.length) return [];
  const fired = [];
  for (const chain of PHRASE_CHAINS) {
    const requiredMet = chain.required.length === 0 ||
      chain.required.every((sig) => signals[sig]);
    if (!requiredMet) continue;
    // If any[] is specified, at least one must be present
    const anyMet = chain.any.length === 0 ||
      chain.any.some((sig) => signals[sig]);
    if (!anyMet) continue;
    const phrase = pickStable(chain.reviewPhrases, chain.id, ...seed);
    fired.push({ chain, phrase });
  }
  return fired;
}

function buildEvidenceProfile({ commentarySignals = {}, noteSignals = {}, position, goals = 0, assists = 0, blocks = 0 }) {
  const commentaryAttack = countSignals(commentarySignals, ATTACK_EVIDENCE_SIGNALS);
  const commentaryDefence = countSignals(commentarySignals, DEFENCE_EVIDENCE_SIGNALS);
  const commentaryProblems = countSignals(commentarySignals, POSSESSION_PROBLEM_SIGNALS);
  const noteAttack = countSignals(noteSignals, ATTACK_EVIDENCE_SIGNALS);
  const noteDefence = countSignals(noteSignals, DEFENCE_EVIDENCE_SIGNALS);
  const noteProblems = countSignals(noteSignals, POSSESSION_PROBLEM_SIGNALS);
  const attackingScore = (commentaryAttack * 2) + noteAttack + (goals > 0 ? 1 : 0) + (assists > 0 ? 1 : 0);
  const defensiveScore = (commentaryDefence * 2) + noteDefence + (blocks > 0 ? 1 : 0);
  const problemScore = (commentaryProblems * 2) + noteProblems;
  let inferredRole = position || "unknown";

  if (attackingScore >= defensiveScore + 2) inferredRole = "advanced";
  else if (defensiveScore >= attackingScore + 2) inferredRole = "defensive";
  else if (attackingScore > 0 && defensiveScore > 0) inferredRole = "mixed";

  return {
    commentaryAttack,
    commentaryDefence,
    commentaryProblems,
    noteAttack,
    noteDefence,
    noteProblems,
    attackingScore,
    defensiveScore,
    problemScore,
    inferredRole,
    hasCommentaryEvidence: commentaryAttack + commentaryDefence + commentaryProblems > 0,
    hasNoteEvidence: noteAttack + noteDefence + noteProblems > 0,
  };
}

function pickReviewLine(options, key, ...seed) {
  return pickStable(options.filter(Boolean), key, ...seed);
}

function getPlayerNoteDetail(noteSignals = {}) {
  const positives = [];
  const negatives = [];

  if (noteSignals.ranChannels || noteSignals.goodRuns || noteSignals.gotBehind) positives.push("movement");
  if (noteSignals.dangerous || noteSignals.goodCross || noteSignals.createdChances || noteSignals.movementCreatedChances || noteSignals.chanceHub || noteSignals.throughBalls || noteSignals.keyPasses || noteSignals.soloRun) positives.push("chance creation");
  if (noteSignals.goodTouch || noteSignals.dribbling || noteSignals.gotOnBall || noteSignals.gotInvolved || noteSignals.ballProgression || noteSignals.linkUp || noteSignals.soloRun) positives.push("ball use");
  if (noteSignals.importantBlocks || noteSignals.intercepted || noteSignals.trackedBack || noteSignals.positioning || noteSignals.coveredWell) positives.push("defensive work");
  if (noteSignals.workedHard || noteSignals.constantHardWork || noteSignals.highEffort || noteSignals.nonstopRunning || noteSignals.pressedWell || noteSignals.madeOppositionWork || noteSignals.triedBest || noteSignals.decentShift) positives.push("effort");

  if (noteSignals.shouldScored || noteSignals.poorFinish || noteSignals.missedSitter || noteSignals.poorShoot || noteSignals.clearChance || noteSignals.oneOnOne || noteSignals.openNet) negatives.push("finishing");
  if (noteSignals.gaveAwayChronic || noteSignals.sloppyPassing || noteSignals.ballToNobody || noteSignals.badChoices || noteSignals.refusedPass || noteSignals.costChances || noteSignals.wastefulPossession) negatives.push("possession");
  if (noteSignals.lostMan || noteSignals.caughtOut || noteSignals.poorPosition || noteSignals.ranAt) negatives.push("defensive pressure");
  if (noteSignals.lowInvolvement || noteSignals.anonymous || noteSignals.noImpact) negatives.push("involvement");
  if (noteSignals.poorService || noteSignals.isolated || noteSignals.letDownByTeam || noteSignals.wastedByTeam || noteSignals.runNotFound) negatives.push("support");

  return {
    positives: [...new Set(positives)],
    negatives: [...new Set(negatives)],
  };
}

function buildEvidenceFirstLine({ profile, position, conceded, rating, goals = 0, assists = 0, matchContext, contextOutnumbered, seed = [] }) {
  if (!profile) return null;
  const ratingLabel = Number.isFinite(Number(rating)) ? Number(rating).toFixed(1) : null;
  const teamAvgLabel = matchContext?.teamAverage !== null && matchContext?.teamAverage !== undefined
    ? matchContext.teamAverage.toFixed(1)
    : null;
  const gi = (Number(goals) || 0) + (Number(assists) || 0);

  if (profile.hasCommentaryEvidence && profile.problemScore >= 2) {
    if (Number(rating) >= 7.5 || gi >= 3) {
      return pickStable([
        `The individual level was still strong, but the only caveat is their own final action in some attacks: a few loose touches or choices stopped an excellent display becoming even cleaner.`,
        `This was a high-impact performance with one rough edge. Their own ball use was not perfect in every attack, but the output and influence still carried the review.`,
        `The main story is the positive impact. The loose touches or rushed choices belong to this player's attacking moments, and they read as imperfections rather than the whole performance.`,
        `Their output gives the performance real weight, even if some of their own promising attacks broke down through the final pass, touch or decision.`,
        `The attacking influence was clear. The only reason for caution is that some of their own good positions ended before they became even bigger chances.`,
      ], "matchEvidenceProblemsHighOutput", ...seed, gi);
    }
    if (Number(rating) >= 6.5) {
      return pickStable([
        `This was still a solid individual performance. Their own loose touches or rushed choices only explain why it was not even higher, not why it was bad.`,
        `The good work came first: they got involved, helped the team, and gave the performance a strong base. The imperfect follow-up choices are the reason it stayed solid rather than outstanding.`,
        `There was enough useful work for this to read positively. A few of their own attacks broke down through the final touch or pass, but that is a ceiling on the rating rather than a collapse.`,
        `They were one of the useful parts of the win. The only caution is that some of their own promising moments needed a cleaner next action to push the rating higher.`,
        `This was a good, steady contribution with room for polish. Their decision-making in some attacks could have been cleaner, but the overall performance still helped the team.`,
      ], "matchEvidenceProblemsSolid", ...seed, gi);
    }
    return pickStable([
      `The biggest drag on their performance was how often their own promising moments broke down - too many choices or loose touches left the team chasing the next phase instead of controlling it.`,
      `There were useful bits of involvement, but their own game kept turning on small decisions in possession: rushed balls, missed options, or moments where the safer pass would have served the team better.`,
      `This reads as an individual performance where their quality on the ball mattered more than the raw scoreline. The rating is easier to understand through their wasted possessions and loose decisions.`,
      `Their ball use is the starting point. There were openings to build from, but too many of their attacks ended with the wrong pass, a loose touch, or a decision that handed momentum away.`,
      `The pattern sounds less like a lack of effort and more like a lack of precision from them. The promising moments were there, but the next action too often let the performance drift away.`,
      `Their first action often got them involved, but the follow-up choices did not always turn that involvement into control.`,
    ], "matchEvidenceProblems", ...seed);
  }
  if (Number(rating) < 5.5) return null;
  if (profile.hasCommentaryEvidence && position === "defender" && profile.inferredRole === "advanced") {
    return pickStable([
      `This was not a simple back-line shift. For a listed defender, a lot of the influence came higher up the pitch through forward runs, link-up, crosses or shooting positions.`,
      `Although marked down as a defender, the actual game sounded more adventurous: they were involved in advanced areas enough that the defensive label only tells part of the story.`,
      `The role looked stretched beyond normal defending. They were being asked, or choosing, to affect play further forward, so the performance has to be judged as more than just goals conceded.`,
      `The defender tag only tells half the story. They were joining attacks often enough that this was not purely a back-line display.`,
      `This sounds like a defender who kept stepping into the game rather than sitting behind it. That makes the concession total relevant, but not the whole explanation.`,
      `They kept appearing in forward moments, so this cannot be treated as a standard defensive shift. Their rating has to include the attacking risk and reward.`,
    ], "matchEvidenceAdvancedDefender", ...seed);
  }
  if (profile.hasCommentaryEvidence && position === "defender" && profile.inferredRole === "mixed") {
    return pickStable([
      `This was a mixed-role night: there was defensive work to do, but they also got drawn into forward phases, so the concession total cannot be the only lens.`,
      `Their game had two sides to it - covering and defending at one end, but also trying to help the team progress play at the other. That makes the final score a blunt measure on its own.`,
      `The performance sits somewhere between defender and extra outlet. They had defensive responsibility, but enough forward involvement to make the usual position judgement too narrow.`,
      `This was not cleanly one role or the other. They had to defend, but also became part of the route up the pitch, so both halves of the job matter.`,
      `The mixed role matters: some of the value came from helping attacks breathe, while some of the pressure still came back to the defensive shape.`,
      `It reads like a split-duty performance. There were defensive demands, but also enough forward use to make a simple goals-conceded verdict feel too blunt.`,
    ], "matchEvidenceMixedDefender", ...seed);
  }
  if (profile.hasCommentaryEvidence && position !== "defender" && profile.inferredRole === "defensive") {
    return pickStable([
      `The quieter value came from work without the ball: tracking runners, covering space and helping the side survive phases that do not show up in goals or assists.`,
      `For someone not listed as a defender, the defensive work still stood out. The performance was shaped by recovery runs, covering actions and the graft between the headline moments.`,
      `The attacking numbers do not tell the full story here. A lot of the useful work seemed to be in helping the team hold shape and deal with pressure.`,
      `The role was more responsible than the position label suggests. A lot of the useful work came in recovery, cover and making sure the team did not get opened up too easily.`,
      `This was more about balance than output. They were doing work behind the obvious attacking moments, and that kind of contribution can keep a rating respectable.`,
      `There was a defensive thread running through the performance: tracking, covering and helping the side absorb pressure rather than simply chasing goals or assists.`,
    ], "matchEvidenceDefensiveRole", ...seed);
  }
  if (profile.hasCommentaryEvidence && profile.attackingScore > profile.defensiveScore) {
    return pickStable([
      `Most of the positive involvement came in the attacking phases - getting into useful areas, connecting play, or trying to make something happen in the final third.`,
      `Their best moments seemed to come when the team moved forward. The value was in the passes, touches, shots or link-up that gave the side a route up the pitch.`,
      `This was more of an influence-on-the-ball performance than a pure position report: the useful work came when they were helping attacks take shape.`,
      `The attacking work comes first here. Runs, touches, deliveries or shots gave the performance its best shape, even before the result and rating are considered.`,
      `The clearest positive thread was how they helped the side advance. It was not just about end product, but about giving attacks somewhere to go.`,
      `When the team had momentum, they were part of it. The useful details were in the forward actions rather than in a simple positional read.`,
    ], "matchEvidenceAttack", ...seed);
  }
  if (profile.hasCommentaryEvidence && profile.defensiveScore > 0) {
    const pressureContext = conceded >= 7 || contextOutnumbered
      ? ` In a game where the team was under that much pressure, those smaller defensive actions carry more weight.`
      : "";
    return pickStable([
      `The useful work was not glamorous, but it mattered: blocks, tracking, positioning and covering actions helped explain why the performance held up at all.${pressureContext}`,
      `There was defensive value in the details - the covering runs, interventions and positioning that can be easy to lose when the result dominates the memory.${pressureContext}`,
      `The performance had a grafting edge to it. It was built more on helping the team absorb pressure than on producing headline attacking numbers.${pressureContext}`,
      `The smaller defensive actions mattered here: the blocks, reads and recovery work that stop a difficult game becoming even messier.${pressureContext}`,
      `This was not a highlights-only contribution. The useful parts were the interventions and covering work that helped the side survive spells of pressure.${pressureContext}`,
      `There was value in the resistance. Even if the match got away from the team, the defensive actions give the rating more nuance.${pressureContext}`,
    ], "matchEvidenceDefence", ...seed);
  }
  if (profile.hasNoteEvidence && profile.problemScore >= 1) {
    return pickStable([
      `The rating was shaped by the details: choices in possession, loose moments, or lapses that made otherwise decent work harder to fully trust.`,
      `This did not climb higher because the next action needed to be cleaner too often - not one disaster, more a collection of moments that broke the rhythm.`,
      `The performance seems to have been held back by execution rather than effort. Little mistakes chipped away at the overall level.`,
      `The rating feels specific rather than generic. It was the small breakdowns - rushed choices, loose passes or unfinished actions - that kept pulling the performance back down.`,
      `This was not simply poor or good in one block. Useful moments were undone by the next decision often enough to affect the rating.`,
      `The issue seems to be reliability between the good moments. There were signs of promise, but also enough loose details to explain the mark.`,
    ], "matchNoteProblems", ...seed);
  }
  if (profile.hasNoteEvidence && (profile.attackingScore > 0 || profile.defensiveScore > 0)) {
    return pickStable([
      `The performance has a clearer shape than the score alone suggests: there were specific actions to judge, not just a position, a result and a number at the end of it.`,
      `The final rating matters, but it makes more sense once the individual moments are included.`,
      `The context around the performance matters here. What they tried to do should be weighed before the scoreline takes over everything.`,
      `This should not be judged only from the scoreboard. The performance had a route through the game: what they attempted, where it worked, and where it did not.`,
      `There is enough player-specific detail here to avoid a generic verdict. The rating should be read through those moments first, then through the result.`,
      `The performance has texture beyond the scoreline because individual actions shaped the night as much as the final number.`,
    ], "matchNoteContext", ...seed);
  }
  if (position === "defender" && conceded >= 7 && ratingLabel && Number(rating) >= 5.5) {
    return pickStable([
      `For the state of the game, a ${ratingLabel}${teamAvgLabel ? ` against a team average of ${teamAvgLabel}` : ""} is not a collapse. Conceding ${conceded} matters, but the rating suggests there was still some decent work inside a messy team performance.`,
      `A defender cannot ignore ${conceded} conceded, but the ${ratingLabel}${teamAvgLabel ? ` next to a team average of ${teamAvgLabel}` : ""} keeps this away from a simple blame story.`,
      `The concession number is heavy, but the individual mark does not read like a total defensive failure. There was still something usable in the performance.`,
      `This sits in the awkward middle: too many goals conceded to praise cleanly, but enough in the rating to suggest the player did not simply fall apart.`,
    ], "matchDefenderHeavyConcessionRating", ...seed, ratingLabel, teamAvgLabel, conceded);
  }
  return null;
}

function buildPeerEvidenceLine({ nameRefs = [], mentionedBy = [], seed = [] }) {
  // ── Pick most relevant opponent and teammate ──
  // Include opponents with real duel data even if their own stats put them as "background"
  const opponent = nameRefs
    .filter((e) => e.isOpponent && (
      e.influenceTier !== "background" ||
      e.matchup?.duelTier === "repeated" ||
      e.matchup?.duelTier === "active" ||
      (e.matchup?.duelTier === "contested" && (e.matchup?.duelWinCount >= 1 || e.matchup?.duelLossCount >= 1))
    ))
    .sort((a, b) => {
      const aScore = (a.matchup?.duelCount || 0) * 3 + (a.influenceScore || 0);
      const bScore = (b.matchup?.duelCount || 0) * 3 + (b.influenceScore || 0);
      return bScore - aScore;
    })[0];

  // Include teammates with real interaction or goal/assist data
  const teammate = nameRefs
    .filter((e) => e.isTeammate && (
      e.influenceTier !== "background" ||
      e.goalAssistCount >= 1 ||
      e.interaction?.interactionTier === "frequent" ||
      e.interaction?.interactionTier === "notable" ||
      (e.interaction?.interactionTier === "mentioned" && e.interaction?.positiveCount >= 1)
    ))
    .sort((a, b) => {
      const aScore = (a.goalAssistCount || 0) * 4 + (a.interaction?.comboCount || 0) * 2 + (a.influenceScore || 0);
      const bScore = (b.goalAssistCount || 0) * 4 + (b.interaction?.comboCount || 0) * 2 + (b.influenceScore || 0);
      return bScore - aScore;
    })[0];

  const mention = mentionedBy[0];

  // ── TEAMMATE: direct goal/assist connection (2+ times) ──
  if (teammate?.goalAssistCount >= 2) {
    return pickStable([
      `Found ${teammate.name} well throughout — combining directly on the scoresheet more than once.`,
      `The link with ${teammate.name} showed up where it mattered: goal and assist connections between them across the game.`,
      `${teammate.name} and this player had a productive understanding — finding each other in dangerous moments more than once.`,
      `Their combination with ${teammate.name} was not just incidental — it showed up directly in the goals.`,
      `A real connection with ${teammate.name} that went beyond positioning — they found each other on the scoresheet multiple times.`,
      `The partnership with ${teammate.name} paid off more than once — a direct goal involvement thread between them.`,
      `Built something useful with ${teammate.name} that kept producing — the direct combination was there throughout.`,
    ], "matchPeerTeammateGoalAssistMultiple", ...seed, teammate.name, teammate.goalAssistCount);
  }

  // ── TEAMMATE: direct goal/assist connection (1 time) ──
  if (teammate?.goalAssistCount === 1) {
    return pickStable([
      `The connection with ${teammate.name} showed up directly — one clean goal involvement between them.`,
      `Found ${teammate.name} when it counted — a direct combination that made it onto the scoresheet.`,
      `One direct goal link with ${teammate.name} — not the full picture, but worth having in the review.`,
      `${teammate.name} and this player found each other at least once in a way that mattered.`,
    ], "matchPeerTeammateGoalAssistSingle", ...seed, teammate.name);
  }

  // ── REPEATED DUEL (3+ entry boxes) — won ──
  if (opponent?.matchup?.duelTier === "repeated" && opponent.matchup.duelBalance >= 1) {
    return pickStable([
      `Got the better of ${opponent.name} on multiple occasions — a consistent edge in that direct battle.`,
      `Seemed to target ${opponent.name} and made it count — winning those individual moments when they kept coming back.`,
      `${opponent.name} found them a difficult problem to deal with all night — the same battle kept returning and kept going the right way.`,
      `Made life difficult for ${opponent.name} on multiple occasions — the kind of sustained pressure that does not always show in the stats.`,
      `Got the better of ${opponent.name} more often than not when the duel came around — a significant thread in the performance.`,
      `A constant problem for ${opponent.name} throughout — not one moment but a pattern that ran through the game.`,
      `${opponent.name} couldn't find a clean answer — the same duel kept coming back and this player kept winning it.`,
      `Caused real problems for ${opponent.name} in their direct exchanges — each time the same contest returned, it tended to go the right way.`,
      `Dominated the individual matchup with ${opponent.name} over the course of the game — the repeated nature of that battle makes it more than a single highlight.`,
      `The duel with ${opponent.name} was a defining thread — and this player had the better of it on most occasions it came around.`,
    ], "matchPeerRepeatedDuelStrong", ...seed, opponent.name, opponent.matchup.duelCount, opponent.matchup.duelBalance);
  }

  // ── REPEATED DUEL — lost ──
  if (opponent?.matchup?.duelTier === "repeated" && opponent.matchup.duelBalance <= -1) {
    return pickStable([
      `${opponent.name} caused problems throughout — not in one moment but as a running theme that never quite got solved.`,
      `${opponent.name} seemed to target this player's area and found success more often than not — a difficult night in that matchup.`,
      `Made life difficult on multiple occasions — ${opponent.name} won those individual battles too often for it to be a coincidence.`,
      `${opponent.name} got the better of the duel every time it came back around — a repeated problem that shaped how the game felt.`,
      `Couldn't find a consistent answer to ${opponent.name} — the same battle kept returning and the balance kept tilting the wrong way.`,
      `${opponent.name} was a constant threat in this player's area — winning enough of those direct moments to make it a real running problem.`,
      `The direct battle with ${opponent.name} kept coming back and kept going wrong — that kind of repeated pressure is hard to absorb.`,
      `${opponent.name} made life difficult all night — not just once, but across a pattern of moments that added up.`,
      `The running duel with ${opponent.name} became one of the game's defining threads — and it did not go well.`,
      `${opponent.name} was always the problem in their direct exchanges — the same matchup kept producing the same uncomfortable result.`,
    ], "matchPeerRepeatedDuelTough", ...seed, opponent.name, opponent.matchup.duelCount, opponent.matchup.duelBalance);
  }

  // ── REPEATED DUEL — even ──
  if (opponent?.matchup?.duelTier === "repeated") {
    return pickStable([
      `${opponent.name} was a constant reference point in this game — both players had their moments in a running battle that never fully resolved.`,
      `The back-and-forth with ${opponent.name} was a thread throughout — honours roughly even but the contest was real and sustained.`,
      `A running battle with ${opponent.name} that kept resurfacing — neither player dominated, but the duel shaped the game around both of them.`,
      `${opponent.name} and this player kept meeting in the same areas of the pitch — an even contest, but a genuine one that ran through the whole game.`,
      `The direct exchanges with ${opponent.name} went neither way cleanly — but they kept coming back, which says something about how central the matchup was.`,
      `Neither player got the upper hand consistently in the battle with ${opponent.name} — but the contest was there, repeated, and real.`,
      `${opponent.name} was always there as the direct opponent in this game — the duel stayed level, which at least shows this player kept competing every time.`,
    ], "matchPeerRepeatedDuelEven", ...seed, opponent.name, opponent.matchup.duelCount);
  }

  // ── ACTIVE DUEL (2 entry boxes) — won ──
  if (opponent?.matchup?.duelTier === "active" && opponent.matchup.duelBalance >= 1) {
    return pickStable([
      `Got the better of ${opponent.name} when it mattered — a couple of well-won individual moments.`,
      `Made life difficult for ${opponent.name} in their direct exchanges — small sample but the result was clear.`,
      `${opponent.name} found this player a tough opponent in the moments they came together.`,
      `Two direct encounters with ${opponent.name} and this player came out on top in both — a clean individual edge.`,
      `Won the battle with ${opponent.name} more than once — not a pattern yet, but a consistent result in those moments.`,
      `Seemed to have the measure of ${opponent.name} in the direct moments — the advantage was there when it counted.`,
    ], "matchPeerActiveDuelWon", ...seed, opponent.name, opponent.matchup.duelCount);
  }

  // ── ACTIVE DUEL — lost ──
  if (opponent?.matchup?.duelTier === "active" && opponent.matchup.duelBalance <= -1) {
    return pickStable([
      `${opponent.name} made life difficult in the direct exchanges — a couple of moments that did not go well.`,
      `Found ${opponent.name} a tough opponent in their one-on-one moments — went against this player when they came.`,
      `${opponent.name} got the better of the individual battle more than once — a small but consistent edge in those matchups.`,
      `The direct exchanges with ${opponent.name} did not go well — not a disaster, but a real difficulty in those moments.`,
      `${opponent.name} was a problem to deal with — winning the individual battle on both occasions it came up.`,
      `Came off second best in the direct duels with ${opponent.name} — not a theme yet, but it showed up more than once.`,
    ], "matchPeerActiveDuelLost", ...seed, opponent.name, opponent.matchup.duelCount);
  }

  // ── ACTIVE DUEL — even ──
  if (opponent?.matchup?.duelTier === "active") {
    return pickStable([
      `Had a couple of direct moments with ${opponent.name} — the battle stayed level but the contest was real.`,
      `${opponent.name} came into this player's game more than once — neither got the clear edge, but the matchup gave the game some shape.`,
      `Two direct encounters with ${opponent.name}, honours shared — a genuine individual battle even in a small sample.`,
      `The individual exchanges with ${opponent.name} went neither way — but they happened, and they mattered in the moment.`,
    ], "matchPeerActiveDuel", ...seed, opponent.name, opponent.matchup.duelCount);
  }

  // ── CONTESTED DUEL (1 entry) — explicit win only ──
  if (opponent?.matchup?.duelTier === "contested" && opponent.matchup.duelWinCount >= 1) {
    return pickStable([
      `Got the better of ${opponent.name} in the one direct encounter — a clean individual moment.`,
      `Won the individual battle with ${opponent.name} when it came up — one exchange, the right result.`,
      `Made life difficult for ${opponent.name} in their one direct moment — a small but decisive detail.`,
      `The single direct encounter with ${opponent.name} went this player's way — worth noting even in one example.`,
    ], "matchPeerContestedDuelWon", ...seed, opponent.name);
  }

  // ── CONTESTED DUEL — explicit loss only ──
  if (opponent?.matchup?.duelTier === "contested" && opponent.matchup.duelLossCount >= 1) {
    return pickStable([
      `${opponent.name} made their mark in the one direct encounter — the single battle went the wrong way.`,
      `Lost the individual exchange with ${opponent.name} — one moment, but it was a decisive one.`,
      `The one direct encounter with ${opponent.name} did not go well — a small detail that still counts.`,
      `${opponent.name} got the better of this player in their only direct moment together.`,
    ], "matchPeerContestedDuelLost", ...seed, opponent.name);
  }

  // ── OPPONENT: dominant influence, no duel data ──
  if (opponent?.influenceTier === "dominant") {
    return pickStable([
      `${opponent.name} was a constant threat on the other side — the kind of opponent that makes the whole defensive task harder.`,
      `With ${opponent.name} carrying that much of the opposition's danger, this player's defensive and covering work carries extra context.`,
      `${opponent.name} caused problems all night — and this player was in the thick of managing that threat.`,
      `The presence of ${opponent.name} raised the difficulty level — operating against that kind of output puts extra pressure on every individual decision.`,
      `${opponent.name} was the main source of danger on the other side, which shapes the context around this player's night considerably.`,
      `${opponent.name} had one of those performances that made life difficult for everyone nearby — this player felt that pressure more than most.`,
    ], "matchPeerStrongOpponent", ...seed, opponent.name, opponent.gi);
  }

  if (opponent?.influenceTier === "strong") {
    return pickStable([
      `${opponent.name} gave this player something real to think about — not dominant, but a consistent enough presence to shape the game.`,
      `The matchup with ${opponent.name} was not neutral — they brought enough to make this player's night more demanding than the stats suggest.`,
      `${opponent.name} made parts of the game harder, which gives the quieter moments of this player's performance more credit than they might otherwise get.`,
      `There was enough from ${opponent.name} to change the conditions — this player had to manage a real threat rather than a passive one.`,
    ], "matchPeerOpponent", ...seed, opponent.name);
  }

  // ── TEAMMATE: frequent positive combo play ──
  if (teammate?.interaction?.interactionTier === "frequent" && teammate.interaction.interactionBalance >= 2) {
    return pickStable([
      `The link-up with ${teammate.name} was a real feature — it kept coming back as a productive thread across the game.`,
      `${teammate.name} and this player found each other repeatedly throughout — the combination was there and it kept producing.`,
      `A strong working relationship built with ${teammate.name} over the course of the game — the connection showed up multiple times.`,
      `This player and ${teammate.name} kept combining. Every time those two linked up, something happened — and it happened more than once.`,
      `The combination with ${teammate.name} was not a one-off — it was a running feature that gave the team a consistent outlet.`,
      `Kept finding ${teammate.name} in the right moments — that kind of repeated connection across a game is hard to coach and worth noting.`,
    ], "matchPeerTeammateFrequentPositive", ...seed, teammate.name, teammate.interaction.comboCount);
  }

  // ── TEAMMATE: notable positive combo play ──
  if (teammate?.interaction?.interactionTier === "notable" && teammate.interaction.interactionBalance >= 1) {
    return pickStable([
      `Linked up well with ${teammate.name} at a couple of important points — the combination showed up when it mattered.`,
      `The connection with ${teammate.name} was useful — two players finding each other in the right moments.`,
      `${teammate.name} and this player were on the same wavelength more than once — a small but real feature of the performance.`,
      `A couple of sharp combinations with ${teammate.name} that added something beyond what the raw numbers capture.`,
      `Found ${teammate.name} at the right moments — the link-up was there and it produced something real.`,
    ], "matchPeerTeammateNotablePositive", ...seed, teammate.name);
  }

  // ── TEAMMATE: mentioned (1 positive entry) ──
  if (teammate?.interaction?.interactionTier === "mentioned" && teammate.interaction.positiveCount >= 1) {
    return pickStable([
      `There was at least one sharp moment of combination play with ${teammate.name} — a small but real piece of the game.`,
      `Found ${teammate.name} once in a way that worked — the connection was there even if it only showed up once.`,
      `${teammate.name} and this player clicked at least once — one good combination moment still worth having on the record.`,
    ], "matchPeerTeammateMentionedPositive", ...seed, teammate.name);
  }

  // ── TEAMMATE: negative ──
  if (teammate?.interaction?.interactionBalance !== undefined && teammate.interaction.negativeCount >= 1 && teammate.interaction.interactionBalance < 0) {
    return pickStable([
      `The connection with ${teammate.name} wasn't quite there — a few moments where the link-up didn't come off.`,
      `${teammate.name} was in the right areas but the combination never clicked — a missed opportunity in the partnership.`,
      `The working relationship with ${teammate.name} had rough edges — the two weren't quite reading the same situations.`,
      `Found it hard to link up with ${teammate.name} when it mattered — the connection that should have been there wasn't.`,
      `The link with ${teammate.name} broke down at key moments — that kind of disconnection can blunt an attacking phase.`,
    ], "matchPeerTeammateNegative", ...seed, teammate.name);
  }

  // ── TEAMMATE: high influence, no explicit combo ──
  if (teammate?.influenceTier === "dominant" || teammate?.influenceTier === "strong") {
    return pickStable([
      `With ${teammate.name} having that kind of influence, this player's contribution is best read through how well they connected to it.`,
      `${teammate.name} created a platform around them — the question for this player is how much they used it.`,
      `A strong night from ${teammate.name} made the conditions better — this player's own involvement still drives the rating.`,
      `${teammate.name} was doing the heavy lifting nearby. Whether this player fed off that or stayed on the edge of it matters.`,
    ], "matchPeerTeammate", ...seed, teammate.name, teammate.gi);
  }

  // ── Cross-mention: teammate mentioned this player positively ──
  if (mention?.positive && mention.sameTeam) {
    const name = mention.mentioner?.name?.split(" ")[0] || "A teammate";
    return pickStable([
      `The contribution was felt by ${name} too — credit that goes beyond the basic numbers.`,
      `${name} noticing the work gives this player credit for things that do not always show up in the stats.`,
      `There was enough useful work for ${name} to feel it alongside them — that kind of peer recognition matters.`,
      `${name}'s mention here points to a contribution that lived inside the team shape rather than on the surface.`,
      `When a teammate registers what you put in, that is signal worth having. ${name} noticed.`,
    ], "matchPeerPositiveMention", ...seed, name);
  }

  // ── Cross-mention: opponent mentioned this player ──
  if (mention?.negative && !mention.sameTeam) {
    const name = mention.mentioner?.name?.split(" ")[0] || "An opponent";
    return pickStable([
      `${name} seemed to feel that battle — which makes this player's individual contest more relevant to the rating.`,
      `The matchup with ${name} had enough edge to register on the other side — a real contest, not a passive one.`,
      `${name} noticing the difficulty says something: the pressure this player applied was genuine enough to be felt.`,
      `If ${name} registered the challenge, the contest was real — opponents do not flag problems that weren't there.`,
    ], "matchPeerNegativeMention", ...seed, name);
  }

  return null;
}

function buildOpponentEvidenceLine(opponent, subjectName = "", seed = []) {
  if (!opponent?.matchup?.duelTier) return null;
  const duel = opponent.matchup;
  const subject = String(subjectName || "").trim().split(/\s+/)[0] || "This player";
  const subjectPossessive = subject.endsWith("s") ? `${subject}'` : `${subject}'s`;
  const duelCountLabel = `${duel.duelCount} direct ${duel.duelCount === 1 ? "moment" : "moments"}`;
  const weightedBalance = duel.weightedBalance || 0;
  const weightedMagnitude = Math.abs(weightedBalance);
  const totalDecisive = (duel.decisiveWinCount || 0) + (duel.decisiveLossCount || 0);
  const clearlyWon = weightedBalance >= 3 || (duel.goalWinCount || 0) > (duel.goalLossCount || 0);
  const clearlyLost = weightedBalance <= -3 || (duel.goalLossCount || 0) > (duel.goalWinCount || 0);

  if (duel.duelTier === "contested" && duel.decisiveWinCount <= 0 && duel.decisiveLossCount <= 0) return null;
  if (duel.duelTier === "active" && totalDecisive <= 0 && weightedMagnitude < 4) return null;

  if (clearlyWon) {
    if (duel.goalWinCount >= 1 || duel.decisiveWinCount >= 2) {
      return pickStable([
        `The clearest individual battle was with ${opponent.name}, and ${subject} won enough of it to shape the game. ${duelCountLabel}, with the key moments mostly going their way.`,
        `${opponent.name} kept getting dragged into the same duel, and ${subject} had the better of the important moments. It was not just frequent - it led somewhere.`,
        `A lot of this game ran through the matchup with ${opponent.name}. ${subject} came out on top often enough, especially when the duel turned into danger.`,
      ], "matchPeerOpponentDecisiveWon", ...seed, opponent.name, duel.duelCount, duel.decisiveWinCount, duel.goalWinCount);
    }
    if ((duel.highValueStopCount >= 1 || duel.defensiveStops >= 2) && weightedBalance >= 4 && (duel.goalLossCount || 0) === 0) {
      return pickStable([
        `${opponent.name} was a recurring problem to solve, and ${subject} came up with major defensive answers when it mattered. Those stops carried real value in the matchup.`,
        `The repeated battle with ${opponent.name} reflects well here because the defensive wins were not routine. ${subject} came up with some genuinely important interventions.`,
        `A lot of the direct work came against ${opponent.name}, and ${subject} handled enough of the dangerous moments to give the duel real defensive credit.`,
      ], "matchPeerOpponentStopsWon", ...seed, opponent.name, duel.duelCount, duel.defensiveStops, duel.highValueStopCount || 0);
    }
    return pickStable([
      `The game kept bringing them into direct clashes with ${opponent.name}, and ${subject} won more of those moments than they lost.`,
      `${opponent.name} was the main individual matchup and ${subject} generally got the better of it across ${duelCountLabel}.`,
      `A real running battle with ${opponent.name}, and ${subject} came out ahead often enough for it to matter to the review.`,
    ], "matchPeerOpponentGeneralWon", ...seed, opponent.name, duel.duelCount, weightedBalance);
  }

  if (clearlyLost) {
    if (duel.goalLossCount >= 1 || duel.decisiveLossCount >= 2) {
      return pickStable([
        `The game kept circling back to ${opponent.name}, and too many of the big moments in that duel went the wrong way. ${duelCountLabel}, with the damage coming in the decisive ones.`,
        `${opponent.name} was the main individual problem in the match. ${subject} did have some answers, but the bigger moments in that duel still tilted the wrong way.`,
        `The repeated battle with ${opponent.name} matters here because the costly moments in it tilted the wrong way. ${subject} had some responses, but not enough in the biggest exchanges.`,
      ], "matchPeerOpponentDecisiveLost", ...seed, opponent.name, duel.duelCount, duel.decisiveLossCount, duel.goalLossCount);
    }
    return pickStable([
      `${opponent.name} was the main individual matchup and generally had the better of it. The contest kept returning and kept being difficult to solve.`,
      `The repeated duel with ${opponent.name} matters here. ${subject} stayed involved, but lost enough of those direct moments for it to shape the review.`,
      `${opponent.name} kept coming back into ${subjectPossessive} game, and that battle was lost more often than won across ${duelCountLabel}.`,
    ], "matchPeerOpponentGeneralLost", ...seed, opponent.name, duel.duelCount, weightedBalance);
  }

  return pickStable([
    `${opponent.name} was the main individual battle in this game. They kept meeting in the same moments, and neither player fully shook the other.`,
    `A lot of this match ran through the repeated contest with ${opponent.name}. It stayed competitive enough that the duel itself matters.`,
    `The clearest head-to-head was with ${opponent.name}. Across ${duelCountLabel}, neither side fully took control of the matchup.`,
  ], "matchPeerOpponentEven", ...seed, opponent.name, duel.duelCount);
}

function buildTeammateEvidenceLine(teammate, subjectName = "", seed = []) {
  if (!teammate) return null;
  const interaction = teammate.interaction || {};
  const subject = String(subjectName || "").trim().split(/\s+/)[0] || "This player";
  const subjectPossessive = subject.endsWith("s") ? `${subject}'` : `${subject}'s`;
  const directGoalLinks = interaction.directGoalLinks || teammate.goalAssistCount || 0;
  const chanceLinks = interaction.chanceCreationLinks || 0;
  const buildLinks = interaction.buildLinks || 0;
  const brokenLinks = interaction.brokenLinks || 0;
  const suppliedCount = interaction.suppliedCount || 0;
  const finishedCount = interaction.finishedCount || 0;

  if (directGoalLinks >= 2) {
    if (suppliedCount > finishedCount) {
      return pickStable([
        `The strongest same-team link was with ${teammate.name}. ${subject} kept finding them in the right spots, and that connection showed up directly on ${directGoalLinks} goals.`,
        `${teammate.name} was the clearest outlet for ${subjectPossessive} good work. The supply line between them produced ${directGoalLinks} direct goal links.`,
        `Their best partnership was with ${teammate.name}, mostly as the supplier. That connection made it onto the scoresheet ${directGoalLinks} times.`,
      ], "matchPeerTeammateSupplier", ...seed, teammate.name, directGoalLinks, suppliedCount, finishedCount);
    }
    if (finishedCount > suppliedCount) {
      return pickStable([
        `${teammate.name} was the clearest creative link for ${subject}. They kept getting on the end of that work, and the pairing produced ${directGoalLinks} direct goal links.`,
        `${subject} benefited most from the link with ${teammate.name}, repeatedly finishing moves that started there. ${directGoalLinks} direct scoring connections tells the story.`,
        `The best attacking relationship was with ${teammate.name}, mostly as the finisher on the end of that combination. It paid off ${directGoalLinks} times.`,
      ], "matchPeerTeammateFinisher", ...seed, teammate.name, directGoalLinks, suppliedCount, finishedCount);
    }
    return pickStable([
      `The clearest same-team connection was with ${teammate.name}. They kept finding each other, and it turned into ${directGoalLinks} direct goal links.`,
      `${teammate.name} was ${subjectPossessive} best attacking partner on the day. The relationship kept paying off, with ${directGoalLinks} direct goal connections between them.`,
      `A real partnership with ${teammate.name}: they traded useful moments and combined directly on ${directGoalLinks} goals.`,
    ], "matchPeerTeammateDirectGoals", ...seed, teammate.name, directGoalLinks);
  }

  if (chanceLinks + buildLinks >= 3 && interaction.interactionBalance >= 1) {
    return pickStable([
      `${teammate.name} was the teammate they linked with most naturally. The combination kept showing up in the build-up and around the better openings.`,
      `The best same-team understanding looked to be with ${teammate.name}. It did not always end on the scoresheet, but it kept producing useful moments.`,
      `${teammate.name} was the most consistent partner in the attacking phases. The link-up kept reappearing whenever the move had shape to it.`,
    ], "matchPeerTeammateBuild", ...seed, teammate.name, chanceLinks, buildLinks);
  }

  if (brokenLinks >= 2 && interaction.interactionBalance < 0) {
    return pickStable([
      `The link with ${teammate.name} never quite settled. Good positions or good runs were there, but the connection kept breaking at the next action.`,
      `${teammate.name} was involved often enough to matter, but the relationship was ragged rather than sharp. Too many promising moments died between them.`,
      `There should have been more from the combination with ${teammate.name}. The spaces were there, but the final pass or reading of the moment kept breaking down.`,
    ], "matchPeerTeammateBroken", ...seed, teammate.name, brokenLinks);
  }

  if (interaction.interactionTier === "frequent" || interaction.interactionTier === "notable") {
    return pickStable([
      `${teammate.name} was the teammate they kept finding most often.`,
      `A lot of their better link-up play came with ${teammate.name}.`,
      `They worked with ${teammate.name} more than anyone else in the team shape.`,
    ], "matchPeerTeammateGeneral", ...seed, teammate.name, interaction.comboCount || 0);
  }

  return null;
}

function buildMentionEvidenceLine(mention, subjectName = "", seed = []) {
  const subject = String(subjectName || "").trim().split(/\s+/)[0] || "This player";
  if (mention?.positive && mention.sameTeam) {
    const name = mention.mentioner?.name?.split(" ")[0] || "A teammate";
    return pickStable([
      `The contribution was felt by ${name} too - credit that goes beyond the basic numbers.`,
      `${name} noticing the work gives ${subject} credit for things that do not always show up in the stats.`,
      `There was enough useful work for ${name} to feel it alongside them - that kind of peer recognition matters.`,
    ], "matchPeerPositiveMentionLite", ...seed, name);
  }
  if (mention?.negative && !mention.sameTeam) {
    const name = mention.mentioner?.name?.split(" ")[0] || "An opponent";
    return pickStable([
      `${name} was feeling that contest too, which gives the individual battle a bit more weight in the reading of this game.`,
      `The matchup with ${name} clearly had enough edge to register on the other side as well.`,
      `${name} noticed the pressure in that exchange, which tells you the contest itself was real.`,
    ], "matchPeerNegativeMentionLite", ...seed, name);
  }
  return null;
}

function buildPeerEvidenceLines({ nameRefs = [], mentionedBy = [], seed = [], subjectName = "" }) {
  const lines = [];
  const opponent = nameRefs
    .filter((entry) => entry.isOpponent && (
      entry.matchup?.duelTier === "repeated"
      || entry.matchup?.duelTier === "active"
      || (entry.matchup?.duelTier === "contested" && ((entry.matchup?.decisiveWinCount || 0) > 0 || (entry.matchup?.decisiveLossCount || 0) > 0))
    ))
    .sort((a, b) => {
      const aScore = (a.matchup?.duelCount || 0) * 5
        + (a.matchup?.weightedWinScore || 0)
        + (a.matchup?.weightedLossScore || 0)
        + (a.influenceScore || 0);
      const bScore = (b.matchup?.duelCount || 0) * 5
        + (b.matchup?.weightedWinScore || 0)
        + (b.matchup?.weightedLossScore || 0)
        + (b.influenceScore || 0);
      return bScore - aScore;
    })[0];

  const positiveTeammate = nameRefs
    .filter((entry) => entry.isTeammate && (
      (entry.interaction?.directGoalLinks || 0) > 0
      || (entry.goalAssistCount || 0) > 0
      || (entry.interaction?.interactionBalance || 0) > 0
      || entry.interaction?.interactionTier === "frequent"
      || entry.interaction?.interactionTier === "notable"
    ))
    .sort((a, b) => {
      const aScore = ((a.interaction?.directGoalLinks || a.goalAssistCount || 0) * 6) + ((a.interaction?.chanceCreationLinks || 0) * 3) + ((a.interaction?.buildLinks || 0) * 2) + ((a.interaction?.interactionBalance || 0) * 2);
      const bScore = ((b.interaction?.directGoalLinks || b.goalAssistCount || 0) * 6) + ((b.interaction?.chanceCreationLinks || 0) * 3) + ((b.interaction?.buildLinks || 0) * 2) + ((b.interaction?.interactionBalance || 0) * 2);
      return bScore - aScore;
    })[0];

  const negativeTeammate = nameRefs
    .filter((entry) => entry.isTeammate && (entry.interaction?.brokenLinks || 0) >= 2 && (entry.interaction?.interactionBalance || 0) < 0)
    .sort((a, b) => {
      const aScore = ((a.interaction?.brokenLinks || 0) * 4) + (a.interaction?.negativeCount || 0);
      const bScore = ((b.interaction?.brokenLinks || 0) * 4) + (b.interaction?.negativeCount || 0);
      return bScore - aScore;
    })[0];

  const teammate = positiveTeammate || negativeTeammate || null;

  const opponentLine = buildOpponentEvidenceLine(opponent, subjectName, [...seed, opponent?.name || ""]);
  if (opponentLine) lines.push(opponentLine);

  const teammateLine = buildTeammateEvidenceLine(teammate, subjectName, [...seed, teammate?.name || ""]);
  if (teammateLine) lines.push(teammateLine);

  if (lines.length === 0) {
    const mentionLine = buildMentionEvidenceLine(mentionedBy[0], subjectName, seed);
    if (mentionLine) lines.push(mentionLine);
  }

  return lines;
}

function buildPlayerNoteEvidenceLine({
  noteDetail = { positives: [], negatives: [] },
  rating,
  goals = 0,
  assists = 0,
  position,
  matchContext = null,
  seed = [],
}) {
  const positives = noteDetail?.positives || [];
  const negatives = noteDetail?.negatives || [];
  const numericRating = Number.isFinite(Number(rating)) ? Number(rating) : null;
  const goalInvolvements = (Number(goals) || 0) + (Number(assists) || 0);

  if (!positives.length && !negatives.length) return null;

  if (negatives.includes("finishing") && numericRating !== null && numericRating < 6.8 && goalInvolvements <= 1) {
    return pickStable([
      `The openings were there, but the finishing side of the game kept this from turning into a stronger review.`,
      `They got into decent areas often enough, but the final touch in front of goal never fully matched the movement.`,
      `There was threat in the game, but the finishing detail let the overall impact down a touch.`,
      `The route into danger was there. The difference is that too few of those moments ended with the finish they needed.`,
    ], "matchPlayerNoteFinishing", ...seed, numericRating, goalInvolvements);
  }

  if (negatives.includes("possession") && numericRating !== null && numericRating < 6.5) {
    return pickStable([
      `Too much of the drag came from loose possession - rushed passes, unclear decisions, or attacks that broke down on the ball.`,
      `The involvement was real, but the next action often went wrong, and that ball-use issue weighs on the review.`,
      `This reads as a game where the ball did not stick cleanly enough. The loose choices with it matter to the rating.`,
      `They stayed involved, but too many possessions ended on the wrong note, which stopped the performance feeling cleaner.`,
    ], "matchPlayerNotePossession", ...seed, numericRating);
  }

  if (positives.includes("defensive work") && (position === "defender" || matchContext?.shorthanded)) {
    return pickStable([
      `The notes point to useful defensive work - blocks, recoveries, and moments that helped the side get through pressure.`,
      `A lot of the value here came in the dirty work - getting back, covering ground, and helping the team survive difficult phases.`,
      `There was enough defensive graft in the game to stop this becoming a one-note review. The hard work showed up.`,
      `The less glamorous side of the game deserves credit here. They kept finding ways to help the team defensively.`,
    ], "matchPlayerNoteDefence", ...seed, position, matchContext?.shorthanded ? 1 : 0);
  }

  if (positives.includes("chance creation") || positives.includes("movement")) {
    return pickStable([
      `The positive side of the performance was how often they helped moves take shape - through runs, movement, or the pass before the chance.`,
      `There was enough in the movement and attacking involvement to give the performance a useful attacking base.`,
      `A lot of the value came from helping the team get into better areas, even when they were not always the final name on the play.`,
      `The attacking involvement was a real positive - useful movement, helpful runs, and actions that pushed the team forward.`,
    ], "matchPlayerNoteAttack", ...seed, goalInvolvements);
  }

  if (positives.includes("effort")) {
    return pickStable([
      `The work rate was one of the clearest positives - plenty of graft and repeat effort throughout the game.`,
      `Even where the quality varied, the effort did not. They kept putting themselves into the match.`,
      `The hard-running side of the game came through clearly, and that matters to the overall reading of the performance.`,
      `This was not passive. The effort stayed there and gave the performance a solid base.`,
    ], "matchPlayerNoteEffort", ...seed);
  }

  return null;
}

function getPlayerStats(playerId, weeks = [], allPlayers = []) {
  const player = (allPlayers || []).find((entry) => String(entry?.id) === String(playerId)) || null;
  const sortedWeeks = [...(weeks || [])].sort((a, b) => new Date(a?.date || 0) - new Date(b?.date || 0));

  let games = 0;
  let goals = 0;
  let assists = 0;
  let wins = 0;
  let flairs = 0;
  let matchWins = 0;
  let errors = 0;
  let blocks = 0;
  let bestSingleGame = 0;
  let contribSum = 0;
  let contribCount = 0;

  const positionCounts = { attacker: 0, playmaker: 0, defender: 0 };
  const togetherCounts = {};
  const againstCounts = {};
  const weekHistory = [];
  const seasonHistory = [];
  const presenceStats = {
    onPitch: { gf: 0, ga: 0, gd: 0 },
    offPitch: { gf: 0, ga: 0, gd: 0 },
    timelineMatches: 0,
    splitMatches: 0,
    unresolvedGoalsFor: 0,
    unresolvedGoalsAgainst: 0,
  };

  sortedWeeks.forEach((week) => {
    const weekPlayers = Array.isArray(week?.players) ? week.players : [];
    const weekPlayer = weekPlayers.find((entry) => String(entry?.playerId) === String(playerId));
    if (!weekPlayer) return;

    if (week.isSeason) {
      const gamesInEntry = Number(weekPlayer?.gamesInEntry) || 1;
      const hasGoals = weekPlayer?.goals !== null && weekPlayer?.goals !== undefined;
      const hasAssists = weekPlayer?.assists !== null && weekPlayer?.assists !== undefined;
      const seasonGoals = hasGoals ? Number(weekPlayer.goals) || 0 : 0;
      const seasonAssists = hasAssists ? Number(weekPlayer.assists) || 0 : 0;
      const gpg = gamesInEntry > 0 ? seasonGoals / gamesInEntry : 0;
      const apg = gamesInEntry > 0 ? seasonAssists / gamesInEntry : 0;

      games += gamesInEntry;
      if (hasGoals) goals += seasonGoals;
      if (hasAssists) assists += seasonAssists;

      const seasonPosition = weekPlayer?.position || player?.defaultPosition || "attacker";
      positionCounts[seasonPosition] = (positionCounts[seasonPosition] || 0) + gamesInEntry;
      seasonHistory.push({
        label: week.seasonLabel || week.date,
        games: gamesInEntry,
        goals: hasGoals ? seasonGoals : null,
        assists: hasAssists ? seasonAssists : null,
        gpg: hasGoals ? Math.round(gpg * 100) / 100 : null,
        apg: hasAssists ? Math.round(apg * 100) / 100 : null,
        rating: hasGoals ? calcSeasonRating(gpg, apg) : null,
        isSeason: true,
        untracked: !hasGoals && !hasAssists,
      });
      return;
    }

    games += 1;
    const position = weekPlayer?.position || player?.defaultPosition || "attacker";
    positionCounts[position] = (positionCounts[position] || 0) + 1;

    const timeline = getPlayerTimelineContext(week, playerId, weekPlayer);
    if (timeline.tracked) presenceStats.timelineMatches += 1;
    if (timeline.hasSubstitutions) presenceStats.splitMatches += 1;
    presenceStats.onPitch.gf += timeline.onPitchGoalsFor;
    presenceStats.onPitch.ga += timeline.onPitchGoalsAgainst;
    presenceStats.offPitch.gf += timeline.offPitchGoalsFor;
    presenceStats.offPitch.ga += timeline.offPitchGoalsAgainst;
    presenceStats.unresolvedGoalsFor += timeline.unresolvedGoalsFor;
    presenceStats.unresolvedGoalsAgainst += timeline.unresolvedGoalsAgainst;

    if (weekPlayer.appearanceOnly) {
      const teamGoals = weekPlayer.team === "red" ? (week.redScore || 0) : (week.blueScore || 0);
      const conceded = weekPlayer.team === "red" ? (week.blueScore ?? null) : (week.redScore ?? null);
      const teamResult = week.redScore != null && week.blueScore != null
        ? teamGoals > conceded ? "Win" : teamGoals < conceded ? "Loss" : "Draw"
        : null;
      weekHistory.push({
        date: week.date,
        goals: 0,
        assists: 0,
        teamGoals,
        conceded: conceded ?? null,
        rating: calcAppearanceRating({
          team: weekPlayer.team,
          assessment: weekPlayer.assessment,
          notes: weekPlayer.notes || "",
          matchDesc: week.matchDesc || "",
          commentary: week.commentary || [],
          teamResult,
          teamGoals,
          conceded,
          position,
        }),
        assessment: weekPlayer.assessment || null,
        teamResult,
        notes: weekPlayer.notes || "",
        team: weekPlayer.team,
        position,
        contrib: { pct: null },
        defBoost: { boost: 0, label: "" },
        hasTeamCtx: Boolean(teamGoals || conceded),
        appearanceOnly: true,
        matchDesc: week.matchDesc || "",
        commentary: week.commentary || [],
        teamSide: weekPlayer.teamSide || null,
        presenceContext: timeline,
      });
    } else {
      const weekGoals = Number(weekPlayer.goals) || 0;
      const weekAssists = Number(weekPlayer.assists) || 0;
      const conceded = getGoalsConceded(weekPlayer, weekPlayers);
      const rating = calcRating({
        ...weekPlayer,
        matchDesc: week.matchDesc || "",
        commentaryText: getPlayerCommentaryText(week.commentary, {
          id: weekPlayer.playerId,
          name: player?.name || weekPlayer.playerName || "",
        }),
      }, conceded);
      const contrib = getContrib(weekPlayer.goals, weekPlayer.assists, weekPlayer.teamGoals);

      goals += weekGoals;
      assists += weekAssists;
      if (weekGoals > bestSingleGame) bestSingleGame = weekGoals;
      if (weekPlayer.teamResult === "Win") wins += 1;
      flairs += Number(weekPlayer.flairMoment) || 0;
      matchWins += Number(weekPlayer.matchWinGoal) || 0;
      errors += Number(weekPlayer.errLeadToGoal) || 0;
      blocks += Number(weekPlayer.defBlock) || 0;
      if (contrib.pct !== null) {
        contribSum += contrib.pct;
        contribCount += 1;
      }

      weekHistory.push({
        date: week.date,
        goals: weekGoals,
        assists: weekAssists,
        teamGoals: Number(weekPlayer.teamGoals) || 0,
        conceded,
        rating,
        assessment: weekPlayer.assessment,
        teamResult: weekPlayer.teamResult,
        notes: weekPlayer.notes,
        team: weekPlayer.team,
        position,
        contrib,
        defBoost: defBoost(conceded),
        hasTeamCtx: Number(weekPlayer.teamGoals) > 0 || conceded !== null,
        appearanceOnly: false,
        errLeadToGoal: Number(weekPlayer.errLeadToGoal) || 0,
        defBlock: Number(weekPlayer.defBlock) || 0,
        matchWinGoal: Number(weekPlayer.matchWinGoal) || 0,
        flairMoment: Number(weekPlayer.flairMoment) || 0,
        ownGoals: (weekPlayer.errorDetails || []).filter((detail) => detail === "og").length,
        penaltiesGiven: (weekPlayer.errorDetails || []).filter((detail) => detail === "pen").length,
        errorDetails: weekPlayer.errorDetails || [],
        badFouls: weekPlayer.badFouls || [],
        goalTags: weekPlayer.goalTags || [],
        flairTags: weekPlayer.flairTags || [],
        goalDetails: weekPlayer.goalDetails || [],
        assistDetails: weekPlayer.assistDetails || [],
        flairDetails: weekPlayer.flairDetails || [],
        matchDesc: week.matchDesc || "",
        commentary: week.commentary || [],
        teamSide: weekPlayer.teamSide || null,
        playerNotes: weekPlayer.notes || "",
        presenceContext: timeline,
      });
    }

    weekPlayers.forEach((otherEntry) => {
      if (String(otherEntry?.playerId) === String(playerId) || !otherEntry?.team || !weekPlayer?.team) return;
      if (otherEntry.team === weekPlayer.team) togetherCounts[otherEntry.playerId] = (togetherCounts[otherEntry.playerId] || 0) + 1;
      else againstCounts[otherEntry.playerId] = (againstCounts[otherEntry.playerId] || 0) + 1;
    });
  });

  const avgContrib = contribCount ? Math.round(contribSum / contribCount) : null;
  const weekRatings = weekHistory.filter((entry) => entry.rating !== null);
  const weekRatingSum = weekRatings.reduce((sum, entry) => sum + entry.rating, 0);
  const weekRatingCount = weekRatings.length;
  const weeklyAverage = weekRatingCount ? weekRatingSum / weekRatingCount : null;
  const seasonWeightedSum = seasonHistory.reduce((sum, entry) => entry.rating !== null ? sum + entry.rating * entry.games * SEASON_WEIGHT : sum, 0);
  const seasonWeightedGames = seasonHistory.reduce((sum, entry) => entry.rating !== null ? sum + entry.games * SEASON_WEIGHT : sum, 0);
  const appearanceOnlyRatings = weekHistory.filter((entry) => entry.appearanceOnly && entry.rating !== null);
  const appearanceAverage = appearanceOnlyRatings.length
    ? appearanceOnlyRatings.reduce((sum, entry) => sum + entry.rating, 0) / appearanceOnlyRatings.length
    : null;
  const observedCount = weekRatingCount + seasonHistory.filter((entry) => entry.rating !== null).reduce((sum, entry) => sum + entry.games, 0);
  const totalSlots = observedCount + appearanceOnlyRatings.length + weekHistory.filter((entry) => entry.appearanceOnly && entry.rating === null).length;
  const coverageRatio = totalSlots > 0 ? observedCount / totalSlots : 0;
  const seasonAverage = seasonHistory.filter((entry) => entry.rating !== null).length
    ? seasonHistory.filter((entry) => entry.rating !== null).reduce((sum, entry) => sum + entry.rating * entry.games, 0)
      / seasonHistory.filter((entry) => entry.rating !== null).reduce((sum, entry) => sum + entry.games, 0)
    : null;

  let avgRating;
  if (coverageRatio >= 0.5) {
    if (weeklyAverage !== null && seasonAverage !== null) {
      avgRating = seasonWeightedGames === 0
        ? Math.round(weeklyAverage * 10) / 10
        : Math.round(((weekRatingSum + seasonWeightedSum) / (weekRatingCount + seasonWeightedGames)) * 10) / 10;
    } else if (weeklyAverage !== null) avgRating = Math.round(weeklyAverage * 10) / 10;
    else if (seasonAverage !== null) avgRating = Math.round(seasonAverage * 10) / 10;
    else avgRating = null;
  } else if (coverageRatio > 0 && coverageRatio < 0.5) {
    const trackedAverage = weeklyAverage !== null ? weeklyAverage : seasonAverage;
    if (trackedAverage !== null && appearanceAverage !== null) {
      const trackedWeight = 0.2 + (coverageRatio / 0.5) * 0.6;
      avgRating = Math.round((trackedAverage * trackedWeight + appearanceAverage * (1 - trackedWeight)) * 10) / 10;
    } else if (trackedAverage !== null) avgRating = Math.round(trackedAverage * 10) / 10;
    else avgRating = appearanceAverage !== null ? Math.round(appearanceAverage * 10) / 10 : null;
  } else {
    avgRating = appearanceAverage !== null ? Math.round(appearanceAverage * 10) / 10 : null;
  }

  presenceStats.onPitch.gd = presenceStats.onPitch.gf - presenceStats.onPitch.ga;
  presenceStats.offPitch.gd = presenceStats.offPitch.gf - presenceStats.offPitch.ga;
  presenceStats.absent = buildAbsenceContext(weeks, playerId, player);

  const spanInfo = calcSpanYears(weeks, playerId, player?.joinedYear);
  const firstTrackedGame = sortedWeeks
    .filter((week) => !week?.isSeason && week?.date && week?.players?.some((entry) => String(entry?.playerId) === String(playerId)))
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0]?.date || null;
  const playedDates = sortedWeeks
    .filter((week) => Array.isArray(week?.players) && week.players.some((entry) => String(entry?.playerId) === String(playerId)))
    .map((week) => week.isSeason
      ? new Date(`${parseInt(week.seasonLabel, 10) || new Date().getFullYear()}-12-31`)
      : (week.date ? new Date(week.date) : null))
    .filter(Boolean);
  const lastPlayedDate = playedDates.length ? new Date(Math.max(...playedDates)) : null;
  const latestDate = sortedWeeks.filter((week) => !week?.isSeason && week?.date).map((week) => new Date(week.date));
  const latestTrackedDate = latestDate.length ? new Date(Math.max(...latestDate)) : null;
  let monthsInactive = 0;
  if (lastPlayedDate && latestTrackedDate && latestTrackedDate > lastPlayedDate) {
    monthsInactive = (latestTrackedDate - lastPlayedDate) / (1000 * 60 * 60 * 24 * 30.44);
  }
  const inactivity = inactivityTag(monthsInactive);
  const age = player?.dob ? calcAge(player.dob) : null;
  const defaultPosition = player?.defaultPosition || "attacker";
  const playstyleBase = calcPlaystyleEnriched({
    games,
    goals,
    assists,
    avgContrib,
    avgRating,
    weeklyGames: weekHistory.length,
    defaultPosition,
    attributes: player?.attributes || [],
    errorsPerGame: games ? errors / games : 0,
    matchWins,
    flairs,
    blocks,
    spanYears: spanInfo.tracked,
  }, positionCounts);
  const playstyleWithAge = applyAgeTierToPlaystyle(playstyleBase, age);
  const noteText = weekHistory.filter((entry) => entry.notes).map((entry) => entry.notes).join(" ");
  const physiqueMatchLine = getPhysiqueMatchLine({
    height: player?.height,
    build: player?.build,
    ageAtGame: age,
    pos: defaultPosition,
    attributeRatings: player?.attributeRatings,
    notes: noteText,
    gameIndex: weekHistory.length,
    goals,
    assists,
  });
  const playstyle = physiqueMatchLine
    ? { ...playstyleWithAge, desc: `${playstyleWithAge.desc} ${physiqueMatchLine}`.trim() }
    : playstyleWithAge;

  const togetherList = Object.entries(togetherCounts)
    .map(([otherId, count]) => ({ player: allPlayers.find((entry) => String(entry?.id) === String(otherId)), count }))
    .filter((entry) => entry.player)
    .sort((a, b) => b.count - a.count);
  const againstList = Object.entries(againstCounts)
    .map(([otherId, count]) => ({ player: allPlayers.find((entry) => String(entry?.id) === String(otherId)), count }))
    .filter((entry) => entry.player)
    .sort((a, b) => b.count - a.count);

  const yearlyBreakdown = (() => {
    const grouped = {};
    weekHistory.forEach((entry) => {
      if (!entry.date) return;
      const year = new Date(entry.date).getFullYear();
      if (!grouped[year]) grouped[year] = { year, games: 0, goals: 0, assists: 0, wins: 0, ratingSum: 0, ratingCount: 0, appearances: 0 };
      grouped[year].games += 1;
      if (entry.appearanceOnly) {
        grouped[year].appearances += 1;
        return;
      }
      grouped[year].goals += entry.goals || 0;
      grouped[year].assists += entry.assists || 0;
      if (entry.teamResult === "Win") grouped[year].wins += 1;
      if (entry.rating !== null) {
        grouped[year].ratingSum += entry.rating;
        grouped[year].ratingCount += 1;
      }
    });
    seasonHistory.forEach((entry) => {
      const year = parseInt(entry.label, 10) || 0;
      if (!year) return;
      if (!grouped[year]) grouped[year] = { year, games: 0, goals: 0, assists: 0, wins: 0, ratingSum: 0, ratingCount: 0, appearances: 0, hasSeasonImport: true };
      grouped[year].games += entry.games || 0;
      if (entry.goals !== null) grouped[year].goals += entry.goals || 0;
      if (entry.assists !== null) grouped[year].assists += entry.assists || 0;
      if (entry.rating !== null) {
        grouped[year].ratingSum += entry.rating * (entry.games || 1) * SEASON_WEIGHT;
        grouped[year].ratingCount += (entry.games || 1) * SEASON_WEIGHT;
      }
      grouped[year].hasSeasonImport = true;
    });
    return Object.values(grouped).map((entry) => ({
      ...entry,
      avgRating: entry.ratingCount > 0 ? Math.round((entry.ratingSum / entry.ratingCount) * 10) / 10 : null,
      gpg: entry.games > 0 ? Math.round((entry.goals / entry.games) * 100) / 100 : 0,
      apg: entry.games > 0 ? Math.round((entry.assists / entry.games) * 100) / 100 : 0,
      gipg: entry.games > 0 ? Math.round(((entry.goals + entry.assists) / entry.games) * 100) / 100 : 0,
      trackedGames: entry.games - entry.appearances,
    })).sort((a, b) => b.year - a.year);
  })();

  const teamStats = (() => {
    const summary = {
      wins: 0, losses: 0, draws: 0, gf: 0, ga: 0,
      bestOnTeam: 0, playerOfGame: 0,
      lessPlayers: 0, morePlayers: 0, equalPlayers: 0,
      ctxGames: 0, firstTrackedDate: null, lastTrackedDate: null,
    };
    sortedWeeks.forEach((week) => {
      if (week?.isSeason) return;
      const weekPlayer = week?.players?.find((entry) => String(entry?.playerId) === String(playerId));
      if (!weekPlayer || weekPlayer.appearanceOnly || !weekPlayer.team) return;
      const ourGoals = weekPlayer.team === "red" ? (week.redScore ?? null) : (week.blueScore ?? null);
      const theirGoals = weekPlayer.team === "red" ? (week.blueScore ?? null) : (week.redScore ?? null);
      if (ourGoals === null || theirGoals === null) return;
      summary.ctxGames += 1;
      summary.gf += ourGoals;
      summary.ga += theirGoals;
      if (ourGoals > theirGoals) summary.wins += 1;
      else if (ourGoals < theirGoals) summary.losses += 1;
      else summary.draws += 1;
      if (weekPlayer.assessment === "Best on team") summary.bestOnTeam += 1;
      if (weekPlayer.assessment === "Player of game") summary.playerOfGame += 1;
      if (weekPlayer.teamSide === "Less") summary.lessPlayers += 1;
      else if (weekPlayer.teamSide === "More") summary.morePlayers += 1;
      else summary.equalPlayers += 1;
      if (!summary.firstTrackedDate) summary.firstTrackedDate = week.date;
      summary.lastTrackedDate = week.date;
    });
    summary.gd = summary.gf - summary.ga;
    summary.winRate = summary.ctxGames > 0 ? Math.round((summary.wins / summary.ctxGames) * 100) : null;
    return summary;
  })();

  const milestones = [
    ...calcMilestones(games, goals, assists, wins, errors, matchWins, flairs, blocks, avgRating, bestSingleGame),
    ...calcAgeAccolades(player?.dob, firstTrackedGame, weekHistory, goals),
    ...calcStreakAccolades(weekHistory),
  ];
  const finalBadge = applyInactivity(
    applyAgeTierToBadge(experienceBadge(games, spanInfo), age),
    inactivity,
    games
  );

  return {
    games,
    goals,
    assists,
    wins,
    flairs,
    matchWins,
    errors,
    blocks,
    bestSingleGame,
    avgRating,
    gpg: games ? Math.round((goals / games) * 100) / 100 : 0,
    apg: games ? Math.round((assists / games) * 100) / 100 : 0,
    gipg: games ? Math.round(((goals + assists) / games) * 100) / 100 : 0,
    avgContrib,
    positionCounts,
    playstyle,
    presenceStats,
    teamStats,
    weekHistory,
    seasonHistory,
    togetherList,
    againstList,
    yearlyBreakdown,
    milestones,
    spanYears: spanInfo.tracked,
    joinYearsAgo: spanInfo.joinYearsAgo,
    lastPlayedDate: lastPlayedDate ? formatDateKey(lastPlayedDate) : null,
    monthsInactive,
    inactivity,
    experienceBadge: finalBadge,
  };
}

function getMatchInteractionSummary(w, ctx = {}) {
  const { week, allPlayers = [], player } = ctx;
  if (!week || !player || !Array.isArray(allPlayers) || allPlayers.length === 0) {
    return { opponents: [], teammates: [] };
  }

  const playerTeamMap = Object.fromEntries(
    (week?.players || [])
      .filter((entry) => entry?.playerId !== null && entry?.playerId !== undefined && entry?.team)
      .map((entry) => [String(entry.playerId), entry.team])
  );

  const fullCommentaryEntries = week?.commentary || w.commentary || [];
  const playerCommentaryEntries = getPlayerCommentaryEntries(
    fullCommentaryEntries,
    { id: w.playerId || player?.id, name: player?.name || w.playerName || "" },
    {
      players: allPlayers,
      playerTeamMap,
    }
  );
  const playerCommentaryText = getCommentaryText(playerCommentaryEntries);
  const playerNotesText = [w.playerNotes || "", w.notes || ""].filter(Boolean).join(" ");
  const noteText = [playerNotesText, playerCommentaryText].filter(Boolean).join(" ");

  const refs = [];
  allPlayers.forEach((p) => {
    if (String(p?.id) === String(player?.id)) return;
    const firstName = (p?.name || "").split(" ")[0];
    if (firstName.length < 3) return;
    const nameRe = new RegExp("\\b" + escapeRegExp(firstName) + "\\b", "i");
    const pairEntries = buildPairCommentaryEntries(
      fullCommentaryEntries,
      { id: w.playerId || player?.id, name: player?.name || w.playerName || "" },
      { id: p.id, name: p.name || firstName },
      { players: allPlayers, playerTeamMap }
    );
    const commentaryMentioned = pairEntries.length > 0;
    if (!commentaryMentioned && !nameRe.test(noteText)) return;

    const theirEntry = week.players?.find((wp) => String(wp?.playerId) === String(p.id));
    if (!theirEntry) return;

    const myTeam = w.team;
    const theirTeam = theirEntry.team;
    const isTeammate = theirTeam && myTeam && theirTeam === myTeam;
    const isOpponent = theirTeam && myTeam && theirTeam !== myTeam;

    const matchup = isOpponent
      ? buildNameMatchupProfile(pairEntries, player?.name || w.playerName || "", p.name || firstName)
      : null;
    const interaction = isTeammate
      ? buildTeammateInteractionProfile(
        pairEntries,
        player?.name || w.playerName || "",
        p.name || firstName,
        player?.id || w.playerId || null,
        p.id || null
      )
      : null;

    refs.push({
      player: p,
      entry: theirEntry,
      isTeammate,
      isOpponent,
      matchup,
      interaction,
    });
  });

  const opponents = refs
    .filter((ref) => ref.isOpponent && ref.matchup && ref.matchup.duelCount > 0)
    .map((ref) => ({
      playerId: ref.player?.id ?? ref.entry?.playerId ?? null,
      name: ref.player?.name || ref.entry?.playerName || "Unknown player",
      duelCount: ref.matchup.duelCount || 0,
      duelWon: ref.matchup.duelWinCount || 0,
      duelLost: ref.matchup.duelLossCount || 0,
      decisiveWon: ref.matchup.decisiveWinCount || 0,
      decisiveLost: ref.matchup.decisiveLossCount || 0,
      goalWon: ref.matchup.goalWinCount || 0,
      goalLost: ref.matchup.goalLossCount || 0,
      weightedBalance: ref.matchup.weightedBalance || 0,
      totalMoments: (ref.matchup.duelWinCount || 0) + (ref.matchup.duelLossCount || 0),
    }))
    .sort((a, b) => (
      (b.duelCount - a.duelCount)
      || ((Math.abs(b.weightedBalance) + b.decisiveWon + b.decisiveLost) - (Math.abs(a.weightedBalance) + a.decisiveWon + a.decisiveLost))
      || a.name.localeCompare(b.name)
    ));

  const teammates = refs
    .filter((ref) => ref.isTeammate && ref.interaction && (
      ref.interaction.comboCount > 0
      || ref.interaction.directGoalLinks > 0
      || ref.interaction.positiveCount > 0
      || ref.interaction.negativeCount > 0
    ))
    .map((ref) => ({
      playerId: ref.player?.id ?? ref.entry?.playerId ?? null,
      name: ref.player?.name || ref.entry?.playerName || "Unknown player",
      linkCount: ref.interaction.comboCount || 0,
      positiveLink: ref.interaction.positiveCount || 0,
      negativeLink: ref.interaction.negativeCount || 0,
      directGoalLinks: ref.interaction.directGoalLinks || 0,
      suppliedCount: ref.interaction.suppliedCount || 0,
      finishedCount: ref.interaction.finishedCount || 0,
      brokenLinks: ref.interaction.brokenLinks || 0,
      totalMoments: (ref.interaction.positiveCount || 0) + (ref.interaction.negativeCount || 0),
    }))
    .sort((a, b) => (
      (b.linkCount - a.linkCount)
      || (((b.positiveLink + b.negativeLink) + b.directGoalLinks) - ((a.positiveLink + a.negativeLink) + a.directGoalLinks))
      || a.name.localeCompare(b.name)
    ));

  return { opponents, teammates };
}

// ── Match report narrative generator ──
function matchReport(w, ctx={}) {
  // ctx: { week, allPlayers, player }
  const { week, allPlayers=[], player, priorHistory=[], gameIndex=0, seasonHistory=[], playstyleLabel="", careerGoals=null, careerAssists=null } = ctx;

  // ── Playstyle archetype — maps label to a broad category for narrative use ──
  const psLabel = playstyleLabel.toLowerCase();
  const isScorer      = /serial scorer|pure predator|poacher|goal machine|finisher|clinical|lethal/.test(psLabel);
  const isCreator     = /playmaker|orchestrator|puppet master|architect|assist|creator|vision|tempo|metronome/.test(psLabel);
  const isPhysical    = /workhorse|engine|box.to.box|pressing|dynamic|powerhouse|bulldozer/.test(psLabel);
  const isDefensive   = /destroyer|defensive|enforcer|stopper|sweeper|ball winner|interceptor|rock/.test(psLabel);
  const isDribbler    = /dribbl|silky|tricky|skill|direct|winger|wide/.test(psLabel);
  const isLeader      = /general|commander|captain|leader|organiser/.test(psLabel);
  const isInconsistent= /inconsistent|raw|unpredictable|erratic/.test(psLabel);
  const isAllRound    = /complete|all.round|versatile|hybrid/.test(psLabel);

  // ── Age at game date ──
  const ageAtGame = (() => {
    if (!player?.dob || !w.date) return null;
    const gameDate = new Date(w.date);
    const dob = new Date(player.dob);
    if (isNaN(gameDate) || isNaN(dob)) return null;
    return Math.floor((gameDate - dob) / (365.25 * 24 * 60 * 60 * 1000));
  })();

  // ── Name detection in notes ──
  // Find any player names mentioned in notes/matchDesc, and determine interaction quality
  const playerTeamMap = Object.fromEntries(
    (week?.players || [])
      .filter((entry) => entry?.playerId !== null && entry?.playerId !== undefined && entry?.team)
      .map((entry) => [String(entry.playerId), entry.team])
  );
  const fullCommentaryEntries = week?.commentary || w.commentary || [];
  const playerCommentaryEntries = getPlayerCommentaryEntries(
    fullCommentaryEntries,
    { id: w.playerId || player?.id, name: player?.name || w.playerName || "" },
    {
      players: allPlayers,
      playerTeamMap,
    }
  );
  const playerCommentaryText = getCommentaryText(playerCommentaryEntries);
  const playerNotesText = [w.playerNotes || "", w.notes || ""].filter(Boolean).join(" ");
  const commentaryPsig = extractPlayerSignals(playerCommentaryText);
  const notePsig = extractPlayerSignals(playerNotesText);
  const psig = { ...commentaryPsig, ...notePsig };
  const firedChains = detectPhraseChains(psig, [player?.id, w?.date]);

  const nameRefs = (() => {
    if (!week || !allPlayers.length) return [];
    const noteText = [playerNotesText, playerCommentaryText].filter(Boolean).join(" ");
    const refs = [];
    allPlayers.forEach(p => {
      if (p.id === player?.id) return;
      const firstName = p.name.split(" ")[0];
      if (firstName.length < 3) return; // skip very short names
      const nameRe = new RegExp("\\b" + firstName + "\\b", "i");
      const pairEntries = buildPairCommentaryEntries(
        fullCommentaryEntries,
        { id: w.playerId || player?.id, name: player?.name || w.playerName || "" },
        { id: p.id, name: p.name || firstName },
        { players: allPlayers, playerTeamMap }
      );
      const commentaryMentioned = pairEntries.length > 0;
      if (!commentaryMentioned && !nameRe.test(noteText)) return;
      // Find this player's entry in the session
      const theirEntry = week.players?.find(wp => wp.playerId === p.id);
      if (!theirEntry) return;
      const theirTeam = theirEntry.team;
      const myTeam = w.team;
      const isTeammate = theirTeam && myTeam && theirTeam === myTeam;
      const isOpponent = theirTeam && myTeam && theirTeam !== myTeam;
      const theirGI = (theirEntry.goals||0) + (theirEntry.assists||0);
      const theirAssess = theirEntry.assessment || "Average";
      const theirGood = theirAssess==="Player of game"||theirAssess==="Best on team"||theirAssess==="Top Performance"||theirAssess==="Good";
      const theirCommentaryText = getPlayerCommentaryText(
        week?.commentary,
        { id: theirEntry.playerId, name: p.name || theirEntry.playerName || "" },
        {
          players: allPlayers,
          playerTeamMap,
        }
      );
      const theirConceded = getGoalsConceded(theirEntry, week.players || []);
      const theirRating = Number.isFinite(Number(theirEntry.rating))
        ? Number(theirEntry.rating)
        : calcRating({ ...theirEntry, matchDesc: week?.matchDesc || "", commentaryText: theirCommentaryText }, theirConceded);
      const awardBoost = theirAssess === "Player of game" ? 2.4
        : theirAssess === "Best on team" ? 1.8
          : theirAssess === "Top Performance" ? 1.2
            : theirAssess === "Good" ? 0.4
              : theirAssess === "Below Average" ? -1.4
                : 0;
      const influenceScore = (Number(theirRating) || 0) + (theirGI * 0.55) + awardBoost;
      const influenceTier = theirAssess === "Player of game" || theirRating >= 8.5 || theirGI >= 3
        ? "dominant"
        : theirRating >= 7.2 || theirGI >= 2 || (theirGood && theirRating >= 6.9)
          ? "strong"
          : theirRating >= 6.4 || theirGI >= 1 || theirGood
            ? "involved"
            : "background";
      const matchup = isOpponent
        ? buildNameMatchupProfile(pairEntries, player?.name || w.playerName || "", p.name || firstName)
        : null;
      const interaction = isTeammate
        ? buildTeammateInteractionProfile(
          pairEntries,
          player?.name || w.playerName || "",
          p.name || firstName,
          player?.id || w.playerId || null,
          p.id || null
        )
        : null;
      // Count direct goal/assist connections between this player and a teammate
      // e.g. Dan scores from p's assist, or p scores from Dan's assist
      const myId = String(player?.id || w.playerId || "");
      const theirId = String(p.id || "");
      const goalAssistCount = isTeammate ? pairEntries.filter(e => {
        const ePlayer = String(e.playerId || "");
        const eAssist = String(e.assistPlayerId || "");
        return (ePlayer === myId && eAssist === theirId) || (ePlayer === theirId && eAssist === myId);
      }).length : 0;
      refs.push({
        name: firstName,
        isTeammate,
        isOpponent,
        gi: theirGI,
        good: theirGood,
        rating: theirRating,
        influenceScore,
        influenceTier,
        matchup,
        goalAssistCount,
        interaction,
        entry: theirEntry,
        player: p,
      });
    });
    return refs;
  })();
  // ── Cross-reference mentions from OTHER players' notes about this player ──
  const mentionedBy = (() => {
    if (!week || !player || !allPlayers.length) return [];
    const myFirstName = player.name.split(" ")[0];
    if (myFirstName.length < 3) return [];
    const nameRe = new RegExp("\\b" + myFirstName + "\\b", "i");
    const mentions = [];
    week.players?.forEach(wp => {
      if (wp.playerId === player.id) return;
      const noteText = (wp.notes || "");
      if (!nameRe.test(noteText)) return;
      const mentioner = allPlayers.find(p => p.id === wp.playerId);
      if (!mentioner) return;
      const psigMention = extractPlayerSignals(noteText);
      // Determine if context around the name is positive or negative
      const positiveAround = /\b(great|amazing|brilliant|helped|assisted|key|clinical|quality|boss)\b/i.test(noteText);
      const negativeAround = /\b(difficult|hard|ragged|hard time|couldn.t get past|dominated|gave me|ran riot|problem|nightmare)\b/i.test(noteText);
      mentions.push({
        mentioner, mentionerEntry: wp,
        sameTeam: wp.team === week.players.find(p=>p.playerId===player.id)?.team,
        positive: positiveAround, negative: negativeAround,
        psig: psigMention
      });
    });
    return mentions;
  })();

  if (w.appearanceOnly) {
    const sig  = extractSignals(getGameText(w));
    const result = w.teamResult;
    const bigLossApp = result==="Loss" && w.conceded!==null && w.teamGoals!==null && (w.conceded - w.teamGoals) >= 3;
    const bigWinApp  = result==="Win"  && w.conceded!==null && w.teamGoals!==null && (w.teamGoals - w.conceded) >= 3;
    const lines = [];

    // ── Opening — player notes are the primary source, fall through to game context ──
    // Check for specific note signals first — these tell the real story
    if (psig.ranRagged && psig.difficultNight)
      lines.push(`A difficult night — ran ragged at times and never quite able to find a foothold in the game.`);
    else if (psig.ranRagged)
      lines.push(`Got run ragged — the opposition had the measure of them and it showed throughout.`);
    else if (psig.panicked && psig.clearances)
      lines.push(`Some panic in the defensive work — clearances under pressure rather than composed defending.`);
    else if (psig.shaky && psig.jobDone)
      lines.push(`Shaky at times but got through it — not pretty, but managed to come out the other side.`);
    else if (psig.shaky && psig.difficultNight)
      lines.push(`A difficult night — some shaky moments that reflected the general struggle to impose themselves on the game.`);
    else if (psig.shaky)
      lines.push(`Had some shaky moments — composure wasn't always there when it was needed.`);
    else if (psig.jobDone && psig.triedBest)
      lines.push(`Gave everything and got the job done — the effort was never in doubt even without the stats.`);
    else if (psig.jobDone)
      lines.push(`Managed to get the job done — no individual stats recorded but the contribution was felt.`);
    else if (psig.difficultNight && psig.workedHard)
      lines.push(`A difficult night but never stopped working — gave everything even when the game was going against them.`);
    else if (psig.difficultNight)
      lines.push(`A tough night by anyone's measure — no stats recorded and the overall experience was a difficult one.`);
    else if (psig.dominated)
      lines.push(`Got dominated at points — couldn't find a way to impose themselves on the game when it mattered.`);
    else if (psig.underPressure && psig.clearances)
      lines.push(`Under pressure throughout — the clearances and defensive work tell a story of a player working hard to stay afloat.`);
    else if (psig.workedHard && psig.linkUp)
      lines.push(`Worked hard throughout — link-up play was the main contribution even without stats to back it up.`);
    else if (psig.workedHard)
      lines.push(`Put the work in without the stats to show for it — the effort was there even if the numbers weren't tracked.`);
    else if (psig.linkUp)
      lines.push(`Contributed through link-up play and movement — a different kind of involvement that doesn't show up on the scoresheet.`);
    else if (psig.frustrated || (sig.lowQuality && psig.anonymous))
      lines.push(`A frustrating night — hard to make an impact in a game that lacked quality all round.`);
    else if (psig.tired || psig.ranOutSteam)
      lines.push(`Running on empty — energy levels dictated what was possible on this occasion.`);
    else if (psig.shouldScored)
      lines.push(`Had chances to make a mark but couldn't convert — the opportunities were there even without the stats recorded.`);
    else if (psig.noImpact || psig.anonymous || psig.lowInvolvement)
      lines.push(`A quiet night with no stats recorded — never really got into the game in a meaningful way.`);
    else if (psig.gaveAwayChronic && psig.importantBlocks)
      lines.push(`A mixed night — kept giving the ball away but also made some important defensive contributions when it mattered.`);
    else if (psig.gaveAwayChronic && psig.longBall && psig.ballToNobody)
      lines.push(`A difficult night in possession — kept going long to nobody, surrendering the ball in ways that made life hard for everyone around them.`);
    else if (psig.gaveAwayChronic)
      lines.push(`Gave the ball away too often without stats to otherwise show — the possession wasn't being used productively.`);
    else if (psig.importantBlocks && psig.clearances)
      lines.push(`Did the defensive dirty work — blocks and clearances were the contribution even without tracked stats.`);
    else if (psig.importantBlocks)
      lines.push(`Made some crucial defensive contributions — blocks and interventions that went beyond what the stats show.`);
    else if (psig.longBall && psig.ballToNobody)
      lines.push(`The direct balls weren't finding anyone — a recurring pattern that handed possession straight back.`);
    else if (psig.combative)
      lines.push(`Got stuck in and put themselves about — the physical contribution was there even without the numbers.`);
    else if (psig.passionate)
      lines.push(`Showed plenty of heart — the passion and effort were visible even without individual stats to track.`);
    else if (result === "Win")
      lines.push(`Part of a winning team — took part and contributed to the group effort even without individual stats tracked.`);
    else if (result === "Loss")
      lines.push(`A tough night without individual stats to track — the team came up short and it was a difficult evening.`);
    else
      lines.push(`Took part in this session — no individual stats were recorded.`);

    // ── Age + conditions ──
    if (ageAtGame !== null) {
      if (ageAtGame >= 50 && (sig.coldWeather || sig.wetPitch))
        lines.push(`At ${ageAtGame}, the conditions alone would have made this a serious physical test.`);
      else if (ageAtGame >= 45 && sig.coldWeather)
        lines.push(`Cold nights at ${ageAtGame} take a lot out of the body — just taking part is a performance in itself.`);
      else if (ageAtGame >= 40 && sig.slow)
        lines.push(`A slow game at ${ageAtGame} — harder to find the rhythm when the tempo drops.`);
      else if (ageAtGame <= 20 && result === "Win")
        lines.push(`At ${ageAtGame}, being part of a winning team is all part of the education.`);
    }

    // ── Game context from description signals ──
    if (!lines[1]) {
      if (sig.dominant && result === "Win")
        lines.push(`The team were dominant and in control — a solid result to be part of.`);
      else if (sig.collapse && result === "Loss")
        lines.push(`The team fell apart — a difficult night all round regardless of who was contributing what.`);
      else if (sig.comeback && result === "Win")
        lines.push(`Part of a comeback win — those around them did enough to turn it around.`);
      else if (sig.endToEnd)
        lines.push(`An end to end, open game — plenty happening even without the stats recorded.`);
      else if (sig.chaotic)
        lines.push(`A chaotic game that was difficult to impose yourself on — the stats reflect as much.`);
      else if (sig.lowQuality)
        lines.push(`Not a great game by anyone's standards — the lack of recorded stats fits the overall picture.`);
      else if (bigLossApp)
        lines.push(`A heavy defeat — a difficult night for everyone in the side.`);
      else if (bigWinApp)
        lines.push(`The team ran out convincing winners — a good result to be involved in.`);
    }

    // ── Additional detail from notes signals (possession, blocks, long ball etc.) ──
    if (psig.importantBlocks && psig.gaveAwayChronic)
      lines.push(`The blocks were the bright spot — put the body on the line defensively, even if the possession side of the game let them down.`);
    else if (psig.importantBlocks && !lines.some(l => l.includes("block")))
      lines.push(`Made some crucial blocks on the night — interventions that don't show up in the stats but will have made a difference to the result.`);

    if (psig.gaveAwayChronic && psig.longBall && psig.outsideBoot)
      lines.push(`The outside-of-the-boot long balls to nobody became a recurring problem — an ambitious approach that wasn't coming off.`);
    else if (psig.longBall && psig.ballToNobody && !lines.some(l => l.includes("long") || l.includes("nobody")))
      lines.push(`The direct balls weren't landing for anyone — a pattern that kept breaking down the team's build-up.`);
    else if (psig.wastefulPossession && !lines.some(l => l.includes("possession") || l.includes("ball away")))
      lines.push(`Wasteful in possession — the ball wasn't being used with enough purpose or care.`);

    if (psig.intercepted && !lines.some(l => l.includes("intercept") || l.includes("block")))
      lines.push(`Won the ball back at important moments — the defensive reads and interceptions were a real contribution.`);

    // ── Cross-references from other players' notes mentioning this player ──
    if (mentionedBy.length > 0) {
      const m = mentionedBy[0];
      const mn = m.mentioner.name.split(" ")[0];
      const theirGI = (m.mentionerEntry.goals||0)+(m.mentionerEntry.assists||0);
      const theirGood = ["Player of game","Best on team","Top Performance","Good"].includes(m.mentionerEntry.assessment);

      if (m.negative && !m.sameTeam && theirGood && theirGI >= 2)
        lines.push(`${mn} on the other side had an excellent game — this player looked like they were on the wrong end of that pressure.`);
      else if (m.negative && !m.sameTeam && theirGood)
        lines.push(`${mn} had a strong showing on the other side — this player had a difficult individual battle.`);
      else if (m.negative && !m.sameTeam)
        lines.push(`The matchup against ${mn} looked difficult on the night — they couldn't get the better of that particular battle.`);
      else if (m.positive && m.sameTeam)
        lines.push(`${mn} referenced a positive presence alongside them — the contribution was felt in the group even without the individual stats.`);
      else if (m.negative && m.sameTeam)
        lines.push(`Even teammates acknowledged it was a tough night all round — the collective struggled.`);
      else if (!m.sameTeam && theirGI >= 2)
        lines.push(`${mn} was heavily involved on the other side — a tricky opponent to deal with throughout.`);
    }

    // ── Also check nameRefs — if this player's notes mention an opponent by name ──
    if (nameRefs.length > 0 && mentionedBy.length === 0) {
      const opp = nameRefs.find(r => r.isOpponent);
      if (opp && opp.good && opp.gi >= 2)
        lines.push(`${opp.name} had a strong game on the other side — and this player will have felt that. Not an easy opponent to deal with.`);
      else if (opp && opp.gi >= 1)
        lines.push(`${opp.name} was involved on the other side — the individual battle will have been a key part of the night.`);
    }

    // ── Additional specific note signals ──
    if (psig.hitPost)
      lines.push(`Hit the woodwork — the contribution almost showed up in the stats.`);
    if (psig.lostMan || psig.caughtOut)
      lines.push(`Got caught out defensively — a lapse that will serve as a reminder.`);
    if (psig.trackedBack)
      lines.push(`Did the defensive work — tracked back and covered even without forward stats.`);
    if (psig.clearances && !psig.panicked)
      lines.push(`Made the clearances that needed to be made — the defensive contribution was there even without the stats recorded.`);
    if (psig.survived && result === "Loss")
      lines.push(`Held on as best they could — the individual didn't give up even as the result slipped away.`);

    return lines.filter(Boolean).slice(0, 6).join(" ");
  }

  const g        = w.goals        || 0;
  const a        = w.assists      || 0;
  const gi       = g + a;
  const r        = w.rating;
  const result   = w.teamResult;
  const assess   = w.assessment;
  const errors   = w.errLeadToGoal|| 0;
  const blocks   = w.defBlock     || 0;
  const mwg      = w.matchWinGoal || 0;
  const isGoldenGoal = !!(w.goldenGoal);
  const flair    = w.flairMoment  || 0;
  const errorDetails = w.errorDetails || [];
  const ownGoals = errorDetails.filter(e=>e==="og").length  || w.ownGoals     || 0;
  const pensGiven= errorDetails.filter(e=>e==="pen").length || w.penaltiesGiven|| 0;
  const badFouls = w.badFouls     || [];
  const sig      = extractSignals(getGameText(w));   // game-level signals
  const workedHardSignal = psig && (psig.workedHard || psig.pressedWell);
  const pos      = w.position;
  const conceded = w.conceded;
  const teamGoals= w.teamGoals    || 0;
  const side     = w.teamSide;
  const outnumbered = side === "Less";
  const matchContext = buildMatchContext({ week, entry: w, allPlayers, player });
  const contextOutnumbered = outnumbered || matchContext.shorthanded;
  const dominantOpponent = getDominantOpponentContext({ week, entry: w, allPlayers });
  const evidenceProfile = buildEvidenceProfile({
    commentarySignals: commentaryPsig,
    noteSignals: notePsig,
    position: w.position,
    goals: g,
    assists: a,
    blocks,
  });
  const noteDetail = getPlayerNoteDetail(notePsig);

  // Rating bands
  const elite    = r >= 8.5;
  const great    = r >= 7.5;
  const solid    = r >= 6.5;
  const poor     = r < 5.5;
  const veryPoor = r < 5.0;   // 4.9 and below — cannot be ignored regardless of assessment

  // Assessment tiers — this is the primary mood setter
  const topAward   = assess === "Player of game" || assess === "Best on team";
  const topPerf    = assess === "Top Performance";
  const goodPerf   = assess === "Good";
  const avgPerf    = assess === "Average" || !assess;
  const belowPerf  = assess === "Below Average";

  // Goal gap — how badly did the team lose/win?
  const goalDiff = (w.redScore !== undefined && w.blueScore !== undefined)
    ? null  // not available in weekHistory
    : null;
  // Use conceded vs teamGoals as a proxy for margin
  const bigLoss  = result === "Loss" && conceded !== null && teamGoals !== null && (conceded - teamGoals) >= 3;
  const bigWin   = result === "Win"  && conceded !== null && teamGoals !== null && (teamGoals - conceded) >= 3;

  let lines = [];
  const contextSupportLines = [];  // low-priority — only shown if review is short
  const interactionLines = [];     // high-priority — always shown if present

  // ── Golden goal (game-ending goal — can be on losing team) ──
  if (isGoldenGoal && result === "Loss")
    lines.push(`Scored the goal that ended the game — a golden goal moment. The team still lost but the clutch instinct was undeniable.`);
  else if (isGoldenGoal)
    lines.push(`The goal that ended it — a golden goal to settle things in the most decisive fashion possible.`);


  // ── Opening — assessment gates the tone, stats provide the detail ──

  const defensiveErrorOpening = (() => {
    if (errors <= 0) return null;
    const scoreStr = teamGoals !== null && conceded !== null ? ` (${teamGoals}-${conceded})` : "";
    const hadExtraPlayer = side === "More";
    if (pos === "defender" && hadExtraPlayer && conceded >= 5) {
      return pickStable([
        `The assist is the positive, but the defensive context is the real story: with the extra player, conceding ${conceded}${scoreStr} and making an error that led to a goal makes this a difficult individual review.`,
        `This has to be judged from the back first. They had the numerical advantage, still conceded ${conceded}${scoreStr}, and one of the goals came from their mistake, so the assist cannot clean up the performance.`,
        `Winning helps the team, but it does not hide the individual problem: a defender on the extra-player side conceded ${conceded}${scoreStr} and made a mistake that led directly to a goal.`,
        `The key context is not just that they got an assist. It is that the team had more players, still conceded ${conceded}${scoreStr}, and this player's error made that total worse.`,
      ], "matchDefenderExtraPlayerErrorOpening", player?.id, w?.date, conceded, teamGoals, errors);
    }
    if (pos === "defender" && conceded >= 5) {
      return pickStable([
        `The defensive side has to lead the review: conceding ${conceded}${scoreStr} from this position and making an error that led to a goal is difficult to balance out.`,
        `The assist gives them one useful moment, but the mistake at the back and ${conceded} conceded keep the review firmly critical.`,
        `There was a direct contribution going forward, but the defensive mistake matters more here because it became a goal against.`,
      ], "matchDefenderErrorOpening", player?.id, w?.date, conceded, teamGoals, errors);
    }
    if (hadExtraPlayer) {
      return pickStable([
        `The extra-player advantage makes the mistake harder to excuse. An error leading to a goal should not be softened too much when the team already had the numbers.`,
        `Because the team had more players, the error carries extra weight: that advantage should have made the game easier to control, not easier to give away.`,
      ], "matchExtraPlayerErrorOpening", player?.id, w?.date, errors);
    }
    return null;
  })();
  if (defensiveErrorOpening) lines.push(defensiveErrorOpening);

  const evidenceFirstLine = buildEvidenceFirstLine({
    profile: evidenceProfile,
    position: pos,
    conceded,
    rating: r,
    goals: g,
    assists: a,
    matchContext,
    contextOutnumbered,
    seed: [player?.id, w?.date, evidenceProfile.inferredRole, evidenceProfile.attackingScore, evidenceProfile.defensiveScore, evidenceProfile.problemScore],
  });
  if (evidenceFirstLine) lines.push(evidenceFirstLine);

  const playerNoteEvidenceLine = buildPlayerNoteEvidenceLine({
    noteSignals: notePsig,
    noteDetail,
    rating: r,
    goals: g,
    assists: a,
    position: pos,
    result,
    matchContext,
    teamGoals,
    conceded,
    seed: [player?.id, w?.date, r, g, a, pos],
  });
  if (playerNoteEvidenceLine) lines.push(playerNoteEvidenceLine);

  // ── Milestone check — runs early so it's never crowded out by the line cap ──
  const milestoneEarlyLine = (() => {
    // Use definitive all-time career totals when passed in, otherwise reconstruct from history
    let mGoalsBefore, mAssistsBefore, mGoalsAfter, mAssistsAfter, hasPreTracking;
    if (careerGoals != null && careerAssists != null) {
      // careerGoals/careerAssists are the totals *including* this game
      mGoalsAfter    = careerGoals;
      mAssistsAfter  = careerAssists;
      mGoalsBefore   = careerGoals - g;
      mAssistsBefore = careerAssists - a;
      hasPreTracking = true;
    } else {
      const thisDate = w.date ? new Date(w.date) : null;
      const wGoalsBefore   = priorHistory.reduce((s,h)=>s+(h.goals||0),0);
      const wAssistsBefore = priorHistory.reduce((s,h)=>s+(h.assists||0),0);
      const _seasonDateOf = (label) => {
        if (!label) return null;
        // Year-only label e.g. "2023" → use Dec 31 of that year
        const d = label.length <= 4 ? new Date(`${label}-12-31`) : new Date(label);
        return isNaN(d) ? null : d;
      };
      const sGoalsBefore   = (seasonHistory||[]).reduce((s,se)=>{
        if (!se.label || se.goals==null) return s;
        const sd = _seasonDateOf(se.label);
        return sd && thisDate && sd < thisDate ? s+(se.goals||0) : s;
      },0);
      const sAssistsBefore = (seasonHistory||[]).reduce((s,se)=>{
        if (!se.label || se.assists==null) return s;
        const sd = _seasonDateOf(se.label);
        return sd && thisDate && sd < thisDate ? s+(se.assists||0) : s;
      },0);
      mGoalsBefore   = wGoalsBefore + sGoalsBefore;
      mAssistsBefore = wAssistsBefore + sAssistsBefore;
      mGoalsAfter    = mGoalsBefore + g;
      mAssistsAfter  = mAssistsBefore + a;
      hasPreTracking = sGoalsBefore > 0 || sAssistsBefore > 0;
    }
    const mSeed = ["milestoneEarly", player?.id, w?.date];

    const GOAL_MS   = [10,25,50,75,100,150,200,250,300,400,500];
    const ASSIST_MS = [10,25,50,75,100,150,200];

    for (const m of GOAL_MS) {
      if (mGoalsBefore < m && mGoalsAfter >= m)
        return pickStable(hasPreTracking ? [
          `The full tally reaches ${mGoalsAfter} goals — the ${m}-goal mark passed in this game.`,
          `${m} goals in the career record — the tally ticks over to ${mGoalsAfter}.`,
          `The ${m}-goal milestone. The tally continues to grow.`,
        ] : [
          `This game took the career tally to ${mGoalsAfter} goals — landmark number ${m}.`,
          `Goal number ${m} arrived in this game. A milestone worth marking.`,
          `Reached ${m} career goals tonight. A number that deserves its moment.`,
          `The ${m}-goal mark — ticked off right here.`,
        ], "milestoneGoalEarly", ...mSeed, m);
    }

    for (const m of ASSIST_MS) {
      if (mAssistsBefore < m && mAssistsAfter >= m)
        return pickStable(hasPreTracking ? [
          `Career assist number ${m} — reached here across the full record.`,
          `${m} assists in the career record — the tally ticks to ${mAssistsAfter}.`,
          `The ${m}-assist mark in the career record — another landmark reached.`,
        ] : [
          `Assist number ${m} came in this game — a landmark for a consistent creator.`,
          `Reached ${m} career assists tonight. Consistent creativity rewarded with a milestone.`,
          `${m} assists and counting — this game delivered the landmark.`,
          `Career assist number ${m}. That kind of output over time is not easy to build.`,
        ], "milestoneAssistEarly", ...mSeed, m);
    }

    return null;
  })();


  const peerEvidenceLines = buildPeerEvidenceLines({ nameRefs, mentionedBy, seed: [player?.id, w?.date, result], subjectName: player?.name || "" });
  peerEvidenceLines.forEach((peerLine) => {
    if (!peerLine) return;
    interactionLines.push(peerLine);
  });

  // ── Phrase chain lines — fire compound signals into the review ──
  firedChains.forEach(({ chain, phrase }) => {
    if (!phrase) return;
    if (chain.severity === "positive" || chain.severity === "neutral") {
      if (!lines.includes(phrase)) interactionLines.push(phrase);
    } else {
      if (!lines.includes(phrase)) interactionLines.push(phrase);
    }
  });

  // ── Individual battles / peer interactions — inserted here so they sit BEFORE
  // team context (resultLine) and general assessment in the final ordering ──
  interactionLines.filter(Boolean).forEach((l) => {
    if (!lines.includes(l)) lines.push(l);
  });

  const dominantOpponentLine = (() => {
    if (!dominantOpponent || result !== "Loss") return null;
    if (nameRefs.some((ref) => ref.isOpponent && ref.name === dominantOpponent.name && ref.influenceTier === "dominant")) return null;
    const output = dominantOpponent.goals >= 3
      ? `${dominantOpponent.goals} goals`
      : dominantOpponent.gi >= 2
        ? `${dominantOpponent.gi} goal involvements`
        : `${Number(dominantOpponent.rating).toFixed(1)} rating`;
    return pickStable([
      `${dominantOpponent.name}'s ${output} made the game harder for this player's side, but the individual judgement still comes from how they coped with their own moments.`,
      `The opposition had a clear driver in ${dominantOpponent.name}, which raised the pressure around this player without making every mistake automatically theirs.`,
      `${dominantOpponent.name} tilted the match state, so this player spent more time reacting to pressure than they would in a balanced game.`,
      `A performance like ${dominantOpponent.name}'s changes the conditions around everyone nearby; for this player, it explains pressure rather than replacing the individual evidence.`,
      `${dominantOpponent.name}'s influence is useful background: it made the night harder, but this player's own actions still decide the tone.`,
      `The game leaned towards ${dominantOpponent.name} at key moments, which gives this player's rating some pressure context without turning it into a direct blame line.`,
    ], "matchDominantOpponentContext", player?.id, w?.date, dominantOpponent.name, output);
  })();
  if (dominantOpponentLine) contextSupportLines.push(dominantOpponentLine);

  if (topAward) {
    // Awards: lead with the honour — but if rating is very poor, acknowledge the paradox
    const honour = assess === "Player of game" ? "Player of the game" : "Best player on the team";
    if (poor && gi >= 1)  lines.push(`${honour} — got on the scoresheet and stood out enough to earn the award, but a ${r} rating suggests it was far from their best. Best of a difficult bunch on the night`);
    else if (poor)        lines.push(`${honour} — but a ${r} rating tells you this was relative. The bar was low and they cleared it, even if the performance itself left a lot to be desired`);
    else if (g >= 3 && result==="Win")
      lines.push(`${honour} — dominated from start to finish with ${g} goals${a>0?` and ${a} assist${a>1?"s":""}`:""}`);
    else if (g >= 3 && result==="Loss" && pos==="attacker")
      lines.push(`${honour} — ${g} goals in a losing cause. Did everything an attacker could possibly do. The team couldn't hold up their end of the bargain`);
    else if (g >= 3 && result==="Loss" && pos==="defender")
      lines.push(`${honour} — ${g} goals from a defender is almost unheard of. The concession column is a separate conversation, but the attacking output was sensational`);
    else if (g >= 3 && result==="Loss")
      lines.push(`${honour} — ${g} goals even in defeat. The individual level was exceptional even if the team fell short`);
    else if (g >= 3)
      lines.push(`${honour} — ${g} goals and an individual performance that stood head and shoulders above everyone else`);
    else if (gi >= 3 && result==="Win")
      lines.push(`${honour} — deeply involved in ${gi} goals, pulling the strings all night`);
    else if (gi >= 3 && pos==="attacker")
      lines.push(`${honour} — ${gi} goal involvements even as the team fell short. The attack delivered. The defence didn't`);
    else if (gi >= 3)
      lines.push(`${honour} — ${gi} goal involvements even in a losing effort. The individual was exceptional`);
    else if (g >= 1)
      lines.push(`${honour} — led by example with a goal${a>0?" and assists":""} and an all-round commanding presence`);
    else if (pos === "defender") lines.push(`${honour} — marshalled the defence and shut down every threat`);
    else                  lines.push(`${honour} — controlled the game through movement, work rate, and composure`);

  } else if (topPerf) {
    // Top Performance: positive but rating still matters
    if (poor && gi >= 2)  lines.push(`The numbers say top performance — ${gi} involvements — but a ${r} rating suggests quality was inconsistent. Had moments of brilliance surrounded by lapses`);
    else if (poor)        lines.push(`A top performance in terms of effort and intent — but a ${r} rating shows the execution wasn't consistently there`);
    else if (gi >= 4)     lines.push(`A top performance — relentless all night with ${g} goals and ${a} assists`);
    else if (gi >= 2)     lines.push(`A top performance — ${g > 0 && a > 0 ? `${g} goal${g>1?'s':''} and ${a} assist${a>1?'s':''}` : `${gi} goal involvement${gi>1?'s':''}`} and drove the team forward`);
    else if (errors > 0)  lines.push(`A top performance in most areas — though gave away ${errors === 1 ? "an error" : errors + " errors"}`);
    else                  lines.push(`A top performance — did everything right and made the team better for being in it`);

  } else if (goodPerf) {
    // Good assessment — but rating is a hard filter that cannot be ignored.
    // A poor rating means the intent was there but the execution wasn't.

    // ── veryPoor rating (< 5.0) overrides all positive framing ──
    if (veryPoor && gi >= 3)
      lines.push(`The numbers suggest a good game — ${gi} goal involvements — but a ${r} rating tells a harder truth. The contribution came in moments rather than consistently. Errors, lapses, or poor decisions in between dragged the overall level down significantly`);
    else if (veryPoor && gi >= 1)
      lines.push(`Assessed as good and got on the scoresheet — but a ${r} rating is difficult to look past. The effort and intent were evident, yet the overall level of performance was well below what the assessment implies`);
    else if (veryPoor && pos === "defender")
      lines.push(`The assessment reflects the effort at the back — but a ${r} rating says the execution wasn't there. Some good moments mixed with too many lapses to call it a genuinely good night`);
    else if (veryPoor)
      lines.push(`The basis of a good game was there — the intent and attitude earned the assessment — but a ${r} rating can't be ignored. More went wrong than right, even if the effort was never in question`);

    // ── poor rating (< 5.5) — honest but not as stark ──
    else if (poor && gi >= 2)
      lines.push(`Got involved — ${gi} goal involvements — but a ${r} rating suggests the quality in between the contributions wasn't there. Patches of good work undermined by the moments in between`);
    else if (poor && gi === 1 && mwg)
      lines.push(`Scored the match-winner — and that moment alone justifies the assessment. But a ${r} rating shows it wasn't a complete performance. Did enough when it counted`);
    else if (poor && gi === 1)
      lines.push(`One involvement and a ${r} rating — the effort was visible but it never really translated. Assessed as good based on attitude and work, not on the overall level`);
    else if (poor && gi === 0 && pos === "defender")
      lines.push(`Defensively assessed as good but the ${r} rating says it wasn't a clean night at the back — covered the groundwork without the execution matching the intent`);
    else if (poor)
      lines.push(`Assessed as good — and the effort was there — but a ${r} rating shows the performance didn't back it up overall. More went wrong than right on the night`);

    // ── Solid/great rating — standard positive framing, result-aware ──
    else if (g >= 3 && result === "Win")  lines.push(`A good night — ${g} goals is a strong personal return and the team felt the benefit`);
    else if (g >= 3 && bigLoss && pos === "attacker")
      lines.push(`${g} goals and the defence still couldn't hold the result — the individual output was exceptional. ${great?"An 8.6 individual showing":"A fine personal return"} in a game the team let slip around them`);
    else if (g >= 3 && bigLoss && pos === "defender")
      lines.push(`${g} goals from the back is extraordinary — but the team conceded heavily too, and that falls partly on this position. The attacking contribution was there; the defensive end less so`);
    else if (g >= 3 && bigLoss && pos === "midfielder")
      lines.push(`${g} goals in a heavy defeat — remarkable output, but a midfielder's job runs both ways and the team couldn't be kept in it`);
    else if (g >= 3 && bigLoss)
      lines.push(`${g} goals in a losing effort — an impressive individual return in a game where the team couldn't hold up their end`);
    else if (g >= 3 && result === "Loss" && pos === "attacker")
      lines.push(`Did everything an attacker can do — ${g} goals — but the team still came up short. Almost dragged them over the line single-handedly`);
    else if (g >= 3 && result === "Loss" && pos === "defender")
      lines.push(`${g} goals from a defender is extraordinary. The attacking side of the game was exceptional — the defensive end tells a different story`);
    else if (g >= 3 && result === "Loss")
      lines.push(`${g} goals but the team still lost — a powerful individual showing that couldn't quite change the outcome`);
    else if (g >= 3)
      lines.push(`A good night — ${g} goals is a strong personal return`);
    else if (g >= 2 && a >= 1 && result === "Win")
      lines.push(`A good showing — ${g} goals and ${a} assist${a>1?"s":""} reflect a well-rounded contribution`);
    else if (g >= 2 && a >= 1 && result === "Loss" && pos === "attacker")
      lines.push(`${g} goals and ${a} assist${a>1?"s":""} — the attack did its job. The team as a whole couldn't convert that into a result`);
    else if (g >= 2 && a >= 1 && result === "Loss")
      lines.push(`${g} goals and ${a} assist${a>1?"s":""} in defeat — the individual contribution was there even if the collective wasn't`);
    else if (g >= 2 && a >= 1)
      lines.push(`A good showing — ${g} goals and ${a} assist${a>1?"s":""} reflect a well-rounded contribution`);
    else if (a >= 3)
      lines.push(`A good performance — the ${a} assists tell the story of a player who linked well and created throughout`);
    else if (gi >= 2 && result === "Win")
      lines.push(`A good game — involved in ${gi} goals and consistent throughout`);
    else if (gi >= 2 && result === "Loss" && pos === "attacker")
      lines.push(`Involved in ${gi} goals but couldn't pull the team over the line — did the attacker's job, the rest of the team couldn't match it`);
    else if (gi >= 2 && result === "Loss")
      lines.push(`Involved in ${gi} goals but on the losing side — did enough individually, the team as a whole didn't`);
    else if (gi >= 2)
      lines.push(`A good game — involved in ${gi} goals throughout`);
    else if (g === 1 && mwg)        lines.push(`A good performance capped with the match-winner — stepped up when it mattered`);
    else if (gi === 1 && great)     lines.push(`A good showing — one direct contribution and plenty of unseen work that kept the rating high`);
    else if (gi === 1)              lines.push(`A good showing — one direct contribution and plenty of work that didn't show in the stats`);
    else if (gi === 0 && great && pos === "defender") lines.push(`A good defensive display — disciplined, organised, and rarely beaten. The clean defensive work was the contribution tonight`);
    else if (gi === 0 && great)     lines.push(`Nothing on the scoresheet but the work rate and involvement earned the good assessment — rated ${r} for a reason`);
    else if (gi === 0 && solid && pos === "defender") lines.push(`Did the defensive job — the assessment reflects the effort and organisation even without any attacking output`);
    else if (gi === 0 && solid)     lines.push(`No goals or assists but the effort and movement earned a decent assessment — the contribution went beyond the scoresheet`);
    else if (pos === "defender")    lines.push(`A decent defensive display — organised and dependable without being spectacular`);
    else                            lines.push(`A steady showing — the effort was there even if the output wasn't`);

  } else if (avgPerf) {
    // Average: honest, not harsh — stats are acknowledged but qualified
    if (!defensiveErrorOpening && poor && errors > 0 && pos === "defender" && side === "More" && conceded >= 5) {
      lines.push(`The assist gives the entry one positive, but the overall game was below the level expected: extra player, ${conceded} conceded, and a mistake that directly added to the damage.`);
    } else if (!defensiveErrorOpening && poor && errors > 0) {
      lines.push(`The direct contribution helps a little, but the costly error and low rating keep this firmly in difficult-performance territory.`);
    } else if (gi >= 4) {
      // High stats but average rating — impressive numbers, inconsistent overall game
      if (result === "Loss") lines.push(`Managed to rack up ${g > 0 ? `${g} goal${g>1?"s":""}` : ""}${g>0&&a>0?" and ":""}${a > 0 ? `${a} assist${a>1?"s":""}` : ""} but the overall performance was patchy — the numbers flatter slightly${bigLoss ? " and the team were well beaten regardless" : ""}`);
      else lines.push(`Put up the numbers — ${gi} goal involvements — but the performance level across the game was only average. Had quiet spells that kept the rating down`);
    } else if (gi >= 2) {
      if (result === "Loss") lines.push(`Chipped in with ${gi} goal involvements but couldn't lift the performance to match. Decent contributions in a game that got away from the team`);
      else lines.push(`A middle-of-the-road night — ${g > 0 && a > 0 ? `${g} goal${g>1?'s':''} and ${a} assist${a>1?'s':''}` : gi > 0 ? `${gi} involvement${gi>1?'s':''}` : 'some involvement'} but didn't fully stamp an authority on the game`);
    } else if (defensiveErrorOpening && gi <= 1) {
      // The opening already covers the assist/error balance for this kind of review.
    } else if (gi === 1 && poor && errors > 0) {
      lines.push(`Got one involvement${g===1?" - scored":" - assisted"}, but the rating and costly error keep the review below solid.`);
    } else if (gi === 1) {
      if (g === 1 && mwg) lines.push(`Scored the match-winner 🥇 — that one goal was everything, even if the rest of the game was largely anonymous. Average overall but delivered the decisive moment`);
      else lines.push(`Got one involvement${g===1?" — scored":" — assisted"} but was largely anonymous outside of it. An average outing that left more to be desired`);
    } else if (pos === "defender") {
      lines.push(`A forgettable night at the back — did enough to stay out of trouble without really commanding the defence`);
    } else {
      lines.push(`Went through the motions — present in the game but never really got a grip on it. An average showing with little to highlight`);
    }

  } else if (belowPerf) {
    // Below Average: honest and direct — stats mentioned but undermined
    if (gi >= 2) lines.push(`The numbers look okay on the surface — ${gi} goal involvements — but the overall performance was below the expected standard. A lot was left on the pitch`);
    else if (errors > 0) lines.push(`A difficult night — made ${errors === 1 ? "a costly error" : `${errors} costly errors`} and couldn't find a way to compensate with positive contributions`);
    else if (g === 1 && mwg) lines.push(`Scored the match-winner 🥇 — and almost nothing else. The goal mattered but the performance around it was well below par`);
    else if (g === 1) lines.push(`Scored, which counts for something, but the rest of the performance was below par. Didn't influence the game the way the team needed`);
    else if (pos === "defender" && conceded !== null && conceded >= 5)
      lines.push(`A below-par night at the back — the team conceded ${conceded} and this player couldn't impose the defensive standards expected of the position`);
    else if (isScorer && g === 0)
      lines.push(`Below par and goalless — for a player whose purpose is to score, a blank sheet with a poor performance is a difficult combination`);
    else lines.push(`A night to forget — below their standard and never quite got into the game. The team deserved more from this position`);

  } else {
    // Fallback (shouldn't be hit often)
    lines.push(gi >= 2
      ? `Involved in ${gi} goal${gi>1?"s and assists":""} — a reasonable enough night`
      : `Took part without making a huge mark on the game`);
  }

  // ── Middle: qualifiers that modify the opening ──

  // ── Notes-aware contextual opener — rusty/first game back/saves ──
  const assessmentScoreLine = (() => {
    if (!result || !Number.isFinite(Number(r))) return null;
    const scoreStr = (teamGoals > 0 && conceded !== null) ? `${teamGoals}-${conceded}` : "";
    const tightRespectable = result === "Loss" && !bigLoss && (avgPerf || goodPerf) && r >= 5.5;
    const heavyButDecent = result === "Loss" && bigLoss && contextOutnumbered && r >= 5.5 && r < 6.4;
    const lowAssessmentButUseful = belowPerf && gi >= 1 && r >= 5.4;

    if (heavyButDecent) {
      return pickStable([
        `Taken together, the assessment and the scoreline make this more respectable than it first looks. In a shorthanded ${scoreStr || "heavy defeat"}, a rating around ${r} suggests they were still doing some useful work inside a bad team result.`,
        `The result was ugly, but the rating is not a disaster in that context. With fewer bodies and a heavy scoreline, this sits closer to a battled-through performance than a complete individual failure.`,
        `The scoreline lowers the ceiling, but it also explains why a ${r} can be decent enough: the team situation was difficult before judging the player on their own.`,
        `A ${r} in this kind of shorthanded loss needs a careful read. It is not a glowing mark, but it does suggest useful work survived inside a match that was already tilting against the team.`,
        `The team context is doing a lot of work here. Fewer bodies and a heavy scoreline make the rating less about one clean mistake and more about coping under pressure.`,
        `This sits closer to damage limitation than a normal below-average display. The score was rough, but the individual mark suggests they were not simply swept away.`,
      ], "matchAssessmentHeavyButDecent", player?.id, w?.date, r, scoreStr);
    }
    if (tightRespectable) {
      return pickStable([
        `The assessment and result sit together here: losing ${scoreStr || "a close game"} keeps it from sounding too positive, but the rating suggests a fair, usable performance rather than a poor one.`,
        `The defeat keeps the tone measured, but the rating stops it becoming harsh. This reads like a useful display in a game that slipped away.`,
        `A loss does not automatically make this poor. The scoreline adds disappointment, while the mark points to a performance with some value in it.`,
        `The result went the wrong way, but the individual rating sits in a more respectable place. This needs balance rather than a blunt losing-team judgement.`,
      ], "matchAssessmentTightRespectable", player?.id, w?.date, r, scoreStr);
    }
    if (lowAssessmentButUseful) {
      return pickStable([
        `Even with the lower assessment, the direct contribution matters. It was not a clean all-round game, but there was still a useful moment in it.`,
        `The assessment stays cautious, but the goal involvement prevents this from being written off completely.`,
        `There was something useful inside the lower mark. The performance was uneven, but it still produced a moment the team could use.`,
        `This is one of those mixed entries: the assessment points down, but the direct contribution pulls the performance back up a little.`,
      ], "matchAssessmentLowUseful", player?.id, w?.date, r, gi);
    }
    return null;
  })();
  if (assessmentScoreLine) lines.push(assessmentScoreLine);

  const evidenceLine = (() => {
    const ratingLabel = Number.isFinite(matchContext.rating) ? matchContext.rating.toFixed(1) : null;
    const avgLabel = matchContext.teamAverage !== null ? matchContext.teamAverage.toFixed(1) : null;
    const steadyRelativeToTeam = matchContext.aboveTeamAverage || (matchContext.teamRank > 0 && matchContext.teamRank <= 2 && matchContext.teamSize >= 4);
    const defensiveEvidence = psig.notBlame || psig.importantBlocks || psig.intercepted || psig.positioning || psig.clearances || blocks > 0;
    const weakScoreButNotCollapsed = ratingLabel && matchContext.rating >= 5.5 && matchContext.rating < 6.3;

    if (matchContext.belowTeamAverage && matchContext.rating < 5.5 && avgLabel) {
      return pickStable([
        `Compared with the team average of ${avgLabel}, this was clearly below the group level. The rating points to a bad individual night, not just a slightly quiet one.`,
        `The team comparison is blunt: ${ratingLabel || "the rating"} sits a long way under the side's ${avgLabel} average, so this needs a properly critical read.`,
        `This was not a small dip below the team level. Against a side average of ${avgLabel}, the individual mark shows a poor performance.`,
        `Others found far more in the same match. The gap to the team average of ${avgLabel} makes the individual performance look clearly below standard.`,
      ], "matchEvidencePoorBelowTeamAverage", player?.id, w?.date, avgLabel, ratingLabel);
    }

    if (pos === "defender" && matchContext.heavyConcession && defensiveEvidence && steadyRelativeToTeam) {
      return pickStable([
        `The ${conceded} conceded cannot be ignored, but this does not read as one defender falling apart. Their defensive actions and ${ratingLabel}${avgLabel ? ` against a team level of ${avgLabel}` : ""} make it feel more like a team-under-pressure problem.`,
        `${conceded} conceded is still a major part of the story, but the individual performance keeps it nuanced. The rating and defensive actions point to resistance inside a struggling team shape.`,
        `The scoreline is harsh on the defence, but this player's own entry is not a simple collapse. The blocks, positioning or reads give it a more balanced feel.`,
        `This looks more like a defender trying to manage a team problem than one player causing the team problem. The rating sits high enough to keep that distinction clear.`,
      ], "matchEvidenceHeavyConcessionSteady", player?.id, w?.date, ratingLabel, avgLabel, conceded);
    }
    if (pos === "defender" && matchContext.heavyConcession && defensiveEvidence && weakScoreButNotCollapsed) {
      return pickStable([
        `A ${ratingLabel} is just below average rather than a disaster. The blocks, interceptions or positioning make the heavy concession total feel more like pressure around them than proof they defended badly throughout.`,
        `The rating is low, but not a collapse. With defensive actions in the performance, this feels more like a player battling through pressure than someone being beaten every time.`,
        `There is a difference between a poor team concession number and a player having no defensive value. The blocks, reads or positioning keep that difference visible.`,
        `The heavy concession total explains why the mark is held down, but the defensive details stop it becoming a blanket criticism.`,
      ], "matchEvidenceHeavyConcessionWeakButDefensive", player?.id, w?.date, ratingLabel, conceded);
    }
    if (pos === "defender" && matchContext.heavyConcession && contextOutnumbered) {
      return pickStable([
        `Conceding ${conceded} from a defensive position is still part of the story, but doing it while shorthanded changes the reading: fewer bodies means more overloads, more recovery runs, and more situations that are not clean individual duels.`,
        `The shorthanded context matters most for defenders. With fewer bodies, every runner creates a chain reaction, so ${conceded} conceded cannot be judged like a normal equal-numbers game.`,
        `A defender in an outnumbered side is constantly choosing which fire to put out. That does not remove responsibility, but it does explain why the night became so stretched.`,
        `The concession number is ugly, but fewer players means the defensive workload was multiplied before any individual duel is judged.`,
      ], "matchEvidenceShorthandedDefender", player?.id, w?.date, conceded);
    }
    if (gi === 0 && weakScoreButNotCollapsed && (psig.workedHard || psig.pressedWell || psig.trackedBack || psig.linkUp || psig.goodTouch || defensiveEvidence)) {
      return pickStable([
        `With no goals or assists, the rating has to come from the less obvious work: movement, pressing, tracking back, touches, blocks, or how they fitted into the team shape.`,
        `The stat line is empty, so the work around it matters more. The rating is built from involvement, effort and small actions rather than obvious end product.`,
        `No direct output means the details matter more: how often they helped the team progress, recover, press or hold its shape.`,
        `This is a context-heavy rating. Without goals or assists, the useful parts have to come from involvement, off-ball work and the smaller actions around the game.`,
      ], "matchEvidenceNoGiUseful", player?.id, w?.date, ratingLabel);
    }
    if (matchContext.belowTeamAverage && !belowPerf && avgLabel) {
      return pickStable([
        `Compared with their own side's average of ${avgLabel}, this was a little under the team level, so the issue is where the influence dropped.`,
        `The team average gives a useful check here. This was not miles off, but it did sit below the group standard, so something was missing.`,
        `Against a team level of ${avgLabel}, the individual mark sits slightly down. That suggests the issue was influence rather than just the result.`,
        `The comparison with the team matters: others found a little more in the same game, so the praise should stay measured rather than overly generous.`,
      ], "matchEvidenceBelowTeamAverage", player?.id, w?.date, avgLabel, ratingLabel);
    }
    if (steadyRelativeToTeam && result === "Loss" && avgLabel && !topAward) {
      return pickStable([
        `Relative to the rest of the side, this held up reasonably well: ${ratingLabel || "the rating"} sat close to or above the team average of ${avgLabel}, even though the result went against them.`,
        `The result was poor, but the team comparison softens the individual read. They were around the group level rather than clearly below it.`,
        `This was not the reason the side lost. The rating sits close enough to the team average of ${avgLabel} to make it more about context than blame.`,
        `Inside the losing team, this was one of the steadier entries. Not dominant, but not one that should be dragged down only by the result.`,
      ], "matchEvidenceSteadyInLoss", player?.id, w?.date, avgLabel, ratingLabel);
    }
    return null;
  })();
  if (evidenceLine) lines.push(evidenceLine);

  if (sig.firstGameBack || sig.rusty) {
    if (sig.gotBetter)
      lines.push(`First game back and the rustiness showed early — but they found their feet as the game went on, which is the main thing.`);
    else if (sig.madeSaves)
      lines.push(`First game back and contributed in multiple ways despite the rustiness — including time in net when it mattered.`);
    else
      lines.push(`First game back in a while — the rustiness was visible but the effort was clearly there throughout.`);
  }
  if (sig.madeSaves && !sig.firstGameBack && !sig.rusty) {
    lines.push(`Stepped in to play keeper and made some important saves — one of those nights where everyone has to do a bit of everything.`);
  }

  // ── Position + playstyle context ──
  // Only fire one of these — pick the most relevant
  const posPlayLine = (() => {
    // Scorer playstyle + 0 goals
    if (isScorer && g === 0 && gi === 0 && !belowPerf)
      return pos === "attacker"
        ? `For a player whose game is built around scoring, a blank night in front of goal is something to address.`
        : `The scoring instinct was missing tonight — someone who makes their mark in front of goal came up empty.`;
    if (isScorer && g === 0 && gi === 0 && belowPerf)
      return `The goals weren't there and neither was the performance — a rare night where the scorer's touch deserted them entirely.`;

    // Scorer playstyle + hat-trick or big haul
    if (isScorer && g >= 3)
      return `Doing exactly what the playstyle demands — ${g} goals is precisely the kind of night that defines this player.`;
    if (isScorer && g >= 2 && result === "Win")
      return `The scorer's instinct delivered again — the goals came at the right moments and the team benefited.`;

    // Creator playstyle + 0 assists + low involvement
    if (isCreator && a === 0 && gi === 0)
      return `The creative influence was absent tonight — a player whose value lies in unlocking others couldn't find their rhythm.`;
    if (isCreator && a >= 2)
      return `The creative game was on show — the assists reflect a player who finds others and makes the team tick.`;
    if (isCreator && a >= 1 && g >= 1)
      return `Contributed at both ends — the creative and goalscoring sides of the game both showed up.`;

    // Defender specific
    if (pos === "defender" && conceded !== null && conceded >= 7 && result === "Loss") {
      const defensiveEvidence = psig.notBlame || psig.importantBlocks || psig.intercepted || psig.positioning || psig.clearances || blocks > 0;
      if (defensiveEvidence || matchContext.aboveTeamAverage)
        return `The team conceding ${conceded} is heavy context, but the individual picture is more nuanced: there was defensive work and the rating did not collapse. This is not automatically a bad defensive display.`;
      if (contextOutnumbered)
        return `As a defender, conceding ${conceded} sits heavily, but being shorthanded means the defensive workload was stretched before individual mistakes are even considered.`;
      return `As a defender, a night where the team concedes ${conceded} sits heavily — regardless of what went well elsewhere.`;
    }
    if (pos === "defender" && conceded !== null && conceded <= 2 && result === "Win")
      return `Defensively, this was the kind of performance defenders are built for — kept things tight when it mattered.`;
    if (pos === "defender" && conceded !== null && conceded === 0)
      return `A clean sheet — the foundation of a good defensive performance. The back line held firm.`;
    if (pos === "defender" && isDefensive && errors > 0)
      return `For a player whose game is built around winning the ball and staying organised, an error leading to a goal is a contradiction of everything the playstyle stands for.`;

    // Destroyer / defensive midfielder playstyle + errors
    if (isDefensive && errors > 0 && pos !== "attacker")
      return `The defensive playstyle is built on discipline and winning the ball — an error leading to a goal runs counter to everything that makes this player effective.`;

    // Physical / engine playstyle
    if (isPhysical && workedHardSignal && result === "Loss")
      return `The engine kept running even in defeat — the work rate never dropped even when the result was going against them.`;

    // Inconsistent playstyle — contextualise the variance
    if (isInconsistent && (elite || great))
      return `This was the version of this player that the group needs more often — the raw talent was on full display tonight.`;
    if (isInconsistent && (poor || veryPoor))
      return `The inconsistency that's a known part of this player's game showed tonight — the potential is there, but so is the unpredictability.`;

    // Dribbler + flair
    if (isDribbler && flair >= 2)
      return `The direct, skilful side of the game was on show — the dribbling and flair moments are what this player brings to the group.`;

    return null;
  })();
  if (posPlayLine) lines.push(posPlayLine);

  // ── Physique context line ──
  const physiqueLine = getPhysiqueMatchLine({
    height: player?.height,
    build: player?.build,
    ageAtGame,
    pos,
    attributeRatings: player?.attributeRatings,
    notes: `${w.playerNotes || w.notes || ""} ${w.matchDesc || ""}`,
    gameIndex,
    goals: g,
    assists: a,
  });
  if (physiqueLine) lines.push(physiqueLine);

  // Errors — split into pure errors, OGs, and pens from errorDetails
  // An OG or pen IS the error, so it replaces the generic line for that slot
  const pureErrors = errors - ownGoals - pensGiven; // errors that are plain "error leading to goal"

  if (!belowPerf) {
    // Own goals take priority in the error narrative
    if (ownGoals > 0 && topAward)
      lines.push(`An own goal was an unfortunate blot — but it couldn't overshadow an otherwise outstanding night.`);
    else if (ownGoals > 1)
      lines.push(`${ownGoals} own goals on the night — a miserable personal record that made a tough game harder.`);
    else if (ownGoals > 0 && pureErrors > 0)
      lines.push(`An own goal and ${pureErrors > 1 ? pureErrors + " further errors" : "another error"} — a costly combination that left the team chasing shadows.`);
    else if (ownGoals > 0) {
      if (sig.unluckyOG || /unlucky (with|about).*own goal|own goal.*unlucky|came from/i.test(w.notes||""))
        lines.push(`An own goal, though by all accounts an unlucky one — the kind of moment that can happen to anyone and says nothing about the performance.`);
      else
        lines.push(`An own goal — one of those moments that's hard to come back from mentally. The ball was in the wrong net.`);
    }

    // Penalties given (if not already combined with OG line)
    if (pensGiven > 1)
      lines.push(`Gave away ${pensGiven} penalties — reckless concessions that handed the opposition unnecessary chances.`);
    else if (pensGiven > 0 && bigLoss)
      lines.push(`Giving away a penalty in a game like this proved expensive — the opposition didn't waste it.`);
    else if (pensGiven > 0)
      lines.push(`Gave away a penalty — an avoidable moment that handed the opposition an opportunity.`);

    // Pure errors (not OG or pen) — language changes entirely based on whether the error
    // stands out from an otherwise good performance or compounds an already poor one
    if (pureErrors > 1) {
      if (elite || great)
        lines.push(`${pureErrors} errors led to goals — the only real blots on what was otherwise an exceptional performance.`);
      else if (solid)
        lines.push(`${pureErrors} errors directly led to goals — costly lapses in an otherwise solid showing.`);
      else if (poor)
        lines.push(`${pureErrors} errors on top of an already difficult night — compounding what was a thoroughly poor performance.`);
      else
        lines.push(`${pureErrors} errors led to goals — contributing to what was a below-par outing overall.`);
    } else if (pureErrors > 0 && ownGoals === 0 && pensGiven === 0) {
      if (elite)
        lines.push(`One error cost the team a goal — the only real blemish on an otherwise outstanding performance.`);
      else if (great)
        lines.push(`One error cost the team a goal — a minor blot on an otherwise excellent night.`);
      else if (solid)
        lines.push(`One error cost the team a goal — a lapse that is the only real blemish on an otherwise good performance.`);
      else if (poor)
        // Poor rating — the error is one of many problems, not the only blemish
        lines.push(`An error that led to a goal — another difficult moment in what was already a tough night.`);
      else
        // Average — honest but not harsh
        lines.push(`One error cost the team a goal — a lapse that sums up a night where nothing quite came together.`);
    } else if (pureErrors > 0) {
      if (poor)
        lines.push(`A further error on top of everything else — compounding a difficult night.`);
      else
        lines.push(`A further error on top of everything else — the one thing to correct going forward.`);
    }
  }

  // Bad fouls
  if (badFouls.length > 1) {
    lines.push(`${badFouls.length} bad fouls on the night — reckless challenges that put the team under pressure and could have been costly.`);
  } else if (badFouls.length > 0) {
    const named = badFouls.filter(f=>f.targetName&&f.targetName.trim());
    if (named.length > 0) lines.push(`A reckless foul on ${named[0].targetName} — the kind of challenge that lets the team down.`);
    else lines.push(`A bad foul on the night — the sort of moment that can shift momentum entirely.`);
  }

  // Blocks (defenders)
  if (blocks > 0 && pos === "defender") {
    lines.push(`Made ${blocks} decisive block${blocks>1?"s":""} to keep the team in the game.`);
  }

  // ── Flair — describe specifically what was done if detail is available ──
  if (flair > 0) {
    // Build a human-readable description of what the flair moments actually were
    const flairDetails = w.flairDetails || [];
    const goalDetails  = w.goalDetails  || [];

    // Collect all named flair types — from flairDetails + infer from goalDetails flair goals
    const allFlair = [...flairDetails];
    // goalDetails flair-type goals also count as flair moments — add them if not already covered
    goalDetails.forEach(gd => {
      if (!gd || !gd.type) return;
      const gt = GOAL_TYPES.find(t => t.id === gd.type);
      if (gt && gt.flair && !allFlair.some(f => f.type === gd.type)) {
        allFlair.push({ type: gd.type, fromGoal: true });
      }
    });

    // Map types to readable phrases
    const FLAIR_PHRASES = {
      "chip":          "a chip",
      "longrange":     "a long-range effort",
      "backheel":      "a backheel",
      "volley":        "a volley",
      "dribble_goal":  "a dribble goal",
      "megs_goal":     "a megs goal",
      "rabona":        "a rabona",
      "overhead":      "an overhead kick",
      "direct_corner": "a direct corner",
      "own_half":      "a goal from their own half",
      "skill":         "a skill move",
      "megs":          "a nutmeg",
      "dribble":       "a dribble run",
      "top_assist":    "a top assist",
      "cutback":       "a cutback",
      "layoff":        "a layoff",
      "no_look":       "a no-look pass",
      "flick":         "a flick-on",
      "generic":       "a flair moment",
    };

    // Build readable list from the first 3 named types
    const named = allFlair
      .filter(f => f && f.type && f.type !== "generic" && FLAIR_PHRASES[f.type])
      .slice(0, 3)
      .map(f => FLAIR_PHRASES[f.type]);

    // Deduplicate — if same type twice say "two chip goals" not "a chip, a chip"
    const counted = {};
    allFlair.forEach(f => {
      if (f && f.type) counted[f.type] = (counted[f.type]||0) + 1;
    });
    const namedCounted = Object.entries(counted)
      .filter(([t]) => t !== "generic" && FLAIR_PHRASES[t])
      .map(([t, n]) => n > 1 ? `${n === 2 ? "two" : n === 3 ? "three" : n} ${FLAIR_PHRASES[t]}${n>1?"s":""}` : FLAIR_PHRASES[t])
      .slice(0, 3);

    const flairDesc = namedCounted.length > 0
      ? namedCounted.length === 1 ? namedCounted[0]
        : namedCounted.length === 2 ? `${namedCounted[0]} and ${namedCounted[1]}`
        : `${namedCounted.slice(0,-1).join(", ")} and ${namedCounted[namedCounted.length-1]}`
      : null;

    const genericCount = flair - (allFlair.filter(f=>f&&f.type&&f.type!=="generic").length);

    if (flair > 0 && (topAward || topPerf || goodPerf)) {
      if (flairDesc) {
        // Don't call skill moves "showboating" — only use show language for actual tricks
        const isOnlySkillGoals = allFlair.every(f => f && ['long_range','header','volley','free_kick','penalty'].includes(f.type));
        if (isOnlySkillGoals)
          lines.push(`Added ${flairDesc} to the performance ✨ — the quality was there when it mattered.`);
        else
          lines.push(`Added ${flairDesc} to the performance ✨ — never shy about entertaining.`);
      } else {
        const showPhrases = [
          `Threw in ${flair === 1 ? "a moment of flair ✨" : `${flair} flair moments ✨`} — always looking to add something extra.`,
          `${flair > 1 ? `${flair} moments of individual quality` : "A moment of individual quality"} ✨ — the creativity is always there.`,
          `Brought some entertainment to the evening ✨ — the skill is never far from the surface.`,
          `Never content with just the basics — a touch of flair ✨ to go with the hard work.`,
        ];
        lines.push(showPhrases[Math.floor(Date.now()/1000) % showPhrases.length]);
      }
    } else if (flair > 0 && avgPerf) {
      if (flairDesc)
        lines.push(`${flair === 1 ? "One moment stood out" : "A few moments stood out"} — ${flairDesc} showed the creative side even if the consistency wasn't always there ✨.`);
      else
        lines.push(`Added ${flair === 1 ? "a flair moment ✨" : `${flair} flair moments ✨`} — the creativity was there even if the consistency wasn't.`);
    } else if (flair > 0 && belowPerf) {
      if (flairDesc) {
        const isSkillGoalOnly2 = allFlair.every(f => f && ['long_range','header','volley','free_kick','penalty'].includes(f.type));
        if (isSkillGoalOnly2)
          lines.push(`${flairDesc.charAt(0).toUpperCase() + flairDesc.slice(1)} was the one bright moment ✨ — but it wasn't enough to lift an otherwise difficult night.`);
        else
          lines.push(`${flairDesc.charAt(0).toUpperCase() + flairDesc.slice(1)} was the highlight ✨ — but the creativity alone couldn't rescue a poor performance.`);
      } else {
        lines.push(`${flair === 1 ? "One standout moment ✨" : `${flair} standout moments ✨`} in an otherwise forgettable showing — the flashes were there but couldn't rescue the night.`);
      }
    }
  }

  // ── Closing: result context ──
  const resultLine = (() => {
    if (!result) return null;

    const scoreStr = (w.teamGoals>0 && w.conceded!==null) ? ` (${w.teamGoals}–${w.conceded})` : "";
    const morePlay = side === "More"; // had MORE players — advantage

    // How close was the result? For wins/losses, margin tells us if advantage was used well
    const margin = (w.teamGoals||0) - (w.conceded||0);
    const closeGame = Math.abs(margin) <= 3;
    const convincing = Math.abs(margin) >= 5;
    const resultPick = (options, key, ...extraSeed) => pickStable(options, key, player?.id, w?.date, result, scoreStr, ...extraSeed);

    if (result === "Win") {
      if (topAward) return null;
      // Shorthanded wins — against the odds
      if (bigWin && gi >= 2 && outnumbered) return `Dragged the shorthanded side to a dominant win${scoreStr} — an extraordinary performance that defied the numbers.`;
      if (outnumbered && gi >= 2)           return `Won${scoreStr} with fewer players — this player's ${gi} goal involvements were central to making the difference.`;
      if (outnumbered)                      return `The team ground out a win${scoreStr} despite being shorthanded. Hard earned and well deserved.`;
      if (morePlay && pos === "defender" && conceded >= 5 && (errors > 0 || poor))
        return resultPick([
          `The team still won${scoreStr}, but with the extra player and ${conceded} conceded, this defender's review has to stay critical rather than hiding behind the result.`,
          `The win helps the team record${scoreStr}, but it does not clean up the defensive performance: extra player, ${conceded} conceded, and too many avoidable moments.`,
          `Got the result${scoreStr}, but the extra-player advantage should have produced a cleaner defensive night than this.`,
        ], "matchResultMorePlayerDefensiveIssue", conceded, errors);
      // More players — expectation of winning, scrutinise how convincingly
      if (morePlay && convincing && gi >= 2) return `The numerical advantage was put to good use${scoreStr} — a dominant team effort backed up by a strong individual showing.`;
      if (morePlay && convincing)            return `Won convincingly${scoreStr} as expected with the extra player — the advantage was used well.`;
      if (morePlay && closeGame && gi >= 2)  return `Scraped the win${scoreStr} despite having more players — it was closer than it should have been, though this player did their part.`;
      if (morePlay && closeGame)             return `Won${scoreStr} but it was far too close given the numerical advantage. A hint of complacency in the team today.`;
      if (morePlay)                          return `Got the result${scoreStr} with the extra player — job done, though the margin of victory left something to be desired.`;
      // Even teams
      if (bigWin)                            return `Dominant win${scoreStr} — the team were in complete control from start to finish.`;
      return `Came out on the right side${scoreStr}.`;
    }

    if (result === "Loss") {
      if (bigLoss && outnumbered && topAward && gi >= 2)
        return resultPick([
          `Shorthanded and heavily beaten${scoreStr} - but this player still gave the side something to hold onto. Without that individual contribution, the gap could have looked even worse.`,
          `The team were outnumbered and well beaten${scoreStr}, but this was one of the performances that stopped the night becoming purely negative.`,
          `A heavy shorthanded defeat${scoreStr}, yet the individual output still stands out. The team result fell away around them rather than because of them.`,
          `The scoreline is rough, but the player did more than survive it. In a side with fewer bodies, that contribution carried real weight.`,
        ], "matchResultShorthandedTopOutput", gi);
      if (bigLoss && outnumbered && topAward)
        return resultPick([
          `A heavy defeat${scoreStr} with fewer players - this player was one of the few who still came out with credit, but there was too much around them to rescue.`,
          `Outnumbered and well beaten${scoreStr}, but the top award says they were still the side's clearest positive.`,
          `The team context was brutal: fewer players, heavy defeat, too much ground to cover. The individual award keeps their performance from being swallowed by that.`,
          `This was a standout inside a bad collective result. They could influence parts of the game, but not enough to carry the whole side.`,
        ], "matchResultShorthandedTopAward");
      if (bigLoss && outnumbered && pos === "defender")
        return resultPick([
          `Shorthanded and heavily beaten${scoreStr} - for a defender, that means constant overloads rather than clean one-v-one defending.`,
          `Defending with fewer bodies made the whole night unstable${scoreStr}. The scoreline hurts, but the context explains why the back line was stretched so often.`,
          `A heavy loss with fewer players is a brutal defensive assignment. Being overloaded is different from this player losing every duel.`,
          `The numbers were against the defence before the individual details are even judged. That does not excuse everything, but it changes the read of ${scoreStr}.`,
        ], "matchResultShorthandedDefender");
      if (bigLoss && outnumbered && pos === "attacker")
        return resultPick([
          `Shorthanded and heavily beaten${scoreStr} - with less cover behind them, the attack was always trying to compensate for a stretched team shape.`,
          `The attacking job became harder because the team was chasing the numbers problem behind the ball. In that context, the scoreline pulled everything down.`,
          `A heavy defeat with fewer bodies left the attack feeding off scraps and counters rather than a settled platform.`,
          `The forward work had to happen inside a side that was already stretched. That makes the final score part of the context, not the whole judgement.`,
        ], "matchResultShorthandedAttacker");
      if (bigLoss && outnumbered)
        return resultPick([
          `Shorthanded and heavily beaten${scoreStr} - the numbers problem shaped the game from the start.`,
          `The team were outnumbered and the scoreline eventually showed it${scoreStr}. Individual reviews need to be read through that pressure.`,
          `A heavy defeat with fewer players is rarely clean to analyse. The match kept creating overloads before individual moments could settle.`,
          `The side was chasing a numbers disadvantage all night, and ${scoreStr} reflects how much that wore them down.`,
        ], "matchResultShorthandedHeavyLoss");
      if (outnumbered && gi >= 2 && topAward)
        return resultPick([
          `Two things can be true: ${gi} involvements was excellent, and the shorthanded team still could not turn it into a result${scoreStr}.`,
          `With fewer players, ${gi} goal involvements gave the side a chance, but the team could not sustain enough around it${scoreStr}.`,
          `The player did plenty with limited support - ${gi} involvements in an outnumbered side is strong even in defeat${scoreStr}.`,
          `This was high output in difficult conditions: fewer bodies, less control, and still ${gi} direct involvements${scoreStr}.`,
        ], "matchResultShorthandedTopGi", gi);
      if (outnumbered && gi >= 2)
        return resultPick([
          `${gi} involvements with fewer players is a real contribution, even if the final result still went against them${scoreStr}.`,
          `The output was there despite the numbers disadvantage. The team just could not turn those moments into enough control${scoreStr}.`,
          `This was productive in a difficult setup: ${gi} goal involvements while playing shorthanded deserves context${scoreStr}.`,
          `The player found ways to affect the game, but an outnumbered side needs more than moments to survive${scoreStr}.`,
        ], "matchResultShorthandedGi", gi);
      if (outnumbered && topAward)
        return resultPick([
          `The best player on a shorthanded side that still lost${scoreStr} - strong individually, but not enough collective support around it.`,
          `They stood out in a side playing with fewer bodies. That makes the loss frustrating rather than a mark against the whole performance.`,
          `The team could not get there with fewer players, but this was still the clearest individual display on their side.`,
          `A top showing in an outnumbered team: enough to stand out, not enough to swing the result.`,
        ], "matchResultShorthandedTopAwardClose");
      if (outnumbered)
        return resultPick([
          `Shorthanded and couldn't get over the line${scoreStr} - a tough ask from the start.`,
          `The numbers disadvantage mattered. The team stayed in it for spells, but the lack of bodies eventually told${scoreStr}.`,
          `Playing with fewer bodies made every phase harder, and the result reflects that pressure${scoreStr}.`,
          `This was a difficult setup before judging any one performance: less cover, fewer options, more running${scoreStr}.`,
        ], "matchResultShorthandedLoss");
      // More players and still lost — no excuses
      if (morePlay && bigLoss && topAward)  return `Despite a standout individual showing, the team were heavily beaten${scoreStr} with the numerical advantage — the rest of the side didn't show up.`;
      if (morePlay && bigLoss)              return `Heavily beaten${scoreStr} despite having the numerical advantage — a performance without any real excuse. Completely off the mark.`;
      if (morePlay && !closeGame && topAward) return `This player did their bit but the team still lost${scoreStr} with more players — let down by those around them.`;
      if (morePlay && !closeGame)           return `Lost${scoreStr} with the extra player — that should simply not happen. The advantage was squandered entirely.`;
      if (morePlay && topAward)             return `Lost a close one${scoreStr} despite having more players — this player gave everything but the collective effort wasn't enough.`;
      if (morePlay)                         return `Lost a close one${scoreStr} despite having more players — the advantage counted for nothing in the end.`;
      // Shorthanded losses — context is crucial
      if (bigLoss && outnumbered && topAward && gi >= 2)
        return `Shorthanded and heavily beaten${scoreStr} — but this player carried the team on their back. Without that individual performance, it could have been far worse. The team ultimately fell apart around them.`;
      if (bigLoss && outnumbered && topAward)
        return `A heavy defeat${scoreStr} with fewer players — this player was the standout but couldn't carry the side alone. The team let them down.`;
      if (bigLoss && outnumbered && pos === "defender")
        return `Shorthanded and heavily beaten${scoreStr} — defending with fewer bodies is the hardest task in football. The scoreline was always going to be against them.`;
      if (bigLoss && outnumbered && pos === "attacker")
        return `Shorthanded and heavily beaten${scoreStr} — with less defensive cover, the attack couldn't compensate for the numbers disadvantage behind them.`;
      if (bigLoss && outnumbered)           return `Shorthanded and heavily beaten${scoreStr} — the numbers were always against them and the scoreline reflects that.`;
      if (outnumbered && gi >= 2 && topAward) return `Gave everything with fewer players — ${gi} involvements and still the team lost${scoreStr}. This player did all they could.`;
      if (outnumbered && gi >= 2)           return `Gave everything with fewer players — ${gi} involvements and still the team lost${scoreStr}. Nothing more could have been asked.`;
      if (outnumbered && topAward)          return `The best player on a shorthanded side that still lost${scoreStr} — outperformed everyone around them but it wasn't enough.`;
      if (outnumbered)                      return `Shorthanded and couldn't get over the line${scoreStr} — a tough ask from the start.`;
      // Even teams — position-aware
      if (bigLoss && topAward && pos === "attacker")
        return `Even an exceptional attacking display couldn't prevent a heavy defeat${scoreStr} — the attack held up, the defence didn't.`;
      if (bigLoss && topAward && pos === "defender") {
        if (psig.notBlame || psig.importantBlocks || psig.intercepted || matchContext.aboveTeamAverage)
          return `A standout showing inside a heavy defeat${scoreStr} — unusual for a defender, but it reads like they were fighting fires rather than causing them. The backline struggled collectively.`;
        return `A standout showing in some areas, but a heavy defeat${scoreStr} for a defender is difficult to fully look past — the backline ultimately failed the team.`;
      }
      if (bigLoss && topAward)              return `Even a standout individual showing couldn't stop a heavy defeat${scoreStr} — the team as a whole just weren't there.`;
      if (bigLoss && avgPerf && pos === "defender") {
        if (psig.notBlame || psig.importantBlocks || psig.intercepted || psig.positioning || matchContext.aboveTeamAverage)
          return `The team were heavily beaten${scoreStr}, but the player context matters: their defensive work reads as part of the resistance rather than the main problem. The concession total belongs to the team shape as much as the individual.`;
        return `The team were heavily beaten${scoreStr} — as a defender, conceding that many is the headline regardless of what happened elsewhere.`;
      }
      if (bigLoss && avgPerf && pos === "attacker")
        return `The team were well beaten${scoreStr} — in a defeat that heavy, the attack couldn't bridge the gap the defence created.`;
      if (bigLoss && avgPerf)               return `The team were well beaten${scoreStr} — in a defeat that heavy, individual numbers count for less.`;
      if (bigLoss && pos === "defender") {
        if (psig.notBlame || psig.importantBlocks || psig.intercepted || psig.positioning || matchContext.aboveTeamAverage)
          return `A heavy defeat${scoreStr}, but this was not a simple individual blame game. They made defensive actions inside a back line that was under too much pressure collectively.`;
        return `A heavy defeat${scoreStr} — the back line came undone and that sits with the defensive unit collectively.`;
      }
      if (bigLoss && pos === "attacker")    return `The scoreline${scoreStr} tells its own story — the attack gave it their best, the rest of the team couldn't hold it together.`;
      if (bigLoss)                          return `The scoreline${scoreStr} tells its own story — a result individual contributions couldn't change.`;
      if (topAward)                         return `Led from the front but the team still lost${scoreStr} — the performance deserved better than the result.`;
      if (avgPerf || belowPerf)             return `Ended on the wrong side of the result${scoreStr}.`;
      return `Gave it everything — just not enough${scoreStr}.`;
    }

    if (result === "Draw") {
      if (morePlay)                         return `Only a draw${scoreStr} with the extra player — the numerical advantage wasn't converted. That's a point dropped.`;
      if (outnumbered && gi >= 1)           return `Earned a draw${scoreStr} with fewer players — a resilient team performance.`;
      if (outnumbered)                      return `Held on for a draw${scoreStr} despite being shorthanded. A decent result all things considered.`;
      if (gi >= 2 && avgPerf)               return `Personal output in a game that ended all square${scoreStr} — the contribution was there, the overall performance less so.`;
      return `Honours even${scoreStr}.`;
    }

    return null;
  })();
  if (resultLine) lines.push(resultLine);

  // ── Signal-based game context lines ──
  // These add flavour based on the match description keywords
  const contextLine = (() => {
    // ── Weather / conditions ──
    if (sig.coldWeather && gi >= 2)
      return `Cold night, warm performance — contributing ${gi} times when conditions work against you takes something extra.`;
    if (sig.coldWeather && gi >= 1)
      return `Not easy to perform in cold conditions — still managed to get on the scoresheet.`;
    if (sig.coldWeather)
      return `Tough night in the cold — the conditions weren't kind to anyone, and the performance reflected that.`;
    if (sig.wetPitch && gi >= 2)
      return `Wet pitch, good numbers — getting ${gi} goal involvements on a difficult surface is no accident.`;
    if (sig.wetPitch && gi >= 1)
      return `Difficult conditions on a wet pitch — getting on the scoresheet takes extra quality when the footing isn't right.`;
    if (sig.wetPitch)
      return `The wet surface made life harder for everyone — rhythm and quality both suffered on the night.`;
    if (sig.windyWeather && gi >= 1)
      return `Tricky conditions with the wind — still managed to contribute when many couldn't.`;

    // ── Game quality / tempo ──
    if (sig.lowQuality && topAward)
      return `In a game that lacked quality all round, this player was the exception — stood clearly above the rest.`;
    if (sig.lowQuality && (goodPerf || topPerf) && gi >= 1)
      return `Not a great game by any measure — but this player rose above it, contributing when most couldn't find their rhythm.`;
    if (sig.lowQuality && avgPerf && gi >= 1)
      return `A game that lacked quality throughout — this player got involved but reflected the general standard of the night.`;
    if (sig.lowQuality)
      return `The overall quality of the game was poor — a reflection of a night where neither side could string things together.`;
    if (sig.slow && topAward)
      return `Slow game — but this player cut through the tedium when it mattered.`;
    if (sig.slow && gi >= 1)
      return `A slow game that never fully ignited — but this player found a way to leave a mark on it.`;
    if (sig.slow)
      return `A slow, low-energy game that was hard to impose yourself on — the performance reflected the pace of the night.`;

    // ── Momentum shifts ──
    if (sig.secondHalf && gi >= 1 && result === "Win")
      return `The game picked up and so did this player — the contribution arrived at exactly the right moment.`;
    if (sig.secondHalf && gi >= 1)
      return `Grew into the game as it opened up — the ${gi} involvement${gi>1?"s":""} came when the match finally had some life in it.`;
    if (sig.secondHalf && avgPerf)
      return `The game improved towards the end, but this player couldn't fully take advantage of the extra space.`;
    if (sig.slowStart && gi >= 1 && result === "Win")
      return `Slow start aside, this player came alive when the team needed it most.`;
    if (sig.slowStart && result === "Loss")
      return `A slow start set the tone — the team never really recovered, and neither did this player's contribution.`;
    if (sig.fastStart && gi >= 1)
      return `Got off to a flying start — the early contribution set the tone and the team fed off it.`;
    if (sig.fadedOff && gi >= 2)
      return `${gi} involvements but then faded — the impact was front-loaded and the game moved away from them.`;
    if (sig.fadedOff && avgPerf)
      return `Started with some intent but faded badly — like the game, ran out of energy when it mattered most.`;

    // ── Comeback / collapse ──
    if (sig.comeback && result === "Win" && gi >= 2)
      return `A comeback win — and this player's ${gi} involvements were a big part of how the team turned it around.`;
    if (sig.comeback && result === "Win")
      return `The team found a way back — this player part of the collective effort that made the comeback possible.`;
    if (sig.comeback && result === "Loss" && gi >= 1)
      return `The fight-back was real but not enough — this player contributed in the rally but the team couldn't finish it.`;
    if (sig.collapse && result === "Loss" && topAward)
      return `This player gave everything — but the team collapsed around them and there was no way back.`;
    if (sig.collapse && result === "Loss")
      return `The team fell apart when it mattered most — the collapse undid whatever had been built before it.`;

    // ── Dominant / controlled ──
    if (sig.dominant && result === "Win" && gi >= 2)
      return `The team dominated and this player drove it — ${gi} involvements in a one-sided performance.`;
    if (sig.dominant && result === "Win")
      return `Dominant from start to finish — this player part of a collective that never gave the opposition a foothold.`;
    if (sig.controlled && result === "Win" && gi >= 1)
      return `A controlled team performance — this player's contribution helped maintain the pressure throughout.`;

    // ── End to end / chaotic ──
    if (sig.endToEnd && gi >= 2)
      return `End to end game with chances both ways — ${gi} involvements in that kind of game shows the instinct to be in the right place.`;
    if (sig.endToEnd && gi === 0 && !topAward)
      return `The game was open and end to end — but this player couldn't capitalise despite the chances the game created.`;
    if (sig.chaotic && gi >= 2)
      return `Chaotic game — but ${gi} goal involvements shows this player kept their composure when others didn't.`;
    if (sig.chaotic && avgPerf)
      return `Chaos all round — hard to impose structure on a night like this, and the performance reflected that.`;
    if (sig.scrappy && topAward)
      return `Standing out in a scrappy game is harder than it looks — this player was the one player who showed real quality.`;
    if (sig.tight && gi >= 1) {
      // Check if the "decisive contribution" was actually negative (OG/error in a close game)
      const closeMargin = conceded !== null && teamGoals !== null && Math.abs(teamGoals - conceded) <= 1;
      if (ownGoals > 0 && closeMargin) {
        if (sig.unluckyOG || /unlucky (with|about).*own goal|own goal.*unlucky|came from/i.test(w.notes||""))
          return `In a tight game decided by the margin, an own goal changed the picture — but it reads as far from intentional. One of those moments.`;
        return `In a game decided by the finest of margins, a single moment decided it — and unfortunately this player provided it. The own goal proved the difference.`;
      }
      if (ownGoals > 0) {
        if (sig.unluckyOG || /unlucky (with|about).*own goal|own goal.*unlucky|came from/i.test(w.notes||""))
          return `An unlucky own goal in a tight game — these things happen, and this reads more like an unfortunate bounce than a lapse.`;
        return `A tight game where individual moments decide everything — the own goal was exactly that kind of moment, and it swung the game.`;
      }
      if (pensGiven > 0 && closeMargin)
        return `The penalty given away in such a tight game was effectively the deciding factor — a single lapse that proved extremely costly.`;
      if (errors > 0 && closeMargin && result === "Loss")
        return `In a game this close, individual errors decide it — and this player's lapse was ultimately the difference between the two sides.`;
      return `A tight game where a single contribution can decide everything — and this player's involvement proved exactly that.`;
    }

    // ── Luck ──
    if (sig.unlucky && result === "Loss")
      return `On another night the result goes differently — the team deserved more than what the scoreline suggests.`;
    if (sig.lucky && result === "Win" && (avgPerf || belowPerf))
      return `The team got away with one — fortunate to come away with a win the performance didn't fully merit.`;

    // ── Scoreline ──
    if (sig.goalFest && gi >= 2)
      return `High-scoring game — and this player was right in the thick of it with ${gi} involvements.`;
    if (sig.goalFest && gi === 0)
      return `Goals flying in from everywhere — but this player couldn't get on the scoresheet despite the openness.`;

    // ── Miscellaneous ──
    if (sig.ownGoal && result === "Loss")
      return `An own goal added insult to injury — one of those nights where everything went against the team.`;
    if (sig.wasteful && gi === 0)
      return `A wasteful night — the chances were there but neither this player nor the team could take them.`;
    if (sig.highPress && gi >= 1)
      return `The high press created the spaces — and this player had the instinct to exploit them.`;
    if (sig.standout && topAward)
      return `A special night — the kind of performance that people remember long after the result is forgotten.`;
    if (sig.smallSided && gi >= 3)
      return `In tight small-sided spaces, ${gi} involvements is exceptional — nowhere to hide but this player thrived in it.`;
    if (sig.disorganised && result === "Loss")
      return `A disorganised team performance made everyone's job harder — including this player's.`;
    return null;
  })();
  if (contextLine) lines.push(contextLine);

  const notePick = (options, key, ...extraSeed) =>
    pickStable(options, key, player?.id, w?.date, r, result, ...extraSeed);

  // ── Team dynamics signals from player notes ──
    const teamDynamicsLine = (() => {
      if (!psig) return null;
      if ((psig.isolated || psig.poorService || psig.letDownByTeam || psig.wastedByTeam || psig.runNotFound) && (psig.chanceHub || psig.movementCreatedChances || psig.ballProgression) && gi >= 2)
        return notePick([
          `A lot of the attack had to run through them, and they still found direct output even though the support around the good moments kept breaking down.`,
          `They had to take the game by the scruff of the neck in attack. Too often the support was not there, yet they still turned that burden into real output.`,
          `This was central attacking involvement in a game that did not always give them enough help. They still managed to turn that burden into real output.`,
          `The team kept leaning on them to move the game forward, and they still produced. That carries extra weight when the help around them kept arriving late or not at all.`,
        ], "matchNoteSupportBurdenOutput");
      if ((psig.isolated || psig.poorService || psig.runNotFound) && (psig.soloRun || psig.dribbling || psig.goodRuns || psig.ranChannels) && gi === 0)
        return notePick([
          `The attacking threat was there, but too many of the better runs or carries were left without the helping action around them.`,
          `They had to engage the opposition almost alone at times. The support picture kept letting the move die before it became proper end product.`,
          `This was a player trying to take the attack by the scruff of the neck. The runs and carries were useful, but the team connection around them never felt clean enough.`,
          `They kept giving the attack somewhere to go, yet the next pass or the next support run too often failed to arrive.`,
        ], "matchNoteSupportBurdenNoOutput");
      if ((psig.trackedBack || psig.importantBlocks) && (psig.ballProgression || psig.chanceHub || psig.soloRun || psig.dribbling) && result === "Loss")
        return notePick([
          `Too much of the night sat on this player's shoulders: helping the team get out, then still having to make recovery actions when the move came back the other way.`,
          `They were being asked to do a bit of everything - carry attacks on, then recover and defend when the shape opened up behind them.`,
          `The game stretched them across both jobs. They were part of the route forward, then still one of the ones trying to put the fire out defensively.`,
          `There was a real two-way burden here: attack builder at one moment, emergency defender at the next.`,
        ], "matchNoteTwoWayBurdenMerged");
      if (psig.selfishTeam && psig.poorService && gi === 0)
      return `Starved of service and left frustrated by teammates who kept the ball to themselves — a night where the team dynamic worked against them.`;
    if (psig.selfishTeam && psig.wantedMore)
      return `Wanted more of the ball and felt let down by selfish play around them — the opportunities weren't created by those who should have been providing them.`;
    if (psig.selfishTeam && result === "Loss")
      return `Selfishness in the team hurt the collective — and this player bore the brunt of it, isolated from the play when it mattered.`;
    if (psig.selfishTeam)
      return `Felt the impact of selfish play from those around them — the team didn't function as a unit and this player's game suffered for it.`;
    if (psig.poorService && psig.wantedMore && gi === 0)
      return notePick([
        `Got very little from the players around them - the service never matched the hunger, so the chances to contribute dried up.`,
        `Wanted more out of the game, but the platform around them was weak. Without proper service, that frustration was always likely to grow.`,
        `The appetite to do more was obvious; the issue was how little useful supply ever arrived.`,
        `There was intent there, but not enough quality service to turn that into real involvement.`,
      ], "matchNotePoorServiceWantedMore");
    if (psig.poorService && isScorer && g === 0)
      return notePick([
        `A scorer who never really got fed - the right balls did not arrive often enough to let the game turn in their favour.`,
        `For a player judged heavily on finishing, the service was too thin. They spent too much of the night waiting for a ball worth attacking.`,
        `The role needed cleaner supply than it got. Without that, even a natural scorer can end up starved of impact.`,
        `The game never served them properly. The balls into the dangerous spaces were too rare or too poor to let them do the job fully.`,
      ], "matchNotePoorServiceScorer");
    if (psig.poorService && gi === 0)
      return notePick([
        `The service wasn't there - they never got enough of the right touches in the right areas to shape the game.`,
        `This was a night where the team did not find them often enough or well enough. That matters when judging the empty stat line.`,
        `They were left waiting for cleaner supply that never quite came, and the performance stayed muted because of it.`,
        `Too much of the build-up died before it reached them properly. That makes the quiet return easier to understand.`,
      ], "matchNotePoorServiceNoOutput");
    if (psig.poorService && gi >= 1)
      return notePick([
        `The support was patchy, but they still found a way to produce. That makes the contribution feel more substantial than a simple one-off involvement.`,
        `They often had to drive the attack themselves because the support around them was thin, and they still found a return.`,
        `Useful output with an unreliable platform around it - they did something with less help than most attackers would want.`,
        `Even without a steady stream of support, they still created a return. That says something positive about the individual quality.`,
      ], "matchNotePoorServiceWithOutput");
    if (psig.letDownByTeam && topAward)
      return notePick([
        `Did enough individually to stand above the rest, but the support around them never matched the level they were setting.`,
        `The top award says plenty: they did their part, and more, while too much around them fell short.`,
        `They were the clearest positive in the team, which only throws the lack of help around them into sharper focus.`,
        `This was a standout display in a side that still did not give them enough around the edges.`,
      ], "matchNoteLetDownTopAward");
    if (psig.letDownByTeam && result === "Loss")
      return notePick([
        `The team context matters - they were not the main problem, and too much around them broke down for the result to turn.`,
        `There was not enough around their individual work to make the night add up to a result.`,
        `The performance sits inside a wider team issue: the support structure around them never held together for long enough.`,
        `They could only carry so much of the night. Too many of the surrounding details let the game slip away.`,
      ], "matchNoteLetDownLoss");
    if (psig.isolated && gi >= 1)
      return notePick([
        `Isolated for large spells but still productive - the contribution came from making something happen without much help nearby.`,
        `They were left to solve too many attacking situations on their own and still found a way to register a return.`,
        `The output is worth more because it came in a game where the connections around them were inconsistent.`,
        `Too often they were left on an island, yet still managed to give the team something concrete.`,
      ], "matchNoteIsolatedWithOutput");
    if (psig.isolated && gi === 0)
      return notePick([
        `Left isolated without enough support - the involvement never had enough around it to become proper output.`,
        `Too many moments found them alone or short of help, which kept the numbers on the quiet side.`,
        `The isolation was a real part of the story. They were involved in the first action more than the finishing one.`,
        `When the team leaves a player to solve attacks alone, the stat line is always at risk of staying thin.`,
      ], "matchNoteIsolatedNoOutput");
    if (psig.wantedMore && gi >= 1 && result === "Win")
      return `Got on the scoresheet but wanted more — the hunger is always there, even on a winning night.`;
    if (psig.wantedMore && gi >= 1 && result === "Loss")
      return `Contributed but felt it wasn't enough — that desire for more in a losing game is exactly the right attitude.`;
    if (psig.wantedMore && gi === 0 && isScorer)
      return `Wanted more goals and didn't get them — for a player whose identity is built on scoring, a blank night sits heavily regardless of the other factors.`;
    if (psig.frustrated && psig.wantedMore && gi === 0)
      return `Left frustrated — the chances and the goals didn't come, and the desire to do more was evident throughout.`;
    if (psig.frustrated && result === "Loss")
      return `Frustration crept in — the result and the performance combined to make for a difficult night to process.`;
    return null;
  })();
  if (teamDynamicsLine) lines.push(teamDynamicsLine);

  // ── Combative / forcing / passion / keeper signals ──
  const characterLine = (() => {
    if (!psig) return null;

    // Played keeper — completely changes the narrative context
    if (psig.playedKeeper) {
      if (g > 0 || a > 0)
        return ;
      if (result === "Win")
        return ;
      if (result === "Loss")
        return ;
      return ;
    }

    // Forcing things + passionate — trying hard but maybe too hard
    if (psig.forcingIt && psig.passionate)
      return ;
    if (psig.forcingIt && psig.combative)
      return ;
    if (psig.forcingIt && isScorer && g === 0)
      return ;
    if (psig.forcingIt && gi >= 1)
      return ;
    if (psig.forcingIt && result === "Loss")
      return ;
    if (psig.forcingIt)
      return ;

    // Combative without forcing
    if (psig.combative && psig.passionate && result === "Win")
      return ;
    if (psig.combative && psig.passionate)
      return ;
    if (psig.combative && pos === "defender")
      return ;
    if (psig.combative && gi >= 1)
      return ;
    if (psig.combative)
      return ;

    // Passion without combative
    if (psig.passionate && topAward)
      return ;
    if (psig.passionate && result === "Loss")
      return ;
    if (psig.passionate && avgPerf)
      return ;
    if (psig.passionate)
      return ;

    return null;
  })();
  if (characterLine) lines.push(characterLine);

  // ── Possession / long ball / blocks narrative ──
  const possessionLine = (() => {
    if (!psig) return null;

    // Blocks + giving ball away — two sides of the night
    if (psig.importantBlocks && psig.gaveAwayChronic)
      return `A tale of two performances — made the important blocks when needed but gave the ball away far too cheaply throughout. The defensive heroics were undermined by the sloppy possession.`;
    if (psig.importantBlocks && psig.longBall && psig.ballToNobody)
      return `Made the crucial blocks at one end, but the distribution let everything down — long balls going to nobody became a recurring theme.`;
    if (psig.importantBlocks && (pos === "defender" || pos === "playmaker"))
      return `The blocks were the highlight — put the body on the line when it counted and made a real defensive contribution.`;
    if (psig.importantBlocks && pos === "attacker")
      return `A forward who made crucial blocks — went beyond what the position demands and did the dirty defensive work when the team needed it.`;
    if (psig.intercepted && psig.gaveAwayChronic)
      return `Won the ball back well at times but then gave it straight back — the interceptions and the giveaways almost cancelled each other out.`;
    if (psig.intercepted && (pos === "defender" || pos === "playmaker"))
      return `Read the game well and cut things out — the interceptions were a real feature of the defensive contribution.`;

    // Giving ball away — chronic
    if (psig.gaveAwayChronic && psig.longBall && psig.ballToNobody)
      return `A difficult night in possession — kept going long to nobody, a pattern that frustrated teammates and gave the opposition easy ball back.`;
    if (psig.gaveAwayChronic && psig.longBall)
      return `Resorted to the long ball too often and it rarely found its target — the possession was being surrendered rather than used.`;
    if (psig.gaveAwayChronic && psig.ballToNobody)
      return `Gave it away too cheaply and too often — the passes weren't finding anyone and the team's rhythm suffered badly as a result.`;
    if (psig.gaveAwayChronic && psig.sloppyPassing)
      return `A night of sloppy, wasteful passing — the ball was being gifted back to the opposition at an alarming rate.`;
    if (psig.gaveAwayChronic && isCreator)
      return `For a player whose value is in keeping the ball and finding others, a night of chronic giveaways is a real step below the standard expected.`;
    if (psig.gaveAwayChronic && gi >= 2)
      return `Got the goal contributions but gave the ball away far too often — the direct contribution is there but the all-round possession game needs to be much sharper.`;
    if (psig.gaveAwayChronic)
      return `Gave the ball away too often — the team's possession was being disrupted from within, and that kept setting the opposition up in good positions.`;

    // Outside the boot / long ball specific
    if (psig.outsideBoot && psig.ballToNobody)
      return `The outside-of-the-boot long balls to nobody became a frustrating pattern — an ambitious delivery that wasn't coming off on the night.`;
    if (psig.outsideBoot && psig.longBall)
      return `Kept going direct with the outside of the boot — the ambition was there, the execution less so.`;
    if (psig.longBall && psig.ballToNobody)
      return `The direct balls weren't landing — too many long passes into empty space that handed possession straight back.`;
    if (psig.longBall && gi >= 1)
      return `Mixed the goal contribution with a direct style of play — the long ball was a feature, not always to positive effect.`;
    if (psig.longBall && pos === "defender")
      return `Played a direct style from the back — the long ball was a go-to option, though it wasn't always the right choice.`;

    // Wasteful possession without chronic giveaways
    if (psig.wastefulPossession && gi === 0)
      return `Wasteful with the ball throughout — the possession wasn't being used productively and the lack of output reflected that.`;
    if (psig.wastefulPossession && isCreator)
      return `Wasteful in possession for a player who is supposed to be making things happen — the ball wasn't being used with the usual purpose.`;

    return null;
  })();
  if (possessionLine) lines.push(possessionLine);

  // ── Effort/error signal lines from player notes ──
  if (psig.costGame && (ownGoals > 0 || pensGiven > 0 || errors > 0))
    lines.push(`The error proved decisive — cost the team in a game that was there to be won.`);
  else if (psig.costGame)
    lines.push(`By their own admission the performance cost the team — a tough one to carry.`);
  else if (psig.bigError && (ownGoals > 0 || errors > 0))
    lines.push(`The big error was the defining moment of the night — everything else became secondary.`);
  else if (psig.triedBest && psig.notWorst && (avgPerf || goodPerf))
    lines.push(`The effort was never in question — gave everything even if the execution let them down.`);
  else if (psig.triedBest && result === "Loss")
    lines.push(`Tried everything to make a difference — sometimes that's not enough when the team as a whole can't find their level.`);
  else if (psig.notWorst && avgPerf)
    lines.push(`Not the worst showing — relative to the team's overall level, held their own even if the standards weren't high.`);
  else if (psig.outworked)
    lines.push(`Got outworked on the night — physically and technically the opposition had the upper hand.`);
  else if (psig.couldntHelp && result === "Loss")
    lines.push(`Did what was possible given the circumstances — some nights there's only so much one player can do.`);

  // ── Age + conditions context ──
  if (ageAtGame !== null) {
    if (ageAtGame >= 50 && sig.coldWeather && gi >= 1)
      lines.push(`At ${ageAtGame} years old, contributing in cold conditions like these takes real resilience.`);
    else if (ageAtGame >= 45 && sig.coldWeather)
      lines.push(`Cold nights are unforgiving at ${ageAtGame} — the conditions would have made this a real test of the body.`);
    else if (ageAtGame >= 40 && sig.coldWeather && (avgPerf || belowPerf))
      lines.push(`The cold won't have helped at ${ageAtGame} — conditions like this take more out of older legs.`);
    else if (ageAtGame >= 45 && sig.slow && gi === 0)
      lines.push(`A slow game at ${ageAtGame} — harder to keep the energy levels up when the tempo drops.`);
    else if (ageAtGame <= 20 && topAward) {
      const pool = [
        `At just ${ageAtGame} years old — a performance that punches well above the years.`,
        `Only ${ageAtGame} and already the best player on the pitch. That doesn't happen by accident.`,
        `${ageAtGame} years old and earning the top award. The ceiling on this player is a long way up.`,
        `For ${ageAtGame}, that level of performance is genuinely remarkable. The group will remember this one.`,
        `At ${ageAtGame}, most players are still finding their feet. This one is already leading from the front.`,
      ];
      lines.push(pickStable(pool, "matchAgeTopAward", player?.id, w?.date, gameIndex, ageAtGame, gi));
    }
    else if (ageAtGame <= 22 && gi >= 3) {
      const pool = [
        `${ageAtGame} years old and already producing numbers like this — real promise.`,
        `Only ${ageAtGame} and putting up ${gi} goal involvements. The development curve on this player is steep.`,
        `At ${ageAtGame}, most are still working out what position they play. This player is already doing damage.`,
        `${gi} involvements at ${ageAtGame} years old — the output is already there. The potential behind it is significant.`,
        `Young, productive, and showing no signs of slowing down. ${ageAtGame} years old with numbers that veterans would be proud of.`,
        `For someone only ${ageAtGame}, the instinct for getting involved in goals is already fully formed. Watch this space.`,
        `${ageAtGame} — and already contributing at this level. The group is getting a look at something special in the making.`,
        `Not many at ${ageAtGame} put up numbers like this. A rare combination of youth and output that doesn't come along often.`,
        `The age says ${ageAtGame}. The performance says something far more developed. A player ahead of their years.`,
        `${ageAtGame} years old and already a problem for opponents. The best years are still a long way ahead.`,
      ];
      lines.push(pickStable(pool, "matchAgeYoungOutput", player?.id, w?.date, gameIndex, ageAtGame, gi));
    }
  }

  // ── Name interaction lines — opponents and teammates mentioned in notes ──
  if (nameRefs.length > 0) {
    const opps = nameRefs.filter(r => r.isOpponent);
    const tmms = nameRefs.filter(r => r.isTeammate);
    const opp  = opps[0];
    const tmm  = tmms[0];
    const hasMatchupLine = Boolean(opp?.matchup?.duelTier);

    if (opp && !hasMatchupLine) {
      // Opponent mentioned — cross-reference their stats + this player's outcome
      if (opp.good && opp.gi >= 3 && pos === "defender")
        contextSupportLines.push(`${opp.name} had an exceptional night on the other side — ${opp.gi} involvements is a brutal figure to deal with as a defender.`);
      else if (opp.good && opp.gi >= 2 && pos === "defender")
        contextSupportLines.push(`${opp.name} was in fine form on the other side — a tough individual battle that the stats reflect.`);
      else if (opp.good && opp.gi >= 2 && result === "Win")
        contextSupportLines.push(`${opp.name} contributed for the opposition but this player's side came out on top — the individual battle was competitive.`);
      else if (opp.good && opp.gi >= 2 && result === "Loss")
        contextSupportLines.push(`${opp.name} had a strong game on the other side with ${opp.gi} involvements — made the night harder for everyone facing them.`);
      else if (opp.good && opp.gi >= 1)
        contextSupportLines.push(`Came up against ${opp.name} who had a good game — made things difficult in their individual encounters.`);
      else if (opp.good && opp.gi === 0 && opp.entry?.assessment && ["Player of game","Best on team"].includes(opp.entry.assessment))
        contextSupportLines.push(`${opp.name} was the best player on the opposing side — a tricky individual to deal with regardless of the numbers.`);
      else if (!opp.good && opp.gi === 0 && result === "Win")
        contextSupportLines.push(`${opp.name} had a quiet night for the opposition — this player will have had something to do with that.`);
      else if (!opp.good && result === "Win")
        contextSupportLines.push(`${opp.name} struggled to make an impact on the other side — and this player deserves credit for making that happen.`);
      else if (!opp.good && result === "Loss")
        contextSupportLines.push(`Even with ${opp.name} having a poor game on the other side, the team still couldn't take advantage — a reflection of the collective struggle.`);
    } else if (tmm) {
      // Teammate mentioned
      if (tmm.good && tmm.gi >= 3 && result === "Win")
        contextSupportLines.push(`Had ${tmm.name} in devastating form alongside them — ${tmm.gi} involvements from a teammate makes everything easier.`);
      else if (tmm.good && tmm.gi >= 2 && bigLoss)
        contextSupportLines.push(`${tmm.name} also contributed on the night — the partnership showed flashes, but the heavy defeat overwhelmed what they were building together.`);
      else if (tmm.good && tmm.gi >= 2 && result === "Loss")
        contextSupportLines.push(`Had ${tmm.name} alongside them — both contributed but the team as a whole couldn't find a way to win.`);
      else if (tmm.good && tmm.gi >= 2)
        contextSupportLines.push(`Had ${tmm.name} flying alongside them — a strong partnership that made the team tick when it came together.`);
      else if (tmm.good && result === "Win")
        contextSupportLines.push(`${tmm.name} also had a decent night — the collective quality was there when the team needed it.`);
      else if (!tmm.good && bigLoss)
        contextSupportLines.push(`${tmm.name} had a tough night too — the whole team was well off the pace.`);
      else if (!tmm.good)
        contextSupportLines.push(`${tmm.name} struggled as well — the team's overall level was below par on this occasion.`);
    }
  }

  // ── Mentioned by others — if other players wrote about THIS player in their notes ──
  if (mentionedBy.length > 0) {
    const m = mentionedBy[0];
    const mn = m.mentioner.name.split(" ")[0];
    const theirGI = (m.mentionerEntry.goals||0)+(m.mentionerEntry.assists||0);
    const theirGood = ["Player of game","Best on team","Top Performance","Good"].includes(m.mentionerEntry.assessment);

    // Only add if we haven't already pushed a name line above
    if (nameRefs.length === 0) {
      if (m.positive && m.sameTeam && theirGood)
        contextSupportLines.push(`${mn} — who had a strong game — singled out a positive contribution from this player. The influence was felt in the group.`);
      else if (m.positive && m.sameTeam)
        contextSupportLines.push(`${mn} noted a positive presence alongside them — the contribution registered even without the headlines.`);
      else if (m.negative && !m.sameTeam && theirGood && theirGI >= 2)
        contextSupportLines.push(`${mn} on the other side had a strong night and mentioned this player — the individual battle will have been a key part of the evening.`);
      else if (m.negative && !m.sameTeam)
        contextSupportLines.push(`${mn} referenced this player from the other side — suggests the individual battle was a notable part of the game.`);
    }
  }

  // ── Player-notes signal lines ──
  // These add individual context based on what was written about this specific player
  const playerContextLine = (() => {
    if (!psig || Object.keys(psig).length === 0) return null;
    const liveScoreState = matchContext.tightGame || result === "Draw";
    const swingChance = psig.missedSitter || psig.clearChance || psig.oneOnOne || psig.openNet || psig.gameChangingChance;
    const swingDecision = psig.refusedPass || psig.badChoices || psig.costChances;
    const effortEngine = psig.constantHardWork || psig.highEffort || psig.nonstopRunning || psig.workedHard;
    const pressureEngine = psig.pressedWell || psig.madeOppositionWork;

    if (liveScoreState && swingChance && swingDecision)
      return notePick([
        `The rating has to carry the weight of the big swing moments. In a close game, a clear miss or wrong pass choice can change the result, so the promising involvement does not fully protect the performance.`,
        `This was one of those performances where the final action mattered more than the approach work. They got into positions that could have changed the game, then the finish or decision let it slip.`,
        `The match was still there to be shaped, which makes the missed chance or wrong option stand out. It turns useful involvement into something mixed rather than a clean positive.`,
        `The danger was there, but the decision at the end of the move was costly. In a close score state, that kind of moment carries extra weight.`,
      ], "matchPlayerContextSwingChanceDecision");
    if (liveScoreState && swingChance)
      return notePick([
        `The clear chance matters because the game was still alive. Getting there is a positive, but not taking it becomes one of the defining details of the performance.`,
        `A 1v1, open net or clear sight of goal can swing a close game. Missing that sort of moment keeps the rating more cautious, even if the rest of the display had value.`,
        `The opportunity was big enough to change the tone of the match. The movement deserves credit, but the final touch is why the rating cannot be too generous.`,
        `This was close to being a decisive contribution. The miss leaves the performance feeling nearly good rather than properly good.`,
      ], "matchPlayerContextSwingChance");
    if (liveScoreState && swingDecision)
      return notePick([
        `The decision-making carries extra weight because the game was still there to be changed. A better pass or calmer option could have turned involvement into a real chance.`,
        `The issue was not just losing the ball; it was choosing the wrong option at a moment where the team needed clarity.`,
        `Those final-third choices matter in a close game. The intent was useful, but the wrong decision stopped the move becoming dangerous enough.`,
        `The performance had involvement, but a key decision cost the team the better opening. That is why the rating stays balanced rather than fully positive.`,
      ], "matchPlayerContextSwingDecision");

    if (psig.movementCreatedChances && (effortEngine || pressureEngine))
      return notePick([
        `The running had real purpose. A lot of the chances came from their movement, and the constant pressure made the opposition defend more than just the ball.`,
        `This was not empty effort. The non-stop movement helped open chances, while the pressure without the ball kept the other side uncomfortable.`,
        `The best part was how effort turned into threat: repeated runs, high pressure, and enough movement to create openings for the team.`,
        `Their engine shaped the attacking game. They kept moving, kept pressing, and that work helped the team find chances.`,
      ], "matchPlayerContextMovementEffortChances", gi);
    if (psig.chanceHub && psig.movementCreatedChances)
      return notePick([
        `A lot of the attacking play came through them. The movement helped create chances, but the bigger point is that the team kept finding them as a route into danger.`,
        `They became one of the routes to goal. Chances came through their movement and involvement, so the performance had more influence than the raw numbers might show.`,
        `The team kept finding chances through them, partly because their movement made the pitch open up. That gives the attacking contribution real weight.`,
        `This was not isolated involvement. Attacks repeatedly came through them, and their movement helped turn those phases into chances.`,
      ], "matchPlayerContextChanceHubMovement", gi);
    if (psig.chanceHub)
      return notePick([
        `A lot of the chances came through them, which makes the performance feel central to the team's attacking rhythm.`,
        `The team kept finding them as a route into danger. Even without every chance becoming a goal, that influence matters.`,
        `They were one of the main ways the side got into threatening areas. Chances coming through them gives the rating a stronger attacking base.`,
        `The attacking play flowed through them often enough to stand out. That is different from simply being nearby; they were helping moves become chances.`,
      ], "matchPlayerContextChanceHub", gi);
    if (psig.movementCreatedChances)
      return notePick([
        `The movement was the route to danger. Even before the final action, they were helping chances appear by pulling players around and finding space.`,
        `A lot of the attacking value came before the shot or pass: the movement opened gaps and gave the team better routes forward.`,
        `The chances came through how they moved rather than one flashy action. That gives the performance a stronger attacking base.`,
        `Their movement made the game stretch, and that is why the attacking contribution reads better than the raw numbers alone.`,
      ], "matchPlayerContextMovementChances", gi);
    if (psig.ballProgression && (psig.gotInvolved || effortEngine || pressureEngine))
      return notePick([
        `They were useful in moving the game forward. Getting involved and helping the ball travel up the pitch gave the team territory, even if it was not always the final action.`,
        `The contribution was in progression: showing for the ball, helping it move forward, and keeping attacks connected rather than letting possession stall.`,
        `This was a practical possession performance. They got involved, helped the side get up the pitch, and gave the team a route into better areas.`,
        `Their value was in linking the phases. They contributed to getting the ball forward, which made the performance more useful than a quiet stat line would suggest.`,
      ], "matchPlayerContextBallProgressionInvolvement", gi);
    if (psig.ballProgression)
      return notePick([
        `They helped the ball move forward, which gave the performance a useful possession base even without a headline moment.`,
        `The forward progression mattered. They were part of getting the team up the pitch rather than just circulating safely.`,
        `This had value in the build-up: carrying, moving or helping the ball forward so the team could attack from better areas.`,
        `The ball progression was a quiet positive. It gave the team territory and made the performance feel more connected.`,
      ], "matchPlayerContextBallProgression", gi);
    if (psig.gotInvolved)
      return notePick([
        `They got involved enough for the performance to feel connected to the game. It was not just a passive outing, even if the decisive moments were elsewhere.`,
        `The involvement was useful: showing up in phases, keeping close to the play, and giving the team another option.`,
        `This was an engaged performance. They kept finding ways into the game rather than waiting for it to come to them.`,
        `They stayed connected to the match, which gives the rating a stronger base than the headline numbers alone.`,
      ], "matchPlayerContextGotInvolved", gi);
    if (pressureEngine && effortEngine)
      return notePick([
        `The effort showed in the pressure. They kept forcing the opposition to play quicker than they wanted, which gave the team a useful platform.`,
        `This was a proper pressing shift: running, closing down, and making the other side feel hurried rather than comfortable.`,
        `The work without the ball mattered. They kept applying pressure, and that helped the team stay connected to the game.`,
        `Their pressure gave the performance bite. It was not just effort for effort's sake; it made the opposition work harder to get out.`,
      ], "matchPlayerContextPressureEffort", gi);
    if (pressureEngine)
      return notePick([
        `They made the opposition work for their possession. That pressure gave the performance bite, even when it did not turn straight into a goal or assist.`,
        `The pressure was a useful part of the game. They hurried opponents, closed space, and stopped the other side from settling too easily.`,
        `This had value without the ball: making opponents work, forcing rushed choices, and keeping the game uncomfortable for them.`,
        `They did not let the opposition play freely. The pressure added an edge that the basic stat line can miss.`,
      ], "matchPlayerContextPressure", gi);
    if (effortEngine)
      return notePick([
        `The work rate gave the performance a useful floor. Constant effort kept them involved even when the headline numbers did not tell the whole story.`,
        `This was built on effort and running. They kept showing for the team and kept making actions around the ball.`,
        `The engine was obvious: repeated runs, high effort, and enough persistence to stop the performance feeling passive.`,
        `They kept working for the team. It may not all show in the stat line, but that kind of effort changes how the performance should feel.`,
      ], "matchPlayerContextEffortEngine", gi);

    // Shooting
    if (psig.shouldScored && gi >= 1)
      return notePick([
        `Should have had more - the chances were there but the finishing let them down on this occasion.`,
        `The output was useful, but there were still chances left behind. A sharper final touch could have turned a decent return into a big one.`,
        `There was enough threat to expect more end product. The contribution counts, but the missed chances stop it feeling complete.`,
        `The involvement deserves praise, but the finishing still holds it back. They got into the moments, just did not finish enough of them.`,
      ], "matchPlayerContextShouldScoredWithGi", gi);
    if (psig.shouldScored && gi === 0)
      return notePick([
        `A performance of missed opportunities - should have been on the scoresheet at least once.`,
        `The blank stat line feels frustrating rather than quiet. The chances arrived, but the finish did not.`,
        `This was not a lack of attacking presence; it was a lack of conversion. The movement got them there, the final action let them down.`,
        `The story is chances without reward. That keeps the rating from climbing even if they were getting into dangerous areas.`,
      ], "matchPlayerContextShouldScoredNoGi");
    if (psig.missedSitter)
      return notePick([
        `The big chance came and went - a sitter missed that could have changed everything.`,
        `One clear miss hangs over the performance. In a tight or frustrating game, that kind of chance becomes hard to ignore.`,
        `The sitter is the detail that colours everything else. Even decent work around it gets pulled down by that moment.`,
        `There was a moment to change the match and it slipped away. That is why the rating cannot be too generous.`,
      ], "matchPlayerContextMissedSitter");
    if (psig.hitPost && result === "Loss")
      return `Hit the woodwork — one of those nights where the margins go against you completely.`;
    if (psig.hitPost)
      return `Hit the post — the performance deserved a goal that the frame of the goal denied.`;
    if (psig.greatFinish && gi >= 1)
      return `When the chance came, the quality of the finish was undeniable.`;
    if (psig.forcedKeeper)
      return notePick([
        `Kept the keeper busy - the threat was real even if the numbers don't fully show it.`,
        `The keeper had work to do because of them, which gives the attacking performance more weight than the stat line alone.`,
        `There was genuine threat. Even without a bigger return, they were asking questions around goal.`,
        `There was enough shooting pressure to matter. The end product may not fully show it, but the danger was there.`,
      ], "matchPlayerContextForcedKeeper");
    if (psig.shotShy)
      return `Had the ball in good positions but didn't pull the trigger enough — needed to back themselves more.`;
    if (psig.poorFinish)
      return notePick([
        `The finishing wasn't at the right level - opportunities arrived but the execution wasn't there.`,
        `The final touch was the missing piece. They found or received promising moments, but did not make enough of them.`,
        `This was held back by the last action. The approach work had value; the finishing took the shine off it.`,
        `The chances tell one half of the story, the finishing tells the other. That gap is why the rating stays measured.`,
      ], "matchPlayerContextPoorFinish");

    if (psig.badChoices || psig.costChances)
      return `The attacking intent was there, but the decisions stopped the team getting more from promising moments.`;
    if (psig.madeSaves)
      return `The keeper work matters too — made saves that protected the team in moments where the outfield stats do not tell the full story.`;

    // Creativity / involvement
    if (psig.orchestrated && gi >= 2)
      return `Pulled all the strings — the involvement in ${gi} goals barely scratches the surface of the influence on the game.`;
    if (psig.orchestrated)
      return `Orchestrated play and pulled the strings — the impact went far beyond what the stats show.`;
    if (psig.createdChances && gi === 0)
      return notePick([
        `Created plenty but couldn't get a direct return - the contribution to the team's attacking play was real even without a goal or assist.`,
        `The creative work deserved more reward. Chances were made, but the final stat line did not fully pay that back.`,
        `There was service and imagination in the performance, even if nobody turned it into a direct return for them.`,
        `This was chance creation, not absence. The missing assist says more about the end of the move than the value of their involvement.`,
      ], "matchPlayerContextCreatedNoGi");
    if ((psig.dangerous || psig.goodRuns || psig.ranChannels) && gi === 0)
      return notePick([
        `They were dangerous in spells, but the stat line stayed empty. That is useful context for a performance with threat but not enough reward.`,
        `There were good runs and threatening moments, just not the finish or final pass to turn them into numbers.`,
        `This was attacking presence without payoff. They gave the defence something to think about, but the decisive action never quite landed.`,
        `The movement was better than the output. The threat was there, but it still needed more end product.`,
      ], "matchPlayerContextDangerNoGi");
    if ((psig.dangerous || psig.goodRuns || psig.ranChannels) && gi >= 1)
      return notePick([
        `The numbers match the performance: they carried threat, made useful runs and turned at least one of those moments into output.`,
        `There was a clear attacking edge to the performance. The goal involvement fits with the dangerous movement.`,
        `This was not a random contribution. Repeated threat came before the numbers confirmed it.`,
        `The attacking role came through clearly: runs, danger and a direct return to show for it.`,
      ], "matchPlayerContextDangerWithGi", gi);
    if (psig.linkUp && pos === "attacker")
      return notePick([
        `Dropped in to link up play rather than leading the line - a different kind of contribution that benefited teammates.`,
        `The forward work was not only about finishing. They connected play and gave others a route into the attack.`,
        `This was more connector than pure finisher. The link-up helped attacks take shape around them.`,
        `They gave the team a platform in the attacking third by joining the dots rather than just waiting for chances.`,
      ], "matchPlayerContextLinkUpAttacker");
    if (psig.linkUp)
      return notePick([
        `A performance built on link-up play - kept things moving and brought others into the game consistently.`,
        `The value was in connection: receiving, laying off and helping the team move through phases.`,
        `This was a glue performance in possession. Not always spectacular, but useful for keeping attacks alive.`,
        `The combination play makes this more about influence than just goals and assists.`,
      ], "matchPlayerContextLinkUp");
    if (psig.gotBehind && gi >= 1)
      return `Made the runs in behind and the team rewarded them — directness was the difference.`;
    if (psig.gotBehind)
      return `Got in behind but couldn't convert — the movement was right, the end product wasn't there.`;
    if (psig.throughBalls && a >= 1)
      return `The through balls were a feature of the performance — incisive passing that cut through the defence.`;
    if (psig.goodCross && a >= 1)
      return notePick([
        `The delivery caused problems - dangerous balls across goal and crosses were part of the direct contribution.`,
        `The assist fit the performance: the crossing and delivery gave the team a real route to goal.`,
        `The final ball had purpose, and this time it turned into something measurable.`,
        `Their delivery asked questions all game and one of those moments became a direct return.`,
      ], "matchPlayerContextGoodCrossAssist", a);
    if (psig.goodCross)
      return notePick([
        `The final ball had threat even without an assist - several dangerous deliveries asked questions of the defence.`,
        `The crossing did not get the reward, but it still changed how the opposition had to defend.`,
        `There was danger in the delivery. The missing assist keeps it measured, but the quality was visible.`,
        `There were useful balls into dangerous areas, even if nobody finished them off.`,
      ], "matchPlayerContextGoodCross");
    if (psig.goodTouch && psig.dribbling)
      return `The touch and ball carrying stood out — clean control, direct running, and moments where they beat players rather than just recycling possession.`;
    if (psig.goodTouch)
      return `The first touch was a positive part of the performance — brought difficult balls under control and helped the team keep attacks alive.`;
    if (psig.lowInvolvement && avgPerf)
      return `Drifted out of the game for long periods — never really got on the ball enough to make the intended impact.`;
    if (psig.anonymous && gi === 0)
      return `Barely registered — came and went without leaving much of a mark on the game.`;
    if (psig.gotOnBall && gi >= 1)
      return `Got on the ball and used it well — the involvement was earned, not gifted.`;

    // Defensive
    if (psig.notBlame && pos === "defender" && matchContext.heavyConcession)
      return notePick([
        `This was not simply their fault, even with the heavy concession total. That shifts the tone from blame to context.`,
        `The team conceded heavily, but the individual actions do not read like the main cause.`,
        `The defensive scoreline needs separating from the individual's actual actions.`,
        `The concession total is loud, but the quieter correction is that this was not pinned on them alone.`,
      ], "matchPlayerContextNotBlameDefender", conceded);
    if (psig.ranAt && (psig.importantBlocks || psig.intercepted || psig.positioning))
      return notePick([
        `They were targeted and run at repeatedly, but there was resistance too: blocks, interceptions or positioning kept them in the fight.`,
        `The opposition kept going at that area, but the response was not passive. The defensive actions show they were still competing in the duel.`,
        `Being run at explains the pressure; the blocks and reads stop the performance becoming one-sided.`,
        `The performance had both problem and resistance. They faced pressure, but they were not simply walked through.`,
      ], "matchPlayerContextRanAtWithResistance");
    if (psig.ranAt)
      return notePick([
        `They were run at a lot - the opposition clearly saw that zone as a route through, which explains some of the pressure around the rating.`,
        `The matchup pressure kept coming through their area. That makes the rating easier to understand, especially if support around them was stretched.`,
        `They looked like a target for attacks. That does not mean every duel was lost, but it does explain the difficulty of the night.`,
        `A lot of the defensive stress came through repeated pressure. How often they were asked to deal with it matters.`,
      ], "matchPlayerContextRanAt");
    if (psig.trackedBack && pos !== "defender")
      return `Did the defensive work too — tracked back and covered when the team needed it.`;
    if (psig.positioning && pos === "defender")
      return notePick([
        `Positionally, there was good work here - team goals conceded should be separated from whether this player was in the right places.`,
        `Their shape and positioning mattered, even if the final score makes the defence look messy.`,
        `Good positioning is a quiet positive, but an important one. It suggests they were reading danger rather than constantly chasing it.`,
        `Their defensive shape seems to have been one of the steadier parts of the performance.`,
      ], "matchPlayerContextPositioningDefender");
    if (psig.lostMan && result === "Loss")
      return `Lost their man at a key moment — a defensive lapse that contributed to a difficult night.`;
    if (psig.caughtOut)
      return `Got caught out of position — exposed at times and the team paid for it.`;
    if (psig.wonHeaders && pos === "defender")
      return `Dominated in the air — won the important headers and cleared the danger when it came.`;
    if (psig.gaveAway)
      return `Gave possession away too cheaply — turned it over in dangerous areas and made life difficult.`;
    if (psig.sloppy)
      return `Sloppy in possession — not the standard expected, and it showed in the team's overall rhythm.`;

    // Physical / energy
    if (psig.workedHard && gi === 0)
      return notePick([
        `The work rate was undeniable - did the unglamorous jobs all night even without a stat to show for it.`,
        `No goal involvement, but the effort was still clear. This was more graft than glamour.`,
        `The contribution was built on running, pressure and staying involved rather than the headline numbers.`,
        `They kept putting the work in even when the stat line stayed quiet, which gives the performance a useful floor.`,
      ], "matchPlayerContextWorkedHardNoGi");
    if (psig.workedHard && gi >= 1)
      return notePick([
        `Combined the goal contribution with strong work rate - a rounded performance rather than just a moment on the scoresheet.`,
        `The output came with effort around it, which makes the contribution feel more complete.`,
        `They did not just wait for the decisive moment. The work rate backs up the numbers.`,
        `The useful part is the blend: direct contribution plus the running and effort to support it.`,
      ], "matchPlayerContextWorkedHardGi", gi);
    if (psig.pressedWell)
      return `The pressing was a key part of the performance — won the ball high up the pitch and set the tone.`;
    if (psig.faded && gi >= 1)
      return `Made the early impact but faded — the contribution came in bursts rather than being sustained.`;
    if (psig.faded)
      return `Started with intent but faded badly — couldn't maintain the level across the full game.`;
    if (psig.ranOutSteam)
      return `Ran out of steam — the energy levels dropped at exactly the wrong time.`;
    if (psig.tired)
      return `Looked tired as the game went on — not quite at full capacity on this occasion.`;
    if (psig.injury)
      return `Carrying a knock — the performance was affected and full capacity wasn't available tonight.`;

    // Attitude
    if (psig.frustrated && avgPerf)
      return `Frustration crept in as the game went on — the performance suffered as the head dropped.`;
    if (psig.leader && topAward)
      return `Led by example in every sense — the voice, the presence, the inspiration.`;
    if (psig.leader)
      return `A leader on the night — organised others and set the standards even when it was difficult.`;
    if (psig.stoodOut)
      return `Stood out from the crowd — when the quality elsewhere was lacking, this player found another level.`;
    if (psig.lowEffort)
      return `The effort wasn't there — a performance that left a lot to be desired in terms of application.`;

    // Luck
    if (psig.deservedMore && result === "Loss")
      return `Deserved better from the game — gave everything but the result didn't reflect the effort.`;
    if (psig.unlucky && result === "Loss")
      return `Unlucky not to have more to show — fortune wasn't on their side tonight.`;
    if (psig.efficient && gi >= 1)
      return `Made the most of limited opportunities — got the return even when not heavily involved.`;

    return null;
  })();

  if (playerContextLine) lines.push(playerContextLine);

  // Low-priority context lines — only pad short reviews
  const supportContextLine = contextSupportLines.find(Boolean);

  // ── Look-back: form, milestones, birthdays ──
  const lookBackLine = (() => {
    if ((!priorHistory || priorHistory.length === 0) && (!seasonHistory || seasonHistory.length === 0)) return null;
    let pickCount = 0;
    const rng = (arr) => pickStable(arr, "matchLookBack", player?.id, w?.date, gameIndex, pickCount++);
    const prior = priorHistory.filter(h=>!h.appearanceOnly&&h.rating!==null);

    // ── Birthday check ──
    if (player?.dob && w.date) {
      const gameDate = new Date(w.date);
      const dob = new Date(player.dob);
      const bDayThisYear = new Date(gameDate.getFullYear(), dob.getMonth(), dob.getDate());
      const daysDiff = Math.round((bDayThisYear - gameDate) / 86400000);
      const turningAge = ageAtGame;
      if (daysDiff === 0) return rng([
        `And it's their birthday today — ${turningAge!==null?`${turningAge} years old`:"a special occasion"} and a performance to remember.`,
        `Happy birthday — ${turningAge!==null?`turning ${turningAge}`:"celebrating today"} with a game like this is the ideal way to do it.`,
        `Of all the days to put in a performance like this — it's their birthday. Going strong at ${turningAge!==null?turningAge:"this age"}.`,
      ]);
      if (daysDiff > 0 && daysDiff <= 7) return rng([
        `Birthday in ${daysDiff} day${daysDiff>1?"s":""} — the form heading into it is going in the right direction.`,
        `${daysDiff} day${daysDiff>1?"s":""} until the next birthday. ${turningAge!==null?`Turning ${turningAge+1} soon`:"Another year approaching"}.`,
      ]);
      if (daysDiff < 0 && daysDiff >= -3) return rng([
        `Just ${Math.abs(daysDiff)} day${Math.abs(daysDiff)>1?"s":""} since the birthday${turningAge!==null?` — now ${turningAge}`:""}. A good present to themselves.`,
        `Fresh off the birthday. The performance is exactly the kind of statement you want to make at the start of a new year.`,
      ]);
    }

    // Need at least 1 prior rated game for form, 0 for milestones
    // Goals/assists before this game = ALL prior entries (including appearance-only and unrated)
    // because those games still contributed to the career tally
    const weekGoalsBefore = priorHistory.reduce((s,h)=>s+(h.goals||0),0);
    const weekAssistsBefore = priorHistory.reduce((s,h)=>s+(h.assists||0),0);
    // Season imports that are before this game's date
    const thisDate = w.date ? new Date(w.date) : null;
    const _lbSeasonDate = (label) => {
      if (!label) return null;
      const d = label.length <= 4 ? new Date(`${label}-12-31`) : new Date(label);
      return isNaN(d) ? null : d;
    };
    const seasonGoalsBefore = seasonHistory.reduce((s,se)=>{
      if (!se.label || se.goals===null) return s;
      const seDate = _lbSeasonDate(se.label);
      if (seDate && thisDate && seDate < thisDate) return s + (se.goals||0);
      return s;
    }, 0);
    const seasonAssistsBefore = seasonHistory.reduce((s,se)=>{
      if (!se.label || se.assists===null) return s;
      const seDate = _lbSeasonDate(se.label);
      if (seDate && thisDate && seDate < thisDate) return s + (se.assists||0);
      return s;
    }, 0);
    const goalsBefore = weekGoalsBefore + seasonGoalsBefore;
    const assistsBefore = weekAssistsBefore + seasonAssistsBefore;
    const goalsAfter = goalsBefore + g;
    const assistsAfter = assistsBefore + a;
    const gamesPlayed = gameIndex + 1;

    // ── Whether pre-tracking season data exists ──
    // If player has season imports (goals before tracking started), milestone language
    // must acknowledge the history predates detailed records — say "recorded" not "career"
    const hasPreTracking = seasonGoalsBefore > 0 || seasonAssistsBefore > 0;
    const seasonGamesBefore = seasonHistory.reduce((s,se)=>{
      if (!se.label) return s;
      const seDate = _lbSeasonDate(se.label);
      if (seDate && thisDate && seDate < thisDate) return s + (se.games||0);
      return s;
    }, 0);

    // ── Milestone crossed this game — skip if milestoneEarlyLine already handled it ──
    if (milestoneEarlyLine) return null;
    const GOAL_MILESTONES = [10,25,50,75,100,150,200,250,300,400,500];
    const ASSIST_MILESTONES = [10,25,50,75,100,150,200];
    const GAME_MILESTONES = [10,25,50,75,100,150,200,250,300];

    for (const m of GOAL_MILESTONES) {
      if (goalsBefore < m && goalsAfter >= m) {
        if (hasPreTracking)
          return rng([
            `The full career tally reaches ${goalsAfter} goals — the ${m}-goal mark passed in this game.`,
            `${m} in the full career record — the tally ticks over to ${goalsAfter}.`,
            `Career goal number ${m} — reached here across all available data.`,
            `The ${m}-goal milestone in the career record. The tally continues to grow.`,
          ]);
        return rng([
          `This game took the career tally to ${goalsAfter} goals — landmark number ${m} has been passed.`,
          `Goal number ${m} arrived in this game. A milestone worth marking.`,
          `Reached ${m} career goals tonight. A number that deserves its moment.`,
          `The ${m}-goal mark — ticked off here. Another chapter in the record books.`,
        ]);
      }
    }

    for (const m of ASSIST_MILESTONES) {
      if (assistsBefore < m && assistsAfter >= m) {
        if (hasPreTracking)
          return rng([
            `Career assist number ${m} — reached across the full record including pre-tracking seasons.`,
            `${m} assists in the full career record — the tally ticks to ${assistsAfter}.`,
            `The ${m}-assist mark in the career record — another landmark reached.`,
          ]);
        return rng([
          `Assist number ${m} came in this game — a landmark for a player who creates as much as they score.`,
          `Reached ${m} career assists tonight. Consistent creativity rewarded with a milestone.`,
          `${m} assists and counting — this game delivered the landmark.`,
        ]);
      }
    }

    for (const m of ASSIST_MILESTONES) {
      if (assistsAfter === m-1 && a > 0) {
        if (hasPreTracking)
          return rng([
            `Full career tally at ${assistsAfter} assists â€” one away from ${m} across the complete record.`,
            `${assistsAfter} assists in the full career record. ${m} is right around the corner.`,
            `One more assist and the ${m}-assist mark is reached in the career total.`,
          ]);
        return rng([
          `Sitting on ${assistsAfter} career assists â€” one away from ${m}. The next one will be a big moment.`,
          `${assistsAfter} assists and counting. ${m} is right around the corner.`,
          `One more assist and the ${m}-assist milestone is there. That landmark is now within touching distance.`,
        ]);
      }
    }
    for (const m of GAME_MILESTONES) {
      if (gamesPlayed === m) {
        if (hasPreTracking)
          return rng([
            `Detailed game number ${m} — ${m} fully tracked appearances with more history before the records began.`,
            `${m} games in the detailed record. The full career stretches back further than the tracking.`,
            `${m} tracked appearances — a marker in the detailed history, even if the full career runs longer.`,
          ]);
        return rng([
          `Game number ${m} — a milestone appearance${result==="Win"?" and a winning one.":" in the books."}`,
          `The ${m}th game. ${m===100?"A century of appearances — the commitment is undeniable.":m===50?"Half a century in this group.":"The numbers keep climbing."}`,
          `${m} games played now. ${m===100?"Three figures — a real statement of longevity.":m===50?"Fifty appearances. A proper fixture in the group.":"Every game adds to the story."}`,
        ]);
      }
    }

    // ── One away from a milestone ──
    for (const m of GOAL_MILESTONES) {
      if (goalsAfter === m-1 && g > 0) {
        if (hasPreTracking)
          return rng([
            `Full career tally at ${goalsAfter} — one away from ${m} across the complete record.`,
            `${goalsAfter} goals in the full career record. ${m} is right around the corner.`,
            `One more and the ${m}-goal mark is reached in the career total.`,
          ]);
        return rng([
          `Sitting on ${goalsAfter} career goals — one away from ${m}. The next one will be a big moment.`,
          `${goalsAfter} goals and counting. ${m} is right around the corner.`,
          `One more goal and the ${m}-goal landmark is reached. Hard to imagine it'll be far away now.`,
        ]);
      }
    }
    for (const m of GAME_MILESTONES) {
      if (gamesPlayed === m-1) {
        if (hasPreTracking)
          return rng([
            `One away from tracked game number ${m} — another milestone approaching in the detailed record.`,
            `Next game is detailed appearance number ${m}.`,
          ]);
        return rng([
          `One game away from appearance number ${m} — a milestone that's almost within reach.`,
          `Next game is number ${m}. Something to look forward to.`,
        ]);
      }
    }

    if (prior.length < 2) return null;

    // ── Form analysis ──
    const last3 = prior.slice(-3);
    const last5 = prior.slice(-5);
    const avgLast3 = last3.length ? last3.reduce((s,h)=>s+h.rating,0)/last3.length : null;
    const avgLast5 = last5.length>=4 ? last5.reduce((s,h)=>s+h.rating,0)/last5.length : null;

    const scoringStreak = (()=>{ let s=0; for(let i=prior.length-1;i>=0;i--){ if((prior[i].goals||0)>0)s++; else break; } return s; })();
    const highStreak    = (()=>{ let s=0; for(let i=prior.length-1;i>=0;i--){ if(prior[i].rating>=7.5)s++; else break; } return s; })();
    const poorStreak    = (()=>{ let s=0; for(let i=prior.length-1;i>=0;i--){ if(prior[i].rating<6.0)s++; else break; } return s; })();
    const winStreak     = (()=>{ let s=0; for(let i=prior.length-1;i>=0;i--){ if(prior[i].teamResult==="Win")s++; else break; } return s; })();
    const lossStreak    = (()=>{ let s=0; for(let i=prior.length-1;i>=0;i--){ if(prior[i].teamResult==="Loss")s++; else break; } return s; })();

    const prevGame = prior[prior.length-1];
    const prevRating = prevGame?.rating;
    const prevWasPoor  = prevRating && prevRating < 5.5;
    const prevWasGreat = prevRating && prevRating >= 8.0;
    const thisIsGreat  = r >= 8.0;
    const thisIsPoor   = r < 5.5;

    // Scoring streaks — tone varies by rating, result, and streak length
    if (scoringStreak >= 4 && g > 0) {
      const recentGoals = prior.slice(-scoringStreak).reduce((s,h)=>s+(h.goals||0),0) + g;
      const avgGoalsInStreak = (recentGoals/(scoringStreak+1)).toFixed(1);
      // Check if rating has been trending down during the streak
      const ratingsDuringStreak = [...prior.slice(-scoringStreak).map(h=>h.rating||0), r];
      const ratingTrending = ratingsDuringStreak.length >= 3 &&
        ratingsDuringStreak[ratingsDuringStreak.length-1] < ratingsDuringStreak[0] - 0.8;

      if (bigLoss && thisIsGreat) {
        const posNote = pos==="attacker"
          ? "The attack did its job — the defence couldn't hold it together."
          : pos==="defender"
          ? "Scored heavily but the defensive end let the team down."
          : "The individual was exceptional — the collective wasn't.";
        return rng([
          `Goals in ${scoringStreak+1} consecutive games — an impressive individual run even on a tough night. ${posNote}`,
          `The scoring streak extends to ${scoringStreak+1}. The personal form is exceptional even if the collective result wasn't.`,
          `${scoringStreak+1} games on the bounce with a goal — and this was one of the better individual showings of that run despite the result.`,
        ]);
      }
      if (bigLoss || (result==="Loss" && !solid))
        // Poor or average performance in a big loss — more muted
        return rng([
          `Goals in ${scoringStreak+1} consecutive games — the streak continues even if tonight's result and performance didn't.`,
          `The scoring run extends to ${scoringStreak+1} games. Cold comfort on a night like this, but the habit in front of goal is real.`,
          `${scoringStreak+1} games on the scoresheet — the goals keep coming but the overall level needs to match.`,
        ]);
      if (ratingTrending && !thisIsGreat)
        // Only say performance is lagging if this game isn't itself a great rating
        return rng([
          `Scored in ${scoringStreak+1} games running — the goals are coming but the overall performances need to match the output.`,
          `${scoringStreak+1} consecutive games on the scoresheet, averaging ${avgGoalsInStreak} goals per game. The scoring is there — the performances need to follow.`,
          `The scoring streak hits ${scoringStreak+1} but the ratings have dipped during it. More needed beyond just the goals.`,
        ]);
      return rng([
        `Scored in ${scoringStreak+1} consecutive games — the form in front of goal is relentless.`,
        `${scoringStreak+1} games on the bounce with a goal. At this rate it's becoming a proper streak to track.`,
        `The scoring run hits ${scoringStreak+1} games — averaging ${avgGoalsInStreak} a game during that spell.`,
        `${scoringStreak+1} games, ${recentGoals} goals. The numbers in this run are building into something impressive.`,
      ]);
    }
    if (scoringStreak >= 2 && g > 0) {
      const recentGoals = prior.slice(-scoringStreak).reduce((s,h)=>s+(h.goals||0),0) + g;
      if (bigLoss || (result==="Loss" && !solid))
        return rng([
          `Scored for the ${scoringStreak+1===3?"third":"fourth"} game in a row — one of the few positives to take from the night.`,
          `Goals in ${scoringStreak+1} consecutive games, even if tonight's overall showing was disappointing.`,
          // sometimes say nothing for short streaks in bad games
          null,
        ].filter(Boolean));
      if (!solid) // decent streak but average or below performance
        return rng([
          `Found the net for the ${scoringStreak+1===3?"third":"fourth"} game running — still scoring even when not at the best.`,
          `${scoringStreak+1} games on the scoresheet. The goals are coming but more is needed from the overall performance.`,
          null, // sometimes skip it — not every streak needs celebrating
        ].filter(v=>v!==null));
      return rng([
        `Scored in each of the last ${scoringStreak+1} games — the confidence in front of goal is clear.`,
        `Goals in ${scoringStreak+1} games in a row. The form in front of goal is building.`,
        `Finding the net for the ${scoringStreak+1===3?"third":"fourth"} game running — the instinct in front of goal is sharp right now.`,
        null, // occasionally skip to avoid every entry having a streak line
      ].filter(v=>v!==null));
    }

    // High rating streaks
    if (highStreak >= 4 && thisIsGreat) return rng([
      `Five strong performances on the bounce — operating at the very top of their game right now.`,
      `Rated 7.5 or above in each of the last five games. Sustained excellence that's hard to ignore.`,
      `The run of form just keeps going. Consistently one of the best performers in the group over this stretch.`,
    ]);
    if (highStreak >= 2 && thisIsGreat) return rng([
      `Backing up recent strong showings — the form is building into something meaningful.`,
      `Another high-rated performance to add to a growing run. Consistency is the most impressive part.`,
      `A third strong game in a row. This player is right in the middle of a purple patch.`,
    ]);

    // Recovery from poor form
    if (poorStreak >= 2 && thisIsGreat) return rng([
      `A real statement after a difficult run — bouncing back from a tough patch in some style.`,
      `That's more like it. After a difficult few games, this was the performance that was needed.`,
      `Out of nowhere after a rough spell. The comeback from poor form was emphatic and well-timed.`,
      `The lean patch is over — this was the performance that signals a proper return to form.`,
    ]);
    if (prevWasPoor && thisIsGreat) return rng([
      `A brilliant response to a poor showing last time out — the character is as impressive as the performance.`,
      `Answered the critics after a tough previous game — exactly the reaction you'd want to see.`,
      `Bounced back in style from a difficult outing last time. Not every player has that resilience.`,
      `Last game was forgettable. This one wasn't. That's the sign of a player who doesn't let it linger.`,
    ]);

    // Continuing poor form
    if (poorStreak >= 2 && thisIsPoor) return rng([
      `A difficult run continues — ${poorStreak+1} below-par showings now and something needs to click soon.`,
      `Still searching for a way out of this patch — the form has been poor for a few weeks now.`,
      `${poorStreak+1} difficult games in a row. The answers aren't coming easily at the moment.`,
      `Another tough night to add to a difficult run. The confidence will be taking a hit.`,
    ]);
    if (prevWasGreat && thisIsPoor) return rng([
      `A sharp drop-off from last time's strong showing — couldn't back it up on this occasion.`,
      `After a brilliant previous performance, this was a reminder of how hard consistency really is.`,
      `The contrast with last game is stark — the high couldn't be sustained.`,
    ]);

    // Win streaks
    if (winStreak >= 3 && result === "Win") return rng([
      `Part of a team now on a ${winStreak+1}-game winning run — the group is in a real groove.`,
      `${winStreak+1} wins in a row and this player has contributed to every one of them.`,
      `Another win to extend the run. The collective momentum is real right now.`,
    ]);

    // ── Rating trend (downward even while scoring) ──
    if (lossStreak >= 2 && result === "Loss") return rng([
      `Another defeat means ${lossStreak+1} losses on the bounce â€” the team is stuck in a difficult run right now.`,
      `${lossStreak+1} straight losses now. That wider run sits behind the tone of this performance as much as the single-game details.`,
      `The losing run stretches again, and that context matters when judging the weight of this night's contribution.`,
    ]);

    const last5Rated = prior.slice(-5).filter(h=>h.rating!==null);
    const ratingTrendDown = last5Rated.length >= 3 && (() => {
      // Check if ratings have been consistently dropping
      const rs = last5Rated.map(h=>h.rating);
      let drops = 0;
      for (let i=1;i<rs.length;i++) if (rs[i] < rs[i-1]) drops++;
      return drops >= rs.length - 1; // mostly declining
    })();

    // ── Goals/assist output vs personal average ──
    const overallAvgGI = prior.length > 5
      ? prior.filter(h=>!h.appearanceOnly).reduce((s,h)=>s+(h.goals||0)+(h.assists||0),0)
        / prior.filter(h=>!h.appearanceOnly).length
      : null;
    const recentAvgGI = last5Rated.length >= 3
      ? last5Rated.reduce((s,h)=>s+(h.goals||0)+(h.assists||0),0)/last5Rated.length
      : null;
    const belowAvgOutput = overallAvgGI && recentAvgGI && recentAvgGI < overallAvgGI - 0.4 && overallAvgGI > 0.5;

    if (ratingTrendDown && g > 0)
      return rng([
        `Still scoring but the ratings have been drifting down — there's more to the game than the goals suggest right now.`,
        `The goals are coming but the overall performance level has been declining. Needs to pick up the broader game.`,
        `A downward trend in the ratings despite staying on the scoresheet — something isn't quite clicking as a whole.`,
      ]);
    if (belowAvgOutput && prior.length >= 6)
      return rng([
        `Averaging fewer goal involvements than usual in recent games — the output has dipped below the typical standard.`,
        `The recent games have been below the usual involvement level. A period to get back to the numbers that come naturally.`,
        `Not as prominent as usual over the last few games — the involvement has been there but the end product has been quieter.`,
      ]);

    // Generic form trend
    if (avgLast3 && r - avgLast3 > 1.5) return rng([
      `A significant step up from recent performances — the best individual showing in a while.`,
      `Well above the recent average tonight — a reminder of what this player looks like at their best.`,
      `The performance clicked tonight in a way it hasn't quite managed in recent outings.`,
    ]);
    if (avgLast3 && avgLast3 - r > 1.5) return rng([
      `A dip below the recent standard — the last few games had set the bar quite high.`,
      `Couldn't quite match the level of recent outings — a step back from what had been good form.`,
      `After a decent recent run, this was a performance that fell below what had been set.`,
    ]);

    return null;
  })();
  if (lookBackLine) lines.push(lookBackLine);
  if (milestoneEarlyLine) lines.push(milestoneEarlyLine);
  if (supportContextLine && lines.length < 5) lines.push(supportContextLine);

  const normalisedFinalLines = lines.map((line) => {
    if (topPerf && solid && r < 7.5 && typeof line === "string" && line.startsWith("A top performance")) {
      if (line.includes("did everything right")) {
        return "A strong solid performance - helped the team come out on top and gave the performance a reliable base.";
      }
      return line.replace("A top performance", "A strong solid performance");
    }
    return line;
  });

  const topicOf = (line = "") => {
    const text = String(line).toLowerCase();
    const topics = [];
    if (/\bassist|goal involvement|one involvement|direct contribution|scored\b/.test(text)) topics.push("directContribution");
    if (/\berror|mistake|costly|lapse\b/.test(text)) topics.push("error");
    if (/\bextra player|numerical advantage|more players\b/.test(text)) topics.push("extraPlayer");
    if (/\bconceded|conceding|defensive|defender|back\b/.test(text)) topics.push("defence");
    if (/\brating|team average|team level|group level|below standard\b/.test(text)) topics.push("ratingContext");
    if (/\btough night|difficult night|difficult individual review|poor performance|bad individual night\b/.test(text)) topics.push("negativeTone");
    if (/\blacked quality|lacked quality|general standard\b/.test(text)) topics.push("gameQuality");
    return topics;
  };

  const topicCounts = {};
  const finalLines = [];
  for (const line of normalisedFinalLines) {
    if (!line) continue;
    if (finalLines.length >= 7) continue;
    const topics = topicOf(line);
    const repeatedTopics = topics.filter((topic) => topicCounts[topic] > 0);
    const repeatsTooMuch = repeatedTopics.length >= 2
      || (topics.includes("directContribution") && topicCounts.directContribution)
      || (topics.includes("error") && topicCounts.error && topics.includes("negativeTone"))
      || (topics.includes("extraPlayer") && topicCounts.extraPlayer && topics.includes("defence"));
    if (repeatsTooMuch) continue;
    finalLines.push(line);
    topics.forEach((topic) => {
      topicCounts[topic] = (topicCounts[topic] || 0) + 1;
    });
  }

  return finalLines.join(" ");
}


export { getPlayerStats, getMatchInteractionSummary, matchReport };


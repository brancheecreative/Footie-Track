import { resolveCommentaryTeams } from '../utils/commentary.js';

function samePlayerId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function buildPlayerTeamMap(week) {
  return (week?.players || []).reduce((map, entry) => {
    if (!entry?.team || entry?.playerId === null || entry?.playerId === undefined) return map;
    map[entry.playerId] = entry.team;
    map[String(entry.playerId)] = entry.team;
    return map;
  }, {});
}

function isGoalCommentaryEntry(entry) {
  return entry?.type === 'goal' || entry?.type === 'ownGoal';
}

function getTeamScoreForPlayer(week, team) {
  if (team !== 'red' && team !== 'blue') return { goalsFor: null, goalsAgainst: null };
  const redScore = Number.isFinite(Number(week?.redScore)) ? Number(week.redScore) : null;
  const blueScore = Number.isFinite(Number(week?.blueScore)) ? Number(week.blueScore) : null;
  if (redScore === null || blueScore === null) return { goalsFor: null, goalsAgainst: null };
  return team === 'red'
    ? { goalsFor: redScore, goalsAgainst: blueScore }
    : { goalsFor: blueScore, goalsAgainst: redScore };
}

function buildWeekGoalEvents(week, playerTeamMap = {}) {
  return resolveCommentaryTeams(week?.commentary || [], playerTeamMap)
    .filter((entry) => isGoalCommentaryEntry(entry) && Number.isFinite(Number(entry?.minute)) && (entry.team === 'red' || entry.team === 'blue'))
    .map((entry) => ({
      id: entry.id,
      team: entry.team,
      minute: Math.max(1, Number(entry.minute)),
    }))
    .sort((a, b) => a.minute - b.minute || String(a.id || '').localeCompare(String(b.id || '')));
}

function buildWeekSubstitutionEvents(week, playerTeamMap = {}) {
  const commentarySubs = resolveCommentaryTeams(week?.commentary || [], playerTeamMap)
    .filter((entry) => entry?.type === 'substitution' && entry?.playerId && entry?.assistPlayerId)
    .map((entry) => ({
      id: entry.id,
      team: entry.team === 'blue' ? 'blue' : 'red',
      offPlayerId: entry.playerId,
      onPlayerId: entry.assistPlayerId,
      minute: Number.isFinite(Number(entry?.minute)) ? Math.max(1, Number(entry.minute)) : null,
      commentaryEntryId: entry.id,
      source: 'commentary',
    }));

  const commentaryById = new Map(commentarySubs.map((entry) => [entry.id, entry]));
  const events = [];
  const seenKeys = new Set();

  const pushEvent = (entry) => {
    if (!entry || !entry.offPlayerId || !entry.onPlayerId || !Number.isFinite(Number(entry.minute))) return;
    const minute = Math.max(1, Number(entry.minute));
    const commentaryKey = entry.commentaryEntryId ? `commentary:${entry.commentaryEntryId}` : null;
    const pairKey = `${entry.team}:${String(entry.offPlayerId)}:${String(entry.onPlayerId)}:${minute}`;
    if ((commentaryKey && seenKeys.has(commentaryKey)) || seenKeys.has(pairKey)) return;
    if (commentaryKey) seenKeys.add(commentaryKey);
    seenKeys.add(pairKey);
    events.push({
      team: entry.team === 'blue' ? 'blue' : 'red',
      offPlayerId: entry.offPlayerId,
      onPlayerId: entry.onPlayerId,
      minute,
      source: entry.source || 'manual',
    });
  };

  (Array.isArray(week?.substitutions) ? week.substitutions : []).forEach((entry, index) => {
    const commentaryEntry = entry?.commentaryEntryId ? commentaryById.get(entry.commentaryEntryId) : null;
    pushEvent({
      team: entry?.team === 'blue' ? 'blue' : 'red',
      offPlayerId: entry?.offPlayerId ?? null,
      onPlayerId: entry?.onPlayerId ?? null,
      minute: commentaryEntry?.minute ?? entry?.minute ?? null,
      commentaryEntryId: entry?.commentaryEntryId || null,
      source: entry?.source || `manual_${index}`,
    });
  });

  commentarySubs.forEach((entry) => pushEvent(entry));
  return events.sort((a, b) => a.minute - b.minute);
}

function getInitialPresenceState(week, playerId, playerEntry, playerSubEvents = []) {
  const assignedSlot = Object.entries(week?.pitchAssignments || {}).find(([, assignedPlayerId]) => samePlayerId(assignedPlayerId, playerId))?.[0] || null;
  if (assignedSlot) return !String(assignedSlot).includes('bench');
  const firstSub = playerSubEvents[0] || null;
  if (firstSub) {
    if (samePlayerId(firstSub.onPlayerId, playerId) && !samePlayerId(firstSub.offPlayerId, playerId)) return false;
    if (samePlayerId(firstSub.offPlayerId, playerId) && !samePlayerId(firstSub.onPlayerId, playerId)) return true;
  }
  return Boolean(playerEntry);
}

function getPlayerTimelineContext(week, playerId, playerEntry) {
  const playerTeamMap = buildPlayerTeamMap(week);
  const team = playerEntry?.team || playerTeamMap[playerId] || playerTeamMap[String(playerId)] || null;
  const base = {
    tracked: false,
    hasSubstitutions: false,
    startedOnPitch: Boolean(playerEntry),
    finishedOnPitch: Boolean(playerEntry),
    wasOnPitch: Boolean(playerEntry),
    wasOffPitch: false,
    onPitchGoalsFor: 0,
    onPitchGoalsAgainst: 0,
    onPitchGoalDiff: 0,
    offPitchGoalsFor: 0,
    offPitchGoalsAgainst: 0,
    offPitchGoalDiff: 0,
    unresolvedGoalsFor: 0,
    unresolvedGoalsAgainst: 0,
  };
  if (!playerEntry || !team) return base;

  const goalEvents = buildWeekGoalEvents(week, playerTeamMap);
  const playerSubEvents = buildWeekSubstitutionEvents(week, playerTeamMap)
    .filter((entry) => samePlayerId(entry.offPlayerId, playerId) || samePlayerId(entry.onPlayerId, playerId));
  const score = getTeamScoreForPlayer(week, team);
  let isOnPitch = getInitialPresenceState(week, playerId, playerEntry, playerSubEvents);

  base.startedOnPitch = isOnPitch;
  base.wasOnPitch = isOnPitch || playerSubEvents.some((entry) => samePlayerId(entry.onPlayerId, playerId));
  base.wasOffPitch = !isOnPitch || playerSubEvents.some((entry) => samePlayerId(entry.offPlayerId, playerId));
  base.hasSubstitutions = playerSubEvents.length > 0;

  if (!playerSubEvents.length) {
    if (score.goalsFor !== null && score.goalsAgainst !== null) {
      if (isOnPitch) {
        base.onPitchGoalsFor = score.goalsFor;
        base.onPitchGoalsAgainst = score.goalsAgainst;
      } else {
        base.offPitchGoalsFor = score.goalsFor;
        base.offPitchGoalsAgainst = score.goalsAgainst;
      }
      base.tracked = true;
      base.finishedOnPitch = isOnPitch;
    } else if (goalEvents.length > 0) {
      goalEvents.forEach((entry) => {
        if (isOnPitch) {
          if (entry.team === team) base.onPitchGoalsFor += 1;
          else base.onPitchGoalsAgainst += 1;
        } else if (entry.team === team) base.offPitchGoalsFor += 1;
        else base.offPitchGoalsAgainst += 1;
      });
      base.tracked = true;
      base.finishedOnPitch = isOnPitch;
    }
  } else {
    let classifiedGoalsFor = 0;
    let classifiedGoalsAgainst = 0;
    let subIndex = 0;

    goalEvents.forEach((entry) => {
      while (subIndex < playerSubEvents.length && playerSubEvents[subIndex].minute <= entry.minute) {
        const nextSub = playerSubEvents[subIndex];
        if (samePlayerId(nextSub.offPlayerId, playerId)) isOnPitch = false;
        if (samePlayerId(nextSub.onPlayerId, playerId)) isOnPitch = true;
        subIndex += 1;
      }

      if (isOnPitch) {
        if (entry.team === team) {
          base.onPitchGoalsFor += 1;
          classifiedGoalsFor += 1;
        } else {
          base.onPitchGoalsAgainst += 1;
          classifiedGoalsAgainst += 1;
        }
      } else if (entry.team === team) {
        base.offPitchGoalsFor += 1;
        classifiedGoalsFor += 1;
      } else {
        base.offPitchGoalsAgainst += 1;
        classifiedGoalsAgainst += 1;
      }
    });

    while (subIndex < playerSubEvents.length) {
      const nextSub = playerSubEvents[subIndex];
      if (samePlayerId(nextSub.offPlayerId, playerId)) isOnPitch = false;
      if (samePlayerId(nextSub.onPlayerId, playerId)) isOnPitch = true;
      subIndex += 1;
    }

    if (score.goalsFor !== null) base.unresolvedGoalsFor = Math.max(0, score.goalsFor - classifiedGoalsFor);
    if (score.goalsAgainst !== null) base.unresolvedGoalsAgainst = Math.max(0, score.goalsAgainst - classifiedGoalsAgainst);
    base.tracked = goalEvents.length > 0 || ((score.goalsFor || 0) === 0 && (score.goalsAgainst || 0) === 0);
    base.finishedOnPitch = isOnPitch;
  }

  base.onPitchGoalDiff = base.onPitchGoalsFor - base.onPitchGoalsAgainst;
  base.offPitchGoalDiff = base.offPitchGoalsFor - base.offPitchGoalsAgainst;
  return base;
}

function getStableAbsenceTeam(weeks, playerId) {
  const teams = new Set(
    (weeks || [])
      .filter((week) => !week?.isSeason)
      .map((week) => week?.players?.find((entry) => samePlayerId(entry.playerId, playerId))?.team || null)
      .filter((team) => team === 'red' || team === 'blue')
  );
  return teams.size === 1 ? [...teams][0] : null;
}

function buildAbsenceContext(weeks, playerId, playerObj) {
  const stableTeam = getStableAbsenceTeam(weeks, playerId);
  const result = {
    available: Boolean(stableTeam),
    team: stableTeam,
    games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    winRate: null,
  };
  if (!stableTeam) return result;

  const firstAppearanceDate = [...(weeks || [])]
    .filter((week) => !week?.isSeason && week?.date && week?.players?.some((entry) => samePlayerId(entry.playerId, playerId)))
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0]?.date || null;
  let earliestEligibleDate = firstAppearanceDate ? new Date(firstAppearanceDate) : null;
  if (playerObj?.joinedYear) {
    const joinedDate = new Date(`${playerObj.joinedYear}-01-01`);
    earliestEligibleDate = earliestEligibleDate
      ? new Date(Math.min(earliestEligibleDate.getTime(), joinedDate.getTime()))
      : joinedDate;
  }

  [...(weeks || [])]
    .filter((week) => !week?.isSeason && week?.date && !week?.players?.some((entry) => samePlayerId(entry.playerId, playerId)))
    .forEach((week) => {
      const weekDate = new Date(week.date);
      if (earliestEligibleDate && weekDate < earliestEligibleDate) return;
      const score = getTeamScoreForPlayer(week, stableTeam);
      if (score.goalsFor === null || score.goalsAgainst === null) return;
      result.games += 1;
      result.gf += score.goalsFor;
      result.ga += score.goalsAgainst;
      if (score.goalsFor > score.goalsAgainst) result.wins += 1;
      else if (score.goalsFor < score.goalsAgainst) result.losses += 1;
      else result.draws += 1;
    });

  result.gd = result.gf - result.ga;
  result.winRate = result.games > 0 ? Math.round((result.wins / result.games) * 100) : null;
  return result;
}

export {
  buildAbsenceContext,
  getPlayerTimelineContext,
};

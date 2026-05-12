// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// components/SessionModals.js  -  Add/Edit session modals
//   Includes: EditWeekModal, AddWeekModal, ImportWeeksModal
// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
import React, { useState } from 'react';
import {
  POS_META, ASSESSMENTS, GOAL_TYPES, ASSIST_TYPES, PURE_FLAIR_TYPES,
  GOAL_TAGS, FLAIR_TAGS, MATCH_KEYWORDS, PLAYER_KEYWORDS,
  KW_BANK, KW_CATS, PLAYER_PALETTE, TEAM_SIDES, defBoost, getContrib, calcRating,
} from '../constants';
import { POSITIONS } from '../utils/helpers';
import { getPlayerStats } from '../services/playerStats';
import {
  PlayerAvatar, StatWithLip, HighlightedNotes, KeywordPickerModal, PosBadge, ContribBar, BadFoulEntry, extractPlayerSignals,
} from './SharedUI';
import { LineupPitchEditor } from './LineupPitchEditor';
import { MatchNotesSection } from './MatchNotesSection';
import { RollerNumberInput } from './RollerNumberInput';
import { formatDateKey, todayDateKey } from '../utils/date';
import {
  normaliseCommentary,
  resolveCommentaryTeams,
  countCommentaryGoalsByTeam,
  getPlayerCommentaryText,
  syncCommentaryGoalsWithStats,
  syncStatsFromCommentaryGoals,
} from '../utils/commentary';
import {
  assignPlayerToSlot,
  clampFormation,
  deriveTeamSideFromCounts,
  getAllLineupSlots,
  getDefaultFormation,
  getSlotLookup,
  normalisePitchAssignments,
  parseSquadCount,
} from '../utils/lineup';

function getSelectedPlayerTeamMap(selected, stats) {
  return selected.reduce((map, pid) => {
    map[pid] = stats[pid]?.team || null;
    return map;
  }, {});
}

function syncSessionStatsFromCommentary({ commentary, stats, selected }) {
  const playerTeamMap = getSelectedPlayerTeamMap(selected, stats);
  const resolvedCommentary = resolveCommentaryTeams(commentary, playerTeamMap);
  const resolvedStats = syncStatsFromCommentaryGoals({
    commentary: resolvedCommentary,
    stats,
    selected,
    playerTeamMap,
  });
  return {
    commentary: resolvedCommentary,
    stats: resolvedStats,
    playerTeamMap,
  };
}

function syncSessionCommentaryFromStats({ commentary, stats, selected, redScore, blueScore }) {
  const playerTeamMap = getSelectedPlayerTeamMap(selected, stats);
  const resolvedCommentary = syncCommentaryGoalsWithStats({
    commentary,
    stats,
    selected,
    playerTeamMap,
    redScore,
    blueScore,
  });
  const resolvedStats = syncStatsFromCommentaryGoals({
    commentary: resolvedCommentary,
    stats,
    selected,
    playerTeamMap,
  });
  return {
    commentary: resolvedCommentary,
    stats: resolvedStats,
    playerTeamMap,
  };
}

function parseScoreFloor(raw) {
  if (raw === null || raw === undefined || raw === "") return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function normaliseOtherFixtureState(fixture) {
  if (!fixture || typeof fixture !== 'object') {
    return {
      id: `other-fixture-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      homeOpponentId: '',
      awayOpponentId: '',
      homeScore: '',
      awayScore: '',
    };
  }
  return {
    id: fixture.id || `other-fixture-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    homeOpponentId: fixture.homeOpponentId ? String(fixture.homeOpponentId) : '',
    awayOpponentId: fixture.awayOpponentId ? String(fixture.awayOpponentId) : '',
    homeScore: fixture.homeScore === null || fixture.homeScore === undefined ? '' : String(Math.max(0, Number(fixture.homeScore) || 0)),
    awayScore: fixture.awayScore === null || fixture.awayScore === undefined ? '' : String(Math.max(0, Number(fixture.awayScore) || 0)),
  };
}

function getOtherFixtureSlotCount(opponents, selectedOpponentId) {
  const availableCount = (Array.isArray(opponents) ? opponents : []).filter((opponent) => String(opponent.id) !== String(selectedOpponentId || '')).length;
  return Math.max(0, Math.floor(availableCount / 2));
}

function syncOtherFixtureState(fixtures, opponents, selectedOpponentId) {
  const blockedOpponentId = selectedOpponentId ? String(selectedOpponentId) : null;
  const validOpponentIds = new Set(
    (Array.isArray(opponents) ? opponents : [])
      .map((opponent) => opponent?.id)
      .filter((id) => id !== null && id !== undefined && id !== '')
      .map((id) => String(id))
      .filter((id) => id !== blockedOpponentId)
  );
  const slotCount = getOtherFixtureSlotCount(opponents, selectedOpponentId);
  const next = (Array.isArray(fixtures) ? fixtures : [])
    .map(normaliseOtherFixtureState)
    .map((fixture) => ({
      ...fixture,
      homeOpponentId: validOpponentIds.has(fixture.homeOpponentId) ? fixture.homeOpponentId : '',
      awayOpponentId: validOpponentIds.has(fixture.awayOpponentId) ? fixture.awayOpponentId : '',
    }))
    .map((fixture) => (
      fixture.homeOpponentId && fixture.homeOpponentId === fixture.awayOpponentId
        ? { ...fixture, awayOpponentId: '' }
        : fixture
    ))
    .slice(0, slotCount);

  while (next.length < slotCount) {
    next.push(normaliseOtherFixtureState());
  }
  return next;
}

function serialiseOtherFixtures(fixtures) {
  return (Array.isArray(fixtures) ? fixtures : [])
    .map(normaliseOtherFixtureState)
    .filter((fixture) => fixture.homeOpponentId && fixture.awayOpponentId && fixture.homeOpponentId !== fixture.awayOpponentId)
    .map((fixture) => ({
      id: fixture.id,
      homeOpponentId: fixture.homeOpponentId,
      awayOpponentId: fixture.awayOpponentId,
      homeScore: fixture.homeScore === '' ? null : Math.max(0, Number(fixture.homeScore) || 0),
      awayScore: fixture.awayScore === '' ? null : Math.max(0, Number(fixture.awayScore) || 0),
    }));
}

function CompetitiveOtherFixturesEditor({ fixtures, setFixtures, opponents, selectedOpponentId, accent = '#69d77d' }) {
  const availableOpponents = React.useMemo(
    () => (Array.isArray(opponents) ? opponents : []).filter((opponent) => String(opponent.id) !== String(selectedOpponentId || '')),
    [opponents, selectedOpponentId]
  );
  const slotCount = getOtherFixtureSlotCount(opponents, selectedOpponentId);

  const getOptionsForFixture = (fixtureId, lockedId = null) => {
    const used = new Set();
    fixtures.forEach((fixture) => {
      if (fixture.id === fixtureId) return;
      if (fixture.homeOpponentId) used.add(String(fixture.homeOpponentId));
      if (fixture.awayOpponentId) used.add(String(fixture.awayOpponentId));
    });
    return availableOpponents.filter((opponent) => !used.has(String(opponent.id)) || String(opponent.id) === String(lockedId || ''));
  };

  const updateFixture = (fixtureId, patch) => {
    setFixtures((current) => syncOtherFixtureState(
      current.map((fixture) => {
        if (fixture.id !== fixtureId) return fixture;
        const nextFixture = { ...fixture, ...patch };
        if (nextFixture.homeOpponentId && nextFixture.homeOpponentId === nextFixture.awayOpponentId) {
          if (Object.prototype.hasOwnProperty.call(patch, 'homeOpponentId')) {
            nextFixture.awayOpponentId = '';
          } else {
            nextFixture.homeOpponentId = '';
          }
        }
        return nextFixture;
      }),
      opponents,
      selectedOpponentId
    ));
  };

  if (slotCount === 0) {
    return (
      <div style={{ marginBottom: 18, borderRadius: 16, border: `1px dashed ${accent}33`, padding: 16, color: '#93a59d', fontSize: 13, lineHeight: 1.55 }}>
        No extra league fixtures are available for this match day yet. Add more opponent teams to this season and the other fixture slots will appear here automatically.
      </div>
    );
  }

  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ color: '#bdbdbd', fontSize: 16, fontWeight: 900, letterSpacing: 1.2, marginBottom: 6 }}>OTHER MATCH DAY GAMES</div>
      <div style={{ color: '#7f9088', fontSize: 12, lineHeight: 1.55, marginBottom: 12 }}>
        Fill in the other fixtures from this round. Only opposition teams can be used here, and each team can appear once across the available slots.
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        {fixtures.map((fixture, index) => {
          const homeOptions = getOptionsForFixture(fixture.id, fixture.homeOpponentId).filter((opponent) => String(opponent.id) !== String(fixture.awayOpponentId || ''));
          const awayOptions = getOptionsForFixture(fixture.id, fixture.awayOpponentId).filter((opponent) => String(opponent.id) !== String(fixture.homeOpponentId || ''));
          return (
            <div key={fixture.id} style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 14 }}>
              <div style={{ fontSize: 10, color: '#7f9088', fontWeight: 800, letterSpacing: 1, marginBottom: 10 }}>FIXTURE {index + 1}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 78px 56px 78px minmax(0, 1fr)', gap: 10, alignItems: 'center' }}>
                <select
                  value={fixture.homeOpponentId || ''}
                  onChange={(event) => updateFixture(fixture.id, { homeOpponentId: event.target.value || '' })}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 10, padding: '10px 12px', color: '#fff', fontSize: 14, fontWeight: 700 }}
                >
                  <option value="" style={{ color: '#111', background: '#fff' }}>Home team</option>
                  {homeOptions.map((opponent) => (
                    <option key={opponent.id} value={opponent.id} style={{ color: '#111', background: '#fff' }}>
                      {opponent.badge || 'Ã°Å¸â€ºÂ¡Ã¯Â¸Â'} {opponent.name}
                    </option>
                  ))}
                </select>

                <RollerNumberInput value={fixture.homeScore} onChange={(value) => updateFixture(fixture.id, { homeScore: value })} allowBlank={true} max={20} width={78} height={96} centerFontSize={30} sideFontSize={16} accent={accent} />
                <div style={{ textAlign: 'center', fontFamily: "'Bebas Neue',cursive", fontSize: 22, color: '#6f867b', letterSpacing: 2 }}>VS</div>
                <RollerNumberInput value={fixture.awayScore} onChange={(value) => updateFixture(fixture.id, { awayScore: value })} allowBlank={true} max={20} width={78} height={96} centerFontSize={30} sideFontSize={16} accent={accent} />

                <select
                  value={fixture.awayOpponentId || ''}
                  onChange={(event) => updateFixture(fixture.id, { awayOpponentId: event.target.value || '' })}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 10, padding: '10px 12px', color: '#fff', fontSize: 14, fontWeight: 700 }}
                >
                  <option value="" style={{ color: '#111', background: '#fff' }}>Away team</option>
                  {awayOptions.map((opponent) => (
                    <option key={opponent.id} value={opponent.id} style={{ color: '#111', background: '#fff' }}>
                      {opponent.badge || 'Ã°Å¸â€ºÂ¡Ã¯Â¸Â'} {opponent.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function buildInitialLineupState({ week = null, stats = {}, selected = [] }) {
  const selectedStats = selected.map((pid) => stats[pid]).filter(Boolean);
  const inferredRedCount = selectedStats.filter((player) => player?.team === "red").length || null;
  const inferredBlueCount = selectedStats.filter((player) => player?.team === "blue").length || null;
  const redCount = week?.redCount ?? inferredRedCount;
  const blueCount = week?.blueCount ?? inferredBlueCount;
  const redFormation = clampFormation(redCount, week?.redFormation || "") || getDefaultFormation(redCount);
  const blueFormation = clampFormation(blueCount, week?.blueFormation || "") || getDefaultFormation(blueCount);
  const shouldIncludeBenchSlots = Boolean(
    week?.substitutionMode === 'hard-limit'
    || week?.opponentId
    || (week?.pitchAssignments && Object.keys(week.pitchAssignments).some((slotId) => String(slotId).includes('bench')))
    || (Array.isArray(week?.substitutions) && week.substitutions.length > 0)
  );
  const slots = getAllLineupSlots({ redCount, blueCount, redFormation, blueFormation, benchSlotsPerTeam: shouldIncludeBenchSlots ? 5 : 0 });
  const slotIds = slots.map((slot) => slot.id);
  let assignments = normalisePitchAssignments(week?.pitchAssignments, slotIds);
  if (!Object.keys(assignments).length && slotIds.length) {
    const slotPools = {
      red: slots.filter((slot) => slot.team === "red"),
      blue: slots.filter((slot) => slot.team === "blue"),
    };
    const positionRank = { defender: 0, playmaker: 1, attacker: 2 };
    ["red", "blue"].forEach((team) => {
      const teamPlayers = selected
        .map((pid) => ({ pid, stat: stats[pid] }))
        .filter(({ stat }) => stat?.team === team)
        .sort((a, b) => (positionRank[a.stat?.position] ?? 1) - (positionRank[b.stat?.position] ?? 1));
      teamPlayers.forEach(({ pid }, index) => {
        const slot = slotPools[team][index];
        if (slot) assignments[slot.id] = pid;
      });
    });
  }
  return {
    redCount,
    blueCount,
    redFormation,
    blueFormation,
    assignments,
    freePitchMode: Boolean(week?.freePitchMode),
    freePitchPlayers: normaliseFreePitchPlayers(week?.freePitchPlayers),
  };
}

function getCompetitiveSideMeta(competitiveConfig, team) {
  const getReadableAccentText = (color, fallback) => {
    if (typeof color !== "string") return fallback;
    const match = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!match) return fallback;
    let hex = match[1];
    if (hex.length === 3) hex = hex.split("").map((part) => `${part}${part}`).join("");
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (luminance >= 0.48) return `rgb(${r}, ${g}, ${b})`;
    const mix = Math.min(0.72, 0.34 + (0.48 - luminance));
    const brighten = (channel) => Math.round(channel + ((255 - channel) * mix));
    return `rgb(${brighten(r)}, ${brighten(g)}, ${brighten(b)})`;
  };

  if (!competitiveConfig) {
    const color = team === 'red' ? '#f44336' : '#2196f3';
    return {
      name: team === 'red' ? 'Red' : 'Blue',
      badge: team === 'red' ? 'R' : 'B',
      color,
      textColor: getReadableAccentText(color, team === 'red' ? '#ff8a80' : '#90caf9'),
    };
  }
  const side = team === 'red' ? competitiveConfig.team : competitiveConfig.opponent;
  const color = side?.color || (team === 'red' ? '#f44336' : '#2196f3');
  return {
    name: side?.name || (team === 'red' ? 'Our Team' : 'Opposition'),
    badge: side?.badge || 'Team',
    color,
    textColor: getReadableAccentText(color, team === 'red' ? '#ff8a80' : '#90caf9'),
  };
}

function getCompetitiveOpponentIdSet(competitiveConfig) {
  return new Set(
    (competitiveConfig?.opponent?.players || [])
      .map((player) => player?.id)
      .filter((value) => value !== null && value !== undefined && value !== '')
      .map((value) => String(value))
  );
}

function filterSessionPitchAssignments(assignments, lineupSlots, selected, competitiveConfig) {
  const validSlotIds = lineupSlots.map((slot) => slot.id);
  const cleaned = normalisePitchAssignments(assignments, validSlotIds);
  const selectedIds = new Set(selected.map((id) => String(id)));
  const opponentIds = getCompetitiveOpponentIdSet(competitiveConfig);
  const slotLookup = getSlotLookup(lineupSlots);
  return Object.entries(cleaned).reduce((next, [slotId, playerId]) => {
    const slot = slotLookup[slotId];
    if (!slot) return next;
    if (selectedIds.has(String(playerId))) {
      next[slotId] = playerId;
      return next;
    }
    if (competitiveConfig && slot.team === 'blue' && opponentIds.has(String(playerId))) {
      next[slotId] = playerId;
    }
    return next;
  }, {});
}

function buildCompetitiveOpponentAssignments(assignments, lineupSlots, competitiveConfig) {
  if (!competitiveConfig?.opponent?.players?.length) return assignments || {};
  const blueSlots = lineupSlots.filter((slot) => slot.team === 'blue');
  if (!blueSlots.length) return assignments || {};
  let next = Object.entries(assignments || {}).reduce((map, [slotId, playerId]) => {
    const slot = lineupSlots.find((entry) => String(entry.id) === String(slotId));
    if (!slot || slot.team !== 'blue') map[slotId] = playerId;
    return map;
  }, {});
  blueSlots.forEach((slot, index) => {
    const player = competitiveConfig.opponent.players[index];
    next = assignPlayerToSlot(next, slot.id, player ? player.id : null);
  });
  return next;
}

function buildCommentarySubstitutionPools(assignments, lineupSlots) {
  const slotLookup = getSlotLookup(lineupSlots);
  return Object.entries(assignments || {}).reduce((pools, [slotId, playerId]) => {
    const slot = slotLookup[slotId];
    if (!slot || playerId === null || playerId === undefined || playerId === '') return pools;
    const team = slot.team === 'blue' ? 'blue' : 'red';
    const bucket = isBenchLineupSlot(slot) ? 'onByTeam' : 'offByTeam';
    pools[bucket][team].push(playerId);
    return pools;
  }, {
    offByTeam: { red: [], blue: [] },
    onByTeam: { red: [], blue: [] },
  });
}

function samePlayerId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function isBenchLineupSlot(slot) {
  return Boolean(slot && (slot.role === 'bench' || slot.position === 'bench' || String(slot.id || '').includes('-bench-')));
}

function playerHasSubstitutionRecord(substitutions = [], playerId) {
  return (substitutions || []).some((entry) => samePlayerId(entry?.offPlayerId, playerId) || samePlayerId(entry?.onPlayerId, playerId));
}

function normaliseTrackedSubstitutions(substitutions = []) {
  return (Array.isArray(substitutions) ? substitutions : []).reduce((list, entry, index) => {
    const offPlayerId = entry?.offPlayerId ?? null;
    const onPlayerId = entry?.onPlayerId ?? null;
    if ((offPlayerId === null || offPlayerId === undefined || offPlayerId === '')
      && (onPlayerId === null || onPlayerId === undefined || onPlayerId === '')) {
      return list;
    }
    list.push({
      id: entry?.id || `sub_${index}_${String(offPlayerId ?? 'x')}_${String(onPlayerId ?? 'x')}`,
      team: entry?.team === 'blue' ? 'blue' : 'red',
      offPlayerId,
      onPlayerId,
      minute: Number.isFinite(Number(entry?.minute)) ? Math.max(1, Number(entry.minute)) : null,
      source: entry?.source === 'commentary' ? 'commentary' : 'manual',
      commentaryEntryId: entry?.commentaryEntryId || null,
    });
    return list;
  }, []);
}

function areTrackedSubstitutionsEqual(a = [], b = []) {
  const left = normaliseTrackedSubstitutions(a);
  const right = normaliseTrackedSubstitutions(b);
  if (left.length !== right.length) return false;
  return left.every((entry, index) => {
    const other = right[index];
    return entry.id === other.id
      && entry.team === other.team
      && samePlayerId(entry.offPlayerId, other.offPlayerId)
      && samePlayerId(entry.onPlayerId, other.onPlayerId)
      && entry.minute === other.minute
      && entry.source === other.source
      && entry.commentaryEntryId === other.commentaryEntryId;
  });
}

function syncTrackedSubstitutionsWithCommentary(substitutions = [], commentary = [], playerTeamMap = {}) {
  const base = normaliseTrackedSubstitutions(substitutions);
  const manualEntries = base.filter((entry) => entry.source !== 'commentary');
  const commentaryEntries = resolveCommentaryTeams(commentary, playerTeamMap)
    .filter((entry) => entry?.type === 'substitution' && entry?.playerId && entry?.assistPlayerId)
    .map((entry) => ({
      id: `sub_commentary_${entry.id}`,
      team: entry.team === 'blue' ? 'blue' : 'red',
      offPlayerId: entry.playerId,
      onPlayerId: entry.assistPlayerId,
      minute: Number.isFinite(Number(entry?.minute)) ? Math.max(1, Number(entry.minute)) : null,
      source: 'commentary',
      commentaryEntryId: entry.id,
    }));

  const merged = [...manualEntries];
  commentaryEntries.forEach((entry) => {
    const duplicateIndex = merged.findIndex((manualEntry) =>
      manualEntry.team === entry.team
      && samePlayerId(manualEntry.offPlayerId, entry.offPlayerId)
      && samePlayerId(manualEntry.onPlayerId, entry.onPlayerId)
    );
    if (duplicateIndex >= 0) {
      if (entry.minute !== null && merged[duplicateIndex].minute !== entry.minute) {
        merged[duplicateIndex] = {
          ...merged[duplicateIndex],
          minute: entry.minute,
        };
      }
      return;
    }
    merged.push(entry);
  });

  return areTrackedSubstitutionsEqual(base, merged) ? substitutions : merged;
}

function appendTrackedSubstitution(substitutions = [], event) {
  const offPlayerId = event?.offPlayerId ?? null;
  const onPlayerId = event?.onPlayerId ?? null;
  if ((offPlayerId === null || offPlayerId === undefined || offPlayerId === '')
    && (onPlayerId === null || onPlayerId === undefined || onPlayerId === '')) {
    return substitutions;
  }
  const exists = (substitutions || []).some((entry) =>
    entry?.team === event?.team
    && samePlayerId(entry?.offPlayerId, offPlayerId)
    && samePlayerId(entry?.onPlayerId, onPlayerId)
  );
  if (exists) return substitutions;
  return [
    ...(substitutions || []),
    {
      id: `sub_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      team: event?.team === 'blue' ? 'blue' : 'red',
      offPlayerId,
      onPlayerId,
      minute: null,
      source: 'manual',
      commentaryEntryId: null,
    },
  ];
}

function getHardSubSwapOptions({ playerId, assignments, lineupSlots, substitutions, players }) {
  const slotLookup = getSlotLookup(lineupSlots);
  const currentSlotId = Object.keys(assignments || {}).find((slotId) => samePlayerId(assignments[slotId], playerId));
  if (!currentSlotId) return [];
  const currentSlot = slotLookup[currentSlotId];
  if (!currentSlot || playerHasSubstitutionRecord(substitutions, playerId)) return [];
  const currentIsBench = isBenchLineupSlot(currentSlot);

  return Object.keys(assignments || {}).reduce((list, slotId) => {
    if (slotId === currentSlotId) return list;
    const slot = slotLookup[slotId];
    const candidateId = assignments[slotId];
    if (!slot || !candidateId) return list;
    if (slot.team !== currentSlot.team) return list;
    if (playerHasSubstitutionRecord(substitutions, candidateId)) return list;
    if (isBenchLineupSlot(slot) === currentIsBench) return list;
    const player = (players || []).find((entry) => samePlayerId(entry.id, candidateId));
    if (!player) return list;
    list.push({
      player,
      slotId,
      slot,
    });
    return list;
  }, []);
}

function applyHardSubstitution({ playerId, swapPlayerId, assignments, lineupSlots, substitutions }) {
  const slotLookup = getSlotLookup(lineupSlots);
  const currentSlotId = Object.keys(assignments || {}).find((slotId) => samePlayerId(assignments[slotId], playerId));
  const swapSlotId = Object.keys(assignments || {}).find((slotId) => samePlayerId(assignments[slotId], swapPlayerId));
  if (!currentSlotId || !swapSlotId) {
    return {
      assignments,
      substitutions,
    };
  }

  const currentSlot = slotLookup[currentSlotId];
  const swapSlot = slotLookup[swapSlotId];
  if (!currentSlot || !swapSlot || currentSlot.team !== swapSlot.team) {
    return {
      assignments,
      substitutions,
    };
  }

  const currentIsBench = isBenchLineupSlot(currentSlot);
  const swapIsBench = isBenchLineupSlot(swapSlot);
  if (currentIsBench === swapIsBench) {
    return {
      assignments,
      substitutions,
    };
  }

  const nextAssignments = {
    ...(assignments || {}),
    [currentSlotId]: swapPlayerId,
    [swapSlotId]: playerId,
  };

  const offPlayerId = currentIsBench ? swapPlayerId : playerId;
  const onPlayerId = currentIsBench ? playerId : swapPlayerId;

  return {
    assignments: nextAssignments,
    substitutions: appendTrackedSubstitution(substitutions, {
      team: currentSlot.team,
      offPlayerId,
      onPlayerId,
    }),
  };
}

function MatchFactsPopup({
  player,
  stat,
  slot,
  teamLabel,
  teamMeta = null,
  rating = null,
  teamGoals = 0,
  conceded = null,
  contribution = null,
  defensive = null,
  teamGoalsUsed = 0,
  teamAssistsUsed = 0,
  teamGoalMax = 0,
  assessmentChoices = [],
  allPlayers = [],
  onClose,
  onUpdateField,
  onUpdateGoalField,
  onSetAssessment = () => {},
  canToggleTracking = true,
  substitutionMode = 'rolling',
  substitutionOptions = [],
  onApplySubstitution = () => {},
}) {
  const [showSubPicker, setShowSubPicker] = useState(false);
  const appearanceOnly = Boolean(stat?.appearanceOnly);
  const statTeamColor = stat?.team === 'red' ? '#ff8a80' : stat?.team === 'blue' ? '#90caf9' : '#bbb';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3200,
        background: 'rgba(5,8,12,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 760,
          borderRadius: 22,
          border: `1px solid ${teamMeta?.color || 'rgba(255,215,0,0.22)'}`,
          background: 'linear-gradient(180deg, rgba(36,16,24,0.98), rgba(22,14,24,0.98))',
          boxShadow: '0 26px 60px rgba(0,0,0,0.42)',
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <PlayerAvatar player={player} size={48} />
            <div style={{ minWidth: 0 }}>
              <div style={{ color: '#fff', fontSize: 26, fontWeight: 900, fontFamily: "'Bebas Neue',cursive", letterSpacing: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {player?.name}
              </div>
              <div style={{ marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ color: statTeamColor, fontSize: 11, fontWeight: 800, letterSpacing: 1 }}>
                  {teamLabel || 'No team'}
                </span>
                {slot ? (
                  <span style={{ color: '#7f8a98', fontSize: 11, fontWeight: 700 }}>
                    {slot.label}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          {!appearanceOnly && (
            <div style={{ textAlign: 'right', minWidth: 92 }}>
              <div style={{ fontSize: 42, lineHeight: 1, fontWeight: 900, color: '#fff', fontFamily: "'Bebas Neue',cursive" }}>
                {rating ?? '-'}
              </div>
              <div style={{ fontSize: 10, color: '#888', letterSpacing: 1 }}>LIVE RATING</div>
            </div>
          )}
          <button
            onClick={onClose}
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.05)',
              color: '#bbb',
              cursor: 'pointer',
              fontWeight: 800,
            }}
          >
            x
          </button>
        </div>

        {canToggleTracking && (
          <button
            onClick={() => onUpdateField('appearanceOnly', !appearanceOnly)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 12,
              border: appearanceOnly ? '1px solid rgba(255,152,0,0.35)' : '1px solid rgba(255,255,255,0.08)',
              background: appearanceOnly ? 'rgba(255,152,0,0.14)' : 'rgba(255,255,255,0.04)',
              color: appearanceOnly ? '#ffb74d' : '#fff',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {appearanceOnly ? 'Enable Full Match Tracking' : 'Set Appearance Only'}
          </button>
        )}

        <div style={{ marginBottom: 4 }}>
          <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>POSITION</div>
          <div style={{ display: 'flex', gap: 4 }}>
            {POSITIONS.map((pos) => {
              const meta = POS_META[pos];
              return (
                <button
                  key={pos}
                  onClick={() => onUpdateField('position', pos)}
                  style={{
                    flex: 1,
                    padding: '9px 2px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 700,
                    background: stat?.position === pos ? `${meta.color}25` : 'rgba(255,255,255,0.05)',
                    color: stat?.position === pos ? meta.color : '#555',
                    outline: stat?.position === pos ? `2px solid ${meta.color}` : 'none',
                  }}
                >
                  {meta.icon}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start' }}>
          {[
            ['goals', 'Goals'],
            ['assists', 'Assists'],
            ['errLeadToGoal', 'Led to Goal'],
            ['notableMistakes', 'Mistakes'],
            ['defBlock', 'Blocks'],
            ['flairMoment', 'Flair'],
          ].map(([field, label]) => (
            <div key={field} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, color: '#888' }}>{label}</label>
              <input
                type="number"
                min="0"
                value={stat?.[field] ?? 0}
                onChange={(event) => {
                  const value = Number(event.target.value) || 0;
                  if (field === 'goals' || field === 'assists') {
                    onUpdateGoalField(field, value);
                  } else {
                    onUpdateField(field, value);
                  }
                }}
                style={{ width: 58, background: '#1a1a2e', border: '1px solid #333', borderRadius: 8, padding: '7px 8px', color: '#fff', fontSize: 16, textAlign: 'center' }}
              />
            </div>
          ))}
          {!!(stat?.goals ?? 0) && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 22, color: '#ddd', fontSize: 12, fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={!!stat?.matchWinGoal}
                onChange={() => onUpdateField('matchWinGoal', stat?.matchWinGoal ? 0 : 1)}
                style={{ accentColor: '#ffd700', width: 14, height: 14 }}
              />
              Winning Goal
            </label>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          <button
            onClick={() => onUpdateField('yellowCards', Math.min(2, ((stat?.yellowCards ?? 0) + 1) % 3))}
            style={{ padding: '10px 8px', borderRadius: 12, border: '1px solid rgba(255,214,10,0.28)', background: 'rgba(255,214,10,0.12)', color: '#ffe082', cursor: 'pointer', fontWeight: 800 }}
          >
            Yellow {stat?.yellowCards ?? 0}
          </button>
          <button
            onClick={() => onUpdateField('redCard', !stat?.redCard)}
            style={{ padding: '10px 8px', borderRadius: 12, border: '1px solid rgba(244,67,54,0.28)', background: stat?.redCard ? 'rgba(244,67,54,0.18)' : 'rgba(244,67,54,0.08)', color: '#ff8a80', cursor: 'pointer', fontWeight: 800 }}
          >
            {stat?.redCard ? 'Red Card: Yes' : 'Red Card'}
          </button>
          <button
            onClick={() => onUpdateField('injured', !stat?.injured)}
            style={{ padding: '10px 8px', borderRadius: 12, border: '1px solid rgba(100,181,246,0.28)', background: stat?.injured ? 'rgba(100,181,246,0.18)' : 'rgba(100,181,246,0.08)', color: '#90caf9', cursor: 'pointer', fontWeight: 800 }}
          >
            {stat?.injured ? 'Injured: Yes' : 'Injury'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px', fontSize: 11 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span style={{ color: '#666' }}>Team goals</span><span style={{ color: '#fff', fontWeight: 700 }}>{teamGoalsUsed}/{teamGoalMax}</span></div>
            <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 3, marginBottom: 6, overflow: 'hidden' }}><div style={{ height: '100%', width: `${teamGoalMax > 0 ? Math.min(100, (teamGoalsUsed / teamGoalMax) * 100) : 0}%`, background: teamMeta?.color || '#f44336', borderRadius: 3 }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span style={{ color: '#666' }}>Team assists</span><span style={{ color: '#fff', fontWeight: 700 }}>{teamAssistsUsed}/{teamGoalMax}</span></div>
            <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}><div style={{ height: '100%', width: `${teamGoalMax > 0 ? Math.min(100, (teamAssistsUsed / teamGoalMax) * 100) : 0}%`, background: teamMeta?.color || '#f44336', borderRadius: 3 }} /></div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: '#555', marginBottom: 5 }}>DEFENSIVE{defensive?.boost > 0 ? ` Ã¢â€ â€™ +${defensive.boost} rtg` : ''}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: conceded === 0 ? '#4fc3f7' : conceded <= 2 ? '#81c784' : conceded <= 4 ? '#ffb74d' : '#888' }}>{defensive?.label || 'No score set'}</div>
          </div>
          <div style={{ background: 'rgba(255,87,34,0.05)', border: '1px solid rgba(255,87,34,0.12)', borderRadius: 10, padding: '10px 12px' }}>
            <BadFoulEntry fouls={stat?.badFouls || []} onChange={(value) => onUpdateField('badFouls', value)} allPlayers={allPlayers} />
          </div>
          <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: '#555', marginBottom: 5 }}>CONTRIBUTION{contribution?.pct !== null && contribution?.pct !== undefined ? ` (+${contribution.bonus} rtg)` : ''}</div>
            {contribution?.pct !== null && contribution?.pct !== undefined ? (
              <ContribBar pct={contribution.pct} label={contribution.label} tier={contribution.tier} size="small" />
            ) : (
              <div style={{ fontSize: 13, color: '#666' }}>No attacking output yet</div>
            )}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>ASSESSMENT</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {assessmentChoices.map((choice) => (
              <button
                key={choice.value}
                onClick={() => !choice.locked && onSetAssessment(choice.value)}
                disabled={choice.locked}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: 'none',
                  cursor: choice.locked ? 'not-allowed' : 'pointer',
                  fontSize: 11,
                  fontWeight: 700,
                  background: choice.selected ? `${choice.color}30` : choice.locked ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                  color: choice.selected ? choice.color : choice.locked ? '#333' : '#666',
                  outline: choice.selected ? `2px solid ${choice.color}` : 'none',
                  opacity: choice.locked ? 0.4 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 11, color: '#888' }}>Notes</label>
          <textarea
            rows={4}
            value={stat?.notes || ''}
            onChange={(event) => onUpdateField('notes', event.target.value)}
            style={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 12, padding: '10px 12px', color: '#fff', fontSize: 14, resize: 'vertical' }}
          />
        </div>

        {substitutionMode === 'hard-limit' && (
          <div style={{ borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 8 }}>
              <div>
                <div style={{ color: '#fff', fontSize: 13, fontWeight: 800 }}>Substitution</div>
                <div style={{ color: '#7f8a98', fontSize: 11 }}>
                  Bench players can only swap with starters, and each player can only be used once.
                </div>
              </div>
              <button
                onClick={() => setShowSubPicker((current) => !current)}
                disabled={!substitutionOptions.length}
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid rgba(76,175,80,0.24)',
                  background: substitutionOptions.length ? 'rgba(76,175,80,0.14)' : 'rgba(255,255,255,0.04)',
                  color: substitutionOptions.length ? '#81c784' : '#666',
                  cursor: substitutionOptions.length ? 'pointer' : 'not-allowed',
                  fontWeight: 800,
                }}
              >
                SUB
              </button>
            </div>
            {showSubPicker && substitutionOptions.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {substitutionOptions.map((option) => (
                  <button
                    key={option.player.id}
                    onClick={() => {
                      onApplySubstitution(option.player.id);
                      setShowSubPicker(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px',
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: 'rgba(255,255,255,0.04)',
                      color: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <PlayerAvatar player={option.player} size={28} />
                    <div style={{ minWidth: 0, textAlign: 'left' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{option.player.name}</div>
                      <div style={{ fontSize: 10, color: '#7f8a98' }}>{option.slot.label}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {showSubPicker && !substitutionOptions.length && (
              <div style={{ color: '#7f8a98', fontSize: 11 }}>
                No valid swap options for this player right now.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function CompetitiveScoreCard({ team, score, onChange, compact = false, competitiveConfig = null }) {
  const side = getCompetitiveSideMeta(competitiveConfig, team);
  return (
    <div style={{
      flex: 1,
      background: `${side.color}18`,
      padding: compact ? '12px 16px' : '14px 20px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: compact ? 4 : 6,
      minWidth: 0,
    }}>
      <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: compact ? 11 : 12, color: side.color, letterSpacing: 2, textAlign: 'center', lineHeight: 1.1 }}>
        {side.badge} {side.name.toUpperCase()}
      </div>
      <RollerNumberInput
        value={score}
        onChange={onChange}
        min={0}
        max={30}
        accent={side.color}
        width={compact ? 72 : 84}
        height={compact ? 100 : 116}
        centerFontSize={compact ? 32 : 40}
        sideFontSize={compact ? 16 : 18}
        borderRadius={compact ? 12 : 14}
        stepPixels={compact ? 18 : 20}
        ariaLabel={`${side.name} score`}
      />
    </div>
  );
}

function normaliseFreePitchPlayers(entries = []) {
  if (!Array.isArray(entries)) return [];
  return entries
    .map((entry, index) => {
      if (!entry || entry.playerId === null || entry.playerId === undefined || entry.playerId === "") return null;
      const x = Number(entry.x);
      const y = Number(entry.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      return {
        id: entry.id || `free_${index}_${String(entry.playerId)}`,
        playerId: entry.playerId,
        x: Math.max(4, Math.min(96, x)),
        y: Math.max(6, Math.min(94, y)),
        team: entry.team === "red" || entry.team === "blue" ? entry.team : (x < 50 ? "red" : "blue"),
      };
    })
    .filter(Boolean);
}

function applyLineupAssignmentsToStats({ stats, selected, assignments, slots, lineupActive }) {
  if (!lineupActive) return stats;
  const slotLookup = getSlotLookup(slots);
  const assignedPlayers = new Set();
  const nextStats = { ...stats };

  Object.entries(assignments || {}).forEach(([slotId, playerId]) => {
    const slot = slotLookup[slotId];
    if (!slot) return;
    assignedPlayers.add(String(playerId));
    const existing = nextStats[playerId] || {};
    nextStats[playerId] = {
      ...existing,
      team: slot.team,
      position: existing.position || slot.position || "attacker",
    };
  });

  selected.forEach((pid) => {
    if (assignedPlayers.has(String(pid))) return;
    nextStats[pid] = {
      ...(nextStats[pid] || {}),
      team: null,
    };
  });

  return nextStats;
}

function applyFreePitchAssignmentsToStats({ stats, selected, freePitchPlayers }) {
  const nextStats = { ...stats };
  const assignedPlayers = new Set();

  (freePitchPlayers || []).forEach((entry) => {
    assignedPlayers.add(String(entry.playerId));
    nextStats[entry.playerId] = {
      ...(nextStats[entry.playerId] || {}),
      team: entry.team || (entry.x < 50 ? "red" : "blue"),
    };
  });

  selected.forEach((pid) => {
    if (assignedPlayers.has(String(pid))) return;
    nextStats[pid] = {
      ...(nextStats[pid] || {}),
      team: null,
    };
  });

  return nextStats;
}

// ImportWeeksModal
function ImportWeeksModal({ players, onImport, onClose }) {
  const [mode, setMode]       = useState("weekly"); // "weekly" | "totals"
  const [inputMode, setInput] = useState("paste");  // "paste" | "file"
  const [raw, setRaw]         = useState("");
  const [preview, setPreview] = useState(null);
  const [skipped, setSkipped] = useState([]);
  const [error, setError]     = useState("");
  const IMPORT_YEAR           = new Date().getFullYear();
  const [seasonYear, setSeasonYear] = useState(IMPORT_YEAR - 1);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Very aggressive column fuzzy matcher Ã¢â€â‚¬Ã¢â€â‚¬
  // Strip everything non-alphanumeric, lowercase, then check for keyword presence
  const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  const FIELD_KEYWORDS = {
    date:         ["week","date","matchdate","gamedate","weekdate"],
    player:       ["player","name","playername","participant"],
    goals:        ["goals","goal","goalsscored","scored"],
    assists:      ["assists","assist","assisted"],
    teamGoals:    ["teamgoals","teamgoal","totalgoals","totalteamgoals","teamtotal","goalsforteam"],
    team:         ["team","colour","color","side","teamcolour","teamcolor","teamside"],
    teamSideRaw:  ["playersonteam","playeronteam","teamsize","equalmore","moreless"], // "Players on team" col
    errLeadToGoal:["error","err","errlead","errorlead","errleadtogoal","errorleadingtogo","errorsleadingtogoal","errleadtogoal"],
    defBlock:     ["block","defblock","goalblock","defgoalblock","certaingoalblock","goalsaved","blockedgoal","defgoalblock"],
    matchWinGoal: ["wingoal","gamewin","matchwing","matchwingoal","gamewinggoal","winninggol","matchwinning","gamewin","goldgoal","wingoldgoal"],
    flairMoment:  ["flair","flairmoment","flairassist","flairgoal","flairplay"],
    assessment:   ["assessment","assesment","assessm","gameassesment","gameassessment","playerratng","playerrating","gamerating","gameassess","ratng"],
    teamResult:   ["teamresult","result","gameresult","outcome"],
    notes:        ["note","notes","comment","comments","description"],
    position:     ["position","pos","role"],
    absence:      ["absence","absent","missing","away"],
    gamesPlayed:  ["games","gamesplayed","gameplayed","appearances","played","matches","matchesplayed"],
  };

  const findCol = (headers, field) => {
    const keywords = FIELD_KEYWORDS[field] || [];
    // exact match first
    for (let i = 0; i < headers.length; i++) {
      const h = norm(headers[i]);
      if (keywords.includes(h)) return i;
    }
    // partial / contains match
    for (let i = 0; i < headers.length; i++) {
      const h = norm(headers[i]);
      if (keywords.some(k => h.includes(k) || k.includes(h))) return i;
    }
    return undefined;
  };

  const ASSESSMENT_MAP = {
    "belowaverage":"Below Average","below":"Below Average","poor":"Below Average","bad":"Below Average","terrible":"Below Average",
    "average":"Average","avg":"Average","ok":"Average","okay":"Average","fine":"Average","mid":"Average",
    "good":"Good","decent":"Good","solid":"Good","nice":"Good",
    "topperformance":"Top Performance","top":"Top Performance","toperformance":"Top Performance","great":"Top Performance",
    "bestonteam":"Best on team","best":"Best on team","bot":"Best on team","bestplayer":"Best on team","topplayer":"Best on team",
    "playerofgame":"Player of game","potm":"Player of game","motm":"Player of game","playerofmatch":"Player of game","manofmatch":"Player of game","mom":"Player of game",
  };

  const normaliseAssessment = v => {
    if (v === null || v === undefined || String(v).trim() === "") return "Average";
    const k = norm(String(v));
    return ASSESSMENT_MAP[k] || "Average";
  };

  const normalisePosition = v => {
    if (!v) return null;
    const k = norm(String(v));
    if (k.includes("attack") || k.includes("striker") || k.includes("forward") || k==="atk" || k==="fwd") return "attacker";
    if (k.includes("play") || k.includes("mid") || k==="cam" || k==="cm" || k==="mkr") return "playmaker";
    if (k.includes("def") || k.includes("back") || k==="cb" || k==="lb" || k==="rb") return "defender";
    return null;
  };

  const normaliseTeam = v => {
    if (!v) return null;
    const s = String(v);
    // emoji squares from the sheet
    if (s.includes("Ã°Å¸Å¸Â¥") || s.includes("Ã°Å¸â€Â´")) return "red";
    if (s.includes("Ã°Å¸Å¸Â¦") || s.includes("Ã°Å¸â€Âµ")) return "blue";
    const k = norm(s);
    if (k.includes("red") || k === "r" || k === "1") return "red";
    if (k.includes("blue") || k === "b" || k === "2") return "blue";
    return null;
  };

  const normaliseDate = raw => {
    if (raw === null || raw === undefined || String(raw).trim() === "") return null;
    let s = String(raw).trim();

    // Excel serial number (e.g. 46123)
    const num = parseFloat(s);
    if (!isNaN(num) && num > 40000 && num < 60000) {
      const d = new Date(Math.round((num - 25569) * 86400 * 1000));
      return formatDateKey(d);
    }

    // Strip time component if present
    if (s.includes("T")) s = s.split("T")[0];

    // Already ISO: 2026-03-19
    if (s.match(/^\d{4}-\d{1,2}-\d{1,2}$/)) {
      const [y,m,d] = s.split("-").map(Number);
      return `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    }

    // DD/MM/YYYY or D/M/YYYY or D/M/YY (British format - YOUR sheet format)
    const dmyMatch = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
    if (dmyMatch) {
      let [, d, m, y] = dmyMatch.map(Number);
      if (y < 100) y += 2000; // 2-digit year
      // Disambiguate: if day > 12 it must be DD/MM; if month > 12 it must be MM/DD
      // We assume DD/MM (British) as default since that's your format
      // But if day <= 12 AND month > 12, swap them
      if (d <= 12 && m > 12) { [d, m] = [m, d]; }
      return `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    }

    // MM/DD/YYYY (US format fallback)
    const mdyMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (mdyMatch) {
      const [, m, d, y] = mdyMatch.map(Number);
      // Only use US format if month is unambiguously > 12 (impossible) - so just try both
      // Default to DD/MM already handled above; this catches true US like 3/19/2026
      if (m > 12) return null; // invalid
      return `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    }

    // Named month: "March 19, 2026" or "19 March 2026"
    const namedMatch = s.match(/(\d{1,2})\s+(\w+)\s+(\d{4})/);
    if (namedMatch) {
      const months = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
      const m = months[namedMatch[2].slice(0,3).toLowerCase()];
      if (m) return `${namedMatch[3]}-${String(m).padStart(2,"0")}-${String(namedMatch[1]).padStart(2,"0")}`;
    }

    // Last resort: JS Date (handles "March 19, 2026" etc)
    const d = new Date(s);
    if (!isNaN(d.getTime())) return formatDateKey(d);
    return null;
  };

  // Match player name - aggressive: normalised exact, startsWith 3 chars, contains
  const matchPlayer = name => {
    if (!name) return null;
    const n = norm(name);
    return players.find(p =>
      norm(p.name) === n ||
      norm(p.name).startsWith(n.slice(0, 4)) ||
      n.startsWith(norm(p.name).slice(0, 4)) ||
      norm(p.name).includes(n) ||
      n.includes(norm(p.name))
    ) || null;
  };

  const getNum = (row, idx, fallback = 0) => {
    if (idx === undefined || idx === null) return fallback;
    const v = row[idx];
    if (v === null || v === undefined || String(v).trim() === "") return fallback;
    const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
    return isNaN(n) ? fallback : n;
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ WEEKLY PARSER Ã¢â€â‚¬Ã¢â€â‚¬ groups rows by date+player into week objects
  const parseWeekly = (rows, headers) => {
    const colIdx = {};
    Object.keys(FIELD_KEYWORDS).forEach(f => { colIdx[f] = findCol(headers, f); });

    const missingCols = [];
    if (colIdx.date   === undefined) missingCols.push("Week/Date");
    if (colIdx.player === undefined) missingCols.push("Player");
    if (missingCols.length > 0) {
      // Show what we DID find to help diagnose
      const found = headers.map((h,i) => `"${h}"`).join(", ");
      setError(`Could not find: ${missingCols.join(", ")}.\n\nYour headers: ${found}\n\nTip: Make sure your first row has column names like "Week", "Players", "Goals" etc.`);
      return null;
    }

    const byDate = {};
    const skippedRows = [];

    const normaliseTeamSide = v => {
      if (!v) return "Equal";
      const k = norm(String(v));
      if (k.includes("more") || k.includes("extra")) return "More";
      if (k.includes("less") || k.includes("fewer") || k.includes("short")) return "Less";
      return "Equal";
    };
    const normaliseTeamResult = v => {
      if (!v) return null;
      const k = norm(String(v));
      if (k.includes("win") || k.includes("won")) return "Win";
      if (k.includes("loss") || k.includes("lost") || k.includes("defeat")) return "Loss";
      if (k.includes("draw") || k.includes("tie")) return "Draw";
      return null;
    };

    rows.forEach((row, ri) => {
      if (row.every(c => !c || String(c).trim() === "")) return; // blank row
      const rawDate = colIdx.date !== undefined ? row[colIdx.date] : null;
      const date    = normaliseDate(rawDate);
      const rawName = colIdx.player !== undefined ? row[colIdx.player] : null;

      if (!date) {
        if (rawDate) skippedRows.push(`Row ${ri+2}: date "${rawDate}" - try DD/MM/YYYY or YYYY-MM-DD`);
        return;
      }
      if (!rawName || String(rawName).trim() === "") return; // silently skip blank player rows

      // Skip "Not Enough players" / absence rows
      const absenceVal = colIdx.absence !== undefined ? row[colIdx.absence] : null;
      if (absenceVal && norm(String(absenceVal)).includes("away")) return; // away = skip
      if (absenceVal && norm(String(absenceVal)).includes("notenough")) return; // not enough players

      const player = matchPlayer(rawName);
      if (!player) { skippedRows.push(`Row ${ri+2}: player "${rawName}" not in squad`); return; }

      if (!byDate[date]) byDate[date] = { date, players: [] };

      // teamResult: prefer explicit column, else will be derived later from teamGoals
      const explicitResult = colIdx.teamResult !== undefined
        ? normaliseTeamResult(row[colIdx.teamResult]) : null;

      byDate[date].players.push({
        playerId:      player.id,
        goals:         getNum(row, colIdx.goals),
        assists:       getNum(row, colIdx.assists),
        teamGoals:     getNum(row, colIdx.teamGoals),
        errLeadToGoal: getNum(row, colIdx.errLeadToGoal),
        defBlock:      getNum(row, colIdx.defBlock),
        matchWinGoal:  getNum(row, colIdx.matchWinGoal),
        flairMoment:   getNum(row, colIdx.flairMoment),
        assessment:    normaliseAssessment(colIdx.assessment !== undefined ? row[colIdx.assessment] : null),
        team:          normaliseTeam(colIdx.team !== undefined ? row[colIdx.team] : null),
        teamSide:      normaliseTeamSide(colIdx.teamSideRaw !== undefined ? row[colIdx.teamSideRaw] : null),
        position:      player.defaultPosition,
        teamResult:    explicitResult || "Draw",
        _explicitResult: explicitResult,
        notes:         colIdx.notes !== undefined ? (row[colIdx.notes] || "") : "",
      });
    });

    // Derive teamResult + scores from teamGoals; prefer explicit result from sheet
    const weeks = Object.values(byDate).map(w => {
      const redGoalValues  = w.players.filter(p=>p.team==="red") .map(p=>p.teamGoals).filter(v=>v>0);
      const blueGoalValues = w.players.filter(p=>p.team==="blue").map(p=>p.teamGoals).filter(v=>v>0);
      // Only set scores if we actually found team goal data - otherwise null (unset)
      const redGoals  = redGoalValues.length  > 0 ? Math.max(...redGoalValues)  : null;
      const blueGoals = blueGoalValues.length > 0 ? Math.max(...blueGoalValues) : null;
      const hasScore  = redGoals !== null || blueGoals !== null;

      w.players.forEach(p => {
        // teamResult: prefer explicit result from sheet
        if (p._explicitResult) {
          p.teamResult = p._explicitResult;
        } else if (hasScore && p.team) {
          // Derive from score only if we have actual score data
          const my  = p.team==="red"  ? (redGoals||0)  : (blueGoals||0);
          const opp = p.team==="red"  ? (blueGoals||0) : (redGoals||0);
          p.teamResult = my>opp ? "Win" : my<opp ? "Loss" : "Draw";
        } else {
          // No score data and no explicit result - leave as null so rating doesn't penalise
          p.teamResult = null;
        }
        delete p._explicitResult;
      });

      return {
        ...w,
        redScore:  redGoals,   // null means "not tracked", not 0
        blueScore: blueGoals,
        id: `import_${w.date}_${Math.random().toString(36).slice(2,6)}`,
      };
    }).sort((a,b) => a.date.localeCompare(b.date));

    return { weeks, skippedRows };
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ TOTALS PARSER Ã¢â€â‚¬Ã¢â€â‚¬ one row per player, adds aggregate stats as a synthetic "bulk" entry
  const parseTotals = (rows, headers) => {
    const colIdx = {};
    Object.keys(FIELD_KEYWORDS).forEach(f => { colIdx[f] = findCol(headers, f); });

    if (colIdx.player === undefined) {
      setError(`Could not find a Player column.\n\nYour headers: ${headers.map(h=>`"${h}"`).join(", ")}`);
      return null;
    }

    const entries = [];
    const skippedRows = [];

    rows.forEach((row, ri) => {
      if (row.every(c => !c || String(c).trim() === "")) return;
      const rawName = row[colIdx.player];
      const player  = matchPlayer(rawName);
      if (!player) { if (rawName) skippedRows.push(`Row ${ri+2}: "${rawName}" not in squad`); return; }

      entries.push({
        player,
        goals:      getNum(row, colIdx.goals),
        assists:    getNum(row, colIdx.assists),
        games:      getNum(row, colIdx.gamesPlayed, 1),
        assessment: normaliseAssessment(colIdx.assessment !== undefined ? row[colIdx.assessment] : null),
        notes:      colIdx.notes !== undefined ? (row[colIdx.notes] || "") : "",
        position:   colIdx.position !== undefined ? normalisePosition(row[colIdx.position]) : null,
      });
    });

    return { entries, skippedRows };
  };

  const parseText = (text, parseMode) => {
    setError("");
    const lines = text.trim().split("\n").map(l => l.trimEnd()).filter(l => l.trim() !== "");
    if (lines.length < 2) { setError("Need at least a header row and one data row."); return; }

    // Auto-detect separator: tab (from Sheets), comma (CSV), semicolon
    const firstLine = lines[0];
    const sep = firstLine.includes("\t") ? "\t" : firstLine.includes(";") ? ";" : ",";

    const headers = firstLine.split(sep).map(h => h.replace(/^["'\s]+|["'\s]+$/g,"").trim());
    const rows    = lines.slice(1).map(l =>
      l.split(sep).map(c => c.replace(/^["'\s]+|["'\s]+$/g,"").trim() || null)
    );

    if (parseMode === "weekly") {
      const result = parseWeekly(rows, headers);
      if (!result) return;
      if (result.weeks.length === 0) {
        setError(`No valid weeks found.\n\nSkipped: ${result.skippedRows.slice(0,5).join("\n") || "All rows were blank or unmatched."}`);
        return;
      }
      setSkipped(result.skippedRows);
      setPreview({ type: "weekly", data: result.weeks });
    } else {
      const result = parseTotals(rows, headers);
      if (!result) return;
      if (result.entries.length === 0) {
        setError("No players matched. Check player names match your squad.");
        return;
      }
      setSkipped(result.skippedRows);
      setPreview({ type: "totals", data: result.entries });
    }
  };

  const handleFile = file => {
    if (!file) return;
    setError("");
    const ext = file.name.split(".").pop().toLowerCase();
    if (ext === "csv") {
      const reader = new FileReader();
      reader.onload = e => parseText(e.target.result, mode);
      reader.readAsText(file);
    } else {
      setError("Please export your spreadsheet as CSV (File Ã¢â€ â€™ Download Ã¢â€ â€™ CSV in Google Sheets) then upload that.");
    }
  };

  const doImport = () => {
    if (!preview) return;
    if (preview.type === "weekly") {
      onImport(preview.data);
    } else {
      // Convert totals to a single isSeason entry - same structure as AddSeasonModal
      // One season week containing all the players from this import
      const seasonWeek = {
        id:          `season_import_${Date.now()}`,
        isSeason:    true,
        seasonLabel: String(seasonYear),
        date:        todayDateKey(),
        players:     preview.data.map(entry => ({
          playerId:     entry.player.id,
          gamesInEntry: entry.games,
          goals:        entry.goals,
          assists:      entry.assists,
          // Neutral defaults - no team context from totals data
          teamGoals:0, errLeadToGoal:0, defBlock:0, matchWinGoal:0,
          flairMoment:0, assessment:"Average", team:null,
          teamResult:null, teamSide:"Equal",
          position: entry.position || entry.player.defaultPosition,
        })),
      };
      onImport([seasonWeek]);
    }
    onClose();
  };

  return (
    <div onClick={requestClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.25)",borderRadius:20,padding:28,maxWidth:700,width:"100%",maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:26,color:"#ffd700",letterSpacing:3,marginBottom:6}}>IMPORT DATA</div>

        {!preview && <>
          {/* Import type */}
          <div style={{marginBottom:16}}>
            <div style={{fontSize:12,color:"#888",marginBottom:8}}>WHAT ARE YOU IMPORTING?</div>
            <div style={{display:"flex",gap:8}}>
              {[
                {val:"weekly", label:"Ã°Å¸â€œâ€¦ Weekly match data", desc:"One row per player per game week"},
                {val:"totals", label:"Ã°Å¸â€œÅ  Season totals",     desc:"One row per player, just goals/assists/games"},
              ].map(({val,label,desc})=>(
                <button key={val} onClick={()=>setMode(val)} style={{flex:1,padding:"12px 10px",borderRadius:12,border:"none",cursor:"pointer",textAlign:"left",background:mode===val?"rgba(255,215,0,0.12)":"rgba(255,255,255,0.04)",outline:mode===val?"2px solid rgba(255,215,0,0.5)":"none"}}>
                  <div style={{fontSize:13,fontWeight:700,color:mode===val?"#ffd700":"#aaa"}}>{label}</div>
                  <div style={{fontSize:11,color:"#666",marginTop:3}}>{desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Season year selector - only for totals mode */}
          {mode==="totals" && (
            <div style={{marginBottom:16}}>
              <div style={{fontSize:12,color:"#888",marginBottom:8}}>WHICH SEASON IS THIS DATA FROM?</div>
              <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,overflow:"hidden",width:"fit-content"}}>
                <button onClick={()=>setSeasonYear(y=>y-1)} style={{padding:"10px 16px",background:"none",border:"none",color:"#aaa",cursor:"pointer",fontSize:18,lineHeight:1}}>Ã¢â‚¬Â¹</button>
                <input type="number" value={seasonYear} onChange={e=>setSeasonYear(+e.target.value||seasonYear)}
                  style={{width:80,background:"none",border:"none",color:"#ffd700",fontSize:22,fontWeight:900,textAlign:"center",fontFamily:"'Bebas Neue',cursive",outline:"none"}}/>
                <button onClick={()=>setSeasonYear(y=>y+1)} style={{padding:"10px 16px",background:"none",border:"none",color:"#aaa",cursor:"pointer",fontSize:18,lineHeight:1}}>Ã¢â‚¬Âº</button>
              </div>
            </div>
          )}

          {/* Flexible column guide */}
          <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"10px 14px",marginBottom:16,fontSize:11,color:"#666",lineHeight:1.7}}>
            <div style={{color:"#aaa",fontWeight:700,marginBottom:4}}>COLUMN MATCHING - flexible, not exact</div>
            {mode==="weekly"
              ? <span><span style={{color:"#fff"}}>Week/Date</span>  |  <span style={{color:"#fff"}}>Player</span>  |  Goals  |  Assists  |  Team Goals  |  Team Colour  |  Error Lead  |  Goal Block  |  Win Goal  |  Flair  |  Assessment  |  Notes</span>
              : <span><span style={{color:"#fff"}}>Player</span>  |  Goals  |  Assists  |  <span style={{color:"#fff"}}>Games</span>  |  Position  |  Assessment</span>
            }
            <div style={{marginTop:4}}>Missing columns are fine - those stats just won't be imported. Names don't need to match exactly.</div>
          </div>

          {/* Input mode */}
          <div style={{display:"flex",gap:8,marginBottom:14}}>
            {[{val:"paste",label:"Ã°Å¸â€œâ€¹ Paste from Sheets"},{val:"file",label:"Ã°Å¸â€œÂ Upload CSV"}].map(({val,label})=>(
              <button key={val} onClick={()=>setInput(val)} style={{flex:1,padding:"9px 0",borderRadius:10,border:"none",cursor:"pointer",fontSize:13,fontWeight:700,background:inputMode===val?"rgba(255,215,0,0.12)":"rgba(255,255,255,0.04)",color:inputMode===val?"#ffd700":"#666",outline:inputMode===val?"2px solid rgba(255,215,0,0.4)":"none"}}>{label}</button>
            ))}
          </div>

          {inputMode==="paste" && (
            <div style={{marginBottom:14}}>
              <div style={{fontSize:11,color:"#888",marginBottom:6}}>Select all in your Google Sheet (Ctrl+A or highlight the range including headers), then Ctrl+C and paste below</div>
              <textarea value={raw} onChange={e=>setRaw(e.target.value)}
                placeholder={"Week\tPlayers\tGoals\tAssists\tTeam goals\t...\n2025-03-07\tOmar\t3\t2\t7\t..."}
                style={{width:"100%",height:140,background:"rgba(255,255,255,0.05)",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#fff",fontSize:12,fontFamily:"monospace",resize:"vertical",boxSizing:"border-box"}}/>
              <button onClick={()=>parseText(raw, mode)} style={{marginTop:8,padding:"9px 22px",background:"rgba(255,215,0,0.15)",border:"1px solid rgba(255,215,0,0.4)",borderRadius:10,color:"#ffd700",cursor:"pointer",fontWeight:700,fontSize:13}}>Parse Ã¢â€ â€™</button>
            </div>
          )}

          {inputMode==="file" && (
            <div style={{marginBottom:14}}>
              <div style={{fontSize:11,color:"#888",marginBottom:6}}>Upload a .csv file. In Google Sheets: File Ã¢â€ â€™ Download Ã¢â€ â€™ CSV</div>
              <input type="file" accept=".csv" onChange={e=>handleFile(e.target.files[0])} style={{color:"#aaa",fontSize:13}}/>
            </div>
          )}

          {error && (
            <div style={{color:"#f44336",fontSize:12,background:"rgba(244,67,54,0.08)",border:"1px solid rgba(244,67,54,0.3)",borderRadius:10,padding:"10px 14px",marginBottom:12,whiteSpace:"pre-wrap",lineHeight:1.6}}>{error}</div>
          )}

          <button onClick={onClose} style={{padding:"10px 20px",background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
        </>}

        {preview && (
          <div>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#81c784",letterSpacing:2,marginBottom:4}}>
              Ã¢Å“â€œ {preview.type==="weekly" ? `${preview.data.length} SESSIONS` : `${preview.data.length} PLAYERS - ${seasonYear} SEASON`} READY TO IMPORT
            </div>
            {skipped.length > 0 && (
              <div style={{background:"rgba(255,183,0,0.08)",border:"1px solid rgba(255,183,0,0.2)",borderRadius:10,padding:"8px 12px",marginBottom:12,fontSize:11,color:"#ffb74d"}}>
                Ã¢Å¡Â Ã¯Â¸Â {skipped.length} rows skipped: {skipped.slice(0,3).join("  |  ")}{skipped.length>3?`  |  +${skipped.length-3} more`:""}
              </div>
            )}

            {/* Preview list */}
            <div style={{maxHeight:360,overflowY:"auto",marginBottom:16,display:"flex",flexDirection:"column",gap:8}}>
              {preview.type==="weekly" && preview.data.map((w,i)=>(
                <div key={i} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"10px 14px"}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:14,color:"#ffd700",marginBottom:6}}>Ã°Å¸â€œâ€¦ {w.date}</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                    {w.players.map((wp,j)=>{
                      const p=players.find(x=>x.id===wp.playerId);
                      return (
                        <div key={j} style={{background:"rgba(255,255,255,0.05)",borderRadius:8,padding:"5px 10px",fontSize:11,display:"flex",gap:6,alignItems:"center"}}>
                          <span>{p?.emoji}</span><span style={{fontWeight:700}}>{p?.name}</span>
                          <span style={{color:"#888"}}>Ã¢Å¡Â½{wp.goals} Ã°Å¸Å½Â¯{wp.assists}</span>
                          {wp.teamGoals>0&&<span style={{color:"#555"}}>/ {wp.teamGoals}</span>}
                          {wp.team&&<span>{wp.team==="red"?"Ã°Å¸Å¸Â¥":"Ã°Å¸Å¸Â¦"}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {preview.type==="totals" && preview.data.map((e,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",gap:12,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"10px 14px"}}>
                  <span style={{fontSize:24}}>{e.player.emoji}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700}}>{e.player.name}</div>
                    <div style={{fontSize:12,color:"#888"}}>Ã¢Å¡Â½ {e.goals} goals  |  Ã°Å¸Å½Â¯ {e.assists} assists  |  Ã°Å¸Å½Â® {e.games} games</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>{setPreview(null);setError("");setSkipped([]);}} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Ã¢â€ Â Back</button>
              <button onClick={doImport} style={{flex:2,padding:12,background:"linear-gradient(135deg,#81c784,#4caf50)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
                IMPORT {preview.type==="weekly"?`${preview.data.length} SESSIONS`:`${preview.data.length} PLAYERS`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// EditWeekModal
function EditWeekModal({ week, players, onSave, onClose, focusPlayerId=null, competitiveConfig=null }) {
  const [date, setDate]           = useState(week.date);
  const [matchDesc, setMatchDesc] = useState(week.matchDesc || "");
  const [commentaryMode, setCommentaryMode] = useState(
    week.commentaryMode || (Array.isArray(week.commentary) && week.commentary.length > 0 ? "commentary" : "description")
  );
  const [commentary, setCommentary] = useState(normaliseCommentary(week.commentary));
  const [redScore, setRedScore]   = useState(String(week.redScore ?? week.players.find(p=>p.team==="red")?.teamGoals ?? 0));
  const [blueScore, setBlueScore] = useState(String(week.blueScore ?? week.players.find(p=>p.team==="blue")?.teamGoals ?? 0));
  const [teamSide, setTeamSide]   = useState(week.teamSide || "equal");
  const [teamQuality, setTeamQuality] = useState(week.teamQuality || "fair");
  // selected = which players are in this week
  const [selected, setSel]        = useState(week.players.map(p=>p.playerId));
  // stats keyed by playerId
  const initStats = {};
  week.players.forEach(wp => { initStats[wp.playerId] = { ...wp }; });
  const [stats, setStats]         = useState(initStats);
  const initialLineup = buildInitialLineupState({ week, stats: initStats, selected: week.players.map(p=>p.playerId) });
  const forcedSideCount = competitiveConfig?.sideCount ?? null;
  const competitiveOpponents = competitiveConfig?.opponents || [];
  const [selectedCompetitiveOpponentId, setSelectedCompetitiveOpponentId] = useState(
    week.opponentId || competitiveConfig?.opponent?.id || competitiveOpponents[0]?.id || null
  );
  const [otherFixtures, setOtherFixtures] = useState(() => syncOtherFixtureState(
    week.otherFixtures || [],
    competitiveOpponents,
    week.opponentId || competitiveConfig?.opponent?.id || competitiveOpponents[0]?.id || null
  ));
  const [redCount, setRedCount] = useState(forcedSideCount ?? initialLineup.redCount ?? "");
  const [blueCount, setBlueCount] = useState(forcedSideCount ?? initialLineup.blueCount ?? "");
  const [redFormation, setRedFormation] = useState(initialLineup.redFormation);
  const [blueFormation, setBlueFormation] = useState(initialLineup.blueFormation);
  const [pitchAssignments, setPitchAssignments] = useState(initialLineup.assignments);
  const [substitutions, setSubstitutions] = useState(Array.isArray(week.substitutions) ? week.substitutions : []);
  const [activeSlotId, setActiveSlotId] = useState(null);
  const [freePitchMode, setFreePitchMode] = useState(initialLineup.freePitchMode);
  const [freePitchPlayers, setFreePitchPlayers] = useState(initialLineup.freePitchPlayers);
  const [step, setStep]           = useState(focusPlayerId ? 2 : 1); // 1 = players+score, 2 = stats
  const [kwTarget, setKwTarget] = useState(null);
  const [saveState, setSaveState] = useState('idle');
  const saveStateTimeoutRef = React.useRef(null);
  React.useEffect(() => {
    if (forcedSideCount === null || forcedSideCount === undefined) return;
    setRedCount(forcedSideCount);
    setBlueCount(forcedSideCount);
    setRedFormation((current) => clampFormation(forcedSideCount, current) || getDefaultFormation(forcedSideCount));
    setBlueFormation((current) => clampFormation(forcedSideCount, current) || getDefaultFormation(forcedSideCount));
    setFreePitchMode(false);
  }, [forcedSideCount]);

  // Scroll to focused player when modal opens on step 2
  React.useEffect(() => {
    if (focusPlayerId && step === 2) {
      setTimeout(() => {
        const el = document.getElementById(`player-stat-${focusPlayerId}`);
        if (el) el.scrollIntoView({ behavior:"smooth", block:"center" });
      }, 100);
    }
  }, [step]);

  const blank = (p) => ({ goals:0,assists:0,errLeadToGoal:0,defBlock:0,matchWinGoal:0,flairMoment:0,ownGoals:0,penaltiesGiven:0,errorDetails:[],badFouls:[],assessment:"Average",notes:"",team:null,teamResult:null,position:p?.defaultPosition||"attacker",appearanceOnly:true,goalDetails:[],assistDetails:[],flairDetails:[],notableMistakes:0,notableMistakeDetails:[],goldenGoal:false,yellowCards:0,redCard:false,injured:false });

  const toggle = (id) => {
    setSel(s => s.includes(id) ? s.filter(x=>x!==id) : [...s,id]);
    if (!stats[id]) {
      const p = players.find(x=>x.id===id);
      // Newly added players default to appearance-only - no stats tracked
      setStats(s=>({...s,[id]:{...blank(p), appearanceOnly:true}}));
    }
  };
  const upd = (pid,f,v) => setStats(s=>({...s,[pid]:{...s[pid],[f]:v}}));
  const commentaryPlayers = React.useMemo(
    () => selected.map(pid => players.find(player => player.id === pid)).filter(Boolean),
    [selected, players]
  );
  const commentaryPlayerTeams = React.useMemo(
    () => selected.reduce((map, pid) => {
      map[pid] = stats[pid]?.team || null;
      return map;
    }, {}),
    [selected, stats]
  );
  const commentaryGoalCounts = React.useMemo(
    () => countCommentaryGoalsByTeam(commentary, commentaryPlayerTeams),
    [commentary, commentaryPlayerTeams]
  );
  const resolvedRedFormation = React.useMemo(
    () => clampFormation(redCount, redFormation) || getDefaultFormation(redCount),
    [redCount, redFormation]
  );
  const resolvedBlueFormation = React.useMemo(
    () => clampFormation(blueCount, blueFormation) || getDefaultFormation(blueCount),
    [blueCount, blueFormation]
  );
  const lineupSlots = React.useMemo(
    () => getAllLineupSlots({ redCount, blueCount, redFormation: resolvedRedFormation, blueFormation: resolvedBlueFormation, benchSlotsPerTeam: competitiveConfig ? 5 : 0 }),
    [redCount, blueCount, resolvedRedFormation, resolvedBlueFormation, competitiveConfig]
  );
  const lineupActive = !freePitchMode && lineupSlots.length > 0;
  const pitchDrivenMode = lineupActive || freePitchMode;
  const resolvedTeamSide = freePitchMode ? teamSide : deriveTeamSideFromCounts(redCount, blueCount, teamSide);
  const activeCompetitiveOpponent = React.useMemo(
    () => competitiveOpponents.find((opponent) => opponent.id === selectedCompetitiveOpponentId) || competitiveConfig?.opponent || null,
    [competitiveConfig, competitiveOpponents, selectedCompetitiveOpponentId]
  );
  const activeCompetitiveConfig = React.useMemo(
    () => competitiveConfig ? { ...competitiveConfig, opponent: activeCompetitiveOpponent } : null,
    [competitiveConfig, activeCompetitiveOpponent]
  );
  const activeSubstitutionMode = activeCompetitiveConfig?.substitutionMode || week.substitutionMode || 'rolling';
  const activeOpponentIdSet = React.useMemo(
    () => getCompetitiveOpponentIdSet(activeCompetitiveConfig),
    [activeCompetitiveConfig]
  );
  const homePlayers = React.useMemo(
    () => activeCompetitiveConfig ? players.filter((player) => !activeOpponentIdSet.has(String(player.id))) : players,
    [players, activeCompetitiveConfig, activeOpponentIdSet]
  );
  const redMeta = getCompetitiveSideMeta(activeCompetitiveConfig, 'red');
  const blueMeta = getCompetitiveSideMeta(activeCompetitiveConfig, 'blue');
  const teamMetaBySide = React.useMemo(() => ({ red: redMeta, blue: blueMeta }), [redMeta, blueMeta]);
  const selectedPlayers = React.useMemo(
    () => selected.map(pid => homePlayers.find(player => player.id === pid)).filter(Boolean),
    [selected, homePlayers]
  );
  const lineupSlotLookup = React.useMemo(
    () => getSlotLookup(lineupSlots),
    [lineupSlots]
  );
  const [matchFactsTarget, setMatchFactsTarget] = useState(null);
  const openMatchFacts = React.useCallback((playerId, slotId) => {
    setMatchFactsTarget({ playerId, slotId });
  }, []);
  const updatePlayerFact = React.useCallback((pid, field, value) => {
    setStats((current) => {
      const player = players.find((entry) => samePlayerId(entry.id, pid));
      const base = current[pid] || blank(player);
      const nextPlayer = { ...base, [field]: value };
      if (field !== 'appearanceOnly' && field !== 'notes') nextPlayer.appearanceOnly = false;
      if (field === 'appearanceOnly' && value) {
        nextPlayer.goals = 0;
        nextPlayer.assists = 0;
        nextPlayer.yellowCards = 0;
        nextPlayer.redCard = false;
        nextPlayer.injured = false;
      }
      return { ...current, [pid]: nextPlayer };
    });
  }, [players]);
  const matchFactsOptions = React.useMemo(() => {
    if (!matchFactsTarget?.playerId || activeSubstitutionMode !== 'hard-limit') return [];
    return getHardSubSwapOptions({
      playerId: matchFactsTarget.playerId,
      assignments: pitchAssignments,
      lineupSlots,
      substitutions,
      players: homePlayers,
    });
  }, [activeSubstitutionMode, homePlayers, lineupSlots, matchFactsTarget, pitchAssignments, substitutions]);
  const applyMatchFactsSubstitution = React.useCallback((swapPlayerId) => {
    if (!matchFactsTarget?.playerId) return;
    const next = applyHardSubstitution({
      playerId: matchFactsTarget.playerId,
      swapPlayerId,
      assignments: pitchAssignments,
      lineupSlots,
      substitutions,
    });
    setPitchAssignments(next.assignments);
    setSubstitutions(next.substitutions);
  }, [lineupSlots, matchFactsTarget, pitchAssignments, substitutions]);
  const commentarySubstitutionPools = React.useMemo(
    () => buildCommentarySubstitutionPools(pitchAssignments, lineupSlots),
    [pitchAssignments, lineupSlots]
  );
  React.useEffect(() => {
    setSubstitutions((current) => (
      activeSubstitutionMode === 'hard-limit'
        ? syncTrackedSubstitutionsWithCommentary(current, commentary, commentaryPlayerTeams)
        : normaliseTrackedSubstitutions(current).filter((entry) => entry.source !== 'commentary')
    ));
  }, [activeSubstitutionMode, commentary, commentaryPlayerTeams]);
  React.useEffect(() => {
    setRedFormation(current => clampFormation(redCount, current) || getDefaultFormation(redCount));
  }, [redCount]);
  React.useEffect(() => {
    setBlueFormation(current => clampFormation(blueCount, current) || getDefaultFormation(blueCount));
  }, [blueCount]);
  React.useEffect(() => {
    if (freePitchMode) return;
    setPitchAssignments(current => {
      const filtered = filterSessionPitchAssignments(current, lineupSlots, selected, activeCompetitiveConfig);
      const currentKeys = Object.keys(current || {});
      const filteredKeys = Object.keys(filtered);
      if (currentKeys.length === filteredKeys.length && filteredKeys.every(key => String(current[key]) === String(filtered[key]))) {
        return current;
      }
      return filtered;
    });
  }, [lineupSlots, selected, freePitchMode, activeCompetitiveConfig]);
  React.useEffect(() => {
    if (!activeCompetitiveConfig || !selectedCompetitiveOpponentId) return;
    setPitchAssignments((current) => buildCompetitiveOpponentAssignments(current, lineupSlots, activeCompetitiveConfig));
  }, [selectedCompetitiveOpponentId, activeCompetitiveConfig, lineupSlots]);
  React.useEffect(() => {
    setOtherFixtures((current) => syncOtherFixtureState(current, competitiveOpponents, selectedCompetitiveOpponentId));
  }, [competitiveOpponents, selectedCompetitiveOpponentId]);
  React.useEffect(() => {
    const assignedValues = freePitchMode
      ? [...new Set((freePitchPlayers || []).map(entry => String(entry.playerId)))]
      : [...new Set(Object.values(pitchAssignments || {}).map(value => String(value)))];
    const nextSelected = assignedValues
      .map(value => homePlayers.find(player => String(player.id) === value)?.id)
      .filter(value => value !== undefined);
    setSel(current => (
      current.length === nextSelected.length && current.every((id, index) => String(id) === String(nextSelected[index]))
        ? current
        : nextSelected
    ));
    if (!assignedValues.length) return;
    setStats(current => {
      let changed = false;
      const next = { ...current };
      assignedValues.forEach((value) => {
        const player = homePlayers.find(item => String(item.id) === value);
        if (!player || next[player.id]) return;
        next[player.id] = { ...blank(player), appearanceOnly: true };
        changed = true;
      });
      return changed ? next : current;
    });
  }, [pitchAssignments, freePitchPlayers, homePlayers, freePitchMode]);
  React.useEffect(() => {
    if (freePitchMode) {
      setStats(prev => applyFreePitchAssignmentsToStats({
        stats: prev,
        selected,
        freePitchPlayers,
      }));
      return;
    }
    if (!lineupActive) return;
    setStats(prev => applyLineupAssignmentsToStats({
      stats: prev,
      selected,
      assignments: pitchAssignments,
      slots: lineupSlots,
      lineupActive,
    }));
  }, [pitchAssignments, lineupSlots, lineupActive, selected, freePitchMode, freePitchPlayers]);
  React.useEffect(() => {
    if (!commentaryGoalCounts.red && !commentaryGoalCounts.blue) return;
    setRedScore((current) => {
      const next = Math.max(parseScoreFloor(current), commentaryGoalCounts.red);
      return String(current) === String(next) ? current : String(next);
    });
    setBlueScore((current) => {
      const next = Math.max(parseScoreFloor(current), commentaryGoalCounts.blue);
      return String(current) === String(next) ? current : String(next);
    });
  }, [commentaryGoalCounts]);
  const handleRedScoreChange = (value) => {
    setRedScore((current) => {
      if (value === null || value === undefined || value === "") {
        return commentaryGoalCounts.red > 0 ? String(commentaryGoalCounts.red) : null;
      }
      const next = Math.max(parseScoreFloor(value), commentaryGoalCounts.red);
      return String(current) === String(next) ? current : String(next);
    });
  };
  const handleBlueScoreChange = (value) => {
    setBlueScore((current) => {
      if (value === null || value === undefined || value === "") {
        return commentaryGoalCounts.blue > 0 ? String(commentaryGoalCounts.blue) : null;
      }
      const next = Math.max(parseScoreFloor(value), commentaryGoalCounts.blue);
      return String(current) === String(next) ? current : String(next);
    });
  };
  const syncFromCommentaryToStats = () => {
    const resolved = syncSessionStatsFromCommentary({ commentary, stats, selected });
    setCommentary(resolved.commentary);
    setStats(resolved.stats);
    return resolved;
  };
  const syncFromStatsToCommentary = () => {
    const resolved = syncSessionCommentaryFromStats({
      commentary,
      stats,
      selected,
      redScore,
      blueScore,
    });
    setCommentary(resolved.commentary);
    setStats(resolved.stats);
    return resolved;
  };
  const getKeywordTargetValue = () => {
    if (!kwTarget) return "";
    if (kwTarget.kind === "commentary") {
      return commentary.find(entry => entry.id === kwTarget.entryId)?.text || "";
    }
    return matchDesc;
  };
  const applyKeywordTarget = (value) => {
    if (kwTarget?.kind === "commentary") {
      setCommentary(current => current.map(entry => (
        entry.id === kwTarget.entryId ? { ...entry, text: value } : entry
      )));
    } else {
      setMatchDesc(value);
    }
  };

  const getTeamData = (team) => {
    const rs = parseInt(redScore)||0;
    const bs = parseInt(blueScore)||0;
    if (!team) return { teamGoals:0, conceded:null, teamResult:"Draw", teamSide:"Equal" };
    const myGoals  = team==="red" ? rs : bs;
    const oppGoals = team==="red" ? bs : rs;
    const teamResult = myGoals>oppGoals?"Win":myGoals<oppGoals?"Loss":"Draw";
    let side = "Equal";
    if (resolvedTeamSide==="red-less")  side = team==="red"?"Less":"More";
    if (resolvedTeamSide==="blue-less") side = team==="blue"?"Less":"More";
    return { teamGoals:myGoals, conceded:oppGoals, teamResult, teamSide:side };
  };

  const teamStatTotal = (team, field, excludePid=null) =>
    selected.filter(pid=>pid!==excludePid&&stats[pid]?.team===team)
      .reduce((sum,pid)=>sum+(stats[pid]?.[field]||0),0);

  const updGoalStat = (pid, field, rawVal) => {
    const s = stats[pid]; const team = s?.team;
    if (!team) { upd(pid,field,rawVal); return; }
    const teamMax = team==="red"?parseInt(redScore)||0:parseInt(blueScore)||0;
    if (field==="goals") {
      const usedByOthers = teamStatTotal(team,"goals",pid);
      const newGoals = Math.min(rawVal, Math.max(0,teamMax-usedByOthers));
      setStats(prev=>{
        const cur=prev[pid]||{};
        const assistCap=Math.min(Math.max(0,teamMax-newGoals),Math.max(0,teamMax-teamStatTotal(team,"assists",pid)));
        return {...prev,[pid]:{...cur,goals:newGoals,assists:Math.min(cur.assists||0,assistCap)}};
      });
    } else {
      const ownGoals=s?.goals||0;
      const otherAssists=teamStatTotal(team,"assists",pid);
      const maxAssists=Math.min(Math.max(0,teamMax-ownGoals),Math.max(0,teamMax-otherAssists));
      upd(pid,"assists",Math.min(rawVal,maxAssists));
    }
  };

  const teamGoalUsed = (team) => {
    // Own team's goals + own goals scored by the opposing team (which count for us)
    const ownGoals = teamStatTotal(team, "goals");
    const oppTeam = team === "red" ? "blue" : "red";
    const oppOGs = selected.filter(pid => stats[pid]?.team === oppTeam)
      .reduce((s,pid) => s + (stats[pid]?.errorDetails||[]).filter(e=>e==="og").length, 0);
    return ownGoals + oppOGs;
  };
  const teamAssistUsed = (team) => teamStatTotal(team,"assists");

  const isPOTMLocked = (pid) => selected.some(id=>id!==pid&&stats[id]?.assessment==="Player of game");
  const isBOTLocked  = (pid) => { const team=stats[pid]?.team; if(!team) return false; return selected.some(id=>id!==pid&&stats[id]?.team===team&&stats[id]?.assessment==="Best on team"); };
  const potmHolder   = selected.find(id=>stats[id]?.assessment==="Player of game");
  const potmName     = potmHolder?players.find(p=>p.id===potmHolder)?.name:null;
  const botNameForTeam = (team) => { const h=selected.find(id=>stats[id]?.team===team&&stats[id]?.assessment==="Best on team"); return h?players.find(p=>p.id===h)?.name:null; };

  const setAssessment = (pid, value) => {
    const team=stats[pid]?.team;
    if (value==="Player of game") {
      setStats(prev=>{ const next={...prev}; selected.forEach(id=>{ if(id!==pid&&next[id]?.assessment==="Player of game") next[id]={...next[id],assessment:"Average"}; }); next[pid]={...next[pid],assessment:value}; return next; });
    } else if (value==="Best on team") {
      setStats(prev=>{ const next={...prev}; selected.forEach(id=>{ if(id!==pid&&next[id]?.team===team&&next[id]?.assessment==="Best on team") next[id]={...next[id],assessment:"Average"}; }); next[pid]={...next[pid],assessment:value}; return next; });
    } else { upd(pid,"assessment",value); }
  };

  const numF = (pid, field, label) => {
    const s=stats[pid]; const team=s?.team;
    const teamMax=field==="goals"||field==="assists"?team===(team)?team==="red"?parseInt(redScore)||0:parseInt(blueScore)||0:999:999;
    let remaining=999;
    if ((field==="goals"||field==="assists")&&team) {
      if (field==="goals") { remaining=Math.max(0,(team==="red"?parseInt(redScore)||0:parseInt(blueScore)||0)-teamStatTotal(team,"goals",pid)); }
      else { const ownG=s?.goals||0; const otherA=teamStatTotal(team,"assists",pid); const tMax=team==="red"?parseInt(redScore)||0:parseInt(blueScore)||0; remaining=Math.min(Math.max(0,tMax-ownG),Math.max(0,tMax-otherA)); }
    }
    const val=s?.[field]??0;
    return (
      <div style={{display:"flex",flexDirection:"column",gap:4}}>
        <label style={{fontSize:11,color:"#888"}}>
          {label}
          {(field==="goals"||field==="assists")&&team&&remaining>0 && (
            <span style={{color:"#ff9800",marginLeft:4,fontSize:10}}>
              {remaining} left
            </span>
          )}
          {(field==="goals"||field==="assists")&&team&&remaining===0 && (
            <span style={{color:"#4caf50",marginLeft:4,fontSize:10}}>Ã¢Å“â€œ full</span>
          )}
        </label>
        <input type="number" min="0" max={(field==="goals"||field==="assists")&&team?remaining+val:undefined} value={val}
          onChange={e=>(field==="goals"||field==="assists")?updGoalStat(pid,field,+e.target.value):upd(pid,field,+e.target.value)}
          style={{width:54,background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:8,padding:"7px 8px",color:"#fff",fontSize:16,textAlign:"center"}}/>
      </div>
    );
  };

  const selF = (pid,f,label,opts) => (
    <div style={{display:"flex",flexDirection:"column",gap:4}}>
      <label style={{fontSize:11,color:"#888"}}>{label}</label>
      <select value={stats[pid]?.[f]??opts[0]} onChange={e=>upd(pid,f,e.target.value)}
        style={{background:"#1a1a2e",border:"1px solid #333",borderRadius:8,padding:"7px 6px",color:"#fff",fontSize:13}}>
        {opts.map(o=><option key={o}>{o}</option>)}
      </select>
    </div>
  );

  const serialiseStatsForSnapshot = (sourceStats = {}) => (
    Object.fromEntries(
      Object.entries(sourceStats)
        .sort(([leftId], [rightId]) => String(leftId).localeCompare(String(rightId)))
        .map(([playerId, playerStats]) => {
          const { _notesOpen, ...rest } = playerStats || {};
          return [
            String(playerId),
            {
              ...rest,
              errorDetails: Array.isArray(rest.errorDetails) ? rest.errorDetails : [],
              badFouls: Array.isArray(rest.badFouls) ? rest.badFouls : [],
              goalDetails: Array.isArray(rest.goalDetails) ? rest.goalDetails : [],
              assistDetails: Array.isArray(rest.assistDetails) ? rest.assistDetails : [],
              flairDetails: Array.isArray(rest.flairDetails) ? rest.flairDetails : [],
              notableMistakeDetails: Array.isArray(rest.notableMistakeDetails) ? rest.notableMistakeDetails : [],
            },
          ];
        })
    )
  );

  const buildDraftSnapshot = (overrides = {}) => {
    const take = (key, fallback) => (
      Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] : fallback
    );
    return JSON.stringify({
      date: take('date', date),
      matchDesc: take('matchDesc', matchDesc),
      commentaryMode: take('commentaryMode', commentaryMode),
      commentary: normaliseCommentary(take('commentary', commentary)),
      redScore: String(take('redScore', redScore)),
      blueScore: String(take('blueScore', blueScore)),
      teamSide: take('teamSide', teamSide),
      teamQuality: take('teamQuality', teamQuality),
      selected: (take('selected', selected) || []).map((playerId) => String(playerId)),
      stats: serialiseStatsForSnapshot(take('stats', stats)),
      selectedCompetitiveOpponentId: take('selectedCompetitiveOpponentId', selectedCompetitiveOpponentId),
      otherFixtures: serialiseOtherFixtures(take('otherFixtures', otherFixtures)),
      redCount: forcedSideCount ?? parseSquadCount(take('redCount', redCount)),
      blueCount: forcedSideCount ?? parseSquadCount(take('blueCount', blueCount)),
      redFormation: take('redFormation', resolvedRedFormation),
      blueFormation: take('blueFormation', resolvedBlueFormation),
      pitchAssignments: normalisePitchAssignments(
        take('pitchAssignments', pitchAssignments),
        lineupSlots.map((slot) => slot.id)
      ),
      substitutionMode: take('substitutionMode', activeSubstitutionMode),
      substitutions: take('substitutions', substitutions) || [],
      freePitchMode: take('freePitchMode', freePitchMode),
      freePitchPlayers: normaliseFreePitchPlayers(take('freePitchPlayers', freePitchPlayers)),
    });
  };

  const baselineSnapshotRef = React.useRef(null);
  if (baselineSnapshotRef.current === null) {
    baselineSnapshotRef.current = buildDraftSnapshot();
  }

  React.useEffect(() => () => {
    if (saveStateTimeoutRef.current) clearTimeout(saveStateTimeoutRef.current);
  }, []);

  const hasUnsavedChanges = buildDraftSnapshot() !== baselineSnapshotRef.current;

  const saveWeekChanges = React.useCallback((closeAfter = false) => {
    const resolved = syncSessionCommentaryFromStats({ commentary, stats, selected, redScore, blueScore });
    const finalSubstitutions = activeSubstitutionMode === 'hard-limit'
      ? syncTrackedSubstitutionsWithCommentary(substitutions, resolved.commentary, commentaryPlayerTeams)
      : [];
    const nextWeek = {
      ...week, date, matchDesc,
      opponent: activeCompetitiveConfig?.opponent?.name || week.opponent || '',
      opponentId: activeCompetitiveConfig?.opponent?.id || week.opponentId || null,
      commentaryMode,
      commentary: resolved.commentary,
      redScore: parseInt(redScore)||0,
      blueScore: parseInt(blueScore)||0,
      redCount: forcedSideCount ?? parseSquadCount(redCount),
      blueCount: forcedSideCount ?? parseSquadCount(blueCount),
      redFormation: resolvedRedFormation,
      blueFormation: resolvedBlueFormation,
      pitchAssignments: normalisePitchAssignments(pitchAssignments, lineupSlots.map(slot => slot.id)),
      substitutionMode: activeSubstitutionMode,
      substitutions: finalSubstitutions,
      freePitchMode,
      freePitchPlayers: normaliseFreePitchPlayers(freePitchPlayers),
      otherFixtures: serialiseOtherFixtures(otherFixtures),
      teamSide: resolvedTeamSide,
      teamQuality,
      players: selected.map(pid=>{
        const s=resolved.stats[pid]||blank(players.find(p=>p.id===pid));
        const {teamGoals,teamResult,teamSide:side}=getTeamData(s.team);
        return {playerId:pid,...s,teamGoals,teamResult,teamSide:side};
      })
    };
    setCommentary(resolved.commentary);
    setStats(resolved.stats);
    baselineSnapshotRef.current = buildDraftSnapshot({
      commentary: resolved.commentary,
      stats: resolved.stats,
      substitutions: finalSubstitutions,
    });
    onSave(nextWeek);
    if (closeAfter) {
      onClose();
      return;
    }
    if (saveStateTimeoutRef.current) clearTimeout(saveStateTimeoutRef.current);
    setSaveState('saved');
    saveStateTimeoutRef.current = setTimeout(() => setSaveState('idle'), 1800);
  }, [activeCompetitiveConfig, activeSubstitutionMode, blueCount, blueScore, commentary, commentaryMode, commentaryPlayerTeams, date, forcedSideCount, freePitchMode, freePitchPlayers, lineupSlots, matchDesc, onClose, onSave, otherFixtures, pitchAssignments, players, redCount, redScore, resolvedBlueFormation, resolvedRedFormation, resolvedTeamSide, selected, stats, substitutions, teamQuality, teamSide, week]);

  const requestClose = React.useCallback(() => {
    if (hasUnsavedChanges && !window.confirm('Your changes will be lost if you leave without saving.')) return;
    onClose();
  }, [hasUnsavedChanges, onClose]);
  return (
    <div onClick={requestClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.25)",borderRadius:20,padding:28,maxWidth:740,width:"100%",maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:26,color:"#ffd700",letterSpacing:3,marginBottom:20}}>
          {step===1 ? "EDIT SESSION - SCORE & PLAYERS" : activeCompetitiveConfig ? "OTHER MATCH DAY SCORES" : "EDIT PLAYER STATS"}
        </div>

        {step===1 && <>
          {/* Date */}
          <div style={{marginBottom:18}}>
            <label style={{color:"#888",fontSize:12}}>DATE</label>
            <input type="date" value={date} onChange={e=>setDate(e.target.value)}
              style={{display:"block",marginTop:6,background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:15}}/>
          </div>
          {activeCompetitiveConfig && competitiveOpponents.length > 0 && (
            <div style={{marginBottom:18}}>
              <label style={{color:"#888",fontSize:12}}>OPPOSITION</label>
              <select value={selectedCompetitiveOpponentId || ''} onChange={e=>setSelectedCompetitiveOpponentId(e.target.value || null)}
                style={{display:"block",width:"100%",marginTop:6,background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:15}}>
                {competitiveOpponents.map((opponent)=><option key={opponent.id} value={opponent.id} style={{ color: "#111", background: "#fff" }}>{opponent.badge || 'Team'} {opponent.name}</option>)}
              </select>
            </div>
          )}
          {/* Score */}
          <div style={{marginBottom:18}}>
            <div style={{color:"#bdbdbd",fontSize:16,fontWeight:900,letterSpacing:1.4,marginBottom:10,textAlign:"center"}}>FINAL SCORE</div>
            {competitiveConfig && (
              <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
                <CompetitiveScoreCard team="red" score={redScore} onChange={handleRedScoreChange} competitiveConfig={activeCompetitiveConfig} />
                <div style={{padding:"0 14px",fontFamily:"'Bebas Neue',cursive",fontSize:16,color:"#444"}}>VS</div>
                <CompetitiveScoreCard team="blue" score={blueScore} onChange={handleBlueScoreChange} competitiveConfig={activeCompetitiveConfig} />
              </div>
            )}
            <div style={{display:competitiveConfig?"none":"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
              <div style={{flex:1,background:"rgba(244,67,54,0.1)",padding:"14px 20px",display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:12,color:"#f44336",letterSpacing:2}}>RED</div>
                <RollerNumberInput
                  value={redScore}
                  onChange={handleRedScoreChange}
                  min={0}
                  max={30}
                  accent="#f44336"
                  width={84}
                  height={116}
                  centerFontSize={40}
                  sideFontSize={18}
                  borderRadius={14}
                  stepPixels={20}
                  ariaLabel="Red score"
                />
              </div>
              <div style={{padding:"0 14px",fontFamily:"'Bebas Neue',cursive",fontSize:16,color:"#444"}}>VS</div>
              <div style={{flex:1,background:"rgba(33,150,243,0.1)",padding:"14px 20px",display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:12,color:"#2196f3",letterSpacing:2}}>BLUE</div>
                <RollerNumberInput
                  value={blueScore}
                  onChange={handleBlueScoreChange}
                  min={0}
                  max={30}
                  accent="#2196f3"
                  width={84}
                  height={116}
                  centerFontSize={40}
                  sideFontSize={18}
                  borderRadius={14}
                  stepPixels={20}
                  ariaLabel="Blue score"
                />
              </div>
            </div>
          </div>
          <LineupPitchEditor
            allPlayers={players}
            stats={stats}
            redCount={redCount}
            setRedCount={setRedCount}
            blueCount={blueCount}
            setBlueCount={setBlueCount}
            manualTeamSide={teamSide}
            setManualTeamSide={setTeamSide}
            teamQuality={teamQuality}
            setTeamQuality={setTeamQuality}
            redFormation={resolvedRedFormation}
            setRedFormation={setRedFormation}
            blueFormation={resolvedBlueFormation}
            setBlueFormation={setBlueFormation}
            assignments={pitchAssignments}
            setAssignments={setPitchAssignments}
            substitutionMode={activeSubstitutionMode}
            substitutions={substitutions}
            setSubstitutions={setSubstitutions}
            activeSlotId={activeSlotId}
            setActiveSlotId={setActiveSlotId}
            freePitchMode={freePitchMode}
            setFreePitchMode={setFreePitchMode}
            freePitchPlayers={freePitchPlayers}
            setFreePitchPlayers={setFreePitchPlayers}
            lockTeamCounts={forcedSideCount !== null && forcedSideCount !== undefined}
            hideFreePlacement={Boolean(competitiveConfig)}
            onOpenMatchFacts={openMatchFacts}
            competitiveConfig={activeCompetitiveConfig}
          />
          <div style={{display:"none",marginBottom:18}}>
            <div style={{color:"#888",fontSize:12,marginBottom:8}}>TEAM BALANCE</div>
            <div style={{display:"flex",gap:8}}>
              {[{val:"equal",label:"Ã¢Å¡â€“Ã¯Â¸Â Equal"},{val:"red-less",label:"Ã°Å¸Å¸Â¥ Red had less"},{val:"blue-less",label:"Ã°Å¸Å¸Â¦ Blue had less"}].map(({val,label})=>(
                <button key={val} onClick={()=>setTeamSide(val)} style={{flex:1,padding:"9px 6px",borderRadius:10,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,background:teamSide===val?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.05)",color:teamSide===val?"#ffd700":"#666",outline:teamSide===val?"2px solid #ffd700":"none"}}>{label}</button>
              ))}
            </div>
          </div>
          <div style={{display:"flex",justifyContent:"flex-end",marginTop:-4,marginBottom:12}}>
            <button
              onClick={() => saveWeekChanges(false)}
              style={{
                padding:"8px 14px",
                background: saveState === 'saved' ? "rgba(129,199,132,0.18)" : "rgba(255,215,0,0.12)",
                border: saveState === 'saved' ? "1px solid rgba(129,199,132,0.45)" : "1px solid rgba(255,215,0,0.3)",
                borderRadius:10,
                color: saveState === 'saved' ? "#81c784" : "#ffd700",
                cursor:"pointer",
                fontSize:12,
                fontWeight:800,
                letterSpacing:1
              }}
            >
              {saveState === 'saved' ? 'SAVED' : 'SAVE CHANGES'}
            </button>
          </div>
          <MatchNotesSection
            commentaryMode={commentaryMode}
            setCommentaryMode={setCommentaryMode}
            matchDesc={matchDesc}
            setMatchDesc={setMatchDesc}
            commentary={commentary}
            setCommentary={setCommentary}
            redScore={redScore}
            blueScore={blueScore}
            players={commentaryPlayers}
            playerTeams={commentaryPlayerTeams}
            substitutionPools={commentarySubstitutionPools}
            trackedSubstitutions={substitutions}
            teamMetaBySide={teamMetaBySide}
            onOpenKeywords={setKwTarget}
            sessionDate={date}
          />
          {/* Players */}
          <div style={{display:"none",color:"#888",fontSize:12,marginBottom:8}}>PLAYERS IN THIS SESSION</div>
          <div style={{display:"none",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:10,marginBottom:22}}>
            {players.map(p=>(
              <button key={p.id} onClick={()=>toggle(p.id)} style={{display:"flex",alignItems:"center",gap:8,padding:"12px 14px",background:selected.includes(p.id)?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.04)",border:selected.includes(p.id)?"2px solid #ffd700":"2px solid #333",borderRadius:12,cursor:"pointer",color:"#fff",fontSize:15}}>
                <span style={{fontSize:22}}>{p.emoji}</span>{p.name}
              </button>
            ))}
          </div>
          {kwTarget && (
            <KeywordPickerModal
              currentDesc={getKeywordTargetValue()}
              onApply={applyKeywordTarget}
              onClose={()=>setKwTarget(null)}
            />
          )}
          <div style={{display:"flex",gap:10}}>
            <button onClick={requestClose} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
            <button disabled={selected.length===0} onClick={()=>{
              syncFromCommentaryToStats();
              setStep(2);
            }}
              style={{flex:2,padding:12,background:selected.length?"linear-gradient(135deg,#ffd700,#ffaa00)":"#222",border:"none",borderRadius:10,color:selected.length?"#000":"#555",fontWeight:800,cursor:selected.length?"pointer":"not-allowed",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
              {activeCompetitiveConfig ? "Other Match Day Scores" : `NEXT - ${selected.length} PLAYERS`}
            </button>
          </div>
        </>}

        {step===2 && (
          <div style={{display:"flex",flexDirection:"column",gap:20}}>
            {/* Editable score banner */}
            {competitiveConfig && (
              <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
                <CompetitiveScoreCard team="red" score={redScore} onChange={handleRedScoreChange} compact={true} competitiveConfig={competitiveConfig} />
                <div style={{padding:"0 12px",fontFamily:"'Bebas Neue',cursive",fontSize:14,color:"#444"}}>VS</div>
                <CompetitiveScoreCard team="blue" score={blueScore} onChange={handleBlueScoreChange} compact={true} competitiveConfig={competitiveConfig} />
              </div>
            )}
            <div style={{display:competitiveConfig?"none":"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
              <div style={{flex:1,background:"rgba(244,67,54,0.1)",padding:"12px 16px",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:11,color:"#f44336",letterSpacing:2}}>RED</div>
                <RollerNumberInput
                  value={redScore}
                  onChange={handleRedScoreChange}
                  min={0}
                  max={30}
                  accent="#f44336"
                  width={70}
                  height={96}
                  centerFontSize={30}
                  sideFontSize={16}
                  borderRadius={12}
                  stepPixels={18}
                  ariaLabel="Red score"
                />
              </div>
              <div style={{padding:"0 12px",fontFamily:"'Bebas Neue',cursive",fontSize:14,color:"#444"}}>VS</div>
              <div style={{flex:1,background:"rgba(33,150,243,0.1)",padding:"12px 16px",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:11,color:"#2196f3",letterSpacing:2}}>BLUE</div>
                <RollerNumberInput
                  value={blueScore}
                  onChange={handleBlueScoreChange}
                  min={0}
                  max={30}
                  accent="#2196f3"
                  width={70}
                  height={96}
                  centerFontSize={30}
                  sideFontSize={16}
                  borderRadius={12}
                  stepPixels={18}
                  ariaLabel="Blue score"
                />
              </div>
            </div>

            {/* Unclaimed goals/assists - global summary under scoreline */}
            {(()=>{ 
              const rs = parseInt(redScore)||0;
              const bs = parseInt(blueScore)||0;
              if (!rs && !bs) return null;
              const redOGs = selected.filter(id=>stats[id]?.team==="blue").reduce((n,id)=>n+(stats[id]?.errorDetails||[]).filter(e=>e==="og").length,0);
              const blueOGs = selected.filter(id=>stats[id]?.team==="red").reduce((n,id)=>n+(stats[id]?.errorDetails||[]).filter(e=>e==="og").length,0);
              const redClaimedG  = selected.filter(id=>stats[id]?.team==="red").reduce((n,id)=>n+(stats[id]?.goals||0),0) + redOGs;
              const blueClaimedG = selected.filter(id=>stats[id]?.team==="blue").reduce((n,id)=>n+(stats[id]?.goals||0),0) + blueOGs;
              const redClaimedA  = selected.filter(id=>stats[id]?.team==="red").reduce((n,id)=>n+(stats[id]?.assists||0),0);
              const blueClaimedA = selected.filter(id=>stats[id]?.team==="blue").reduce((n,id)=>n+(stats[id]?.assists||0),0);
              const items = [];
              if (rs-redClaimedG > 0)  items.push({col:redMeta.color, label:`${redMeta.badge} ${redMeta.name}: ${rs-redClaimedG} unclaimed goal${rs-redClaimedG!==1?"s":""}`});
              if (rs-redClaimedA > 0)  items.push({col:redMeta.color, label:`${redMeta.badge} ${redMeta.name}: ${rs-redClaimedA} unclaimed assist${rs-redClaimedA!==1?"s":""}`});
              if (bs-blueClaimedG > 0) items.push({col:blueMeta.color, label:`${blueMeta.badge} ${blueMeta.name}: ${bs-blueClaimedG} unclaimed goal${bs-blueClaimedG!==1?"s":""}`});
              if (bs-blueClaimedA > 0) items.push({col:blueMeta.color, label:`${blueMeta.badge} ${blueMeta.name}: ${bs-blueClaimedA} unclaimed assist${bs-blueClaimedA!==1?"s":""}`});
              if (!items.length) return null;
              return (
                <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:-10}}>
                  {items.map((it,i)=>(
                    <div key={i} style={{fontSize:11,color:it.col,background:`${it.col}10`,borderRadius:6,padding:"3px 9px",border:`1px solid ${it.col}30`}}>
                      {it.label}
                    </div>
                  ))}
                </div>
              );
            })()}

            {!activeCompetitiveConfig && (
            <LineupPitchEditor
              allPlayers={players}
              stats={stats}
              redCount={redCount}
              setRedCount={setRedCount}
              blueCount={blueCount}
              setBlueCount={setBlueCount}
              manualTeamSide={teamSide}
              setManualTeamSide={setTeamSide}
              teamQuality={teamQuality}
              setTeamQuality={setTeamQuality}
              redFormation={resolvedRedFormation}
              setRedFormation={setRedFormation}
              blueFormation={resolvedBlueFormation}
              setBlueFormation={setBlueFormation}
              assignments={pitchAssignments}
              setAssignments={setPitchAssignments}
              substitutionMode={activeSubstitutionMode}
              substitutions={substitutions}
              setSubstitutions={setSubstitutions}
              activeSlotId={activeSlotId}
              setActiveSlotId={setActiveSlotId}
              freePitchMode={freePitchMode}
              setFreePitchMode={setFreePitchMode}
              freePitchPlayers={freePitchPlayers}
              setFreePitchPlayers={setFreePitchPlayers}
              lockTeamCounts={forcedSideCount !== null && forcedSideCount !== undefined}
              hideFreePlacement={Boolean(competitiveConfig)}
              competitiveConfig={activeCompetitiveConfig}
            />
            )}

            {!activeCompetitiveConfig && selected.map(pid=>{
              const p=players.find(x=>x.id===pid);
              if (!p) return null;
              const s=stats[pid]||blank(p);
              const {teamGoals,conceded,teamResult}=getTeamData(s.team);
              const rating=calcRating({...s,teamGoals,teamResult,matchDesc,commentaryText:getPlayerCommentaryText(commentary,{id:pid,name:p.name})},conceded);
              const contrib=getContrib(s.goals,s.assists,teamGoals);
              const def=defBoost(conceded);
              const teamBg=s.team==="red"?"rgba(244,67,54,0.1)":s.team==="blue"?"rgba(33,150,243,0.1)":"rgba(255,255,255,0.03)";
              const teamBdr=s.team==="red"?"#f44336":s.team==="blue"?"#2196f3":"#222";
              const tMax=s.team==="red"?parseInt(redScore)||0:parseInt(blueScore)||0;
              const gUsed=teamGoalUsed(s.team); const aUsed=teamAssistUsed(s.team);
              const sideMeta = s.team ? teamMetaBySide[s.team] : null;
              return (
                <div key={pid} id={`player-stat-${pid}`} style={{background:focusPlayerId===pid?"rgba(255,215,0,0.05)":teamBg,border:`1px solid ${focusPlayerId===pid?"rgba(255,215,0,0.4)":teamBdr}`,borderRadius:14,padding:18,transition:"all 0.2s"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <span style={{fontSize:26,opacity:s.appearanceOnly?0.4:1}}>{p.emoji}</span>
                      <div>
                        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                          <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:s.appearanceOnly?"#555":"#ffd700",letterSpacing:2}}>{p.name}</span>
                          {activeCompetitiveConfig && sideMeta && (
                            <span style={{fontSize:11,fontWeight:800,color:sideMeta.color,letterSpacing:0.4}}>
                              {sideMeta.badge} {sideMeta.name}
                            </span>
                          )}
                        </div>
                        <div style={{marginTop:3}}><PosBadge pos={s.position}/></div>
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
                      {!s.appearanceOnly && (
                        <div style={{textAlign:"right"}}>
                          <div style={{fontSize:28,fontWeight:900,color:"#fff",fontFamily:"'Bebas Neue',cursive"}}>{rating}</div>
                          <div style={{fontSize:10,color:"#888"}}>LIVE RATING</div>
                        </div>
                      )}
                      {s.appearanceOnly && (
                        <div style={{fontSize:12,color:"#555",textAlign:"right"}}>Appearance only<br/><span style={{fontSize:10}}>No stats tracked</span></div>
                      )}
                      <button onClick={()=>{
                        if (!s.appearanceOnly) {
                          // Switching TO appearance-only - clear all tracked stats
                          setStats(st=>({...st,[pid]:{...st[pid],
                            appearanceOnly:true,
                            goals:0,assists:0,errLeadToGoal:0,defBlock:0,matchWinGoal:0,
                            flairMoment:0,ownGoals:0,penaltiesGiven:0,
                            yellowCards:0,redCard:false,injured:false,
                            goalDetails:[],assistDetails:[],flairDetails:[],errorDetails:[],badFouls:[],
                          }}));
                        } else {
                          upd(pid,"appearanceOnly",false);
                        }
                      }} style={{
                        padding:"5px 10px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                        background:s.appearanceOnly?"rgba(255,152,0,0.2)":"rgba(255,255,255,0.07)",
                        color:s.appearanceOnly?"#ff9800":"#555",
                        outline:s.appearanceOnly?"1px solid rgba(255,152,0,0.4)":"1px solid #2a2a3a"
                      }}
                          title={s.appearanceOnly
                            ? "Currently: Appearance Only - goals, assists and rating will not be tracked. Only team result and notes are recorded. Click to switch to full stat tracking."
                            : "Currently: Tracking full stats - goals, assists, rating and all details will be recorded. Click to switch to Appearance Only if you just want to log that they played."}
                        >{s.appearanceOnly ? "Appearance Only - click to track stats" : "Click to set appearance only"}</button>
                    </div>
                  </div>
                  {pitchDrivenMode && !activeCompetitiveConfig && (
                    <div style={{marginBottom:10,padding:"10px 12px",borderRadius:10,background:"rgba(255,255,255,0.04)",border:`1px solid ${s.team==="red"?"rgba(244,67,54,0.35)":s.team==="blue"?"rgba(33,150,243,0.35)":"rgba(255,255,255,0.08)"}`}}>
                      <div style={{fontSize:11,color:"#888",marginBottom:6,fontWeight:600,textAlign:"center",letterSpacing:1}}>{freePitchMode ? "PITCH ASSIGNMENT" : "LINEUP ASSIGNMENT"}</div>
                      <div style={{fontSize:13,color:"#fff",fontWeight:700,textAlign:"center"}}>
                        {s.team
                          ? freePitchMode
                            ? `${s.team === "red" ? redMeta.name : blueMeta.name}  -  Free placement`
                            : `${s.team === "red" ? redMeta.name : blueMeta.name}  -  ${s.position || "Unassigned"}`
                          : "Use the pitch board to assign this player"}
                      </div>
                    </div>
                  )}
                  {/* Team selector always available - even appearance-only */}
                  <div style={{display: pitchDrivenMode ? "none" : "block", marginBottom:10}}>
                    <div style={{fontSize:11,color:s.team?"rgba(255,255,255,0.15)":"rgba(255,255,255,0.55)",marginBottom:6,fontWeight:600,textAlign:"center",letterSpacing:1,transition:"color 0.2s"}}>SELECT TEAM</div>
                    <div style={{display:"flex",gap:6}}>
                      {[{val:"red",label:`${redMeta.badge} ${redMeta.name}`, color:redMeta.color},{val:"blue",label:`${blueMeta.badge} ${blueMeta.name}`, color:blueMeta.color}].map(({val,label,color})=>(
                        <button key={val} onClick={()=>upd(pid,"team",val)} style={{flex:1,padding:"8px 0",borderRadius:8,border:"none",cursor:"pointer",fontSize:13,fontWeight:700,background:s.team===val?`${color}4d`:"rgba(255,255,255,0.06)",color:s.team===val?"#fff":"#666",outline:s.team===val?`2px solid ${color}`:"none"}}>{label}</button>
                      ))}
                    </div>
                    {s.team&&<div style={{marginTop:5,fontSize:11,color:"#555"}}>Scored <span style={{color:"#fff",fontWeight:700}}>{teamGoals}</span>  |  Conceded <span style={{color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":conceded<=4?"#ffb74d":"#888",fontWeight:700}}>{conceded}</span> <span style={{color:teamResult==="Win"?"#4caf50":teamResult==="Loss"?"#f44336":"#888",fontWeight:700,marginLeft:4}}>{teamResult}</span></div>}
                    {!s.team&&s.appearanceOnly&&<div style={{marginTop:5,fontSize:11,color:"rgba(255,255,255,0.2)",fontStyle:"italic"}}>Choose their team to track result</div>}
                  </div>
                  {/* When appearance-only, grey out the rest of the stats section */}
                  <div style={{position:"relative"}}>
                  {/* Overlay - pointer events enabled regardless of appearance-only */}
                  {s.appearanceOnly && s.team && (
                    <div onClick={()=>upd(pid,"appearanceOnly",false)}
                      style={{position:"absolute",inset:0,zIndex:10,display:"flex",alignItems:"center",justifyContent:"center",
                        borderRadius:10,cursor:"pointer",background:"rgba(0,0,0,0.01)"}}
                      onMouseEnter={e=>e.currentTarget.style.background="rgba(255,215,0,0.06)"}
                      onMouseLeave={e=>e.currentTarget.style.background="rgba(0,0,0,0.01)"}>
                      <div style={{textAlign:"center",pointerEvents:"none"}}>
                        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"rgba(255,215,0,0.85)",letterSpacing:3,marginBottom:4}}>
                          CLICK TO TRACK STATS
                        </div>
                        <div style={{fontSize:11,color:"rgba(255,255,255,0.3)"}}>
                          appearance only - team result recorded
                        </div>
                      </div>
                    </div>
                  )}
                  {s.appearanceOnly && !s.team && (
                    <div style={{position:"absolute",inset:0,zIndex:10,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:10,pointerEvents:"none"}}>
                      <span style={{fontSize:11,color:"rgba(255,255,255,0.25)",fontStyle:"italic"}}>{pitchDrivenMode ? "Assign on pitch first" : "Select team first"}</span>
                    </div>
                  )}
                  {/* Greyed content - pointer events blocked but overlay above can still receive clicks */}
                  <div style={{opacity:s.appearanceOnly?0.3:1,pointerEvents:s.appearanceOnly?"none":"auto",transition:"all 0.2s"}}>
                  <div style={{marginBottom:14}}>
                    <div style={{fontSize:11,color:"#888",marginBottom:6}}>POSITION</div>
                    <div style={{display:"flex",gap:4}}>
                      {POSITIONS.map(pos=>{const m=POS_META[pos];return(<button key={pos} onClick={()=>upd(pid,"position",pos)} style={{flex:1,padding:"7px 2px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:s.position===pos?`${m.color}25`:"rgba(255,255,255,0.05)",color:s.position===pos?m.color:"#555",outline:s.position===pos?`2px solid ${m.color}`:"none"}}>{m.icon}</button>);})}
                    </div>
                  </div>
                  {/* Stats row with expandable lips */}
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:10,alignItems:"flex-start"}}>
                    <StatWithLip field="goals" label="Goals" value={s.goals}
                      onChange={v=>{updGoalStat(pid,"goals",v);upd(pid,"goalDetails",Array.from({length:v},(_, i)=>s.goalDetails?.[i]||{type:"normal"}));}}
                      goalDetails={s.goalDetails} onGoalDetailChange={(i,t)=>{
                        const d=[...(s.goalDetails||[])]; d[i]={type:t};
                        upd(pid,"goalDetails",d);
                        // sync flair count from all flair-type goals+assists
                        const gf=(d||[]).filter(g=>GOAL_TYPES.find(x=>x.id===g?.type)?.flair).length;
                        const af=(s.assistDetails||[]).filter(a=>ASSIST_TYPES.find(x=>x.id===a?.type)?.flair).length;
                        const pf=Math.max(0,s.flairMoment-(gf+af));
                        upd(pid,"flairMoment",gf+af+pf);
                      }}/>
                    <StatWithLip field="assists" label="Assists" value={s.assists}
                      onChange={v=>{updGoalStat(pid,"assists",v);upd(pid,"assistDetails",Array.from({length:v},(_, i)=>s.assistDetails?.[i]||{type:"normal"}));}}
                      assistDetails={s.assistDetails} onAssistDetailChange={(i,t)=>{
                        const d=[...(s.assistDetails||[])]; d[i]={type:t};
                        upd(pid,"assistDetails",d);
                        const gf=(s.goalDetails||[]).filter(g=>GOAL_TYPES.find(x=>x.id===g?.type)?.flair).length;
                        const af=(d||[]).filter(a=>ASSIST_TYPES.find(x=>x.id===a?.type)?.flair).length;
                        const pf=Math.max(0,s.flairMoment-(gf+af));
                        upd(pid,"flairMoment",gf+af+pf);
                      }}/>
                    <StatWithLip field="errors" label="Led to Goal" value={s.errLeadToGoal}
                      onChange={v=>{
                        upd(pid,"errLeadToGoal",v);
                        upd(pid,"errorDetails",Array.from({length:v},(_,i)=>(s.errorDetails||[])[i]||"error"));
                      }}
                      errorDetails={s.errorDetails}
                      onErrorDetailChange={(i,val)=>{
                        const d=[...(s.errorDetails||Array(s.errLeadToGoal).fill("error"))]; d[i]=val;
                        upd(pid,"errorDetails",d);
                        upd(pid,"ownGoals",d.filter(e=>e==="og").length);
                        upd(pid,"penaltiesGiven",d.filter(e=>e==="pen").length);
                      }}/>
                    <StatWithLip field="notable" label="Mistakes" value={s.notableMistakes||0}
                      onChange={v=>{
                        upd(pid,"notableMistakes",v);
                        upd(pid,"notableMistakeDetails",Array.from({length:v},(_,i)=>(s.notableMistakeDetails||[])[i]||"bad_touch"));
                      }}
                      notableMistakeDetails={s.notableMistakeDetails||[]}
                      onNotableDetailChange={(i,val)=>{
                        const d=[...(s.notableMistakeDetails||Array(s.notableMistakes||0).fill("bad_touch"))]; d[i]=val;
                        upd(pid,"notableMistakeDetails",d);
                      }}/>
                    {numF(pid,"defBlock","Blocks")}
                    {/* Win/Golden Goal - checkbox, max 1 per game */}
                    {(()=>{
                      const hasWin = Object.entries(stats).some(([id,st])=>id!==pid&&(st.matchWinGoal||st.goldenGoal));
                      const isWin  = !!(s.matchWinGoal||s.goldenGoal);
                      const isGolden = !!s.goldenGoal;
                      const teamWon = teamResult === "Win";
                      const teamLost = teamResult === "Loss";
                      if (!s.goals) return null; // can only assign if player has a goal
                      return (
                        <div style={{display:"flex",flexDirection:"column",gap:4,minWidth:100}}>
                          <label style={{fontSize:11,color:"#888"}}>Win Goal</label>
                          <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",
                            opacity:(!isWin&&hasWin)?0.4:1}}>
                            <input type="checkbox" checked={isWin}
                              onChange={()=>{
                                if (isWin) { upd(pid,"matchWinGoal",0); upd(pid,"goldenGoal",false); }
                                else if (!hasWin) { upd(pid,"matchWinGoal",teamWon?1:0); upd(pid,"goldenGoal",!teamWon); }
                              }}
                              disabled={!isWin&&hasWin}
                              style={{accentColor:"#ffd700",width:14,height:14}}/>
                            <span style={{fontSize:11,color:isWin?"#ffd700":"#555",fontWeight:isWin?700:400}}>
                              {isGolden?"Golden Goal":teamWon?"Winning Goal":"Assign"}
                            </span>
                          </label>
                          {isWin && !teamWon && (
                            <div style={{fontSize:10,color:"rgba(255,215,0,0.5)",fontStyle:"italic",maxWidth:120,lineHeight:1.4}}>
                              Golden Goal - game ended but team still lost
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    <StatWithLip field="flair" label="Flair" value={s.flairMoment}
                      onChange={v=>upd(pid,"flairMoment",v)}
                      goalDetails={s.goalDetails} assistDetails={s.assistDetails}
                      flairDetails={s.flairDetails}
                      onFlairDetailChange={v=>upd(pid,"flairDetails",v)}/>
                  </div>
                  {activeCompetitiveConfig ? (
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                      {s.team && (
                        <div style={{background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"10px 12px",fontSize:11}}>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{color:"#666"}}>Team goals</span><span style={{color:"#fff",fontWeight:700}}>{gUsed}/{tMax}</span></div>
                          <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,marginBottom:6,overflow:"hidden"}}><div style={{height:"100%",width:`${tMax>0?Math.min(100,(gUsed/tMax)*100):0}%`,background:sideMeta?.color || (s.team==="red"?"#f44336":"#2196f3"),borderRadius:3,transition:"width 0.2s"}}/></div>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{color:"#666"}}>Team assists</span><span style={{color:"#fff",fontWeight:700}}>{aUsed}/{tMax}</span></div>
                          <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,overflow:"hidden"}}><div style={{height:"100%",width:`${tMax>0?Math.min(100,(aUsed/tMax)*100):0}%`,background:sideMeta?.color || (s.team==="red"?"#f44336":"#2196f3"),borderRadius:3,transition:"width 0.2s"}}/></div>
                        </div>
                      )}
                      {s.team && (
                        <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}>
                          <div style={{fontSize:10,color:"#555",marginBottom:5}}>DEFENSIVE{def.boost>0?` -> +${def.boost} rtg`:""}</div>
                          <div style={{fontSize:13,fontWeight:700,color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":conceded<=4?"#ffb74d":"#888"}}>{def.label}</div>
                        </div>
                      )}
                      <div style={{background:"rgba(255,87,34,0.05)",border:"1px solid rgba(255,87,34,0.12)",borderRadius:10,padding:"10px 12px"}}>
                        <BadFoulEntry fouls={s.badFouls||[]} onChange={v=>upd(pid,"badFouls",v)} allPlayers={players}/>
                      </div>
                      <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}>
                        <div style={{fontSize:10,color:"#555",marginBottom:5}}>CONTRIBUTION{contrib.pct!==null ? ` (+${contrib.bonus} rtg)` : ""}</div>
                        {contrib.pct!==null ? <ContribBar pct={contrib.pct} label={contrib.label} tier={contrib.tier} size="small"/> : <div style={{fontSize:13,color:"#666"}}>No attacking output yet</div>}
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Bad fouls */}
                      <div style={{background:"rgba(255,87,34,0.05)",border:"1px solid rgba(255,87,34,0.12)",borderRadius:10,padding:"10px 12px",marginBottom:10}}>
                        <BadFoulEntry fouls={s.badFouls||[]} onChange={v=>upd(pid,"badFouls",v)} allPlayers={players}/>
                      </div>
                      {s.team&&(<div style={{background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"8px 12px",marginBottom:10,fontSize:11}}>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{color:"#666"}}>Team goals</span><span style={{color:"#fff",fontWeight:700}}>{gUsed}/{tMax}</span></div>
                        <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,marginBottom:6,overflow:"hidden"}}><div style={{height:"100%",width:`${tMax>0?Math.min(100,(gUsed/tMax)*100):0}%`,background:s.team==="red"?"#f44336":"#2196f3",borderRadius:3,transition:"width 0.2s"}}/></div>
                        <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{color:"#666"}}>Team assists</span><span style={{color:"#fff",fontWeight:700}}>{aUsed}/{tMax}</span></div>
                        <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,overflow:"hidden"}}><div style={{height:"100%",width:`${tMax>0?Math.min(100,(aUsed/tMax)*100):0}%`,background:s.team==="red"?"#f44336":"#2196f3",borderRadius:3,transition:"width 0.2s"}}/></div>
                      </div>)}
                      {!s.appearanceOnly&&s.team&&(contrib.pct!==null||conceded!==null)&&(<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                        {contrib.pct!==null&&<div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}><div style={{fontSize:10,color:"#555",marginBottom:5}}>CONTRIBUTION (+{contrib.bonus} rtg)</div><ContribBar pct={contrib.pct} label={contrib.label} tier={contrib.tier} size="small"/></div>}
                        {conceded!==null&&<div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}><div style={{fontSize:10,color:"#555",marginBottom:5}}>DEFENSIVE{def.boost>0?` Ã¢â€ â€™ +${def.boost} rtg`:""}</div><div style={{fontSize:13,fontWeight:700,color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":conceded<=4?"#ffb74d":"#888"}}>{def.label}</div></div>}
                      </div>)}
                      {selF(pid,"teamSide","Team Size",TEAM_SIDES)}
                    </>
                  )}
                  </div>{/* end greyed stats wrapper */}
                  </div>{/* end overlay/relative wrapper */}
                  {/* Assessment - available for all including appearance-only */}
                  <div style={{marginBottom:10,marginTop:10}}>
                    <div style={{fontSize:11,color:"#888",marginBottom:6}}>ASSESSMENT</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                      {ASSESSMENTS.map(opt=>{
                        const isPOTM=opt==="Player of game"; const isBOT=opt==="Best on team";
                        const locked=isPOTM?isPOTMLocked(pid):isBOT?isBOTLocked(pid):false;
                        const isSelected=s.assessment===opt;
                        const color=isPOTM?"#ffd700":isBOT?"#ff9800":opt==="Top Performance"?"#ff9800":opt==="Good"?"#81c784":opt==="Below Average"?"#f44336":"#888";
                        const holderName=isPOTM&&locked?potmName:isBOT&&locked?botNameForTeam(s.team):null;
                        return (
                          <div key={opt} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                            {holderName&&<span style={{fontSize:9,color:"#666",fontStyle:"italic"}}>{holderName}</span>}
                            <button onClick={()=>!locked&&setAssessment(pid,opt)} disabled={locked} style={{padding:"6px 10px",borderRadius:8,border:"none",cursor:locked?"not-allowed":"pointer",fontSize:11,fontWeight:700,background:isSelected?`${color}30`:locked?"rgba(255,255,255,0.02)":"rgba(255,255,255,0.05)",color:isSelected?color:locked?"#333":"#666",outline:isSelected?`2px solid ${color}`:"none",opacity:locked?0.4:1,position:"relative",whiteSpace:"nowrap"}}>
                              {isPOTM&&"POTG "}{isBOT&&"BOT "}{opt}{locked&&<span style={{fontSize:9,position:"absolute",top:2,right:4}}>LOCK</span>}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {/* Notes - collapsible keyword lip */}
                  <div style={{marginTop:10}}>
                    <button
                      onClick={()=>upd(pid,"_notesOpen",!s._notesOpen)}
                      style={{
                        width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",
                        background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",
                        borderRadius:s._notesOpen?"8px 8px 0 0":"8px",
                        padding:"7px 12px",cursor:"pointer",color:"#888",fontSize:11,fontWeight:600,
                      }}>
                      <span>Describe in keywords <span style={{color:"#555",fontWeight:400}}>(type or pick below)</span></span>
                      <span style={{fontSize:10}}>{s._notesOpen ? "^" : "v"}</span>
                    </button>
                    {s._notesOpen && (
                      <div style={{border:"1px solid rgba(255,255,255,0.08)",borderTop:"none",borderRadius:"0 0 8px 8px",overflow:"hidden"}}>
                        <textarea value={s.notes||""} onChange={e=>upd(pid,"notes",e.target.value)}
                          placeholder="e.g. strong, worked hard, gave the ball away, poor passing..."
                          rows={2}
                          style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"none",
                            padding:"8px 12px",color:"#fff",fontSize:13,boxSizing:"border-box",
                            resize:"vertical",fontFamily:"sans-serif",lineHeight:1.5,outline:"none"}}/>
                        {s.notes && extractPlayerSignals(s.notes) && Object.keys(extractPlayerSignals(s.notes)).length > 0 && (
                          <div style={{fontSize:11,color:"#666",background:"rgba(255,255,255,0.03)",padding:"5px 10px",lineHeight:1.6}}>
                            <HighlightedNotes notes={s.notes}/>
                          </div>
                        )}
                        {/* Quick keyword chips for appearance-only */}
                        {s.appearanceOnly && (
                          <div style={{padding:"8px 12px",background:"rgba(255,255,255,0.02)",borderTop:"1px solid rgba(255,255,255,0.05)"}}>
                            <div style={{fontSize:10,color:"#555",marginBottom:6,fontWeight:600}}>QUICK KEYWORDS</div>
                            <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                              {[
                                {label:"strong",val:+0.25,col:"#4caf50"},{label:"solid",val:+0.15,col:"#66bb6a"},
                                {label:"worked hard",val:+0.2,col:"#4caf50"},{label:"clinical",val:+0.3,col:"#4caf50"},
                                {label:"dominant",val:+0.35,col:"#81c784"},{label:"composed",val:+0.15,col:"#66bb6a"},
                                {label:"leader",val:+0.2,col:"#66bb6a"},{label:"important blocks",val:+0.25,col:"#4caf50"},
                                {label:"poor",val:-0.2,col:"#f44336"},{label:"sloppy",val:-0.2,col:"#f44336"},
                                {label:"wasteful",val:-0.2,col:"#ff7043"},{label:"gave it away",val:-0.3,col:"#f44336"},
                                {label:"anonymous",val:-0.3,col:"#ef5350"},{label:"shaky",val:-0.2,col:"#ff7043"},
                                {label:"struggled",val:-0.15,col:"#ff8a65"},{label:"ran ragged",val:-0.3,col:"#f44336"},
                              ].map(({label,val,col})=>{
                                const already = (s.notes||"").toLowerCase().includes(label);
                                return (
                                  <button key={label}
                                    onClick={()=>{
                                      if (already) return;
                                      const cur = s.notes||"";
                                      const sep = cur && !cur.trim().endsWith(",") ? ", " : cur ? " " : "";
                                      upd(pid,"notes",cur+sep+label);
                                    }}
                                    style={{
                                      padding:"3px 8px",borderRadius:12,border:"none",cursor:already?"default":"pointer",
                                      fontSize:10,fontWeight:600,
                                      background:already?"rgba(255,255,255,0.04)":`${col}18`,
                                      color:already?"#333":col,
                                      outline:already?`1px solid rgba(255,255,255,0.06)`:`1px solid ${col}44`,
                                    }}>
                                    {already?"Ã¢Å“â€œ ":val>0?"+":""}{label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          {kwTarget && (
            <KeywordPickerModal
              currentDesc={getKeywordTargetValue()}
              onApply={applyKeywordTarget}
              onClose={()=>setKwTarget(null)}
            />
          )}
            {activeCompetitiveConfig && competitiveOpponents.length > 1 && (
              <CompetitiveOtherFixturesEditor
                fixtures={otherFixtures}
                setFixtures={setOtherFixtures}
                opponents={competitiveOpponents}
                selectedOpponentId={selectedCompetitiveOpponentId}
                accent={activeCompetitiveConfig?.team?.color || '#69d77d'}
              />
            )}
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>{
                syncFromStatsToCommentary();
                setStep(1);
              }} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Back</button>
              <button onClick={()=>saveWeekChanges(true)} style={{flex:2,padding:12,background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
                SAVE CHANGES
              </button>
            </div>
          </div>
        )}
        {matchFactsTarget && (() => {
          const player = homePlayers.find((entry) => samePlayerId(entry.id, matchFactsTarget.playerId)) || players.find((entry) => samePlayerId(entry.id, matchFactsTarget.playerId));
          if (!player) return null;
          const stat = stats[matchFactsTarget.playerId] || blank(player);
          const slot = lineupSlotLookup[matchFactsTarget.slotId] || null;
          const teamLabel = stat.team === 'red' ? redMeta.name : stat.team === 'blue' ? blueMeta.name : 'Unassigned';
          const teamMeta = stat.team === 'red' ? redMeta : stat.team === 'blue' ? blueMeta : null;
          const { teamGoals, conceded, teamResult } = getTeamData(stat.team);
          const rating = calcRating({ ...stat, teamGoals, teamResult, matchDesc, commentaryText: getPlayerCommentaryText(commentary, { id: matchFactsTarget.playerId, name: player.name }) }, conceded);
          const contribution = getContrib(stat.goals, stat.assists, teamGoals);
          const defensive = defBoost(conceded);
          const teamGoalMax = stat.team === 'red' ? parseInt(redScore) || 0 : stat.team === 'blue' ? parseInt(blueScore) || 0 : 0;
          const assessmentChoices = ASSESSMENTS.map((opt) => {
            const isPOTM = opt === 'Player of game';
            const isBOT = opt === 'Best on team';
            const locked = isPOTM ? isPOTMLocked(matchFactsTarget.playerId) : isBOT ? isBOTLocked(matchFactsTarget.playerId) : false;
            const color = isPOTM ? '#ffd700' : isBOT ? '#ff9800' : opt === 'Top Performance' ? '#ff9800' : opt === 'Good' ? '#81c784' : opt === 'Below Average' ? '#f44336' : '#888';
            return { value: opt, label: opt, selected: stat.assessment === opt, locked, color };
          });
          return (
            <MatchFactsPopup
              player={player}
              stat={stat}
              slot={slot}
              teamLabel={teamLabel}
              teamMeta={teamMeta}
              rating={rating}
              teamGoals={teamGoals}
              conceded={conceded}
              contribution={contribution}
              defensive={defensive}
              teamGoalsUsed={stat.team ? teamGoalUsed(stat.team) : 0}
              teamAssistsUsed={stat.team ? teamAssistUsed(stat.team) : 0}
              teamGoalMax={teamGoalMax}
              assessmentChoices={assessmentChoices}
              allPlayers={players}
              onClose={() => setMatchFactsTarget(null)}
              onUpdateField={(field, value) => updatePlayerFact(matchFactsTarget.playerId, field, value)}
              onUpdateGoalField={(field, value) => {
                updatePlayerFact(matchFactsTarget.playerId, 'appearanceOnly', false);
                updGoalStat(matchFactsTarget.playerId, field, value);
              }}
              onSetAssessment={(value) => setAssessment(matchFactsTarget.playerId, value)}
              substitutionMode={activeSubstitutionMode}
              substitutionOptions={matchFactsOptions}
              onApplySubstitution={(swapPlayerId) => applyMatchFactsSubstitution(swapPlayerId)}
            />
          );
        })()}
      </div>
    </div>
  );
}



// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// PLAYER AVATAR COMPONENT
// Shows: coloured circle with silhouette, or photo if set.
// Click to upload photo (only in edit context when onUpload provided).
// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// AddWeekModal
function AddWeekModal({ players, onAdd, onClose, competitiveConfig=null }) {
  const [date,setDate]       = useState(todayDateKey());
  const [matchDesc,setMatchDesc] = useState("");
  const [commentaryMode, setCommentaryMode] = useState("description");
  const [commentary, setCommentary] = useState([]);
  const [selected,setSel]    = useState([]);
  const [step,setStep]       = useState(1);
  const [kwTarget,setKwTarget] = useState(null);
  // null = score not set (different from a real 0-0)
  const [redScore,setRedScore]   = useState(null);
  const [blueScore,setBlueScore] = useState(null);
  const scoreSet = redScore !== null && blueScore !== null;

  const [teamSide, setTeamSide] = useState("equal"); // "equal"|"red-less"|"blue-less"
  const [teamQuality, setTeamQuality] = useState("fair"); // "fair"|"red-better"|"blue-better" - only when equal
  const blank = (p) => ({ goals:0,assists:0,errLeadToGoal:0,defBlock:0,matchWinGoal:0,flairMoment:0,ownGoals:0,penaltiesGiven:0,errorDetails:[],badFouls:[],assessment:"Average",notes:"",team:null,teamResult:null,position:p?.defaultPosition||"attacker",appearanceOnly:true,goalDetails:[],assistDetails:[],flairDetails:[],notableMistakes:0,notableMistakeDetails:[],goldenGoal:false,yellowCards:0,redCard:false,injured:false });
  const [stats,setStats] = useState({});
  const forcedSideCount = competitiveConfig?.sideCount ?? null;
  const competitiveOpponents = competitiveConfig?.opponents || [];
  const initialCompetitiveOpponentId = competitiveConfig?.opponent?.id || competitiveOpponents[0]?.id || null;
  const [selectedCompetitiveOpponentId, setSelectedCompetitiveOpponentId] = useState(
    initialCompetitiveOpponentId
  );
  const [otherFixtures, setOtherFixtures] = useState(() => syncOtherFixtureState(
    [],
    competitiveOpponents,
    competitiveConfig?.opponent?.id || competitiveOpponents[0]?.id || null
  ));
  const [redCount, setRedCount] = useState(forcedSideCount ?? "");
  const [blueCount, setBlueCount] = useState(forcedSideCount ?? "");
  const [redFormation, setRedFormation] = useState(forcedSideCount ? getDefaultFormation(forcedSideCount) : "");
  const [blueFormation, setBlueFormation] = useState(forcedSideCount ? getDefaultFormation(forcedSideCount) : "");
  const [pitchAssignments, setPitchAssignments] = useState({});
  const [substitutions, setSubstitutions] = useState([]);
  const [activeSlotId, setActiveSlotId] = useState(null);
  const [freePitchMode, setFreePitchMode] = useState(false);
  const [freePitchPlayers, setFreePitchPlayers] = useState([]);
  const [matchFactsTarget, setMatchFactsTarget] = useState(null);
  React.useEffect(() => {
    if (forcedSideCount === null || forcedSideCount === undefined) return;
    setRedCount(forcedSideCount);
    setBlueCount(forcedSideCount);
    setRedFormation((current) => clampFormation(forcedSideCount, current) || getDefaultFormation(forcedSideCount));
    setBlueFormation((current) => clampFormation(forcedSideCount, current) || getDefaultFormation(forcedSideCount));
    setFreePitchMode(false);
  }, [forcedSideCount]);

  const toggle = (id) => {
    setSel(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
    if (!stats[id]) setStats(s=>({...s,[id]:blank(players.find(p=>p.id===id))}));
  };
  const upd = (pid,f,v) => setStats(s=>({...s,[pid]:{...s[pid],[f]:v}}));
  const commentaryPlayers = React.useMemo(
    () => selected.map(pid => players.find(player => player.id === pid)).filter(Boolean),
    [selected, players]
  );
  const commentaryPlayerTeams = React.useMemo(
    () => selected.reduce((map, pid) => {
      map[pid] = stats[pid]?.team || null;
      return map;
    }, {}),
    [selected, stats]
  );
  const commentaryGoalCounts = React.useMemo(
    () => countCommentaryGoalsByTeam(commentary, commentaryPlayerTeams),
    [commentary, commentaryPlayerTeams]
  );
  const resolvedRedFormation = React.useMemo(
    () => clampFormation(redCount, redFormation) || getDefaultFormation(redCount),
    [redCount, redFormation]
  );
  const resolvedBlueFormation = React.useMemo(
    () => clampFormation(blueCount, blueFormation) || getDefaultFormation(blueCount),
    [blueCount, blueFormation]
  );
  const lineupSlots = React.useMemo(
    () => getAllLineupSlots({ redCount, blueCount, redFormation: resolvedRedFormation, blueFormation: resolvedBlueFormation, benchSlotsPerTeam: competitiveConfig ? 5 : 0 }),
    [redCount, blueCount, resolvedRedFormation, resolvedBlueFormation, competitiveConfig]
  );
  const lineupActive = !freePitchMode && lineupSlots.length > 0;
  const pitchDrivenMode = lineupActive || freePitchMode;
  const resolvedTeamSide = freePitchMode ? teamSide : deriveTeamSideFromCounts(redCount, blueCount, teamSide);
  const activeCompetitiveOpponent = React.useMemo(
    () => competitiveOpponents.find((opponent) => opponent.id === selectedCompetitiveOpponentId) || competitiveConfig?.opponent || null,
    [competitiveConfig, competitiveOpponents, selectedCompetitiveOpponentId]
  );
  const activeCompetitiveConfig = React.useMemo(
    () => competitiveConfig ? { ...competitiveConfig, opponent: activeCompetitiveOpponent } : null,
    [competitiveConfig, activeCompetitiveOpponent]
  );
  const activeSubstitutionMode = activeCompetitiveConfig?.substitutionMode || 'rolling';
  const activeOpponentIdSet = React.useMemo(
    () => getCompetitiveOpponentIdSet(activeCompetitiveConfig),
    [activeCompetitiveConfig]
  );
  const homePlayers = React.useMemo(
    () => activeCompetitiveConfig ? players.filter((player) => !activeOpponentIdSet.has(String(player.id))) : players,
    [players, activeCompetitiveConfig, activeOpponentIdSet]
  );
  const redMeta = getCompetitiveSideMeta(activeCompetitiveConfig, 'red');
  const blueMeta = getCompetitiveSideMeta(activeCompetitiveConfig, 'blue');
  const teamMetaBySide = React.useMemo(() => ({ red: redMeta, blue: blueMeta }), [redMeta, blueMeta]);
  const selectedPlayers = React.useMemo(
    () => selected.map(pid => homePlayers.find(player => player.id === pid)).filter(Boolean),
    [selected, homePlayers]
  );
  const lineupSlotLookup = React.useMemo(
    () => getSlotLookup(lineupSlots),
    [lineupSlots]
  );
  const openMatchFacts = React.useCallback((playerId, slotId) => {
    setMatchFactsTarget({ playerId, slotId });
  }, []);
  const updatePlayerFact = React.useCallback((pid, field, value) => {
    setStats((current) => {
      const player = players.find((entry) => samePlayerId(entry.id, pid));
      const base = current[pid] || blank(player);
      const nextPlayer = { ...base, [field]: value };
      if (field !== 'appearanceOnly' && field !== 'notes') nextPlayer.appearanceOnly = false;
      if (field === 'appearanceOnly' && value) {
        nextPlayer.goals = 0;
        nextPlayer.assists = 0;
        nextPlayer.yellowCards = 0;
        nextPlayer.redCard = false;
        nextPlayer.injured = false;
      }
      return { ...current, [pid]: nextPlayer };
    });
  }, [players]);
  const matchFactsOptions = React.useMemo(() => {
    if (!matchFactsTarget?.playerId || activeSubstitutionMode !== 'hard-limit') return [];
    return getHardSubSwapOptions({
      playerId: matchFactsTarget.playerId,
      assignments: pitchAssignments,
      lineupSlots,
      substitutions,
      players: homePlayers,
    });
  }, [activeSubstitutionMode, homePlayers, lineupSlots, matchFactsTarget, pitchAssignments, substitutions]);
  const applyMatchFactsSubstitution = React.useCallback((swapPlayerId) => {
    if (!matchFactsTarget?.playerId) return;
    const next = applyHardSubstitution({
      playerId: matchFactsTarget.playerId,
      swapPlayerId,
      assignments: pitchAssignments,
      lineupSlots,
      substitutions,
    });
    setPitchAssignments(next.assignments);
    setSubstitutions(next.substitutions);
  }, [lineupSlots, matchFactsTarget, pitchAssignments, substitutions]);
  const commentarySubstitutionPools = React.useMemo(
    () => buildCommentarySubstitutionPools(pitchAssignments, lineupSlots),
    [pitchAssignments, lineupSlots]
  );
  React.useEffect(() => {
    setSubstitutions((current) => (
      activeSubstitutionMode === 'hard-limit'
        ? syncTrackedSubstitutionsWithCommentary(current, commentary, commentaryPlayerTeams)
        : normaliseTrackedSubstitutions(current).filter((entry) => entry.source !== 'commentary')
    ));
  }, [activeSubstitutionMode, commentary, commentaryPlayerTeams]);
  React.useEffect(() => {
    setRedFormation(current => clampFormation(redCount, current) || getDefaultFormation(redCount));
  }, [redCount]);
  React.useEffect(() => {
    setBlueFormation(current => clampFormation(blueCount, current) || getDefaultFormation(blueCount));
  }, [blueCount]);
  React.useEffect(() => {
    if (freePitchMode) return;
    setPitchAssignments(current => {
      const filtered = filterSessionPitchAssignments(current, lineupSlots, selected, activeCompetitiveConfig);
      const currentKeys = Object.keys(current || {});
      const filteredKeys = Object.keys(filtered);
      if (currentKeys.length === filteredKeys.length && filteredKeys.every(key => String(current[key]) === String(filtered[key]))) {
        return current;
      }
      return filtered;
    });
  }, [lineupSlots, selected, freePitchMode, activeCompetitiveConfig]);
  React.useEffect(() => {
    if (!activeCompetitiveConfig || !selectedCompetitiveOpponentId) return;
    setPitchAssignments((current) => buildCompetitiveOpponentAssignments(current, lineupSlots, activeCompetitiveConfig));
  }, [selectedCompetitiveOpponentId, activeCompetitiveConfig, lineupSlots]);
  React.useEffect(() => {
    setOtherFixtures((current) => syncOtherFixtureState(current, competitiveOpponents, selectedCompetitiveOpponentId));
  }, [competitiveOpponents, selectedCompetitiveOpponentId]);
  React.useEffect(() => {
    const assignedValues = freePitchMode
      ? [...new Set((freePitchPlayers || []).map(entry => String(entry.playerId)))]
      : [...new Set(Object.values(pitchAssignments || {}).map(value => String(value)))];
    const nextSelected = assignedValues
      .map(value => homePlayers.find(player => String(player.id) === value)?.id)
      .filter(value => value !== undefined);
    setSel(current => (
      current.length === nextSelected.length && current.every((id, index) => String(id) === String(nextSelected[index]))
        ? current
        : nextSelected
    ));
    if (!assignedValues.length) return;
    setStats(current => {
      let changed = false;
      const next = { ...current };
      assignedValues.forEach((value) => {
        const player = homePlayers.find(item => String(item.id) === value);
        if (!player || next[player.id]) return;
        next[player.id] = { ...blank(player), appearanceOnly: true };
        changed = true;
      });
      return changed ? next : current;
    });
  }, [pitchAssignments, freePitchPlayers, homePlayers, freePitchMode]);
  React.useEffect(() => {
    if (freePitchMode) {
      setStats(prev => applyFreePitchAssignmentsToStats({
        stats: prev,
        selected,
        freePitchPlayers,
      }));
      return;
    }
    if (!lineupActive) return;
    setStats(prev => applyLineupAssignmentsToStats({
      stats: prev,
      selected,
      assignments: pitchAssignments,
      slots: lineupSlots,
      lineupActive,
    }));
  }, [pitchAssignments, lineupSlots, lineupActive, selected, freePitchMode, freePitchPlayers]);
  React.useEffect(() => {
    if (!commentaryGoalCounts.red && !commentaryGoalCounts.blue) return;
    setRedScore((current) => {
      const next = Math.max(parseScoreFloor(current), commentaryGoalCounts.red);
      return String(current) === String(next) ? current : String(next);
    });
    setBlueScore((current) => {
      const next = Math.max(parseScoreFloor(current), commentaryGoalCounts.blue);
      return String(current) === String(next) ? current : String(next);
    });
  }, [commentaryGoalCounts]);
  const handleRedScoreChange = (value) => {
    setRedScore((current) => {
      if (value === null || value === undefined || value === "") {
        return commentaryGoalCounts.red > 0 ? String(commentaryGoalCounts.red) : null;
      }
      const next = Math.max(parseScoreFloor(value), commentaryGoalCounts.red);
      return String(current) === String(next) ? current : String(next);
    });
  };
  const handleBlueScoreChange = (value) => {
    setBlueScore((current) => {
      if (value === null || value === undefined || value === "") {
        return commentaryGoalCounts.blue > 0 ? String(commentaryGoalCounts.blue) : null;
      }
      const next = Math.max(parseScoreFloor(value), commentaryGoalCounts.blue);
      return String(current) === String(next) ? current : String(next);
    });
  };
  const syncFromCommentaryToStats = () => {
    const resolved = syncSessionStatsFromCommentary({ commentary, stats, selected });
    setCommentary(resolved.commentary);
    setStats(resolved.stats);
    return resolved;
  };
  const syncFromStatsToCommentary = () => {
    const resolved = syncSessionCommentaryFromStats({
      commentary,
      stats,
      selected,
      redScore,
      blueScore,
    });
    setCommentary(resolved.commentary);
    setStats(resolved.stats);
    return resolved;
  };
  const getKeywordTargetValue = () => {
    if (!kwTarget) return "";
    if (kwTarget.kind === "commentary") {
      return commentary.find(entry => entry.id === kwTarget.entryId)?.text || "";
    }
    return matchDesc;
  };
  const applyKeywordTarget = (value) => {
    if (kwTarget?.kind === "commentary") {
      setCommentary(current => current.map(entry => (
        entry.id === kwTarget.entryId ? { ...entry, text: value } : entry
      )));
    } else {
      setMatchDesc(value);
    }
  };

  // Derive teamGoals, conceded, teamResult and teamSide from score + team + week-level side selection
  const getTeamData = (team) => {
    // If score was never set, return no team context - no penalties for missing data
    if (redScore === null || blueScore === null) {
      return { teamGoals: 0, conceded: null, teamResult: null, teamSide: "Equal" };
    }
    const rs = parseInt(redScore)||0;
    const bs = parseInt(blueScore)||0;
    if (!team) return { teamGoals: 0, conceded: null, teamResult: null, teamSide: "Equal" };
    const myGoals  = team==="red" ? rs : bs;
    const oppGoals = team==="red" ? bs : rs;
    const teamResult = myGoals > oppGoals ? "Win" : myGoals < oppGoals ? "Loss" : "Draw";
    let side = "Equal";
    if (resolvedTeamSide === "red-less")  side = team==="red"  ? "Less" : "More";
    if (resolvedTeamSide === "blue-less") side = team==="blue" ? "Less" : "More";
    return { teamGoals: myGoals, conceded: oppGoals, teamResult, teamSide: side };
  };

  const rs = scoreSet ? parseInt(redScore)||0 : 0;
  const bs = scoreSet ? parseInt(blueScore)||0 : 0;
  const scoreResult = rs > bs ? "Red win" : bs > rs ? "Blue win" : "Draw";
  const scoreColor  = rs > bs ? "#f44336" : bs > rs ? "#2196f3" : "#888";
  const hasUnsavedChanges = Boolean(
    String(matchDesc || "").trim()
    || commentary.length > 0
    || selected.length > 0
    || Object.keys(stats).length > 0
    || redScore !== null
    || blueScore !== null
    || teamSide !== "equal"
    || teamQuality !== "fair"
    || selectedCompetitiveOpponentId !== initialCompetitiveOpponentId
    || (Array.isArray(otherFixtures) && otherFixtures.some((fixture) => (
      fixture?.homeOpponentId
      || fixture?.awayOpponentId
      || fixture?.homeScore !== null
      || fixture?.awayScore !== null
    )))
    || String(redCount ?? "") !== String(forcedSideCount ?? "")
    || String(blueCount ?? "") !== String(forcedSideCount ?? "")
    || String(redFormation || "") !== String(forcedSideCount ? getDefaultFormation(forcedSideCount) : "")
    || String(blueFormation || "") !== String(forcedSideCount ? getDefaultFormation(forcedSideCount) : "")
    || Object.keys(pitchAssignments || {}).length > 0
    || substitutions.length > 0
    || freePitchMode
    || freePitchPlayers.length > 0
  );
  const requestClose = React.useCallback(() => {
    if (hasUnsavedChanges && !window.confirm('Your changes will be lost if you leave without saving.')) return;
    onClose();
  }, [hasUnsavedChanges, onClose]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ VALIDATION HELPERS Ã¢â€â‚¬Ã¢â€â‚¬
  // Sum a stat across all selected players on a given team (excluding one player)
  const teamStatTotal = (team, field, excludePid=null) =>
    selected
      .filter(pid => pid !== excludePid && stats[pid]?.team === team)
      .reduce((sum, pid) => sum + (stats[pid]?.[field] || 0), 0);

  // Hard-cap goals/assists.
  // Goals: can't exceed (teamTotal - goals scored by others on the team)
  // Assists: can't exceed (teamTotal - goals scored by others) AND can't exceed (teamTotal - own goals)
  // Because if you scored 7/7 goals yourself, there are 0 goals left for you to have assisted
  const updGoalStat = (pid, field, rawVal) => {
    const s    = stats[pid];
    const team = s?.team;
    if (!team) { upd(pid, field, rawVal); return; }
    // If score not set, no cap - player can enter any number freely
    if (!scoreSet) { upd(pid, field, rawVal); return; }
    const teamMax = team === "red" ? parseInt(redScore)||0 : parseInt(blueScore)||0;

    if (field === "goals") {
      const usedByOthers = teamStatTotal(team, "goals", pid);
      const maxGoals = Math.max(0, teamMax - usedByOthers);
      const newGoals = Math.min(rawVal, maxGoals);
      upd(pid, "goals", newGoals);
      // Re-cap assists: can't assist more than (teamGoals - own goals)
      const maxAssists = Math.max(0, teamMax - newGoals);
      const otherAssists = teamStatTotal(team, "assists", pid);
      const cappedAssists = Math.min(s?.assists || 0, Math.max(0, teamMax - otherAssists - newGoals + (s?.assists||0)));
      // simpler: just cap own assists at (teamMax - newGoals), also bounded by (teamMax - otherAssists)
      const assistCap = Math.min(Math.max(0, teamMax - newGoals), Math.max(0, teamMax - otherAssists));
      if ((s?.assists || 0) > assistCap) upd(pid, "assists", assistCap);
      // need to call upd for goals after setting assists potentially - batch via setStats
      setStats(prev => {
        const cur = prev[pid] || {};
        const finalAssists = Math.min(cur.assists||0, Math.min(Math.max(0, teamMax - newGoals), Math.max(0, teamMax - teamStatTotal(team, "assists", pid))));
        return { ...prev, [pid]: { ...cur, goals: newGoals, assists: finalAssists } };
      });
    } else {
      // assists field
      const ownGoals    = s?.goals || 0;
      const otherAssists = teamStatTotal(team, "assists", pid);
      // cap: can't exceed (teamMax - ownGoals) and can't exceed (teamMax - otherAssists)
      const maxAssists = Math.min(Math.max(0, teamMax - ownGoals), Math.max(0, teamMax - otherAssists));
      upd(pid, "assists", Math.min(rawVal, maxAssists));
    }
  };

  // Per-team totals for the live budget display
  const teamGoalUsed    = (team) => teamStatTotal(team, "goals");
  const teamAssistUsed  = (team) => teamStatTotal(team, "assists");

  // Ã¢â€â‚¬Ã¢â€â‚¬ EXCLUSIVE AWARD HANDLERS Ã¢â€â‚¬Ã¢â€â‚¬
  const setAssessment = (pid, value) => {
    const team = stats[pid]?.team;
    if (value === "Player of game") {
      // Clear POTM from everyone else this week
      setStats(prev => {
        const next = { ...prev };
        selected.forEach(id => {
          if (id !== pid && next[id]?.assessment === "Player of game") {
            next[id] = { ...next[id], assessment: "Average" };
          }
        });
        next[pid] = { ...next[pid], assessment: value };
        return next;
      });
    } else if (value === "Best on team") {
      // Clear "Best on team" from teammates only
      setStats(prev => {
        const next = { ...prev };
        selected.forEach(id => {
          if (id !== pid && next[id]?.team === team && next[id]?.assessment === "Best on team") {
            next[id] = { ...next[id], assessment: "Average" };
          }
        });
        next[pid] = { ...next[pid], assessment: value };
        return next;
      });
    } else {
      upd(pid, "assessment", value);
    }
  };

  // Which awards are locked for a given player
  const isPOTMLocked = (pid) => selected.some(id => id !== pid && stats[id]?.assessment === "Player of game");
  const isBOTLocked  = (pid) => {
    const team = stats[pid]?.team;
    if (!team) return false;
    return selected.some(id => id !== pid && stats[id]?.team === team && stats[id]?.assessment === "Best on team");
  };
  // Who currently holds each award (for the label hint)
  const potmHolder = selected.find(id => stats[id]?.assessment === "Player of game");
  const potmName   = potmHolder ? players.find(p => p.id === potmHolder)?.name : null;
  const botHolderForTeam = (team) => selected.find(id => stats[id]?.team === team && stats[id]?.assessment === "Best on team");
  const botNameForTeam   = (team) => {
    const holder = botHolderForTeam(team);
    return holder ? players.find(p => p.id === holder)?.name : null;
  };

  const numF = (pid, field, label) => {
    const isGoalStat = field === "goals" || field === "assists";
    const s    = stats[pid];
    const team = s?.team;
    const teamMax = isGoalStat && team
      ? (team === "red" ? parseInt(redScore)||0 : parseInt(blueScore)||0)
      : 999;
    let remaining = 999;
    if (isGoalStat && team) {
      if (field === "goals") {
        const usedByOthers = teamStatTotal(team, "goals", pid);
        remaining = Math.max(0, teamMax - usedByOthers);
      } else {
        // assists: capped by both others' assists AND own goals
        const ownGoals     = s?.goals || 0;
        const otherAssists = teamStatTotal(team, "assists", pid);
        remaining = Math.min(Math.max(0, teamMax - ownGoals), Math.max(0, teamMax - otherAssists));
      }
    }
    const val = s?.[field] ?? 0;
    return (
      <div style={{display:"flex",flexDirection:"column",gap:4}}>
        <label style={{fontSize:11,color:"#888"}}>
          {label}
          {isGoalStat && team ? <span style={{color:"#555"}}> (max {remaining})</span> : null}
        </label>
        <input type="number" min="0" max={isGoalStat && team ? remaining + val : undefined}
          value={val}
          onChange={e => isGoalStat ? updGoalStat(pid, field, +e.target.value) : upd(pid, field, +e.target.value)}
          style={{width:54,background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:8,padding:"7px 8px",color:"#fff",fontSize:16,textAlign:"center"}}/>
      </div>
    );
  };

  const selF = (pid,f,label,opts) => (
    <div style={{display:"flex",flexDirection:"column",gap:4}}>
      <label style={{fontSize:11,color:"#888"}}>{label}</label>
      <select value={stats[pid]?.[f]??opts[0]} onChange={e=>upd(pid,f,e.target.value)}
        style={{background:"#1a1a2e",border:"1px solid #333",borderRadius:8,padding:"7px 6px",color:"#fff",fontSize:13}}>
        {opts.map(o=><option key={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div onClick={requestClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.25)",
        borderRadius:20,padding:28,maxWidth:740,width:"100%",maxHeight:"90vh",overflowY:"auto"
      }}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:26,color:"#ffd700",letterSpacing:3,marginBottom:20}}>
          {step===1 ? "NEW WEEK - SET THE SCORE" : activeCompetitiveConfig ? "OTHER MATCH DAY SCORES" : "ENTER PLAYER STATS"}
        </div>

        {step===1 && <>
          {/* Date */}
          <div style={{marginBottom:20}}>
            <label style={{color:"#888",fontSize:12}}>DATE</label>
            <input type="date" value={date} onChange={e=>setDate(e.target.value)}
              style={{display:"block",marginTop:6,background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:15}}/>
          </div>
          {activeCompetitiveConfig && competitiveOpponents.length > 0 && (
            <div style={{marginBottom:20}}>
              <label style={{color:"#888",fontSize:12}}>OPPOSITION</label>
              <select value={selectedCompetitiveOpponentId || ''} onChange={e=>setSelectedCompetitiveOpponentId(e.target.value || null)}
                style={{display:"block",width:"100%",marginTop:6,background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:15}}>
                {competitiveOpponents.map((opponent)=><option key={opponent.id} value={opponent.id} style={{ color: "#111", background: "#fff" }}>{opponent.badge || 'Team'} {opponent.name}</option>)}
              </select>
            </div>
          )}
          <MatchNotesSection
            commentaryMode={commentaryMode}
            setCommentaryMode={setCommentaryMode}
            matchDesc={matchDesc}
            setMatchDesc={setMatchDesc}
            commentary={commentary}
            setCommentary={setCommentary}
            redScore={redScore}
            blueScore={blueScore}
            players={commentaryPlayers}
            playerTeams={commentaryPlayerTeams}
            substitutionPools={commentarySubstitutionPools}
            trackedSubstitutions={substitutions}
            teamMetaBySide={teamMetaBySide}
            onOpenKeywords={setKwTarget}
            sessionDate={date}
          />
          {/* Score input */}
          <div style={{marginBottom:24}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",position:"relative",marginBottom:10}}>
              <div style={{color:"#bdbdbd",fontSize:16,fontWeight:900,letterSpacing:1.4}}>FINAL SCORE</div>
              {scoreSet
                ? <button onClick={()=>{handleRedScoreChange(null);handleBlueScoreChange(null);}} style={{position:"absolute",right:0,fontSize:11,color:"#555",background:"none",border:"none",cursor:"pointer",padding:"2px 6px",borderRadius:6,textDecoration:"underline"}}>Clear score</button>
                : <span style={{position:"absolute",right:0,fontSize:11,color:"#8d98a8"}}>Optional - skip if not tracked</span>
              }
            </div>
            {!scoreSet ? (
              /* Unset state - "SET SCORE" label overlays the dashes */
              <button onClick={()=>{handleRedScoreChange("0");handleBlueScoreChange("0");}}
                style={{width:"100%",background:"rgba(255,255,255,0.03)",border:"2px dashed rgba(255,255,255,0.12)",borderRadius:16,padding:"22px 20px",cursor:"pointer",position:"relative",transition:"all 0.2s"}}
                onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(255,215,0,0.35)";e.currentTarget.style.background="rgba(255,215,0,0.04)";}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.12)";e.currentTarget.style.background="rgba(255,255,255,0.03)";}}>
                {/* SET SCORE label - big, centred, slightly transparent, sits above the dashes */}
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:28,color:"rgba(255,215,0,0.35)",letterSpacing:6,textAlign:"center",marginBottom:10}}>
                  {activeCompetitiveConfig ? `${redMeta.name.toUpperCase()} VS ${blueMeta.name.toUpperCase()}` : 'SET SCORE'}
                </div>
                {/* Dashes row */}
                <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:20}}>
                  <div style={{textAlign:"center"}}>
                    <div style={{fontSize:11,color:redMeta.textColor || redMeta.color,fontFamily:"'Bebas Neue',cursive",letterSpacing:2,marginBottom:4,opacity:0.92}}>{activeCompetitiveConfig ? [redMeta.badge, redMeta.name.toUpperCase()].filter(Boolean).join(" ") : redMeta.name.toUpperCase()}</div>
                    <div style={{fontSize:44,fontFamily:"'Bebas Neue',cursive",color:"rgba(255,255,255,0.12)",lineHeight:1}}>-</div>
                  </div>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"rgba(255,255,255,0.1)"}}>VS</div>
                  <div style={{textAlign:"center"}}>
                    <div style={{fontSize:11,color:blueMeta.textColor || blueMeta.color,fontFamily:"'Bebas Neue',cursive",letterSpacing:2,marginBottom:4,opacity:0.92}}>{activeCompetitiveConfig ? [blueMeta.badge, blueMeta.name.toUpperCase()].filter(Boolean).join(" ") : blueMeta.name.toUpperCase()}</div>
                    <div style={{fontSize:44,fontFamily:"'Bebas Neue',cursive",color:"rgba(255,255,255,0.12)",lineHeight:1}}>-</div>
                  </div>
                </div>
              </button>
            ) : (
              /* Set state - shows number inputs */
              <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
                <div style={{flex:1,background:"rgba(244,67,54,0.1)",padding:"18px 20px",display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:14,color:redMeta.textColor || redMeta.color,letterSpacing:2}}>{activeCompetitiveConfig ? [redMeta.badge, redMeta.name.toUpperCase()].filter(Boolean).join(" ") : redMeta.name.toUpperCase()}</div>
                  <RollerNumberInput
                    value={redScore}
                    onChange={handleRedScoreChange}
                    min={0}
                    max={30}
                    accent="#f44336"
                    width={88}
                    height={122}
                    centerFontSize={42}
                    sideFontSize={18}
                    borderRadius={16}
                    stepPixels={20}
                    ariaLabel="Red score"
                  />
                </div>
                <div style={{padding:"0 16px",display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:"#555",letterSpacing:2}}>VS</div>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:12,color:scoreColor,letterSpacing:1}}>{rs > bs ? `${redMeta.name} Win` : bs > rs ? `${blueMeta.name} Win` : "Draw"}</div>
                </div>
                <div style={{flex:1,background:"rgba(33,150,243,0.1)",padding:"18px 20px",display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:14,color:blueMeta.textColor || blueMeta.color,letterSpacing:2}}>{activeCompetitiveConfig ? [blueMeta.badge, blueMeta.name.toUpperCase()].filter(Boolean).join(" ") : blueMeta.name.toUpperCase()}</div>
                  <RollerNumberInput
                    value={blueScore}
                    onChange={handleBlueScoreChange}
                    min={0}
                    max={30}
                    accent="#2196f3"
                    width={88}
                    height={122}
                    centerFontSize={42}
                    sideFontSize={18}
                    borderRadius={16}
                    stepPixels={20}
                    ariaLabel="Blue score"
                  />
                </div>
              </div>
            )}
          </div>

          <LineupPitchEditor
            allPlayers={players}
            stats={stats}
            redCount={redCount}
            setRedCount={setRedCount}
            blueCount={blueCount}
            setBlueCount={setBlueCount}
            manualTeamSide={teamSide}
            setManualTeamSide={setTeamSide}
            teamQuality={teamQuality}
            setTeamQuality={setTeamQuality}
            redFormation={resolvedRedFormation}
            setRedFormation={setRedFormation}
            blueFormation={resolvedBlueFormation}
            setBlueFormation={setBlueFormation}
            assignments={pitchAssignments}
            setAssignments={setPitchAssignments}
            substitutionMode={activeSubstitutionMode}
            substitutions={substitutions}
            setSubstitutions={setSubstitutions}
            activeSlotId={activeSlotId}
            setActiveSlotId={setActiveSlotId}
            freePitchMode={freePitchMode}
            setFreePitchMode={setFreePitchMode}
            freePitchPlayers={freePitchPlayers}
            setFreePitchPlayers={setFreePitchPlayers}
            lockTeamCounts={forcedSideCount !== null && forcedSideCount !== undefined}
            hideFreePlacement={Boolean(competitiveConfig)}
            onOpenMatchFacts={openMatchFacts}
            competitiveConfig={activeCompetitiveConfig}
          />
          <div style={{display:"none",marginBottom:22}}>
            <div style={{color:"#888",fontSize:12,marginBottom:10}}>TEAM BALANCE</div>
            <div style={{display:"flex",gap:8}}>
              {[
                {val:"equal",    label:"Balanced teams"},
                {val:"red-less", label:"Red had less"},
                {val:"blue-less",label:"Blue had less"},
              ].map(({val,label})=>(
                <button key={val} onClick={()=>setTeamSide(val)} style={{
                  flex:1, padding:"10px 8px", borderRadius:10, border:"none", cursor:"pointer",
                  fontSize:13, fontWeight:700,
                  background:teamSide===val?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.05)",
                  color:teamSide===val?"#ffd700":"#666",
                  outline:teamSide===val?"2px solid #ffd700":"none"
                }}>{label}</button>
              ))}
            </div>
          </div>

          {/* Team quality - pickup only */}
          {!competitiveConfig && teamSide==="equal" && (
            <div style={{marginBottom:18}}>
              <div style={{color:"#888",fontSize:12,marginBottom:8}}>TEAM QUALITY <span style={{color:"#555",fontWeight:400,fontSize:11}}>(equal numbers only)</span></div>
              <div style={{display:"flex",gap:8}}>
                {[{val:"fair",label:"Fair matchup"},{val:"red-better",label:"Red stronger"},{val:"blue-better",label:"Blue stronger"}].map(({val,label})=>(
                  <button key={val} onClick={()=>setTeamQuality(val)} style={{flex:1,padding:"9px 6px",borderRadius:10,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,background:teamQuality===val?"rgba(255,215,0,0.12)":"rgba(255,255,255,0.04)",color:teamQuality===val?"#ffd700":"#666",outline:teamQuality===val?"2px solid rgba(255,215,0,0.5)":"none"}}>{label}</button>
                ))}
              </div>
            </div>
          )}

          {/* Player selection */}
          <div style={{display:"none",color:"#888",fontSize:12,marginBottom:10}}>WHO PLAYED?</div>
          <div style={{display:"none",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:10,marginBottom:22}}>
            {players.map(p=>(
              <button key={p.id} onClick={()=>toggle(p.id)} style={{
                display:"flex",alignItems:"center",gap:8,padding:"12px 14px",
                background:selected.includes(p.id)?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.04)",
                border:selected.includes(p.id)?"2px solid #ffd700":"2px solid #333",
                borderRadius:12,cursor:"pointer",color:"#fff",fontSize:15
              }}><span style={{fontSize:22}}>{p.emoji}</span>{p.name}</button>
            ))}
          </div>
          {kwTarget && (
            <KeywordPickerModal
              currentDesc={getKeywordTargetValue()}
              onApply={applyKeywordTarget}
              onClose={()=>setKwTarget(null)}
            />
          )}
          <div style={{display:"flex",gap:10}}>
              <button onClick={requestClose} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
            <button disabled={selected.length===0} onClick={()=>{
              syncFromCommentaryToStats();
              setStep(2);
            }}
              style={{flex:2,padding:12,background:selected.length?"linear-gradient(135deg,#ffd700,#ffaa00)":"#222",border:"none",borderRadius:10,color:selected.length?"#000":"#555",fontWeight:800,cursor:selected.length?"pointer":"not-allowed",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
              {activeCompetitiveConfig ? "Other Match Day Scores" : `NEXT - ${selected.length} PLAYERS`}
            </button>
          </div>
        </>}

        {step===2 && (
          <div style={{display:"flex",flexDirection:"column",gap:20}}>
            {/* Score banner on step 2 - editable if set, or shows unset indicator */}
            {!competitiveConfig && (scoreSet ? (
              <>
              {competitiveConfig && (
                <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
                  <CompetitiveScoreCard team="red" score={redScore} onChange={handleRedScoreChange} compact={true} competitiveConfig={activeCompetitiveConfig} />
                  <div style={{padding:"0 12px",fontFamily:"'Bebas Neue',cursive",fontSize:14,color:"#444"}}>VS</div>
                  <CompetitiveScoreCard team="blue" score={blueScore} onChange={handleBlueScoreChange} compact={true} competitiveConfig={activeCompetitiveConfig} />
                </div>
              )}
              <div style={{display:competitiveConfig?"none":"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,overflow:"hidden"}}>
                <div style={{flex:1,background:"rgba(244,67,54,0.1)",padding:"12px 16px",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:11,color:"#f44336",letterSpacing:2}}>RED</div>
                  <RollerNumberInput
                    value={redScore}
                    onChange={handleRedScoreChange}
                    min={0}
                    max={30}
                    accent="#f44336"
                    width={72}
                    height={100}
                    centerFontSize={32}
                    sideFontSize={16}
                    borderRadius={12}
                    stepPixels={18}
                    ariaLabel="Red score"
                  />
                </div>
                <div style={{padding:"0 12px",fontFamily:"'Bebas Neue',cursive",fontSize:14,color:"#444"}}>VS</div>
                <div style={{flex:1,background:"rgba(33,150,243,0.1)",padding:"12px 16px",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:11,color:"#2196f3",letterSpacing:2}}>BLUE</div>
                  <RollerNumberInput
                    value={blueScore}
                    onChange={handleBlueScoreChange}
                    min={0}
                    max={30}
                    accent="#2196f3"
                    width={72}
                    height={100}
                    centerFontSize={32}
                    sideFontSize={16}
                    borderRadius={12}
                    stepPixels={18}
                    ariaLabel="Blue score"
                  />
                </div>
              </div>
              </>
            ) : (
              <button onClick={()=>{handleRedScoreChange("0");handleBlueScoreChange("0");}} style={{width:"100%",padding:"12px",background:"rgba(255,255,255,0.03)",border:"2px dashed rgba(255,255,255,0.12)",borderRadius:12,cursor:"pointer",color:"#555",fontSize:13,fontWeight:700}}>+ Set score (optional)</button>
            ))}

            {/* Unclaimed summary under scoreline */}
            {!competitiveConfig && scoreSet && (()=>{
              const rs = parseInt(redScore)||0;
              const bs = parseInt(blueScore)||0;
              const redOGs  = selected.filter(id=>stats[id]?.team==="blue").reduce((n,id)=>n+(stats[id]?.errorDetails||[]).filter(e=>e==="og").length,0);
              const blueOGs = selected.filter(id=>stats[id]?.team==="red").reduce((n,id)=>n+(stats[id]?.errorDetails||[]).filter(e=>e==="og").length,0);
              const redClaimedG  = selected.filter(id=>stats[id]?.team==="red").reduce((n,id)=>n+(stats[id]?.goals||0),0) + redOGs;
              const blueClaimedG = selected.filter(id=>stats[id]?.team==="blue").reduce((n,id)=>n+(stats[id]?.goals||0),0) + blueOGs;
              const redClaimedA  = selected.filter(id=>stats[id]?.team==="red").reduce((n,id)=>n+(stats[id]?.assists||0),0);
              const blueClaimedA = selected.filter(id=>stats[id]?.team==="blue").reduce((n,id)=>n+(stats[id]?.assists||0),0);
              const items = [];
              if (rs-redClaimedG > 0)  items.push({col:"#f44336", label:`Red: ${rs-redClaimedG} unclaimed goal${rs-redClaimedG!==1?"s":""}`});
              if (rs-redClaimedA > 0)  items.push({col:"#f44336", label:`Red: ${rs-redClaimedA} unclaimed assist${rs-redClaimedA!==1?"s":""}`});
              if (bs-blueClaimedG > 0) items.push({col:"#2196f3", label:`Blue: ${bs-blueClaimedG} unclaimed goal${bs-blueClaimedG!==1?"s":""}`});
              if (bs-blueClaimedA > 0) items.push({col:"#2196f3", label:`Blue: ${bs-blueClaimedA} unclaimed assist${bs-blueClaimedA!==1?"s":""}`});
              if (!items.length) return null;
              return (
                <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:-10}}>
                  {items.map((it,i)=>(
                    <div key={i} style={{fontSize:11,color:it.col,background:`${it.col}10`,borderRadius:6,padding:"3px 9px",border:`1px solid ${it.col}30`}}>
                      {it.label}
                    </div>
                  ))}
                </div>
              );
            })()}

            {!activeCompetitiveConfig && (
            <LineupPitchEditor
              allPlayers={players}
              stats={stats}
              redCount={redCount}
              setRedCount={setRedCount}
              blueCount={blueCount}
              setBlueCount={setBlueCount}
              manualTeamSide={teamSide}
              setManualTeamSide={setTeamSide}
              teamQuality={teamQuality}
              setTeamQuality={setTeamQuality}
              redFormation={resolvedRedFormation}
              setRedFormation={setRedFormation}
              blueFormation={resolvedBlueFormation}
              setBlueFormation={setBlueFormation}
              assignments={pitchAssignments}
              setAssignments={setPitchAssignments}
              substitutionMode={activeSubstitutionMode}
              substitutions={substitutions}
              setSubstitutions={setSubstitutions}
              activeSlotId={activeSlotId}
              setActiveSlotId={setActiveSlotId}
              freePitchMode={freePitchMode}
              setFreePitchMode={setFreePitchMode}
              freePitchPlayers={freePitchPlayers}
              setFreePitchPlayers={setFreePitchPlayers}
              lockTeamCounts={forcedSideCount !== null && forcedSideCount !== undefined}
              hideFreePlacement={Boolean(competitiveConfig)}
              onOpenMatchFacts={openMatchFacts}
              competitiveConfig={activeCompetitiveConfig}
            />
            )}

            {!activeCompetitiveConfig && selected.map(pid=>{
              const p = players.find(x=>x.id===pid);
              const s = stats[pid]||blank(p);
              const { teamGoals, conceded, teamResult } = getTeamData(s.team);
              const rating  = calcRating({...s, teamGoals, teamResult, matchDesc, commentaryText:getPlayerCommentaryText(commentary,{id:pid,name:p.name})}, conceded);
              const contrib = getContrib(s.goals, s.assists, teamGoals);
              const def     = defBoost(conceded);
              const teamBg  = s.team==="red"?"rgba(244,67,54,0.1)":s.team==="blue"?"rgba(33,150,243,0.1)":"rgba(255,255,255,0.03)";
              const teamBdr = s.team==="red"?"#f44336":s.team==="blue"?"#2196f3":"#222";
              const sideMeta = s.team ? teamMetaBySide[s.team] : null;

              return (
                <div key={pid} id={`player-stat-${pid}`} style={{background:teamBg,border:`1px solid ${teamBdr}`,borderRadius:14,padding:18,transition:"all 0.2s"}}>
                  {/* Player header */}
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <span style={{fontSize:26,opacity:s.appearanceOnly?0.4:1}}>{p.emoji}</span>
                      <div>
                        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                          <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:s.appearanceOnly?"#555":"#ffd700",letterSpacing:2}}>{p.name}</span>
                          {activeCompetitiveConfig && sideMeta && (
                            <span style={{fontSize:11,fontWeight:800,color:sideMeta.textColor || sideMeta.color,letterSpacing:0.4}}>
                              {sideMeta.badge} {sideMeta.name}
                            </span>
                          )}
                        </div>
                        <div style={{marginTop:3}}><PosBadge pos={s.position}/></div>
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
                      {!s.appearanceOnly && (
                        <div style={{textAlign:"right"}}>
                          <div style={{fontSize:28,fontWeight:900,color:"#fff",fontFamily:"'Bebas Neue',cursive"}}>{rating}</div>
                          <div style={{fontSize:10,color:"#888"}}>LIVE RATING</div>
                        </div>
                      )}
                      {s.appearanceOnly && (
                        <div style={{fontSize:12,color:"#555",textAlign:"right"}}>Appearance only<br/><span style={{fontSize:10}}>No stats tracked</span></div>
                      )}
                      <button onClick={()=>{
                        if (!s.appearanceOnly) {
                          setStats(st=>({...st,[pid]:{...st[pid],
                            appearanceOnly:true,
                            goals:0,assists:0,errLeadToGoal:0,defBlock:0,matchWinGoal:0,
                            flairMoment:0,ownGoals:0,penaltiesGiven:0,
                            yellowCards:0,redCard:false,injured:false,
                            goalDetails:[],assistDetails:[],flairDetails:[],errorDetails:[],badFouls:[],
                          }}));
                        } else {
                          upd(pid,"appearanceOnly",false);
                        }
                      }} style={{
                        padding:"5px 10px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                        background:s.appearanceOnly?"rgba(255,152,0,0.2)":"rgba(255,255,255,0.07)",
                        color:s.appearanceOnly?"#ff9800":"#555",
                        outline:s.appearanceOnly?"1px solid rgba(255,152,0,0.4)":"1px solid #2a2a3a"
                      }}
                          title={s.appearanceOnly
                            ? "Currently: Appearance Only - goals, assists and rating will not be tracked. Only team result and notes are recorded. Click to switch to full stat tracking."
                            : "Currently: Tracking full stats - goals, assists, rating and all details will be recorded. Click to switch to Appearance Only if you just want to log that they played."}
                        >{s.appearanceOnly ? "Appearance Only - click to track stats" : "Click to set appearance only"}</button>
                    </div>
                  </div>

                  {pitchDrivenMode && !activeCompetitiveConfig && (
                    <div style={{marginBottom:10,padding:"10px 12px",borderRadius:10,background:"rgba(255,255,255,0.04)",border:`1px solid ${s.team==="red"?"rgba(244,67,54,0.35)":s.team==="blue"?"rgba(33,150,243,0.35)":"rgba(255,255,255,0.08)"}`}}>
                      <div style={{fontSize:11,color:"#a3afbf",marginBottom:6,fontWeight:600,textAlign:"center",letterSpacing:1}}>{freePitchMode ? "PITCH ASSIGNMENT" : "LINEUP ASSIGNMENT"}</div>
                      <div style={{fontSize:13,color:"#fff",fontWeight:700,textAlign:"center"}}>
                        {s.team
                          ? freePitchMode
                            ? `${s.team === "red" ? "Red" : "Blue"}  -  Free placement`
                            : `${s.team === "red" ? "Red" : "Blue"}  -  ${s.position || "Unassigned"}`
                          : "Use the pitch board to assign this player"}
                      </div>
                    </div>
                  )}
                  {/* Team selector - always available */}
                  <div style={{display: pitchDrivenMode ? "none" : "block", marginBottom:10}}>
                    <div style={{fontSize:11,color:s.team?"rgba(255,255,255,0.15)":"rgba(255,255,255,0.55)",marginBottom:6,fontWeight:600,textAlign:"center",letterSpacing:1,transition:"color 0.2s"}}>SELECT TEAM</div>
                    <div style={{display:"flex",gap:6}}>
                      {[{val:"red",label:`${redMeta.badge} ${redMeta.name}`, color:redMeta.color},{val:"blue",label:`${blueMeta.badge} ${blueMeta.name}`, color:blueMeta.color}].map(({val,label,color})=>(
                        <button key={val} onClick={()=>upd(pid,"team",val)} style={{
                          flex:1,padding:"8px 0",borderRadius:8,border:"none",cursor:"pointer",fontSize:13,fontWeight:700,
                          background:s.team===val?`${color}4d`:"rgba(255,255,255,0.06)",
                          color:s.team===val?"#fff":"#666",
                          outline:s.team===val?`2px solid ${color}`:"none"
                        }}>{label}</button>
                      ))}
                    </div>
                    {s.team && (teamGoals > 0 || conceded > 0) && (
                      <div style={{marginTop:6,fontSize:11,color:"#555"}}>
                        Scored <span style={{color:"#fff",fontWeight:700}}>{teamGoals}</span>  |  Conceded <span style={{color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":conceded<=4?"#ffb74d":"#888",fontWeight:700}}>{conceded}</span>
                        <span style={{marginLeft:8,color:teamResult==="Win"?"#4caf50":teamResult==="Loss"?"#f44336":"#888",fontWeight:700}}>{teamResult}</span>
                      </div>
                    )}
                    {!s.team&&s.appearanceOnly&&<div style={{marginTop:5,fontSize:11,color:"rgba(255,255,255,0.2)",fontStyle:"italic"}}>Choose their team to track result</div>}
                  </div>

                  {/* Stats - locked until team picked, then click overlay to unlock tracking */}
                  <div style={{position:"relative"}}>
                  {/* Overlay - pointer events enabled regardless of appearance-only */}
                  {s.appearanceOnly && s.team && (
                    <div onClick={()=>upd(pid,"appearanceOnly",false)}
                      style={{position:"absolute",inset:0,zIndex:10,display:"flex",alignItems:"center",justifyContent:"center",
                        borderRadius:10,cursor:"pointer",background:"rgba(0,0,0,0.01)"}}
                      onMouseEnter={e=>e.currentTarget.style.background="rgba(255,215,0,0.06)"}
                      onMouseLeave={e=>e.currentTarget.style.background="rgba(0,0,0,0.01)"}>
                      <div style={{textAlign:"center",pointerEvents:"none"}}>
                        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"rgba(255,215,0,0.85)",letterSpacing:3,marginBottom:4}}>
                          CLICK TO TRACK STATS
                        </div>
                        <div style={{fontSize:11,color:"rgba(255,255,255,0.3)"}}>
                          appearance only - team result recorded
                        </div>
                      </div>
                    </div>
                  )}
                  {s.appearanceOnly && !s.team && (
                    <div style={{position:"absolute",inset:0,zIndex:10,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:10,pointerEvents:"none"}}>
                      <span style={{fontSize:11,color:"rgba(255,255,255,0.25)",fontStyle:"italic"}}>{pitchDrivenMode ? "Assign on pitch first" : "Select team first"}</span>
                    </div>
                  )}
                  {/* Greyed content - pointer events blocked but overlay above can still receive clicks */}
                  <div style={{opacity:s.appearanceOnly?0.3:1,pointerEvents:s.appearanceOnly?"none":"auto",transition:"all 0.2s"}}>
                  <div style={{marginBottom:14}}>
                    <div style={{fontSize:11,color:"#888",marginBottom:6}}>POSITION THIS GAME</div>
                      <div style={{display:"flex",gap:4}}>
                        {POSITIONS.map(pos=>{
                          const m=POS_META[pos];
                          return (
                            <button key={pos} onClick={()=>upd(pid,"position",pos)} style={{
                              flex:1,padding:"7px 2px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                              background:s.position===pos?`${m.color}25`:"rgba(255,255,255,0.05)",
                              color:s.position===pos?m.color:"#555",
                              outline:s.position===pos?`2px solid ${m.color}`:"none"
                            }}>{m.icon}</button>
                          );
                        })}
                      </div>
                    </div>

                  {/* Unclaimed goals/assists indicator */}
                  {s.team && (() => {
                    const score = s.team==="red" ? parseInt(redScore)||0 : parseInt(blueScore)||0;
                    const oppTeam = s.team==="red"?"blue":"red";
                    const oppOGs = selected.filter(id=>stats[id]?.team===oppTeam)
                      .reduce((sum,id)=>sum+(stats[id]?.errorDetails||[]).filter(e=>e==="og").length,0);
                    const claimed = teamGoalUsed(s.team);
                    const unclaimedG = Math.max(0, score - claimed);
                    const claimedA = teamAssistUsed(s.team);
                    const unclaimedA = Math.max(0, score - claimedA);
                    if (unclaimedG === 0 && unclaimedA === 0) return null;
                    return (
                      <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
                        {unclaimedG > 0 && <div style={{fontSize:11,color:"#ff9800",background:"rgba(255,152,0,0.08)",borderRadius:6,padding:"3px 8px",border:"1px solid rgba(255,152,0,0.2)"}}>
                          Goal: {unclaimedG} unclaimed goal{unclaimedG!==1?"s":""}
                        </div>}
                        {unclaimedA > 0 && <div style={{fontSize:11,color:"#64b5f6",background:"rgba(100,181,246,0.08)",borderRadius:6,padding:"3px 8px",border:"1px solid rgba(100,181,246,0.2)"}}>
                          Assist: {unclaimedA} unclaimed assist{unclaimedA!==1?"s":""}
                        </div>}
                        {oppOGs > 0 && <div style={{fontSize:11,color:"#ef5350",background:"rgba(239,83,80,0.08)",borderRadius:6,padding:"3px 8px",border:"1px solid rgba(239,83,80,0.2)"}}>
                          Own goal: {oppOGs} from opposition
                        </div>}
                      </div>
                    );
                  })()}
                  {/* Unclaimed goals/assists */}
                  {s.team && scoreSet && (() => {
                    const score = s.team==="red" ? parseInt(redScore)||0 : parseInt(blueScore)||0;
                    const oppTeam = s.team==="red"?"blue":"red";
                    const oppOGs = selected.filter(id=>stats[id]?.team===oppTeam)
                      .reduce((sum,id)=>sum+(stats[id]?.errorDetails||[]).filter(e=>e==="og").length,0);
                    const claimedG = selected.filter(id=>stats[id]?.team===s.team).reduce((n,id)=>n+(stats[id]?.goals||0),0) + oppOGs;
                    const claimedA = selected.filter(id=>stats[id]?.team===s.team).reduce((n,id)=>n+(stats[id]?.assists||0),0);
                    const unclaimedG = Math.max(0, score - claimedG);
                    const unclaimedA = Math.max(0, score - claimedA);
                    if (unclaimedG === 0 && unclaimedA === 0) return null;
                    return (
                      <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
                        {unclaimedG > 0 && <div style={{fontSize:11,color:"#ff9800",background:"rgba(255,152,0,0.08)",borderRadius:6,padding:"3px 8px",border:"1px solid rgba(255,152,0,0.2)"}}>
                          Goal: {unclaimedG} unclaimed goal{unclaimedG!==1?"s":""}
                        </div>}
                        {unclaimedA > 0 && <div style={{fontSize:11,color:"#64b5f6",background:"rgba(100,181,246,0.08)",borderRadius:6,padding:"3px 8px",border:"1px solid rgba(100,181,246,0.2)"}}>
                          Assist: {unclaimedA} unclaimed assist{unclaimedA!==1?"s":""}
                        </div>}
                        {oppOGs > 0 && <div style={{fontSize:11,color:"#ef5350",background:"rgba(239,83,80,0.08)",borderRadius:6,padding:"3px 8px",border:"1px solid rgba(239,83,80,0.2)"}}>
                          Own goal: {oppOGs} from opposition
                        </div>}
                      </div>
                    );
                  })()}
                  {/* Stat numbers */}
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:10}}>
                    {/* Stats with lips */}
                  </div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:10,alignItems:"flex-start"}}>
                    <StatWithLip field="goals" label="Goals" value={s.goals}
                      onChange={v=>{updGoalStat(pid,"goals",v);upd(pid,"goalDetails",Array.from({length:v},(_,i)=>s.goalDetails?.[i]||{type:"normal"}));}}
                      goalDetails={s.goalDetails} onGoalDetailChange={(i,t)=>{
                        const d=[...(s.goalDetails||[])]; d[i]={type:t};
                        upd(pid,"goalDetails",d);
                        const gf=(d||[]).filter(g=>GOAL_TYPES.find(x=>x.id===g?.type)?.flair).length;
                        const af=(s.assistDetails||[]).filter(a=>ASSIST_TYPES.find(x=>x.id===a?.type)?.flair).length;
                        upd(pid,"flairMoment",gf+af+Math.max(0,s.flairMoment-(gf+af)));
                      }}/>
                    <StatWithLip field="assists" label="Assists" value={s.assists}
                      onChange={v=>{updGoalStat(pid,"assists",v);upd(pid,"assistDetails",Array.from({length:v},(_,i)=>s.assistDetails?.[i]||{type:"normal"}));}}
                      assistDetails={s.assistDetails} onAssistDetailChange={(i,t)=>{
                        const d=[...(s.assistDetails||[])]; d[i]={type:t};
                        upd(pid,"assistDetails",d);
                        const gf=(s.goalDetails||[]).filter(g=>GOAL_TYPES.find(x=>x.id===g?.type)?.flair).length;
                        const af=(d||[]).filter(a=>ASSIST_TYPES.find(x=>x.id===a?.type)?.flair).length;
                        upd(pid,"flairMoment",gf+af+Math.max(0,s.flairMoment-(gf+af)));
                      }}/>
                    <StatWithLip field="errors" label="Led to Goal" value={s.errLeadToGoal}
                      onChange={v=>{
                        upd(pid,"errLeadToGoal",v);
                        upd(pid,"errorDetails",Array.from({length:v},(_,i)=>(s.errorDetails||[])[i]||"error"));
                      }}
                      errorDetails={s.errorDetails}
                      onErrorDetailChange={(i,val)=>{
                        const d=[...(s.errorDetails||Array(s.errLeadToGoal).fill("error"))]; d[i]=val;
                        upd(pid,"errorDetails",d);
                        upd(pid,"ownGoals",d.filter(e=>e==="og").length);
                        upd(pid,"penaltiesGiven",d.filter(e=>e==="pen").length);
                      }}/>
                    <StatWithLip field="notable" label="Mistakes" value={s.notableMistakes||0}
                      onChange={v=>{
                        upd(pid,"notableMistakes",v);
                        upd(pid,"notableMistakeDetails",Array.from({length:v},(_,i)=>(s.notableMistakeDetails||[])[i]||"bad_touch"));
                      }}
                      notableMistakeDetails={s.notableMistakeDetails||[]}
                      onNotableDetailChange={(i,val)=>{
                        const d=[...(s.notableMistakeDetails||Array(s.notableMistakes||0).fill("bad_touch"))]; d[i]=val;
                        upd(pid,"notableMistakeDetails",d);
                      }}/>
                    {numF(pid,"defBlock","Blocks")}
                    {/* Win/Golden Goal - checkbox, max 1 per game */}
                    {(()=>{
                      const hasWin = Object.entries(stats).some(([id,st])=>id!==String(pid)&&id!==pid&&(st.matchWinGoal||st.goldenGoal));
                      const isWin  = !!(s.matchWinGoal||s.goldenGoal);
                      const isGolden = !!s.goldenGoal;
                      const teamWon = teamResult === "Win";
                      if (!s.goals) return null;
                      return (
                        <div style={{display:"flex",flexDirection:"column",gap:4,minWidth:100}}>
                          <label style={{fontSize:11,color:"#888"}}>Win Goal</label>
                          <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",
                            opacity:(!isWin&&hasWin)?0.4:1}}>
                            <input type="checkbox" checked={isWin}
                              onChange={()=>{
                                if (isWin) { upd(pid,"matchWinGoal",0); upd(pid,"goldenGoal",false); }
                                else if (!hasWin) { upd(pid,"matchWinGoal",teamWon?1:0); upd(pid,"goldenGoal",!teamWon); }
                              }}
                              disabled={!isWin&&hasWin}
                              style={{accentColor:"#ffd700",width:14,height:14}}/>
                            <span style={{fontSize:11,color:isWin?"#ffd700":"#555",fontWeight:isWin?700:400}}>
                              {isGolden?"Golden Goal":teamWon?"Winning Goal":"Assign"}
                            </span>
                          </label>
                          {isWin && !teamWon && (
                            <div style={{fontSize:10,color:"rgba(255,215,0,0.5)",fontStyle:"italic",maxWidth:120,lineHeight:1.4}}>
                              Golden Goal - game ended but team still lost
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    <StatWithLip field="flair" label="Flair" value={s.flairMoment}
                      onChange={v=>upd(pid,"flairMoment",v)}
                      goalDetails={s.goalDetails} assistDetails={s.assistDetails}
                      flairDetails={s.flairDetails}
                      onFlairDetailChange={v=>upd(pid,"flairDetails",v)}/>
                  </div>
                  {activeCompetitiveConfig ? (
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                      {s.team && (() => {
                        const tMax   = s.team==="red" ? parseInt(redScore)||0 : parseInt(blueScore)||0;
                        const gUsed  = teamGoalUsed(s.team);
                        const aUsed  = teamAssistUsed(s.team);
                        const tc     = sideMeta?.color || (s.team==="red" ? "#f44336" : "#2196f3");
                        return (
                          <div style={{background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"10px 12px",fontSize:11}}>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                              <span style={{color:"#666"}}>Team goals</span>
                              <span style={{color:"#fff", fontWeight:700}}>{gUsed}/{tMax}</span>
                            </div>
                            <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,marginBottom:6,overflow:"hidden"}}>
                              <div style={{height:"100%",width:`${tMax>0?Math.min(100,(gUsed/tMax)*100):0}%`,background:tc,borderRadius:3,transition:"width 0.2s"}}/>
                            </div>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                              <span style={{color:"#666"}}>Team assists</span>
                              <span style={{color:"#fff", fontWeight:700}}>{aUsed}/{tMax}</span>
                            </div>
                            <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,overflow:"hidden"}}>
                              <div style={{height:"100%",width:`${tMax>0?Math.min(100,(aUsed/tMax)*100):0}%`,background:tc,borderRadius:3,transition:"width 0.2s"}}/>
                            </div>
                          </div>
                        );
                      })()}
                      {s.team && (
                        <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}>
                          <div style={{fontSize:10,color:"#555",marginBottom:5}}>DEFENSIVE{def.boost>0?` -> +${def.boost} rtg`:""}</div>
                          <div style={{fontSize:13,fontWeight:700,color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":conceded<=4?"#ffb74d":"#888"}}>
                            {def.label}
                          </div>
                        </div>
                      )}
                      <div style={{background:"rgba(255,87,34,0.05)",border:"1px solid rgba(255,87,34,0.12)",borderRadius:10,padding:"10px 12px"}}>
                        <BadFoulEntry fouls={s.badFouls||[]} onChange={v=>upd(pid,"badFouls",v)} allPlayers={players}/>
                      </div>
                      <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}>
                        <div style={{fontSize:10,color:"#555",marginBottom:5}}>CONTRIBUTION{contrib.pct!==null ? ` (+${contrib.bonus} rtg)` : ""}</div>
                        {contrib.pct!==null ? (
                          <ContribBar pct={contrib.pct} label={contrib.label} tier={contrib.tier} size="small"/>
                        ) : (
                          <div style={{fontSize:13,color:"#666"}}>No attacking output yet</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Bad fouls */}
                      <div style={{background:"rgba(255,87,34,0.05)",border:"1px solid rgba(255,87,34,0.12)",borderRadius:10,padding:"10px 12px",marginBottom:10}}>
                        <BadFoulEntry fouls={s.badFouls||[]} onChange={v=>upd(pid,"badFouls",v)} allPlayers={players}/>
                      </div>

                      {/* Team goal/assist budget bar */}
                      {s.team && (() => {
                        const tMax   = s.team==="red" ? parseInt(redScore)||0 : parseInt(blueScore)||0;
                        const gUsed  = teamGoalUsed(s.team);
                        const aUsed  = teamAssistUsed(s.team);
                        const gLeft  = Math.max(0, tMax - gUsed);
                        const aLeft  = Math.max(0, tMax - aUsed);
                        const tc     = s.team==="red" ? "#f44336" : "#2196f3";
                        return (
                          <div style={{background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"8px 12px",marginBottom:10,fontSize:11}}>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                              <span style={{color:"#666"}}>Team goals allocated</span>
                              <span style={{color: gUsed > tMax ? "#f44336" : "#fff", fontWeight:700}}>{gUsed} / {tMax} <span style={{color:"#555"}}>({gLeft} left)</span></span>
                            </div>
                            <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,marginBottom:6,overflow:"hidden"}}>
                              <div style={{height:"100%",width:`${tMax>0?Math.min(100,(gUsed/tMax)*100):0}%`,background:gUsed>tMax?"#f44336":tc,borderRadius:3,transition:"width 0.2s"}}/>
                            </div>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                              <span style={{color:"#666"}}>Team assists allocated</span>
                              <span style={{color: aUsed > tMax ? "#f44336" : "#fff", fontWeight:700}}>{aUsed} / {tMax} <span style={{color:"#555"}}>({aLeft} left)</span></span>
                            </div>
                            <div style={{height:4,background:"rgba(255,255,255,0.08)",borderRadius:3,overflow:"hidden"}}>
                              <div style={{height:"100%",width:`${tMax>0?Math.min(100,(aUsed/tMax)*100):0}%`,background:aUsed>tMax?"#f44336":tc,borderRadius:3,transition:"width 0.2s"}}/>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Live previews - only shown once team is picked */}
                      {s.team && (
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                          {contrib.pct!==null && (
                            <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}>
                              <div style={{fontSize:10,color:"#555",marginBottom:5}}>CONTRIBUTION (+{contrib.bonus} rtg)</div>
                              <ContribBar pct={contrib.pct} label={contrib.label} tier={contrib.tier} size="small"/>
                            </div>
                          )}
                          <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"10px 12px"}}>
                            <div style={{fontSize:10,color:"#555",marginBottom:5}}>DEFENSIVE{def.boost>0?` -> +${def.boost} rtg`:""}</div>
                            <div style={{fontSize:13,fontWeight:700,color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":conceded<=4?"#ffb74d":"#888"}}>
                              {def.label}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}



                  </div>{/* end greyed stats wrapper */}
                  </div>{/* end overlay/relative wrapper */}

                  {/* Assessment - available for appearance-only too */}
                  <div style={{marginBottom:12}}>
                    <div style={{fontSize:11,color:"#888",marginBottom:6}}>ASSESSMENT</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                      {ASSESSMENTS.map(opt => {
                        const isPOTM = opt === "Player of game";
                        const isBOT  = opt === "Best on team";
                        const locked = isPOTM ? isPOTMLocked(pid) : isBOT ? isBOTLocked(pid) : false;
                        const isSelected = s.assessment === opt;
                        const color = isPOTM ? "#ffd700" : isBOT ? "#ff9800" : opt === "Top Performance" ? "#ff9800" : opt === "Good" ? "#81c784" : opt === "Below Average" ? "#f44336" : "#888";
                        // Who holds this award (to show as a hint on the button)
                        const holderName = isPOTM && locked ? potmName
                          : isBOT && locked ? botNameForTeam(s.team)
                          : null;
                        return (
                          <div key={opt} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                            {/* Holder name floats above when locked */}
                            {holderName && (
                              <span style={{fontSize:9,color:"#666",fontStyle:"italic",letterSpacing:0.5}}>{holderName}</span>
                            )}
                            <button onClick={() => !locked && setAssessment(pid, opt)}
                              disabled={locked}
                              style={{
                                padding:"6px 12px", borderRadius:8, border:"none", cursor:locked?"not-allowed":"pointer",
                                fontSize:12, fontWeight:700,
                                background:isSelected ? `${color}30` : locked ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.05)",
                                color:isSelected ? color : locked ? "#333" : "#666",
                                outline:isSelected ? `2px solid ${color}` : "none",
                                opacity: locked ? 0.4 : 1,
                                position:"relative", whiteSpace:"nowrap"
                              }}>
                              {isPOTM && "POTG "}{isBOT && "BOT "}{opt}
                              {locked && <span style={{fontSize:9,position:"absolute",top:2,right:4}}>LOCK</span>}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {/* Explain Top Performance vs Best on Team */}
                    {(s.assessment === "Top Performance" || s.assessment === "Best on team") && (
                      <div style={{fontSize:10,color:"#666",marginTop:4}}>
                        {s.assessment === "Top Performance" ? "Same +1.2 rating boost - not an exclusive award" : "Exclusive per team - clears from any teammate"}
                      </div>
                    )}
                    {s.assessment === "Player of game" && (
                      <div style={{fontSize:10,color:"#666",marginTop:4}}>Man of the Match - only one player can hold this per week</div>
                    )}
                  </div>

                  <textarea value={s.notes||""} onChange={e=>upd(pid,"notes",e.target.value)}
                    placeholder="Notes on this player's performance (optional) - keywords get highlighted"
                    rows={2}
                    style={{width:"100%",marginTop:10,background:"rgba(255,255,255,0.05)",border:"1px solid #333",borderRadius:8,padding:"8px 12px",color:"#fff",fontSize:13,boxSizing:"border-box",resize:"vertical",fontFamily:"sans-serif",lineHeight:1.5}}/>
                  {s.notes && Object.keys(extractPlayerSignals(s.notes)).length > 0 && (
                    <div style={{marginTop:5,fontSize:11,color:"#666",background:"rgba(255,255,255,0.03)",borderRadius:6,padding:"5px 10px",lineHeight:1.6}}>
                      <HighlightedNotes notes={s.notes}/>
                    </div>
                  )}
                </div>
              );
            })}
          {kwTarget && (
            <KeywordPickerModal
              currentDesc={getKeywordTargetValue()}
              onApply={applyKeywordTarget}
              onClose={()=>setKwTarget(null)}
            />
          )}
            {activeCompetitiveConfig && competitiveOpponents.length > 1 && (
              <CompetitiveOtherFixturesEditor
                fixtures={otherFixtures}
                setFixtures={setOtherFixtures}
                opponents={competitiveOpponents}
                selectedOpponentId={selectedCompetitiveOpponentId}
                accent={activeCompetitiveConfig?.team?.color || '#69d77d'}
              />
            )}
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>{
                syncFromStatsToCommentary();
                setStep(1);
              }} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Back</button>
              <button onClick={()=>{
                const resolved = syncSessionCommentaryFromStats({
                  commentary,
                  stats,
                  selected,
                  redScore,
                  blueScore,
                });
                const finalSubstitutions = activeSubstitutionMode === 'hard-limit'
                  ? syncTrackedSubstitutionsWithCommentary(substitutions, resolved.commentary, commentaryPlayerTeams)
                  : [];
                onAdd({
                  id:`w${Date.now()}`, date, matchDesc,
                  opponent: activeCompetitiveConfig?.opponent?.name || '',
                  opponentId: activeCompetitiveConfig?.opponent?.id || null,
                  commentaryMode,
                  commentary: resolved.commentary,
                  redScore:  scoreSet ? parseInt(redScore)||0 : null,
                  blueScore: scoreSet ? parseInt(blueScore)||0 : null,
        redCount: forcedSideCount ?? parseSquadCount(redCount),
        blueCount: forcedSideCount ?? parseSquadCount(blueCount),
                  redFormation: resolvedRedFormation,
                  blueFormation: resolvedBlueFormation,
                  pitchAssignments: normalisePitchAssignments(pitchAssignments, lineupSlots.map(slot => slot.id)),
                  substitutionMode: activeSubstitutionMode,
                  substitutions: finalSubstitutions,
                  freePitchMode,
                  freePitchPlayers: normaliseFreePitchPlayers(freePitchPlayers),
                  otherFixtures: serialiseOtherFixtures(otherFixtures),
                  teamSide: resolvedTeamSide,
                  teamQuality,
                  players: selected.map(pid=>{
                    const s = resolved.stats[pid]||blank(players.find(p=>p.id===pid));
                    const { teamGoals, teamResult, teamSide: side } = getTeamData(s.team);
                    return { playerId:pid, ...s, teamGoals, teamResult, teamSide: side };
                  })
                });
                onClose();
              }} style={{flex:2,padding:12,background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
                SAVE WEEK
              </button>
            </div>
          </div>
        )}
        {matchFactsTarget && (() => {
          const player = homePlayers.find((entry) => samePlayerId(entry.id, matchFactsTarget.playerId)) || players.find((entry) => samePlayerId(entry.id, matchFactsTarget.playerId));
          if (!player) return null;
          const stat = stats[matchFactsTarget.playerId] || blank(player);
          const slot = lineupSlotLookup[matchFactsTarget.slotId] || null;
          const teamLabel = stat.team === 'red' ? redMeta.name : stat.team === 'blue' ? blueMeta.name : 'Unassigned';
          const teamMeta = stat.team === 'red' ? redMeta : stat.team === 'blue' ? blueMeta : null;
          const { teamGoals, conceded, teamResult } = getTeamData(stat.team);
          const rating = calcRating({ ...stat, teamGoals, teamResult, matchDesc, commentaryText: getPlayerCommentaryText(commentary, { id: matchFactsTarget.playerId, name: player.name }) }, conceded);
          const contribution = getContrib(stat.goals, stat.assists, teamGoals);
          const defensive = defBoost(conceded);
          const teamGoalMax = stat.team === 'red' ? parseInt(redScore) || 0 : stat.team === 'blue' ? parseInt(blueScore) || 0 : 0;
          const assessmentChoices = ASSESSMENTS.map((opt) => {
            const isPOTM = opt === 'Player of game';
            const isBOT = opt === 'Best on team';
            const locked = isPOTM ? isPOTMLocked(matchFactsTarget.playerId) : isBOT ? isBOTLocked(matchFactsTarget.playerId) : false;
            const color = isPOTM ? '#ffd700' : isBOT ? '#ff9800' : opt === 'Top Performance' ? '#ff9800' : opt === 'Good' ? '#81c784' : opt === 'Below Average' ? '#f44336' : '#888';
            return { value: opt, label: opt, selected: stat.assessment === opt, locked, color };
          });
          return (
            <MatchFactsPopup
              player={player}
              stat={stat}
              slot={slot}
              teamLabel={teamLabel}
              teamMeta={teamMeta}
              rating={rating}
              teamGoals={teamGoals}
              conceded={conceded}
              contribution={contribution}
              defensive={defensive}
              teamGoalsUsed={stat.team ? teamGoalUsed(stat.team) : 0}
              teamAssistsUsed={stat.team ? teamAssistUsed(stat.team) : 0}
              teamGoalMax={teamGoalMax}
              assessmentChoices={assessmentChoices}
              allPlayers={players}
              onClose={() => setMatchFactsTarget(null)}
              onUpdateField={(field, value) => updatePlayerFact(matchFactsTarget.playerId, field, value)}
              onUpdateGoalField={(field, value) => {
                updatePlayerFact(matchFactsTarget.playerId, 'appearanceOnly', false);
                updGoalStat(matchFactsTarget.playerId, field, value);
              }}
              onSetAssessment={(value) => setAssessment(matchFactsTarget.playerId, value)}
              substitutionMode={activeSubstitutionMode}
              substitutionOptions={matchFactsOptions}
              onApplySubstitution={(swapPlayerId) => applyMatchFactsSubstitution(swapPlayerId)}
            />
          );
        })()}
      </div>
    </div>
  );
}

export { ImportWeeksModal, EditWeekModal, AddWeekModal };

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// MAIN APP
// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// GAME DAY TRACKING SYSTEM
// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬






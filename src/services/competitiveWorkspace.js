import { normalisePlayerRecord, normalisePlayers } from '../utils/playerAttributes.js';
import { POSITIONS } from '../constants.js';
import { normaliseCommentary } from '../utils/commentary.js';

const COMPETITIVE_SCHEMA_VERSION = 4;

const COMPETITIVE_FORMATS = ['5v5', '6v6', '7v7', '8v8', '9v9', '10v10', '11v11'];
const COMPETITIVE_SUBSTITUTION_MODES = ['rolling', 'hard-limit'];
const COMPETITION_ACCENTS = ['#69d77d', '#4fd1b9', '#7ad7f0', '#9be564', '#63e6be', '#8bd3ff', '#8fe388', '#5bd1a8'];
const OPPONENT_EMOJIS = ['🛡️', '⚽', '🔥', '⭐', '🐺', '🦁', '🦅', '🐉', '💎', '🌊', '🌙', '☄️', '🎯', '🚀', '🌪️', '🏹'];
const OPPONENT_COLORS = ['#69d77d', '#4fd1b9', '#7ad7f0', '#9be564', '#63e6be', '#8bd3ff', '#8fe388', '#5bd1a8', '#ff8a80', '#ffb74d'];

function getFormatSideCount(format = '5v5') {
  const match = String(format).match(/^(\d+)/);
  const numeric = match ? Number(match[1]) : 5;
  return Number.isFinite(numeric) ? Math.max(4, Math.min(11, numeric)) : 5;
}

function pickCompetitionAccent(seed = '') {
  const source = String(seed || 'competition');
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(index);
    hash |= 0;
  }
  return COMPETITION_ACCENTS[Math.abs(hash) % COMPETITION_ACCENTS.length];
}

function pickOpponentAccent(seed = '') {
  const source = String(seed || 'opponent');
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(index);
    hash |= 0;
  }
  return OPPONENT_COLORS[Math.abs(hash) % OPPONENT_COLORS.length];
}

function pickOpponentEmoji(seed = '') {
  const source = String(seed || 'opponent');
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) - hash) + source.charCodeAt(index);
    hash |= 0;
  }
  return OPPONENT_EMOJIS[Math.abs(hash) % OPPONENT_EMOJIS.length];
}

function normaliseCompetitiveOpponentPlayer(player, index) {
  return {
    id: player?.id || `opp-player-${index}-${Math.random().toString(36).slice(2, 6)}`,
    name: typeof player?.name === 'string' && player.name.trim() ? player.name.trim() : `Player ${index + 1}`,
  };
}

function ensureOpponentPlayers(players, minCount) {
  const list = Array.isArray(players) ? players.map(normaliseCompetitiveOpponentPlayer).filter(Boolean) : [];
  while (list.length < minCount) {
    list.push(normaliseCompetitiveOpponentPlayer({}, list.length));
  }
  return list;
}

function normaliseCompetitiveOtherFixture(fixture) {
  if (!fixture || typeof fixture !== 'object') return null;
  const homeOpponentId = fixture.homeOpponentId === null || fixture.homeOpponentId === undefined || fixture.homeOpponentId === ''
    ? null
    : String(fixture.homeOpponentId);
  const awayOpponentId = fixture.awayOpponentId === null || fixture.awayOpponentId === undefined || fixture.awayOpponentId === ''
    ? null
    : String(fixture.awayOpponentId);
  if (homeOpponentId && awayOpponentId && homeOpponentId === awayOpponentId) {
    return null;
  }
  const homeScore = fixture.homeScore === null || fixture.homeScore === undefined || fixture.homeScore === ''
    ? null
    : Math.max(0, Number(fixture.homeScore) || 0);
  const awayScore = fixture.awayScore === null || fixture.awayScore === undefined || fixture.awayScore === ''
    ? null
    : Math.max(0, Number(fixture.awayScore) || 0);
  return {
    id: fixture.id || `other-fixture-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    homeOpponentId,
    awayOpponentId,
    homeScore,
    awayScore,
  };
}

function normaliseCompetitiveWeekPlayer(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.playerId === null || entry.playerId === undefined || entry.playerId === '') return null;
  return {
    goals: 0,
    assists: 0,
    errLeadToGoal: 0,
    defBlock: 0,
    matchWinGoal: 0,
    flairMoment: 0,
    ownGoals: 0,
    penaltiesGiven: 0,
    errorDetails: [],
    badFouls: [],
    assessment: 'Average',
    notes: '',
    team: null,
    teamResult: null,
    appearanceOnly: true,
    goalDetails: [],
    assistDetails: [],
    flairDetails: [],
    notableMistakes: 0,
    notableMistakeDetails: [],
    goldenGoal: false,
    ...entry,
    playerId: entry.playerId,
    position: POSITIONS.includes(entry.position) ? entry.position : 'attacker',
    commentaryTags: Array.isArray(entry.commentaryTags) ? entry.commentaryTags : [],
  };
}

function normaliseCompetitiveSubstitution(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const offPlayerId = entry.offPlayerId ?? null;
  const onPlayerId = entry.onPlayerId ?? null;
  if ((offPlayerId === null || offPlayerId === undefined || offPlayerId === '')
    && (onPlayerId === null || onPlayerId === undefined || onPlayerId === '')) {
    return null;
  }
  return {
    id: entry.id || `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    team: entry.team === 'blue' ? 'blue' : 'red',
    offPlayerId,
    onPlayerId,
    minute: Number.isFinite(Number(entry.minute)) ? Math.max(1, Number(entry.minute)) : null,
  };
}

function deriveCompetitivePlayerEntriesFromWeek(week) {
  const players = Array.isArray(week?.players) ? week.players : [];
  return players
    .map((entry) => normaliseCompetitivePlayerEntry({
      playerId: entry?.playerId,
      playerName: entry?.playerName,
      playerDefaultPosition: entry?.playerDefaultPosition,
      playerColor: entry?.playerColor,
      playerPhoto: entry?.playerPhoto,
      role: entry?.competitiveRole || entry?.role || 'starter',
      position: entry?.position,
      goals: entry?.goals,
      assists: entry?.assists,
      rating: entry?.rating,
      note: entry?.note ?? entry?.notes ?? '',
    }))
    .filter(Boolean);
}

function convertLegacyCompetitiveMatchToWeek(match) {
  const teamScore = Number(match?.teamScore);
  const opponentScore = Number(match?.opponentScore);
  const safeTeamScore = Number.isFinite(teamScore) ? Math.max(0, teamScore) : null;
  const safeOpponentScore = Number.isFinite(opponentScore) ? Math.max(0, opponentScore) : null;
  const teamResult = safeTeamScore === null || safeOpponentScore === null
    ? null
    : safeTeamScore > safeOpponentScore
      ? 'Win'
      : safeTeamScore < safeOpponentScore
        ? 'Loss'
        : 'Draw';

  return {
    id: match?.id || `w${Date.now()}`,
    date: typeof match?.date === 'string' && match.date ? match.date : new Date().toISOString().slice(0, 10),
    matchDesc: typeof match?.notes === 'string' ? match.notes : '',
    notes: typeof match?.notes === 'string' ? match.notes : '',
    opponent: typeof match?.opponent === 'string' ? match.opponent : '',
    competition: typeof match?.competition === 'string' ? match.competition : '',
    venue: match?.venue === 'away' || match?.venue === 'neutral' ? match.venue : 'home',
    teamScore: safeTeamScore,
    opponentScore: safeOpponentScore,
    commentaryMode: 'description',
    commentary: [],
    redScore: safeTeamScore,
    blueScore: safeOpponentScore,
    redCount: null,
    blueCount: null,
    redFormation: '',
    blueFormation: '',
    pitchAssignments: {},
    freePitchMode: false,
    freePitchPlayers: [],
    substitutionMode: 'rolling',
    substitutions: [],
    teamSide: 'equal',
    teamQuality: 'fair',
    players: Array.isArray(match?.playerEntries)
      ? match.playerEntries.map((entry) => normaliseCompetitiveWeekPlayer({
          playerId: entry.playerId,
          playerName: typeof entry.playerName === 'string' ? entry.playerName : '',
          playerDefaultPosition: POSITIONS.includes(entry.playerDefaultPosition) ? entry.playerDefaultPosition : 'attacker',
          playerColor: typeof entry.playerColor === 'string' ? entry.playerColor : '#90a4ae',
          playerPhoto: typeof entry.playerPhoto === 'string' ? entry.playerPhoto : '',
          goals: Number.isFinite(Number(entry.goals)) ? Math.max(0, Number(entry.goals)) : 0,
          assists: Number.isFinite(Number(entry.assists)) ? Math.max(0, Number(entry.assists)) : 0,
          notes: typeof entry.note === 'string' ? entry.note : '',
          team: 'red',
          teamGoals: safeTeamScore || 0,
          teamResult,
          teamSide: 'Equal',
          position: POSITIONS.includes(entry.position) ? entry.position : (POSITIONS.includes(entry.playerDefaultPosition) ? entry.playerDefaultPosition : 'attacker'),
          appearanceOnly: !((Number(entry.goals) || 0) > 0 || (Number(entry.assists) || 0) > 0 || (typeof entry.note === 'string' && entry.note.trim())),
          competitiveRole: entry.role === 'bench' ? 'bench' : 'starter',
        })).filter(Boolean)
      : [],
    playerEntries: Array.isArray(match?.playerEntries)
      ? match.playerEntries.map(normaliseCompetitivePlayerEntry).filter(Boolean)
      : [],
  };
}

function normaliseCompetitiveWeek(week) {
  if (!week || typeof week !== 'object') return null;
  const source = Array.isArray(week.players) ? week : convertLegacyCompetitiveMatchToWeek(week);
  const redScore = source.redScore === null || source.redScore === undefined ? null : Math.max(0, Number(source.redScore) || 0);
  const blueScore = source.blueScore === null || source.blueScore === undefined ? null : Math.max(0, Number(source.blueScore) || 0);
  const playerEntries = Array.isArray(source.playerEntries) && source.playerEntries.length > 0
    ? source.playerEntries.map(normaliseCompetitivePlayerEntry).filter(Boolean)
    : deriveCompetitivePlayerEntriesFromWeek(source);
  return {
    ...source,
    id: source.id || `w${Date.now()}`,
    date: typeof source.date === 'string' && source.date ? source.date : new Date().toISOString().slice(0, 10),
    matchDesc: typeof source.matchDesc === 'string' ? source.matchDesc : '',
    notes: typeof source.notes === 'string' ? source.notes : (typeof source.matchDesc === 'string' ? source.matchDesc : ''),
    opponent: typeof source.opponent === 'string' ? source.opponent : '',
    competition: typeof source.competition === 'string' ? source.competition : '',
    venue: source.venue === 'away' || source.venue === 'neutral' ? source.venue : 'home',
    commentaryMode: source.commentaryMode || (Array.isArray(source.commentary) && source.commentary.length > 0 ? 'commentary' : 'description'),
    commentary: normaliseCommentary(source.commentary),
    redScore,
    blueScore,
    teamScore: redScore,
    opponentScore: blueScore,
    redCount: source.redCount ?? null,
    blueCount: source.blueCount ?? null,
    redFormation: typeof source.redFormation === 'string' ? source.redFormation : '',
    blueFormation: typeof source.blueFormation === 'string' ? source.blueFormation : '',
    pitchAssignments: source.pitchAssignments && typeof source.pitchAssignments === 'object' ? source.pitchAssignments : {},
    freePitchMode: Boolean(source.freePitchMode),
    freePitchPlayers: Array.isArray(source.freePitchPlayers) ? source.freePitchPlayers : [],
    otherFixtures: Array.isArray(source.otherFixtures) ? source.otherFixtures.map(normaliseCompetitiveOtherFixture).filter(Boolean) : [],
    substitutionMode: source.substitutionMode === 'hard-limit' ? 'hard-limit' : 'rolling',
    substitutions: Array.isArray(source.substitutions) ? source.substitutions.map(normaliseCompetitiveSubstitution).filter(Boolean) : [],
    teamSide: typeof source.teamSide === 'string' ? source.teamSide : 'equal',
    teamQuality: typeof source.teamQuality === 'string' ? source.teamQuality : 'fair',
    players: Array.isArray(source.players) ? source.players.map(normaliseCompetitiveWeekPlayer).filter(Boolean) : [],
    playerEntries,
  };
}

function normaliseCompetitivePlayerEntry(entry) {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const playerId = entry.playerId;
  if (playerId === null || playerId === undefined || playerId === '') {
    return null;
  }

  const goals = Number(entry.goals);
  const assists = Number(entry.assists);
  const rating = Number(entry.rating);

  return {
    playerId,
    playerName: typeof entry.playerName === 'string' ? entry.playerName : '',
    playerDefaultPosition: POSITIONS.includes(entry.playerDefaultPosition) ? entry.playerDefaultPosition : 'attacker',
    playerColor: typeof entry.playerColor === 'string' ? entry.playerColor : '#90a4ae',
    playerPhoto: typeof entry.playerPhoto === 'string' ? entry.playerPhoto : '',
    role: entry.role === 'bench' ? 'bench' : 'starter',
    position: POSITIONS.includes(entry.position) ? entry.position : 'attacker',
    goals: Number.isFinite(goals) ? Math.max(0, goals) : 0,
    assists: Number.isFinite(assists) ? Math.max(0, assists) : 0,
    rating: Number.isFinite(rating) ? Math.max(0, Math.min(10, rating)) : null,
    note: typeof entry.note === 'string' ? entry.note : '',
  };
}

function normaliseCompetitiveOpponent(opponent, format = '5v5') {
  if (!opponent || typeof opponent !== 'object') {
    return null;
  }
  const minPlayers = getFormatSideCount(format);
  const seed = `${opponent.id || opponent.name || 'opponent'}|${format}`;
  const players = ensureOpponentPlayers(opponent.players, minPlayers);

  return {
    id: opponent.id || `opp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: typeof opponent.name === 'string' && opponent.name.trim() ? opponent.name.trim() : 'Opponent',
    badge: typeof opponent.badge === 'string' && opponent.badge ? opponent.badge : pickOpponentEmoji(seed),
    color: typeof opponent.color === 'string' && opponent.color ? opponent.color : pickOpponentAccent(seed),
    players,
  };
}

function normaliseCompetitiveSeason(season, format = '5v5') {
  if (!season || typeof season !== 'object') {
    return null;
  }

  return {
    id: season.id || `season-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: typeof season.name === 'string' && season.name.trim() ? season.name.trim() : 'Season 1',
    opponents: Array.isArray(season.opponents)
      ? season.opponents.map((opponent) => normaliseCompetitiveOpponent(opponent, format)).filter(Boolean)
      : [],
    matchdays: Array.isArray(season.matchdays)
      ? season.matchdays.map(normaliseCompetitiveWeek).filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date)))
      : [],
    notes: typeof season.notes === 'string' ? season.notes : '',
    format,
  };
}

function createCompetitiveSeason(partial = {}, format = '5v5') {
  return normaliseCompetitiveSeason(partial, format);
}

function normaliseCompetitiveCompetition(competition) {
  if (!competition || typeof competition !== 'object') {
    return null;
  }

  const format = COMPETITIVE_FORMATS.includes(competition.format) ? competition.format : '5v5';
  const seasons = Array.isArray(competition.seasons)
    ? competition.seasons.map((season) => normaliseCompetitiveSeason(season, format)).filter(Boolean)
    : [];

  return {
    id: competition.id || `comp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: typeof competition.name === 'string' && competition.name.trim()
      ? competition.name.trim()
      : `${format} League`,
    format,
    substitutionMode: competition.substitutionMode === 'hard-limit' ? 'hard-limit' : 'rolling',
    accentColor: typeof competition.accentColor === 'string' && competition.accentColor
      ? competition.accentColor
      : pickCompetitionAccent(`${competition.id || competition.name || format}|${format}`),
    seasons: seasons.length > 0 ? seasons : [createCompetitiveSeason({ name: 'Season 1' }, format)],
  };
}

function createCompetitiveCompetition(partial = {}) {
  return normaliseCompetitiveCompetition(partial);
}

function buildCompetitivePlayerSummary(matches = []) {
  const summary = {};

  (Array.isArray(matches) ? matches : []).forEach((match) => {
    const playerEntries = Array.isArray(match?.playerEntries) && match.playerEntries.length > 0
      ? match.playerEntries
      : deriveCompetitivePlayerEntriesFromWeek(match);

    playerEntries.forEach((entry) => {
      const key = String(entry.playerId);
      if (!summary[key]) {
        summary[key] = {
          appearances: 0,
          goals: 0,
          assists: 0,
          ratings: [],
        };
      }
      summary[key].appearances += 1;
      summary[key].goals += entry.goals || 0;
      summary[key].assists += entry.assists || 0;
      if (typeof entry.rating === 'number') {
        summary[key].ratings.push(entry.rating);
      }
    });
  });

  Object.values(summary).forEach((entry) => {
    entry.avgRating = entry.ratings.length
      ? entry.ratings.reduce((total, value) => total + value, 0) / entry.ratings.length
      : null;
  });

  return summary;
}

function buildCompetitivePlayerSnapshot(player, fallback = {}) {
  return {
    playerName: typeof player?.name === 'string' ? player.name : (fallback.playerName || ''),
    playerDefaultPosition: POSITIONS.includes(player?.defaultPosition)
      ? player.defaultPosition
      : (POSITIONS.includes(fallback.playerDefaultPosition) ? fallback.playerDefaultPosition : 'attacker'),
    playerColor: typeof player?.color === 'string' && player.color
      ? player.color
      : (typeof fallback.playerColor === 'string' && fallback.playerColor ? fallback.playerColor : '#90a4ae'),
    playerPhoto: typeof player?.photo === 'string'
      ? player.photo
      : (typeof fallback.playerPhoto === 'string' ? fallback.playerPhoto : ''),
  };
}

function buildCompetitiveSquadLookup(squad = []) {
  return new Map(
    (Array.isArray(squad) ? squad : [])
      .filter((player) => player?.id !== null && player?.id !== undefined && player?.id !== '')
      .map((player) => [String(player.id), player])
  );
}

function buildSeasonOpponentLookup(opponents = []) {
  const opponentsById = new Map();
  const opponentPlayersById = new Map();

  (Array.isArray(opponents) ? opponents : []).forEach((opponent) => {
    if (opponent?.id !== null && opponent?.id !== undefined && opponent?.id !== '') {
      opponentsById.set(String(opponent.id), opponent);
    }
    (Array.isArray(opponent?.players) ? opponent.players : []).forEach((player) => {
      if (player?.id === null || player?.id === undefined || player?.id === '') return;
      opponentPlayersById.set(String(player.id), {
        player,
        opponent,
      });
    });
  });

  return { opponentsById, opponentPlayersById };
}

function reconcileCompetitiveWeekPlayers(players = [], squadLookup, opponentPlayerLookup) {
  return (Array.isArray(players) ? players : []).map((entry) => {
    const key = entry?.playerId === null || entry?.playerId === undefined || entry?.playerId === ''
      ? null
      : String(entry.playerId);
    if (!key) return entry;

    const squadPlayer = squadLookup.get(key);
    if (squadPlayer) {
      const snapshot = buildCompetitivePlayerSnapshot(squadPlayer, entry);
      return {
        ...entry,
        ...snapshot,
        position: POSITIONS.includes(entry?.position) ? entry.position : snapshot.playerDefaultPosition,
      };
    }

    const opponentPlayer = opponentPlayerLookup.get(key);
    if (opponentPlayer) {
      return {
        ...entry,
        playerName: typeof opponentPlayer.player?.name === 'string'
          ? opponentPlayer.player.name
          : (entry.playerName || ''),
        playerColor: typeof opponentPlayer.opponent?.color === 'string' && opponentPlayer.opponent.color
          ? opponentPlayer.opponent.color
          : (entry.playerColor || '#90a4ae'),
      };
    }

    return entry;
  });
}

function reconcileCompetitivePlayerEntries(playerEntries = [], squadLookup, opponentPlayerLookup) {
  return (Array.isArray(playerEntries) ? playerEntries : []).map((entry) => {
    const key = entry?.playerId === null || entry?.playerId === undefined || entry?.playerId === ''
      ? null
      : String(entry.playerId);
    if (!key) return entry;

    const squadPlayer = squadLookup.get(key);
    if (squadPlayer) {
      const snapshot = buildCompetitivePlayerSnapshot(squadPlayer, entry);
      return {
        ...entry,
        ...snapshot,
        position: POSITIONS.includes(entry?.position) ? entry.position : snapshot.playerDefaultPosition,
      };
    }

    const opponentPlayer = opponentPlayerLookup.get(key);
    if (opponentPlayer) {
      return {
        ...entry,
        playerName: typeof opponentPlayer.player?.name === 'string'
          ? opponentPlayer.player.name
          : (entry.playerName || ''),
        playerColor: typeof opponentPlayer.opponent?.color === 'string' && opponentPlayer.opponent.color
          ? opponentPlayer.opponent.color
          : (entry.playerColor || '#90a4ae'),
      };
    }

    return entry;
  });
}

function reconcileCompetitiveSeason(season, squadLookup) {
  const { opponentsById, opponentPlayersById } = buildSeasonOpponentLookup(season?.opponents);

  return {
    ...season,
    matchdays: (Array.isArray(season?.matchdays) ? season.matchdays : []).map((matchday) => {
      const opponentKey = matchday?.opponentId === null || matchday?.opponentId === undefined || matchday?.opponentId === ''
        ? null
        : String(matchday.opponentId);
      const linkedOpponent = opponentKey ? opponentsById.get(opponentKey) : null;

      return {
        ...matchday,
        opponent: linkedOpponent?.name || matchday.opponent || '',
        opponentId: linkedOpponent?.id || matchday.opponentId || null,
        players: reconcileCompetitiveWeekPlayers(matchday.players, squadLookup, opponentPlayersById),
        playerEntries: reconcileCompetitivePlayerEntries(matchday.playerEntries, squadLookup, opponentPlayersById),
      };
    }),
  };
}

function reconcileCompetitiveDataShape(data) {
  const squadLookup = buildCompetitiveSquadLookup(data?.squad);
  return {
    ...data,
    competitions: (Array.isArray(data?.competitions) ? data.competitions : []).map((competition) => ({
      ...competition,
      seasons: (Array.isArray(competition?.seasons) ? competition.seasons : []).map((season) => (
        reconcileCompetitiveSeason(season, squadLookup)
      )),
    })),
  };
}

function normaliseCompetitiveMatch(match) {
  if (!match || typeof match !== 'object') {
    return null;
  }

  const teamScore = Number(match.teamScore);
  const opponentScore = Number(match.opponentScore);

  return {
    id: match.id || `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: typeof match.date === 'string' && match.date ? match.date : new Date().toISOString().slice(0, 10),
    opponent: typeof match.opponent === 'string' && match.opponent.trim() ? match.opponent.trim() : 'Unknown Opponent',
    competition: typeof match.competition === 'string' ? match.competition : '',
    venue: match.venue === 'away' || match.venue === 'neutral' ? match.venue : 'home',
    teamScore: Number.isFinite(teamScore) ? Math.max(0, teamScore) : 0,
    opponentScore: Number.isFinite(opponentScore) ? Math.max(0, opponentScore) : 0,
    playerEntries: Array.isArray(match.playerEntries)
      ? match.playerEntries.map(normaliseCompetitivePlayerEntry).filter(Boolean)
      : [],
    notes: typeof match.notes === 'string' ? match.notes : '',
  };
}

function createCompetitiveMatch(partial = {}) {
  return normaliseCompetitiveMatch(partial);
}

function createCompetitiveWeekFromMatch(partial = {}) {
  const match = normaliseCompetitiveMatch(partial);
  if (!match) return null;

  const teamResult = match.teamScore > match.opponentScore
    ? 'Win'
    : match.teamScore < match.opponentScore
      ? 'Loss'
      : 'Draw';

  return normaliseCompetitiveWeek({
    id: match.id,
    date: match.date,
    notes: match.notes,
    matchDesc: match.notes,
    opponent: match.opponent,
    competition: match.competition,
    venue: match.venue,
    commentaryMode: 'description',
    commentary: [],
    redScore: match.teamScore,
    blueScore: match.opponentScore,
    redCount: null,
    blueCount: null,
    redFormation: '',
    blueFormation: '',
    pitchAssignments: {},
    freePitchMode: false,
    freePitchPlayers: [],
    substitutionMode: 'rolling',
    substitutions: [],
    teamSide: 'equal',
    teamQuality: 'fair',
    players: match.playerEntries.map((entry) => normaliseCompetitiveWeekPlayer({
      playerId: entry.playerId,
      playerName: entry.playerName,
      playerDefaultPosition: entry.playerDefaultPosition,
      playerColor: entry.playerColor,
      playerPhoto: entry.playerPhoto,
      goals: entry.goals,
      assists: entry.assists,
      rating: entry.rating,
      notes: entry.note || '',
      team: 'red',
      teamGoals: match.teamScore,
      teamResult,
      teamSide: 'Equal',
      position: entry.position,
      appearanceOnly: !((Number(entry.goals) || 0) > 0 || (Number(entry.assists) || 0) > 0 || (typeof entry.note === 'string' && entry.note.trim())),
      competitiveRole: entry.role === 'bench' ? 'bench' : 'starter',
    })).filter(Boolean),
    playerEntries: match.playerEntries,
  });
}

function createCompetitiveMatchFromWeek(week) {
  const normalisedWeek = normaliseCompetitiveWeek(week);
  if (!normalisedWeek) {
    return createCompetitiveMatch({});
  }

  const playerEntries = Array.isArray(normalisedWeek.playerEntries) && normalisedWeek.playerEntries.length > 0
    ? normalisedWeek.playerEntries.map(normaliseCompetitivePlayerEntry).filter(Boolean)
    : deriveCompetitivePlayerEntriesFromWeek(normalisedWeek);

  return createCompetitiveMatch({
    id: normalisedWeek.id,
    date: normalisedWeek.date,
    opponent: normalisedWeek.opponent || '',
    competition: normalisedWeek.competition || '',
    venue: normalisedWeek.venue || 'home',
    teamScore: normalisedWeek.redScore ?? normalisedWeek.teamScore ?? 0,
    opponentScore: normalisedWeek.blueScore ?? normalisedWeek.opponentScore ?? 0,
    playerEntries,
    notes: normalisedWeek.notes ?? normalisedWeek.matchDesc ?? '',
  });
}

function createDefaultCompetitiveData(overrides = {}) {
  return {
    schemaVersion: COMPETITIVE_SCHEMA_VERSION,
    teamName: 'New Team',
    teamBadge: '🛡️',
    teamColors: {
      primary: '#0f5bd8',
      secondary: '#f6c343',
    },
    squad: [],
    matches: [],
    competitions: [],
    notes: '',
    ...overrides,
  };
}

function migrateCompetitiveData(data) {
  if (!data || typeof data !== 'object') {
    return createDefaultCompetitiveData();
  }

  const version = Number.isFinite(Number(data.schemaVersion)) ? Number(data.schemaVersion) : 1;
  let migrated = { ...data };

  if (version < 2) {
    const legacyMatches = Array.isArray(migrated.matches)
      ? migrated.matches.map((match) => createCompetitiveWeekFromMatch(match)).filter(Boolean)
      : [];
    const hasCompetitions = Array.isArray(migrated.competitions) && migrated.competitions.length > 0;

    if (!hasCompetitions && legacyMatches.length > 0) {
      migrated = {
        ...migrated,
        competitions: [
          createCompetitiveCompetition({
            name: migrated.defaultCompetitionName || 'Competitive Matches',
            format: migrated.defaultFormat || '5v5',
            seasons: [
              {
                name: migrated.defaultSeasonName || 'Season 1',
                matchdays: legacyMatches,
              },
            ],
          }),
        ],
      };
    }

    migrated = {
      ...migrated,
      schemaVersion: COMPETITIVE_SCHEMA_VERSION,
    };
  }

  if (version < 3) {
    migrated = {
      ...migrated,
      competitions: Array.isArray(migrated.competitions)
        ? migrated.competitions.map((competition) => ({
            ...competition,
            substitutionMode: competition?.substitutionMode === 'hard-limit' ? 'hard-limit' : 'rolling',
            seasons: Array.isArray(competition?.seasons)
              ? competition.seasons.map((season) => ({
                  ...season,
                  matchdays: Array.isArray(season?.matchdays)
                    ? season.matchdays.map((matchday) => ({
                        ...matchday,
                        substitutionMode: matchday?.substitutionMode === 'hard-limit'
                          ? 'hard-limit'
                          : (competition?.substitutionMode === 'hard-limit' ? 'hard-limit' : 'rolling'),
                        substitutions: Array.isArray(matchday?.substitutions) ? matchday.substitutions : [],
                      }))
                    : [],
                }))
              : [],
          }))
        : migrated.competitions,
      schemaVersion: COMPETITIVE_SCHEMA_VERSION,
    };
  }

  if (version < 4) {
    migrated = {
      ...migrated,
      competitions: Array.isArray(migrated.competitions)
        ? migrated.competitions.map((competition) => ({
            ...competition,
            seasons: Array.isArray(competition?.seasons)
              ? competition.seasons.map((season) => ({
                  ...season,
                  matchdays: Array.isArray(season?.matchdays)
                    ? season.matchdays.map((matchday) => ({
                        ...matchday,
                        otherFixtures: Array.isArray(matchday?.otherFixtures)
                          ? matchday.otherFixtures.map(normaliseCompetitiveOtherFixture).filter(Boolean)
                          : [],
                      }))
                    : [],
                }))
              : [],
          }))
        : migrated.competitions,
      schemaVersion: COMPETITIVE_SCHEMA_VERSION,
    };
  }

  return migrated;
}

function normaliseCompetitiveData(data) {
  const defaults = createDefaultCompetitiveData();
  const migrated = migrateCompetitiveData(data);

  if (!migrated || typeof migrated !== 'object') {
    return defaults;
  }

  const colors = migrated.teamColors && typeof migrated.teamColors === 'object'
    ? migrated.teamColors
    : {};

  return reconcileCompetitiveDataShape({
    schemaVersion: COMPETITIVE_SCHEMA_VERSION,
    teamName: typeof migrated.teamName === 'string' && migrated.teamName.trim() ? migrated.teamName : defaults.teamName,
    teamBadge: typeof migrated.teamBadge === 'string' && migrated.teamBadge ? migrated.teamBadge : defaults.teamBadge,
    teamColors: {
      primary: typeof colors.primary === 'string' && colors.primary ? colors.primary : defaults.teamColors.primary,
      secondary: typeof colors.secondary === 'string' && colors.secondary ? colors.secondary : defaults.teamColors.secondary,
    },
    squad: Array.isArray(migrated.squad) ? normalisePlayers(migrated.squad) : defaults.squad,
    matches: Array.isArray(migrated.matches)
      ? migrated.matches.map(normaliseCompetitiveMatch).filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date)))
      : defaults.matches,
    competitions: Array.isArray(migrated.competitions)
      ? migrated.competitions.map(normaliseCompetitiveCompetition).filter(Boolean)
      : defaults.competitions,
    notes: typeof migrated.notes === 'string' ? migrated.notes : defaults.notes,
  });
}

function createCompetitiveTeam(partial = {}) {
  const now = new Date().toISOString();
  const data = normaliseCompetitiveData({
    teamName: partial.name,
    teamBadge: partial.badge,
    ...partial.data,
  });

  return {
    id: partial.id || `team-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: 'competitive',
    name: partial.name || data.teamName || 'New Team',
    badge: partial.badge || data.teamBadge || '🛡️',
    createdAt: partial.createdAt || now,
    updatedAt: partial.updatedAt || now,
    data,
  };
}

function normaliseCompetitivePlayer(player) {
  return normalisePlayerRecord(player);
}

export {
  COMPETITIVE_SCHEMA_VERSION,
  COMPETITIVE_FORMATS,
  COMPETITIVE_SUBSTITUTION_MODES,
  OPPONENT_EMOJIS,
  buildCompetitivePlayerSummary,
  createCompetitiveCompetition,
  createCompetitiveMatch,
  createCompetitiveMatchFromWeek,
  createCompetitiveSeason,
  createCompetitiveTeam,
  createCompetitiveWeekFromMatch,
  createDefaultCompetitiveData,
  deriveCompetitivePlayerEntriesFromWeek,
  getFormatSideCount,
  migrateCompetitiveData,
  normaliseCompetitiveSubstitution,
  normaliseCompetitiveCompetition,
  normaliseCompetitiveMatch,
  normaliseCompetitiveData,
  normaliseCompetitiveOpponent,
  normaliseCompetitiveWeek,
  normaliseCompetitivePlayerEntry,
  normaliseCompetitivePlayer,
  normaliseCompetitiveSeason,
};

function rankTableRows(rows) {
  return [...rows].sort((a, b) => (
    b.points - a.points
    || b.goalDifference - a.goalDifference
    || b.goalsFor - a.goalsFor
    || a.name.localeCompare(b.name)
  ));
}

function formatGoalDiff(value) {
  return value > 0 ? `+${value}` : String(value);
}

function getOrdinal(value) {
  const numeric = Number(value) || 0;
  const remainder = numeric % 100;
  if (remainder >= 11 && remainder <= 13) return `${numeric}th`;
  const last = numeric % 10;
  if (last === 1) return `${numeric}st`;
  if (last === 2) return `${numeric}nd`;
  if (last === 3) return `${numeric}rd`;
  return `${numeric}th`;
}

function normaliseFixtureScore(value) {
  return value === null || value === undefined || value === '' ? null : Math.max(0, Number(value) || 0);
}

function buildFixtureSummary(fixture) {
  if (!fixture) return '';
  if (fixture.homeScore === null || fixture.awayScore === null) {
    return `${fixture.homeTeamName} vs ${fixture.awayTeamName}`;
  }
  return `${fixture.homeTeamName} ${fixture.homeScore}-${fixture.awayScore} ${fixture.awayTeamName}`;
}

export function buildCompetitiveSeasonInsights(season, teamMeta) {
  const ourTeamId = String(teamMeta?.id || '__our-team__');
  const teamLookup = new Map();

  teamLookup.set(ourTeamId, {
    id: ourTeamId,
    name: teamMeta?.name || 'Our Team',
    badge: teamMeta?.badge || '🛡️',
    color: teamMeta?.color || '#69d77d',
    isOurs: true,
  });

  (season?.opponents || []).forEach((opponent) => {
    if (!opponent?.id) return;
    teamLookup.set(String(opponent.id), {
      id: String(opponent.id),
      name: opponent.name || 'Opponent',
      badge: opponent.badge || '🛡️',
      color: opponent.color || '#8bd3ff',
      isOurs: false,
    });
  });

  const initialRows = [...teamLookup.values()].map((team) => ({
    ...team,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0,
  }));

  const matchdays = [...(season?.matchdays || [])]
    .sort((a, b) => String(a?.date || '').localeCompare(String(b?.date || '')) || String(a?.id || '').localeCompare(String(b?.id || '')));

  const standings = new Map(initialRows.map((row) => [row.id, { ...row }]));
  const timeline = [];

  matchdays.forEach((matchday, index) => {
    const opponentId = matchday?.opponentId ? String(matchday.opponentId) : null;
    const primaryOpponent = opponentId && teamLookup.has(opponentId)
      ? teamLookup.get(opponentId)
      : [...teamLookup.values()].find((team) => !team.isOurs && team.name === matchday?.opponent);

    const roundFixtures = [];
    if (primaryOpponent) {
      roundFixtures.push({
        id: `primary-${matchday.id}`,
        homeTeamId: ourTeamId,
        awayTeamId: primaryOpponent.id,
        homeTeamName: teamLookup.get(ourTeamId).name,
        awayTeamName: primaryOpponent.name,
        homeScore: normaliseFixtureScore(matchday?.redScore ?? matchday?.teamScore),
        awayScore: normaliseFixtureScore(matchday?.blueScore ?? matchday?.opponentScore),
        isPrimary: true,
      });
    }

    (matchday?.otherFixtures || []).forEach((fixture, fixtureIndex) => {
      const homeTeam = fixture?.homeOpponentId ? teamLookup.get(String(fixture.homeOpponentId)) : null;
      const awayTeam = fixture?.awayOpponentId ? teamLookup.get(String(fixture.awayOpponentId)) : null;
      if (!homeTeam || !awayTeam || homeTeam.id === awayTeam.id) return;
      roundFixtures.push({
        id: fixture?.id || `other-${matchday.id}-${fixtureIndex}`,
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        homeTeamName: homeTeam.name,
        awayTeamName: awayTeam.name,
        homeScore: normaliseFixtureScore(fixture?.homeScore),
        awayScore: normaliseFixtureScore(fixture?.awayScore),
        isPrimary: false,
      });
    });

    roundFixtures.forEach((fixture) => {
      if (!standings.has(fixture.homeTeamId) || !standings.has(fixture.awayTeamId)) return;
      if (fixture.homeScore === null || fixture.awayScore === null) return;
      const homeRow = standings.get(fixture.homeTeamId);
      const awayRow = standings.get(fixture.awayTeamId);
      homeRow.played += 1;
      awayRow.played += 1;
      homeRow.goalsFor += fixture.homeScore;
      homeRow.goalsAgainst += fixture.awayScore;
      awayRow.goalsFor += fixture.awayScore;
      awayRow.goalsAgainst += fixture.homeScore;

      if (fixture.homeScore > fixture.awayScore) {
        homeRow.wins += 1;
        awayRow.losses += 1;
        homeRow.points += 3;
      } else if (fixture.homeScore < fixture.awayScore) {
        awayRow.wins += 1;
        homeRow.losses += 1;
        awayRow.points += 3;
      } else {
        homeRow.draws += 1;
        awayRow.draws += 1;
        homeRow.points += 1;
        awayRow.points += 1;
      }
    });

    standings.forEach((row) => {
      row.goalDifference = row.goalsFor - row.goalsAgainst;
    });

    const table = rankTableRows([...standings.values()]).map((row, rowIndex) => ({
      ...row,
      position: rowIndex + 1,
    }));

    timeline.push({
      matchdayId: matchday?.id || `matchday-${index + 1}`,
      round: index + 1,
      date: matchday?.date || '',
      headline: primaryOpponent
        ? buildFixtureSummary(roundFixtures.find((fixture) => fixture.isPrimary))
        : `Match day ${index + 1}`,
      fixtures: roundFixtures,
      table,
    });
  });

  const finalTable = timeline.length > 0
    ? timeline[timeline.length - 1].table
    : rankTableRows(initialRows).map((row, rowIndex) => ({ ...row, position: rowIndex + 1 }));

  const ourRow = finalTable.find((row) => row.id === ourTeamId) || null;
  const leader = finalTable[0] || null;
  const bestAttack = [...finalTable].sort((a, b) => b.goalsFor - a.goalsFor || a.name.localeCompare(b.name))[0] || null;
  const bestDefence = [...finalTable].sort((a, b) => a.goalsAgainst - b.goalsAgainst || a.name.localeCompare(b.name))[0] || null;

  const positionHistory = [...teamLookup.values()].map((team) => ({
    teamId: team.id,
    teamName: team.name,
    color: team.color,
    isOurs: team.isOurs,
    positions: timeline.map((round) => {
      const row = round.table.find((entry) => entry.id === team.id);
      return {
        round: round.round,
        position: row?.position || finalTable.length,
        points: row?.points || 0,
      };
    }),
  }));

  const matchdayReviews = timeline.map((round) => {
    const primaryFixture = round.fixtures.find((fixture) => fixture.isPrimary) || null;
    const otherFixtures = round.fixtures.filter((fixture) => !fixture.isPrimary);
    const leaderAfterRound = round.table[0] || null;
    return {
      round: round.round,
      date: round.date,
      title: `Match day ${round.round}${round.date ? ` • ${round.date}` : ''}`,
      summary: primaryFixture ? buildFixtureSummary(primaryFixture) : `No recorded match for ${teamLookup.get(ourTeamId).name}`,
      otherResults: otherFixtures.map(buildFixtureSummary),
      leaderText: leaderAfterRound ? `${leaderAfterRound.name} led the table after this round on ${leaderAfterRound.points} pts.` : '',
    };
  });

  const summaryLines = [];
  if (leader) {
    summaryLines.push(`${leader.name} lead the table with ${leader.points} points and a ${formatGoalDiff(leader.goalDifference)} goal difference.`);
  }
  if (ourRow) {
    summaryLines.push(`${teamLookup.get(ourTeamId).name} sit ${getOrdinal(ourRow.position)} with ${ourRow.points} points from ${ourRow.played} match days.`);
  }
  if (bestAttack) {
    summaryLines.push(`${bestAttack.name} have the best attack so far with ${bestAttack.goalsFor} goals scored.`);
  }
  if (bestDefence) {
    summaryLines.push(`${bestDefence.name} have the tightest defence so far with only ${bestDefence.goalsAgainst} goals conceded.`);
  }

  return {
    table: finalTable,
    timeline,
    positionHistory,
    review: {
      headline: leader ? `${leader.name} set the pace in ${season?.name || 'this season'}` : `No standings yet in ${season?.name || 'this season'}`,
      summaryLines,
      matchdayReviews,
    },
  };
}

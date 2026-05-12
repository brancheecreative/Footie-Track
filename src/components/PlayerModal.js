// ─────────────────────────────────────────────────────────────────────
// components/PlayerModal.js  —  Full player profile modal
//   Includes: SessionDetailModal, HistoryTab, YearsTab,
//             generateUntrackedDesc, PlayerModal
// ─────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { POS_META, GOAL_TYPES, PURE_FLAIR_TYPES, ASSESSMENTS, TIER_COLORS } from '../constants';
import { POSITIONS, RARITY, ACCOLADES, getPhysiqueDesc, getLongestWinStreakFromHistory } from '../utils/helpers';
import { pickStable } from '../utils/stableText';
import { getAttributeSummary, getPlayerAttributeMode } from '../utils/playerAttributes';
import { matchReport } from '../services/playerStats';
import { ContribBar, PosBadge, PlaystyleBadge, AccoladesPanel, HighlightedNotes, HighlightedDesc, PlayerAvatar, FifaAttributeCard, KnownForChips, BasicAttributePanel, getExpectedImpactValue, getFormStatus, getRatingHeatColor } from './SharedUI';
import { YearsTab } from './PlayerCard';

function getAvgRatingLabel(stats) {
  const wh = stats?.weekHistory || [];
  const total = wh.length;
  const tracked = wh.filter(w => !w.appearanceOnly).length;
  if (total === 0 || stats?.avgRating == null) return "IMPACT RATING";
  if (tracked === 0) return "IMPACT RATING ~";
  if (tracked / total < 0.5) return "IMPACT RATING ~";
  return "IMPACT RATING";
}

function getRecentFormEntries(stats) {
  return [...(stats?.weekHistory || [])]
    .filter((entry) => entry?.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-5);
}

function getRecentResultEntries(stats, count=20) {
  return [...(stats?.weekHistory || [])]
    .filter((entry) => entry?.date && entry?.teamResult)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-count);
}

function RecentResultsStrip({ entries, allEntries=[] }) {
  const [showMore, setShowMore] = useState(false);
  if (!entries.length) {
    return <div style={{fontSize:12,color:"#666"}}>No recent tracked match results yet.</div>;
  }

  const longEntries = allEntries.length ? allEntries : entries;
  const bestWinStreak = getLongestWinStreakFromHistory(longEntries);

  return (
    <div
      style={{position:"relative"}}
      onMouseEnter={() => setShowMore(true)}
      onMouseLeave={() => setShowMore(false)}
    >
      <div style={{display:"grid",gridTemplateColumns:`repeat(${entries.length}, minmax(0,1fr))`,gap:8}}>
        {entries.map((entry, index) => {
          const result = entry.teamResult || "?";
          const bg = result === "Win" ? "rgba(76,175,80,0.18)" : result === "Loss" ? "rgba(244,67,54,0.18)" : "rgba(255,255,255,0.08)";
          const border = result === "Win" ? "rgba(76,175,80,0.42)" : result === "Loss" ? "rgba(244,67,54,0.42)" : "rgba(255,255,255,0.12)";
          const color = result === "Win" ? "#7ed487" : result === "Loss" ? "#ff8a80" : "#bbb";
          return (
            <div key={`${entry.date}-${index}`} style={{
              borderRadius:12,
              padding:"10px 6px",
              background:bg,
              border:`1px solid ${border}`,
              textAlign:"center",
            }}>
              <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,lineHeight:1,color}}>
                {result === "Win" ? "W" : result === "Loss" ? "L" : "D"}
              </div>
              <div style={{fontSize:10,color:"#777",marginTop:4}}>
                {entry.teamGoals != null && entry.conceded != null ? `${entry.teamGoals}-${entry.conceded}` : "No score"}
              </div>
            </div>
          );
        })}
      </div>
      {showMore && (
        <div style={{
          marginTop:10,
          background:"linear-gradient(135deg,#0f0f1a,#1a1a2e)",
          border:"1px solid rgba(255,220,50,0.28)",
          borderRadius:14,
          padding:"12px 14px",
          boxShadow:"0 14px 34px rgba(0,0,0,0.35)"
        }}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,gap:10}}>
            <div style={{fontSize:11,color:"#666",fontWeight:700,letterSpacing:1}}>LAST 20 RESULTS</div>
            <div style={{fontSize:11,color:"#bbb"}}>
              Most win streak <span style={{color:"#ffd700",fontWeight:800}}>{bestWinStreak || 0}</span>
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,minmax(0,1fr))",gap:8}}>
            {longEntries.map((entry, index) => {
              const result = entry.teamResult || "?";
              const bg = result === "Win" ? "rgba(76,175,80,0.18)" : result === "Loss" ? "rgba(244,67,54,0.18)" : "rgba(255,255,255,0.08)";
              const border = result === "Win" ? "rgba(76,175,80,0.42)" : result === "Loss" ? "rgba(244,67,54,0.42)" : "rgba(255,255,255,0.12)";
              const color = result === "Win" ? "#7ed487" : result === "Loss" ? "#ff8a80" : "#bbb";
              return (
                <div key={`${entry.date}-long-${index}`} style={{borderRadius:10,padding:"8px 4px",background:bg,border:`1px solid ${border}`,textAlign:"center"}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,lineHeight:1,color}}>
                    {result === "Win" ? "W" : result === "Loss" ? "L" : "D"}
                  </div>
                  <div style={{fontSize:9,color:"#777",marginTop:2}}>
                    {entry.teamGoals != null && entry.conceded != null ? `${entry.teamGoals}-${entry.conceded}` : "—"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function RecentFormChart({ entries }) {
  const points = entries
    .map((entry, index) => ({ value: typeof entry.rating === "number" ? entry.rating : null, index }))
    .filter((point) => point.value != null);

  if (!entries.length) {
    return <div style={{fontSize:12,color:"#666"}}>No recent games yet.</div>;
  }
  if (!points.length) {
    return <div style={{fontSize:12,color:"#666"}}>No recent ratings to chart yet.</div>;
  }

  const width = 280;
  const height = 88;
  const padX = 14;
  const padY = 14;
  const min = 3;
  const max = 10;
  const stepX = entries.length > 1 ? (width - padX * 2) / (entries.length - 1) : 0;
  const xFor = (index) => padX + index * stepX;
  const yFor = (value) => padY + ((max - value) / (max - min)) * (height - padY * 2);
  const getHeatColor = (value) => {
    if (value == null) return "#888";
    if (value >= 8.5) return "#4caf50";
    if (value >= 7.5) return "#8bc34a";
    if (value >= 6.5) return "#fbc02d";
    if (value >= 5.5) return "#ef6c00";
    return "#e53935";
  };

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="88" style={{display:"block"}}>
        {[4, 6, 8].map((marker) => (
          <line
            key={marker}
            x1={padX}
            x2={width - padX}
            y1={yFor(marker)}
            y2={yFor(marker)}
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="4 4"
          />
        ))}
        {points.slice(0, -1).map((point, index) => {
          const next = points[index + 1];
          const segmentColor = getHeatColor((point.value + next.value) / 2);
          return (
            <line
              key={`seg-${point.index}-${next.index}`}
              x1={xFor(point.index)}
              y1={yFor(point.value)}
              x2={xFor(next.index)}
              y2={yFor(next.value)}
              stroke={segmentColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
        {points.map((point) => (
          <circle key={point.index} cx={xFor(point.index)} cy={yFor(point.value)} r="4" fill={getHeatColor(point.value)} stroke="#121220" strokeWidth="2" />
        ))}
      </svg>
      <div style={{display:"grid",gridTemplateColumns:`repeat(${entries.length}, minmax(0,1fr))`,gap:8,marginTop:4}}>
        {entries.map((entry, index) => (
          <div key={`${entry.date}-label-${index}`} style={{textAlign:"center",fontSize:10,color:typeof entry.rating === "number" ? getHeatColor(entry.rating) : "#777",fontWeight:700}}>
            {typeof entry.rating === "number" ? entry.rating.toFixed(1) : "—"}
          </div>
        ))}
      </div>
    </div>
  );
}

// Season & year narrative generators
function generateSeasonNarrative(se, player, allPlayers, cumulativeGoalsBefore, cumulativeAssistsBefore, cumulativeGamesBefore) {
  let pickCount = 0;
  const rng = arr => pickStable(
    arr,
    "seasonNarrative",
    player?.id,
    se?.label,
    cumulativeGoalsBefore,
    cumulativeAssistsBefore,
    cumulativeGamesBefore,
    pickCount++
  );
  const year = parseInt(se.label) || null;
  const goals   = se.goals   || 0;
  const assists = se.assists || 0;
  const games   = se.games   || 1;
  const gpg  = goals / games;
  const apg  = assists / games;
  const gi   = goals + assists;
  const gipg = gi / games;
  const pos  = se.position || player?.defaultPosition || "attacker";
  const lines = [];

  // Age at this season (mid-year estimate)
  const ageThisSeason = (() => {
    if (!player?.dob || !year) return null;
    const dob = new Date(player.dob);
    return year - dob.getFullYear();
  })();

  // Playstyle label (use player's current — best approximation)
  const psLabel = (player?.playstyle?.label || "").toLowerCase();
  const isScorer  = /serial scorer|pure predator|poacher|goal machine|finisher|clinical|lethal/.test(psLabel);
  const isCreator = /playmaker|orchestrator|puppet master|architect|creator|vision|tempo/.test(psLabel);

  // ── Opening — what kind of season was it? ──
  if (se.untracked) {
    lines.push(`${year ? year + " — " : ""}Season stats not recorded for this year. Took part but no data was tracked.`);
  } else if (gpg >= 1.0 && games >= 10) {
    lines.push(rng([
      `${year || "This season"} was an exceptional year in front of goal — averaging ${gpg.toFixed(2)} goals per game across ${games} appearances.`,
      `${year || "This season"} saw the goals flow freely — ${goals} in ${games} games, a rate of ${gpg.toFixed(2)} per appearance that puts this among the best stretches of the career.`,
    ]));
  } else if (gpg >= 0.7 && games >= 8) {
    lines.push(rng([
      `A strong year for goals in ${year || "this season"} — ${goals} goals in ${games} games at a rate of ${gpg.toFixed(2)} per game.`,
      `${year || "This season"} was productive — ${goals} goals from ${games} appearances showed the scoring touch was firmly there.`,
    ]));
  } else if (gpg >= 0.4 && assists >= 5) {
    lines.push(rng([
      `A well-rounded ${year || "season"} — ${goals} goals and ${assists} assists across ${games} games. Contributed at both ends of the creative spectrum.`,
      `${year || "This season"} showed the all-round contribution — ${gi} goal involvements from ${games} appearances tells the story of a player who was consistently involved.`,
    ]));
  } else if (apg >= 0.5 && goals < 5) {
    lines.push(rng([
      `${year || "This season"} was defined more by creativity than goals — ${assists} assists in ${games} games showed the provider side of the game.`,
      `A creative ${year || "season"} — ${assists} assists from ${games} appearances. The scoring may have been quieter but the involvement in goals was real.`,
    ]));
  } else if (gpg < 0.2 && games >= 10 && pos === "defender") {
    lines.push(rng([
      `${year || "This season"} was about defensive solidity — ${games} appearances from the back with the focus on keeping things tight rather than contributing going forward.`,
      `A defender's ${year || "season"} — ${games} games of defensive work. The numbers at the back tell the story better than the goals column.`,
    ]));
  } else if (games >= 15) {
    lines.push(rng([
      `${year || "This season"} — ${games} appearances, ${goals} goals, ${assists} assists. A consistent presence throughout the year.`,
      `Played ${games} games in ${year || "this season"} — a solid contributor across a busy year.`,
    ]));
  } else if (games <= 5) {
    lines.push(rng([
      `A limited ${year || "season"} — only ${games} appearance${games>1?"s":""} recorded. The involvement was sporadic rather than consistent.`,
      `${year || "This season"} saw limited time — ${games} game${games>1?"s":""} played and ${goals} goal${goals!==1?"s":""}. Wasn't a fixture in the side.`,
    ]));
  } else {
    lines.push(`${year || "This season"} — ${games} games, ${goals} goals, ${assists} assists.`);
  }

  // ── Age context ──
  if (ageThisSeason !== null) {
    if (ageThisSeason <= 18 && gpg >= 0.5)
      lines.push(`At ${ageThisSeason} years old — exceptional output for someone that age. The early signs of what was to come.`);
    else if (ageThisSeason <= 21 && gi >= 10)
      lines.push(`Still only ${ageThisSeason} at the time — already producing these kinds of numbers showed the talent was there from the start.`);
    else if (ageThisSeason >= 40 && games >= 10)
      lines.push(`Playing ${games} games at ${ageThisSeason} — the commitment and fitness at that age deserves its own recognition.`);
    else if (ageThisSeason >= 45 && goals > 0)
      lines.push(`Scoring goals at ${ageThisSeason} — the instinct in front of goal doesn't fade for some players.`);
  }

  // ── Career context — milestones crossed this season ──
  const goalsAfter   = cumulativeGoalsBefore + goals;
  const assistsAfter = cumulativeAssistsBefore + assists;
  const gamesAfter   = cumulativeGamesBefore + games;
  const GOAL_MILESTONES   = [10,25,50,75,100,150,200,250,300,400,500];
  const ASSIST_MILESTONES = [25,50,75,100,150,200];
  const GAME_MILESTONES   = [50,100,150,200,250,300];

  for (const m of GOAL_MILESTONES) {
    if (cumulativeGoalsBefore < m && goalsAfter >= m) {
      lines.push(`The ${m}-goal mark in the career record was reached during this season.`);
      break;
    }
  }
  for (const m of ASSIST_MILESTONES) {
    if (cumulativeAssistsBefore < m && assistsAfter >= m) {
      lines.push(`Career assist number ${m} arrived during this season.`);
      break;
    }
  }
  for (const m of GAME_MILESTONES) {
    if (cumulativeGamesBefore < m && gamesAfter >= m) {
      lines.push(`Game ${m} in the career was played during this season — a landmark appearance.`);
      break;
    }
  }

  // ── Playstyle/position context ──
  if (isScorer && gpg >= 0.6)
    lines.push(`The scorer's instinct was on full display — this is exactly the kind of output the playstyle demands.`);
  else if (isScorer && gpg < 0.2 && games >= 8)
    lines.push(`A quieter year for goals than the playstyle typically produces — not the usual level of output in front of goal.`);
  else if (isCreator && assists >= 8)
    lines.push(`The creative side of the game was at its peak — ${assists} assists reflects a player at the top of their playmaking ability.`);
  else if (pos === "defender" && goals >= 5)
    lines.push(`${goals} goals from a defensive position is a significant attacking contribution — pushed forward with real effect.`);

  return lines.filter(Boolean).slice(0, 4).join(" ");
}

function generateYearNarrative(yr, yearData, prevYearData, isFirstTrackedYear, isFirstAnyYear, stats, player) {
  let pickCount = 0;
  const rng = arr => pickStable(
    arr,
    "yearNarrative",
    player?.id,
    yr,
    yearData?.trackedGames,
    yearData?.seasonGames,
    yearData?.goals,
    yearData?.assists,
    pickCount++
  );

  // ── Current date awareness ──
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-12
  const isCurrentYear = yr === currentYear;

  // Phase of year: early=Jan-Mar, mid=Apr-Jun, late=Jul-Sep, closing=Oct-Dec
  const yearPhase = currentMonth <= 3 ? "early" : currentMonth <= 6 ? "mid" : currentMonth <= 9 ? "late" : "closing";
  const monthName = ["January","February","March","April","May","June","July","August","September","October","November","December"][currentMonth-1];

  // ── Core stats ──
  const g = yearData.goals || 0;
  const a = yearData.assists || 0;
  const games = yearData.trackedGames || 0;
  const totalGoals   = g + (yearData.seasonGoals   || 0);
  const totalAssists = a + (yearData.seasonAssists  || 0);
  const totalGames   = games + (yearData.seasonGames || 0);
  const appOnlyCount = yearData.appearances || 0; // weekly appearance-only entries
  const seasonUntracked = (yearData.hasSeasonImport && yearData.goals===0 && yearData.assists===0 && !yearData.trackedGames) ? (yearData.seasonGames||0) : 0;
  const untrackedTotal = appOnlyCount + seasonUntracked;
  const allAppOnly = totalGames > 0 && untrackedTotal === totalGames; // every game was untracked
  const mostlyAppOnly = totalGames > 0 && untrackedTotal > totalGames * 0.6; // majority untracked
  const avgRtg = yearData.ratingCount > 0 ? (yearData.ratingSum / yearData.ratingCount) : null;
  const avgRtgStr = avgRtg ? avgRtg.toFixed(1) : null;
  const gpg = totalGames > 0 ? totalGoals / totalGames : 0;

  // ── Previous year stats ──
  const hasPrev = prevYearData && (prevYearData.trackedGames > 0 || prevYearData.seasonGames > 0);
  const prevGoals   = hasPrev ? ((prevYearData.goals||0) + (prevYearData.seasonGoals||0))   : null;
  const prevAssists = hasPrev ? ((prevYearData.assists||0) + (prevYearData.seasonAssists||0)) : null;
  const prevGames   = hasPrev ? ((prevYearData.trackedGames||0) + (prevYearData.seasonGames||0)) : null;
  const prevAvgRtg  = hasPrev && prevYearData.ratingCount > 0 ? (prevYearData.ratingSum / prevYearData.ratingCount) : null;

  // ── For current year: compare to same point last year ──
  // prevYearData.matches filtered to same month range
  const prevMatchesSamePoint = isCurrentYear && hasPrev ? (() => {
    const prevMatches = prevYearData.matches || [];
    const samePoint = prevMatches.filter(({w}) => {
      if (!w.date) return false;
      const m = new Date(w.date).getMonth() + 1;
      return m <= currentMonth;
    });
    return {
      goals:   samePoint.reduce((s,{w})=>s+(w.goals||0),0),
      assists: samePoint.reduce((s,{w})=>s+(w.assists||0),0),
      games:   samePoint.filter(({w})=>!w.appearanceOnly).length,
      ratingSum: samePoint.filter(({w})=>w.rating).reduce((s,{w})=>s+(w.rating||0),0),
      ratingCount: samePoint.filter(({w})=>w.rating).length,
    };
  })() : null;

  const lines = [];

  // ── Opening ──
  if (isFirstTrackedYear && isFirstAnyYear && !isCurrentYear)
    lines.push(`${yr} — the beginning. The first year in the records and on the pitch for this group.`);
  else if (isFirstTrackedYear && !isCurrentYear)
    lines.push(`${yr} — the first year with detailed match-by-match tracking. The numbers before this point came from season totals; from here the story gets told game by game.`);
  else if (isFirstAnyYear && !isCurrentYear)
    lines.push(`${yr} — the first season in the record books for this player.`);

  // ── Current year: phase-aware opening ──
  if (isCurrentYear) {
    if (yearPhase === "early") {
      lines.push(rng([
        `${yr} is still in its early stages — only through ${monthName} so the numbers will grow from here.`,
        `${yr} has just got going — a small sample so far but the season is very much alive.`,
        `Early days in ${yr} — ${totalGames} game${totalGames!==1?"s":""} in and the year is just finding its feet.`,
      ]));
    } else if (yearPhase === "mid") {
      lines.push(rng([
        `${yr} is at its halfway point — ${totalGames} games in with plenty still to play.`,
        `Through ${monthName} now — the year is in full swing and the numbers are building.`,
        allAppOnly ? `${yr} is mid-season — ${totalGames} appearances through ${monthName}, though none tracked in detail yet.` : `${yr} is mid-season — ${totalGoals} goals and ${totalAssists} assists through ${monthName} paints a picture of where things stand.`,
      ]));
    } else if (yearPhase === "late") {
      lines.push(rng([
        `${yr} is in the latter stages now — the bulk of the year is behind us and the numbers are taking shape.`,
        `Deep into ${yr} — the final months will determine what kind of year this ultimately becomes.`,
        allAppOnly ? `Through ${monthName} and ${yr} is winding down — ${totalGames} appearances logged, mostly without detailed tracking.` : `Through ${monthName} and ${yr} is winding down — ${totalGoals} goals and ${totalAssists} assists so far.`,
      ]));
    } else {
      lines.push(rng([
        `${yr} is approaching its close — the final picture is nearly complete.`,
        allAppOnly ? `The end of ${yr} is in sight — ${totalGames} appearances, though the stats were rarely tracked in detail.` : `The end of ${yr} is in sight — ${totalGoals} goals and ${totalAssists} assists heading into the final stretch.`,
        `Almost done with ${yr} — the full picture will only be a few months away now.`,
      ]));
    }
  }

  // ── Year summary (completed years) ──
  if (!isCurrentYear) {
    if (allAppOnly) {
      // handled in else-if below — skip all stats-based lines
    } else if (totalGoals >= 30 && gpg >= 1.0)
      lines.push(rng([
        `A prolific ${yr} — ${totalGoals} goals in ${totalGames} games at ${gpg.toFixed(2)} per appearance.`,
        `${yr} was a year of relentless goalscoring — ${totalGoals} goals from ${totalGames} games is exceptional output.`,
      ]));
    else if (totalGoals >= 15)
      lines.push(rng([
        `A productive ${yr} — ${totalGoals} goals and ${totalAssists} assists from ${totalGames} games.`,
        `${yr} delivered consistent output — ${totalGoals} goals and ${totalAssists} assists across ${totalGames} appearances.`,
      ]));
    else if (totalAssists >= 10 && totalGoals < 8)
      lines.push(`${yr} was more about creating than scoring — ${totalAssists} assists showed the playmaking side of the game.`);
    else if (totalGames > 0) {
      if (allAppOnly)
        lines.push(`${yr} — ${totalGames} appearance${totalGames!==1?"s":""} logged but none with tracked stats. Shows up, but the numbers don't tell the story yet.`);
      else if (mostlyAppOnly)
        lines.push(`${yr} — ${totalGames} appearances, though most weren't tracked in detail. ${games > 0 ? `${games} with full stats.` : ""}`);
      else
        lines.push(`${yr} — ${totalGoals} goals and ${totalAssists} assists from ${totalGames} appearances.`);
    }
  }

  // ── Current year: output summary ──
  if (isCurrentYear && totalGames > 0) {
    if (allAppOnly)
      lines.push(`${totalGames} appearance${totalGames!==1?"s":""} so far in ${yr} — playing regularly but stats aren't being tracked in detail.`);
    else if (gpg >= 1.0)
      lines.push(`${totalGoals} goals from ${totalGames} games so far — a rate of ${gpg.toFixed(2)} per game through ${monthName}.`);
    else if (totalGoals > 0 || totalAssists > 0)
      lines.push(`${totalGoals} goals and ${totalAssists} assists through ${monthName} — the numbers are building as the year progresses.`);
    else if (games > 0)
      lines.push(`${games} tracked game${games!==1?"s":""} so far in ${yr} — more data needed to draw conclusions.`);
  }

  // ── Avg rating context ──
  if (avgRtgStr && games >= 4) {
    if (!isCurrentYear) {
      if (parseFloat(avgRtgStr) >= 8.0)
        lines.push(`The average rating of ${avgRtgStr} shows this was operating at a consistently elite level throughout.`);
      else if (parseFloat(avgRtgStr) >= 7.0)
        lines.push(`An average rating of ${avgRtgStr} — strong, consistent performances across the year.`);
      else if (parseFloat(avgRtgStr) < 6.0)
        lines.push(`The ${avgRtgStr} average rating suggests it was a difficult year overall.`);
    } else {
      if (parseFloat(avgRtgStr) >= 8.0)
        lines.push(`Averaging ${avgRtgStr} in tracked games so far — elite level performance through the first part of ${yr}.`);
      else if (parseFloat(avgRtgStr) >= 7.0)
        lines.push(`A ${avgRtgStr} average rating in tracked matches so far — performing consistently through ${monthName}.`);
      else if (parseFloat(avgRtgStr) < 6.0)
        lines.push(`The ${avgRtgStr} average rating so far in ${yr} shows it's been a difficult start — plenty of time to turn it around.`);
    }
  }

  // ── Year-on-year comparison ──
  if (isCurrentYear && prevMatchesSamePoint && prevMatchesSamePoint.games >= 2) {
    // Compare current year to same point last year
    const prevPtGoals = prevMatchesSamePoint.goals + (prevYearData.seasonGoals||0);
    const prevPtGames = prevMatchesSamePoint.games + (prevYearData.seasonGames||0);
    const prevPtRtg = prevMatchesSamePoint.ratingCount > 0 ? (prevMatchesSamePoint.ratingSum/prevMatchesSamePoint.ratingCount) : null;
    const goalDiff = totalGoals - prevPtGoals;
    const gameDiff = totalGames - prevPtGames;

    if (goalDiff >= 5)
      lines.push(`Already ${goalDiff} goals ahead of where things stood at this point in ${yr-1} — a noticeably stronger start to the year.`);
    else if (goalDiff <= -5)
      lines.push(`${Math.abs(goalDiff)} goals behind the pace set at this point last year — ${yr-1} was running hotter through ${monthName}.`);
    else if (gameDiff >= 3)
      lines.push(`More games played at this stage than in ${yr-1} — the involvement has been greater so far this year.`);
    else if (gameDiff <= -3)
      lines.push(`Fewer appearances so far than at this stage of ${yr-1} — less involved up to this point in the year.`);
    else if (prevPtRtg && avgRtg) {
      const rtgDiff = avgRtg - prevPtRtg;
      if (rtgDiff >= 0.6)
        lines.push(`Performing better than at this stage of ${yr-1} — the average rating is up on where things stood through ${monthName} last year.`);
      else if (rtgDiff <= -0.6)
        lines.push(`The form hasn't quite matched the standard set through ${monthName} in ${yr-1} — last year was running stronger at this point.`);
      else
        lines.push(`Broadly in line with where things stood at this point in ${yr-1} — a similar picture at the same stage of the year.`);
    }
  } else if (!isCurrentYear && hasPrev && prevGoals !== null && totalGoals > 0 && prevGoals > 0) {
    const diff = totalGoals - prevGoals;
    if (diff >= 10)
      lines.push(`A significant step up from ${yr-1} — ${diff} more goals than the previous year.`);
    else if (diff <= -10)
      lines.push(`Down on ${yr-1} for goals — ${Math.abs(diff)} fewer than the previous year's tally.`);
    else if (diff > 3)
      lines.push(`Marginally better than ${yr-1} for goals — up ${diff} on last year's total.`);
    else if (diff < -3)
      lines.push(`Slightly down on ${yr-1} for goals — ${Math.abs(diff)} fewer than the previous year.`);
  }
  if (!isCurrentYear && hasPrev && prevAvgRtg && avgRtg && games >= 3) {
    const rtgDiff = avgRtg - prevAvgRtg;
    if (rtgDiff >= 0.8)
      lines.push(`Performance levels were clearly up on ${yr-1} — the average rating improved significantly.`);
    else if (rtgDiff <= -0.8)
      lines.push(`The overall level dipped compared to ${yr-1} — the average rating dropped across the tracked games.`);
  }

  // ── Accolades ──
  const yearAccolades = yearData.accUnlocked || [];
  if (yearAccolades.length >= 3)
    lines.push(`A landmark year for milestones — ${yearAccolades.length} accolades earned in ${yr}.`);
  else if (yearAccolades.length > 0)
    lines.push(`${yearAccolades.map(m=>m.label).join(", ")} — unlocked during ${yr}.`);

  return lines.filter(Boolean).slice(0, 4).join(" ");
}


// History tab
function HistoryTab({ stats, weeks, allPlayers, player, onEditWeekForPlayer }) {
  const [expandedMatch, setExpandedMatch] = useState(null);
  const [expandedYears, setExpandedYears]   = useState({});  // undefined = open by default, false = explicitly closed
  const [yearDetailModal, setYearDetailModal] = useState(null); // year number

  // ── Group everything by year ──
  const yearGroups = (() => {
    const groups = {};

    // Match day entries
    stats.weekHistory.forEach((w, origIdx) => {
      if (!w.date) return;
      const yr = new Date(w.date).getFullYear();
      if (!groups[yr]) groups[yr] = { year:yr, matches:[], seasonEntry:null, goals:0, assists:0, trackedGames:0, seasonGames:0, seasonGoals:0, seasonAssists:0, ratingSum:0, ratingCount:0, wins:0, accUnlocked:[] };
      groups[yr].matches.push({ w, origIdx });
      if (!w.appearanceOnly) {
        groups[yr].goals   += w.goals   || 0;
        groups[yr].assists += w.assists || 0;
        groups[yr].trackedGames++;
        if (w.teamResult==="Win") groups[yr].wins++;
        if (w.rating !== null) { groups[yr].ratingSum += w.rating; groups[yr].ratingCount++; }
      }
    });

    // Season entries
    (stats.seasonHistory || []).forEach((se, seIdx) => {
      const yr = parseInt(se.label);
      if (!yr) return;
      if (!groups[yr]) groups[yr] = { year:yr, matches:[], seasonEntry:null, goals:0, assists:0, trackedGames:0, seasonGames:0, seasonGoals:0, seasonAssists:0, ratingSum:0, ratingCount:0, wins:0, accUnlocked:[] };
      groups[yr].seasonEntry = { se, seIdx };
      groups[yr].seasonGames   += se.games   || 0;
      groups[yr].seasonGoals   += se.goals   || 0;
      groups[yr].seasonAssists += se.assists || 0;
      // Fold season rating into the year's rating average (weighted by games)
      if (se.rating !== null && se.rating !== undefined && se.games) {
        groups[yr].ratingSum   += se.rating * se.games * 0.4; // season weight
        groups[yr].ratingCount += se.games * 0.4;
      }
    });

    // Compute accolades unlocked per year (cumulative up to end of year)
    const sortedYears = Object.keys(groups).map(Number).sort((a,b)=>a-b);
    let cumG=0, cumA=0, cumGames=0;
    sortedYears.forEach(yr => {
      const yd = groups[yr];
      const hadBefore = new Set(ACCOLADES.filter(m=>m.check(cumGames,cumG,cumA,0,0,0,0,0,0,0)).map(m=>m.id));
      cumG     += (yd.goals||0) + (yd.seasonGoals||0);
      cumA     += (yd.assists||0) + (yd.seasonAssists||0);
      cumGames += (yd.trackedGames||0) + (yd.seasonGames||0);
      yd.accUnlocked = ACCOLADES.filter(m=>!hadBefore.has(m.id)&&m.check(cumGames,cumG,cumA,0,0,0,0,0,0,0));
    });

    return groups;
  })();

  const sortedYears = Object.keys(yearGroups).map(Number).sort((a,b)=>b-a);
  const firstTrackedYear = Math.min(...stats.weekHistory.filter(w=>w.date).map(w=>new Date(w.date).getFullYear()));
  const firstAnyYear = Math.min(...sortedYears);

  // Cumulative season cumulatives for season card milestones
  const seasonCumulatives = (() => {
    const sorted = [...(stats.seasonHistory||[])].sort((a,b)=>(parseInt(a.label)||0)-(parseInt(b.label)||0));
    let cumGoals=0, cumAssists=0, cumGames=0;
    return sorted.map(se => {
      const before = { goals:cumGoals, assists:cumAssists, games:cumGames };
      cumGoals   += se.goals   || 0;
      cumAssists += se.assists || 0;
      cumGames   += se.games   || 0;
      return before;
    });
  })();
  const sortedSeasonHistory = [...(stats.seasonHistory||[])].sort((a,b)=>(parseInt(a.label)||0)-(parseInt(b.label)||0));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:8}}>
      {sortedYears.map((yr, yIdx) => {
        const yd = yearGroups[yr];
        const prevYr = sortedYears[yIdx+1];
        const prevYd = prevYr ? yearGroups[prevYr] : null;
        const totalGoals   = (yd.goals||0) + (yd.seasonGoals||0);
        const totalAssists = (yd.assists||0) + (yd.seasonAssists||0);
        const totalGames   = (yd.trackedGames||0) + (yd.seasonGames||0);
        const avgRtg = yd.ratingCount > 0 ? (yd.ratingSum/yd.ratingCount).toFixed(1) : null;
        const isSeasonsOnly = yd.trackedGames === 0;
        const hasMatches = yd.matches.length > 0;
        const matchesOpen = expandedYears[yr] !== false; // default open unless explicitly closed
        const isFirstTracked = yr === firstTrackedYear;
        const isFirstAny = yr === firstAnyYear;
        const yearColor = isSeasonsOnly ? "#9c5fff" : "#ffd700";

        return (
          <div key={yr}>
            {/* ── Year header card ── */}
            <div style={{
              background: isSeasonsOnly ? "rgba(156,87,255,0.06)" : "rgba(255,215,0,0.05)",
              borderRadius: matchesOpen ? "12px 12px 0 0" : 12,
              padding:"12px 16px",
              borderLeft:`3px solid ${yearColor}88`,
              cursor:"pointer",
            }}
              onClick={()=>setYearDetailModal(yr)}
              onMouseEnter={e=>{
                e.currentTarget.style.background=isSeasonsOnly?"rgba(156,87,255,0.12)":"rgba(255,215,0,0.1)";
                e.currentTarget.querySelector(".year-hover-tip").style.opacity="1";
                e.currentTarget.querySelector(".year-hover-tip").style.maxHeight="30px";
              }}
              onMouseLeave={e=>{
                e.currentTarget.style.background=isSeasonsOnly?"rgba(156,87,255,0.06)":"rgba(255,215,0,0.05)";
                e.currentTarget.querySelector(".year-hover-tip").style.opacity="0";
                e.currentTarget.querySelector(".year-hover-tip").style.maxHeight="0";
              }}
            >
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                {/* Year + match count */}
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:yearColor,letterSpacing:2,minWidth:55}}>{yr}</div>
                <div style={{display:"flex",gap:8,flex:1,alignItems:"center",flexWrap:"wrap"}}>
                  {totalGoals > 0 && <span style={{fontSize:12}}>⚽<strong>{totalGoals}</strong></span>}
                  {totalAssists > 0 && <span style={{fontSize:12}}>🎯<strong>{totalAssists}</strong></span>}
                  {totalGames > 0 && <span style={{fontSize:11,color:"#555"}}>{totalGames} game{totalGames!==1?"s":""}</span>}
                  {avgRtg && <span style={{fontSize:11,color:"#ffd700",background:"rgba(255,215,0,0.08)",borderRadius:5,padding:"1px 6px"}}>{avgRtg} avg</span>}
                  {!avgRtg && isSeasonsOnly && yd.seasonEntry?.se?.rating!=null && (
                    <span style={{fontSize:11,color:"#ffd700",background:"rgba(255,215,0,0.08)",borderRadius:5,padding:"1px 6px"}}>{yd.seasonEntry.se.rating.toFixed(1)} rtg</span>
                  )}
                  {isSeasonsOnly && <span style={{fontSize:10,color:"#9c5fff",background:"rgba(156,87,255,0.1)",borderRadius:5,padding:"1px 6px"}}>season data</span>}
                  {isFirstTracked && !isSeasonsOnly && <span style={{fontSize:10,color:"#64b5f6",background:"rgba(100,181,246,0.08)",borderRadius:5,padding:"1px 6px"}}>📍 first tracked</span>}
                </div>
                {/* Accolade shields */}
                <div style={{display:"flex",gap:3,alignItems:"center"}}>
                  {yd.accUnlocked.slice(0,3).map(m=>{
                    const r=RARITY[m.rarity]||RARITY.bronze;
                    return (
                      <div key={m.id} title={m.label} style={{
                        width:18,height:20,
                        background:`linear-gradient(160deg,${r.color},${r.color}88)`,
                        clipPath:"polygon(50% 0%,100% 25%,100% 60%,50% 100%,0% 60%,0% 25%)",
                        display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,
                      }}>
                        <span style={{fontSize:9,lineHeight:1}}>{m.badge}</span>
                      </div>
                    );
                  })}
                  {yd.accUnlocked.length > 3 && <span style={{fontSize:9,color:"#555"}}>+{yd.accUnlocked.length-3}</span>}
                </div>
                {/* Arrow — more prominent, shows match count */}
                {hasMatches && (
                  <button
                    onClick={e=>{e.stopPropagation(); setExpandedYears(prev=>{const next={...prev}; if(prev[yr]===false){delete next[yr];}else{next[yr]=false;} return next;}); }}
                    style={{
                      background: matchesOpen ? "rgba(255,215,0,0.15)" : "rgba(255,255,255,0.07)",
                      border: matchesOpen ? "1px solid rgba(255,215,0,0.4)" : "1px solid rgba(255,255,255,0.12)",
                      borderRadius:8,
                      color: matchesOpen ? "#ffd700" : "#aaa",
                      cursor:"pointer",
                      fontSize:12,
                      fontWeight:700,
                      padding:"4px 10px",
                      flexShrink:0,
                      display:"flex",
                      alignItems:"center",
                      gap:5,
                      transition:"all 0.15s",
                    }}
                  >
                    <span style={{fontSize:10}}>{matchesOpen ? "▲" : "▼"}</span>
                    <span style={{fontSize:10,color:matchesOpen?"#ffd700":"#888"}}>{yd.matches.length} game{yd.matches.length!==1?"s":""}</span>
                  </button>
                )}
              </div>
              {/* Hover tip — appears on hover, hidden by default */}
              <div className="year-hover-tip" style={{
                opacity:0, maxHeight:0, overflow:"hidden",
                transition:"opacity 0.15s, max-height 0.15s",
                fontSize:10, color:"#666", marginTop:0,
                display:"flex", alignItems:"center", gap:12,
              }}>
                <span style={{color:yearColor,opacity:0.7}}>↗ tap for year review</span>
                {hasMatches && <span style={{color:"#444"}}>· {yd.matches.length} match{yd.matches.length!==1?"es":""} — use arrow to browse</span>}
                {yd.accUnlocked.length > 0 && <span style={{color:"#555"}}>· {yd.accUnlocked.length} accolade{yd.accUnlocked.length!==1?"s":""} earned</span>}
                {totalGoals > 0 && <span style={{color:"#444"}}>· {totalGoals}G {totalAssists}A</span>}
              </div>
            </div>

            {/* ── Expanded match days ── */}
            {matchesOpen && hasMatches && (
              <div style={{borderLeft:`3px solid ${yearColor}44`,marginLeft:3,paddingLeft:8,
                borderBottom:`1px solid ${yearColor}22`,borderRight:`1px solid ${yearColor}22`,
                borderRadius:"0 0 12px 12px",background:"rgba(0,0,0,0.2)"}}>
                {/* Season import card at top if exists */}
                {yd.seasonEntry && (() => {
                  const { se, seIdx } = yd.seasonEntry;
                  const seOrigIdx = sortedSeasonHistory.findIndex(s=>s.label===se.label);
                  const cumBefore = seasonCumulatives[seOrigIdx] || { goals:0, assists:0, games:0 };
                  return (
                    <div style={{background:"rgba(156,87,255,0.05)",margin:"8px 0 4px",borderRadius:8,padding:"8px 12px",
                      borderLeft:"2px solid rgba(156,87,255,0.4)"}}>
                      <div style={{fontSize:10,color:"#9c5fff",fontWeight:700,marginBottom:4}}>SEASON IMPORT</div>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap",fontSize:11,color:"#888",alignItems:"center"}}>
                        {se.goals!==null&&<span>⚽ {se.goals}</span>}
                        {se.assists!==null&&<span>🎯 {se.assists}</span>}
                        <span>{se.games} games</span>
                        {se.gpg&&se.gpg>0&&<span style={{color:"#9c5fff"}}>{se.gpg}g/g</span>}
                        {se.apg&&se.apg>0&&<span style={{color:"#64b5f6"}}>{se.apg}a/g</span>}
                        {se.rating!==null&&se.rating!==undefined&&(
                          <span style={{marginLeft:"auto",fontFamily:"'Bebas Neue',cursive",fontSize:16,
                            color:"#ffd700",fontWeight:900}}>{se.rating.toFixed(1)}</span>
                        )}
                      </div>
                    </div>
                  );
                })()}
                {/* Match day entries newest first */}
                {[...yd.matches].sort((a,b)=>b.w.date?.localeCompare(a.w.date||"")||0).map(({w, origIdx}) => {
                  const i = stats.weekHistory.length - 1 - origIdx;
                  return (
                    <div key={origIdx} style={{margin:"4px 0"}}
                      onClick={()=>setExpandedMatch(expandedMatch===`m_${origIdx}`?null:`m_${origIdx}`)}
                    >
                      <div style={{
                        background:"rgba(255,255,255,0.02)",borderRadius:8,padding:"10px 12px",
                        borderLeft:`2px solid ${w.teamResult==="Win"?"#4caf50":w.teamResult==="Loss"?"#f44336":"#888"}`,
                        cursor:"pointer",transition:"background 0.1s",
                      }}
                        onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.05)"}
                        onMouseLeave={e=>e.currentTarget.style.background="rgba(255,255,255,0.02)"}
                      >
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:w.appearanceOnly?0:6}}>
                          <div style={{color:"#666",fontSize:10,minWidth:80}}>{w.date}</div>
                          <PosBadge pos={w.position}/>
                          <div style={{display:"flex",gap:6,flex:1,alignItems:"center",flexWrap:"wrap"}}>
                            <span style={{fontSize:12}}>⚽<strong>{w.appearanceOnly ? "—" : w.goals}</strong></span>
                            <span style={{fontSize:12}}>🎯<strong>{w.appearanceOnly ? "—" : w.assists}</strong></span>
                            {w.matchWinGoal>0&&<span style={{fontSize:12,color:"#ffd700"}}>🥇</span>}
                            {w.flairMoment>0&&<span style={{fontSize:12,color:"#ab47bc"}}>✨{w.flairMoment>1?w.flairMoment:""}</span>}
                            {w.ownGoals>0&&<span style={{fontSize:12,color:"#f44336"}}>🙈</span>}
                            {(w.badFouls||[]).length>0&&<span style={{fontSize:12,color:"#ff5722"}}>⚠️</span>}
                            {w.teamGoals!==undefined&&w.conceded!==null&&(
                              <span style={{fontSize:11,fontWeight:700,fontFamily:"'Bebas Neue',cursive",
                                color:w.teamResult==="Win"?"#4caf50":w.teamResult==="Loss"?"#f44336":"#aaa",
                                background:w.teamResult==="Win"?"rgba(76,175,80,0.1)":w.teamResult==="Loss"?"rgba(244,67,54,0.1)":"rgba(255,255,255,0.04)",
                                borderRadius:6,padding:"1px 6px"}}>
                                {w.teamResult==="Win"?"W":w.teamResult==="Loss"?"L":"D"} {w.teamGoals}–{w.conceded}
                              </span>
                            )}
                          </div>
                          {w.rating&&<span style={{fontWeight:900,color:"#ffd700",fontSize:15,fontFamily:"'Bebas Neue',cursive"}}>{w.rating}</span>}
                        </div>
                        {/* Accolade shields for this match */}
                        {(()=>{
                          const prior = stats.weekHistory.slice(0, origIdx);
                          const unlocked = getUnlockedAccolades(w, prior);
                          if (!unlocked.length) return null;
                          return (
                            <div style={{display:"flex",flexWrap:"wrap",gap:3,marginTop:4}}>
                              {unlocked.map(m=>{
                                const r=RARITY[m.rarity]||RARITY.bronze;
                                return (
                                  <div key={m.id} title={`${m.label} — ${m.desc}`} style={{
                                    display:"flex",alignItems:"center",gap:3,padding:"1px 6px 1px 3px",
                                    background:`${r.color}14`,borderRadius:15,border:`1px solid ${r.color}35`,
                                  }}>
                                    <div style={{width:11,height:13,background:`linear-gradient(160deg,${r.color},${r.color}99)`,
                                      clipPath:"polygon(50% 0%,100% 25%,100% 60%,50% 100%,0% 60%,0% 25%)",
                                      display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                                      <span style={{fontSize:7}}>{m.badge}</span>
                                    </div>
                                    <span style={{fontSize:8,fontWeight:700,color:r.color}}>{m.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                        {/* Match report snippet */}
                        {!w.appearanceOnly && (
                          <div style={{fontSize:11,color:"#666",marginTop:5,lineHeight:1.4,fontStyle:"italic"}}>
                            {matchReport(w, {
                              week: weeks?.find(wk=>!wk.isSeason&&wk.date===w.date&&wk.players?.some(p=>p.playerId===player.id)),
                              allPlayers, player,
                              priorHistory: stats.weekHistory.slice(0, origIdx),
                              gameIndex: origIdx,
                              seasonHistory: stats.seasonHistory || [],
                              playstyleLabel: stats.playstyle?.label || "",
                              ...(origIdx === stats.weekHistory.length - 1 ? { careerGoals: stats.goals ?? null, careerAssists: stats.assists ?? null } : {}),
                            })}
                          </div>
                        )}
                        {w.appearanceOnly && (
                          <div style={{fontSize:11,color:"#555",marginTop:3,fontStyle:"italic"}}>
                            {matchReport(w, { week: weeks?.find(wk=>!wk.isSeason&&wk.date===w.date&&wk.players?.some(p=>p.playerId===player.id)), allPlayers, player, priorHistory: stats.weekHistory.slice(0, origIdx), gameIndex: origIdx, seasonHistory: stats.seasonHistory||[], playstyleLabel: stats.playstyle?.label||"",
                              ...(origIdx === stats.weekHistory.length - 1 ? { careerGoals: stats.goals ?? null, careerAssists: stats.assists ?? null } : {}),
                            })}
                          </div>
                        )}
                      </div>
                      {/* Session detail modal */}
                      {expandedMatch===`m_${origIdx}` && (
                        <SessionDetailModal
                          w={w}
                          weeks={weeks}
                          allPlayers={allPlayers}
                          player={player}
                          stats={stats}
                          gameIndex={origIdx}
                          onClose={()=>setExpandedMatch(null)}
                          onEditMyStats={onEditWeekForPlayer ? ()=>{ setExpandedMatch(null); onEditWeekForPlayer(weeks.find(wk=>!wk.isSeason&&wk.date===w.date&&wk.players?.some(p=>p.playerId===player.id)), player.id); } : null}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Year detail modal */}
      {yearDetailModal !== null && (() => {
        const yr = yearDetailModal;
        const yd = yearGroups[yr];
        if (!yd) return null;
        const prevYrKey = sortedYears[sortedYears.indexOf(yr)+1];
        const prevYd = prevYrKey ? yearGroups[prevYrKey] : null;
        const totalGoals   = (yd.goals||0) + (yd.seasonGoals||0);
        const totalAssists = (yd.assists||0) + (yd.seasonAssists||0);
        const totalGames   = (yd.trackedGames||0) + (yd.seasonGames||0);
        const avgRtg = yd.ratingCount > 0 ? (yd.ratingSum/yd.ratingCount).toFixed(1) : null;
        const bestGame = [...yd.matches].sort((a,b)=>(b.w.rating||0)-(a.w.rating||0))[0];
        const worstGame = [...yd.matches].filter(m=>m.w.rating).sort((a,b)=>(a.w.rating||0)-(b.w.rating||0))[0];
        const yearColor = yd.trackedGames === 0 ? "#9c5fff" : "#ffd700";
        return (
          <div onClick={()=>setYearDetailModal(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",
            zIndex:3000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
            <div onClick={e=>e.stopPropagation()} style={{
              background:"linear-gradient(135deg,#0a0a18,#10102a)",
              border:`1px solid ${yearColor}40`,borderRadius:20,padding:24,
              maxWidth:500,width:"100%",maxHeight:"85vh",overflowY:"auto",
            }}>
              {/* Header */}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:28,color:yearColor,letterSpacing:3}}>{yr}</div>
                <button onClick={()=>setYearDetailModal(null)} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",
                  borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:13,padding:"4px 12px"}}>✕</button>
              </div>
              {/* Stats summary */}
              <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:16}}>
                {[["⚽",totalGoals,"Goals"],["🎯",totalAssists,"Assists"],["🎮",totalGames,"Games"],
                  ...(avgRtg?[["⭐",avgRtg,"Avg Rtg"]]:[]),
                  ...(yd.wins?[["🏆",yd.wins,"Wins"]]:[])
                ].map(([icon,val,lbl])=>val>0&&(
                  <div key={lbl} style={{textAlign:"center",background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"8px 12px",minWidth:55}}>
                    <div style={{fontSize:20,fontWeight:900,color:yearColor}}>{icon}{val}</div>
                    <div style={{fontSize:9,color:"#555"}}>{lbl}</div>
                  </div>
                ))}
              </div>
              {/* Accolades */}
              {yd.accUnlocked.length > 0 && (
                <div style={{marginBottom:14}}>
                  <div style={{fontSize:10,color:"#ffd700",letterSpacing:1,marginBottom:8,fontWeight:700}}>🏅 UNLOCKED IN {yr}</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                    {yd.accUnlocked.map(m=>{
                      const r=RARITY[m.rarity]||RARITY.bronze;
                      return (
                        <div key={m.id} title={m.desc} style={{display:"flex",alignItems:"center",gap:6,padding:"4px 10px 4px 5px",
                          background:`${r.color}18`,borderRadius:10,border:`1px solid ${r.color}40`}}>
                          <div style={{width:16,height:18,background:`linear-gradient(160deg,${r.color},${r.color}99)`,
                            clipPath:"polygon(50% 0%,100% 25%,100% 60%,50% 100%,0% 60%,0% 25%)",
                            display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                            <span style={{fontSize:9}}>{m.badge}</span>
                          </div>
                          <div>
                            <div style={{fontSize:11,fontWeight:700,color:r.color}}>{m.label}</div>
                            <div style={{fontSize:9,color:"#555"}}>{r.label}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Best/worst game */}
              {bestGame && (
                <div style={{display:"flex",gap:8,marginBottom:14}}>
                  <div style={{flex:1,background:"rgba(76,175,80,0.07)",borderRadius:10,padding:"8px 12px",border:"1px solid rgba(76,175,80,0.15)"}}>
                    <div style={{fontSize:10,color:"#4caf50",fontWeight:700,marginBottom:3}}>BEST GAME</div>
                    <div style={{fontSize:11,color:"#aaa"}}>{bestGame.w.date}</div>
                    <div style={{fontSize:15,color:"#ffd700",fontWeight:900,fontFamily:"'Bebas Neue',cursive"}}>{bestGame.w.rating}</div>
                    <div style={{fontSize:10,color:"#666"}}>⚽{bestGame.w.goals} 🎯{bestGame.w.assists}</div>
                  </div>
                  {worstGame && worstGame.origIdx !== bestGame.origIdx && (
                    <div style={{flex:1,background:"rgba(244,67,54,0.07)",borderRadius:10,padding:"8px 12px",border:"1px solid rgba(244,67,54,0.15)"}}>
                      <div style={{fontSize:10,color:"#f44336",fontWeight:700,marginBottom:3}}>TOUGHEST GAME</div>
                      <div style={{fontSize:11,color:"#aaa"}}>{worstGame.w.date}</div>
                      <div style={{fontSize:15,color:"#ffd700",fontWeight:900,fontFamily:"'Bebas Neue',cursive"}}>{worstGame.w.rating}</div>
                      <div style={{fontSize:10,color:"#666"}}>⚽{worstGame.w.goals} 🎯{worstGame.w.assists}</div>
                    </div>
                  )}
                </div>
              )}
              {/* Year narrative */}
              <div style={{fontSize:12,color:"#888",lineHeight:1.6,fontStyle:"italic",
                background:"rgba(255,255,255,0.02)",borderRadius:10,padding:"10px 14px"}}>
                {generateYearNarrative(yr, yd, prevYd, yr===firstTrackedYear, yr===firstAnyYear, stats, player)}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}


// Untracked description generator
function generateUntrackedDesc(player, stats) {
  const wh = stats.weekHistory || [];
  const total = wh.length;
  const appOnly = wh.filter(w=>w.appearanceOnly).length;
  const tracked = total - appOnly;
  const trackedPct = total > 0 ? tracked / total : 0;
  const ratedGames = wh.filter(w=>w.rating !== null);
  const avgRtg = ratedGames.length > 0 ? (ratedGames.reduce((s,w)=>s+(w.rating||0),0)/ratedGames.length).toFixed(1) : null;
  const goals = stats.goals || 0;
  const assists = stats.assists || 0;
  const pos = player.defaultPosition || "attacker";
  const age = player.dob ? Math.floor((Date.now()-new Date(player.dob))/(365.25*24*3600*1000)) : null;
  const build = player.build || null;
  const height = player.height || null;
  let pickCount = 0;
  const rng = arr => pickStable(
    arr,
    "untrackedDesc",
    player?.id,
    total,
    tracked,
    goals,
    assists,
    pickCount++
  );

  if (trackedPct > 0.5 || total < 3) return null;

  // ── Mine all notes for recurring keywords/phrases ──
  // Collect all notes text from every entry
  const allNotes = wh.map(w=>(w.notes||"").toLowerCase()).filter(Boolean);
  const notesFull = allNotes.join(" ");

  // Phrases to look for and their natural-language descriptions
  const PHRASE_PATTERNS = [
    { pattern:/outside of the boot/g,       desc:"likes to use the outside of the boot" },
    { pattern:/outside boot/g,           desc:"likes to use the outside of the boot" },
    { pattern:/long ball/g,                desc:"relies on the long ball" },
    { pattern:/hoofed?/g,               desc:"tends to hoof it rather than play it out" },
    { pattern:/pressed?/g,              desc:"presses high and works hard off the ball" },
    { pattern:/workrate|work rate/g, desc:"known for their work rate" },
    { pattern:/physical/g,              desc:"brings physicality to the game" },
    { pattern:/battled?/g,              desc:"battles hard throughout" },
    { pattern:/vocal/g,                 desc:"vocal on the pitch" },
    { pattern:/leader/g,                desc:"a natural leader on the pitch" },
    { pattern:/skill|skilled?/g,   desc:"shows skill in tight spaces" },
    { pattern:/dribbl/g,                  desc:"comfortable taking players on" },
    { pattern:/gave.{0,8}ball away|giving.{0,8}ball away/g, desc:"can be prone to giving the ball away" },
    { pattern:/sloppy/g,                desc:"inconsistent with ball retention" },
    { pattern:/important block/g,          desc:"comes up with important blocks" },
    { pattern:/intercepti/g,              desc:"reads the game well and intercepts" },
    { pattern:/clean sheet/g,           desc:"part of some solid defensive outings" },
    { pattern:/clinical/g,              desc:"clinical when the chance comes" },
    { pattern:/wasteful/g,              desc:"can be wasteful in front of goal" },
    { pattern:/composed/g,              desc:"composed under pressure" },
    { pattern:/late run/g,                desc:"makes late runs into the box" },
    { pattern:/set.?piece/g,           desc:"involved in set pieces" },
    { pattern:/flair/g,                 desc:"not afraid to try something different" },
  ];

  // Count occurrences across all notes entries
  const recurring = [];
  PHRASE_PATTERNS.forEach(({pattern, desc}) => {
    let count = 0;
    allNotes.forEach(note => {
      const matches = note.match(pattern);
      if (matches) count += matches.length;
    });
    if (count >= 2) recurring.push({ desc, count });
  });
  // Sort by frequency, take top 2
  recurring.sort((a,b) => b.count - a.count);
  const topPatterns = recurring.slice(0, 2);

  const lines = [];

  // ── Opening — accurate game count ──
  if (tracked === 0) {
    lines.push(rng([
      `${total} appearance${total!==1?"s":""} in the books — but none of them tracked with stats. The commitment is clear; the detail isn't.`,
      `Shows up regularly — ${total} appearance${total!==1?"s":""} logged. But with no tracked games, the numbers don't tell the story. Only ${ratedGames.length > 0 ? ratedGames.length : "no"} game${ratedGames.length!==1?"s":""} rated, so take any rating with that in mind.`,
    ]));
  } else if (trackedPct < 0.25) {
    lines.push(
      `${total} appearance${total!==1?"s":""} in total — only ${tracked} with tracked data. That's not enough to form a full picture. What little is there might not reflect the full contribution across all those games.`
    );
  } else {
    lines.push(
      `${tracked} of ${total} games tracked in detail — a partial picture but enough to see some patterns.`
    );
  }

  // ── Rating context ──
  if (ratedGames.length === 1 && avgRtg) {
    lines.push(`Only one rated game on record — the ${avgRtg} rating is a starting point but nothing more. Doesn't reflect what's happened across the other ${total - 1} appearances.`);
  } else if (ratedGames.length >= 2 && ratedGames.length <= 4 && avgRtg) {
    const rtg = parseFloat(avgRtg);
    if (rtg >= 7.5)
      lines.push(`The few tracked games average ${avgRtg} — impressive when the data is there. The untracked games may well tell a similar story.`);
    else if (rtg >= 6.5)
      lines.push(`Averaging ${avgRtg} across ${ratedGames.length} rated games — decent, though more data is needed to be confident.`);
    else
      lines.push(`The ${ratedGames.length} rated games average ${avgRtg}. Hard to read much into it yet.`);
  } else if (ratedGames.length >= 5 && avgRtg) {
    const rtg = parseFloat(avgRtg);
    if (rtg >= 8.0)
      lines.push(`When the data is tracked it tells a clear story — ${avgRtg} average from ${ratedGames.length} rated games. The untracked appearances are worth keeping an eye on.`);
    else if (rtg >= 7.0)
      lines.push(`${ratedGames.length} rated games at ${avgRtg} — solid performances when tracked. The real tally across all ${total} appearances could be considerably higher.`);
    else if (rtg >= 6.0)
      lines.push(`Averaging ${avgRtg} across ${ratedGames.length} tracked games — a reasonable baseline, though the true picture needs more data.`);
    else
      lines.push(`The tracked games average ${avgRtg} — below the usual standard, though with limited data it's hard to draw firm conclusions.`);
  }

  // ── Recurring keyword patterns — what the notes reveal ──
  if (topPatterns.length > 0) {
    const patternDescs = topPatterns.map(p=>p.desc);
    if (patternDescs.length === 2)
      lines.push(`Across the notes that do exist, a couple of patterns stand out — ${patternDescs[0]}, and ${patternDescs[1]}.`);
    else
      lines.push(`The notes that do exist suggest this is someone who ${patternDescs[0]}.`);
  }

  // ── Position-specific insight ──
  if (tracked === 0) {
    if (pos === "attacker")
      lines.push("As an attacker with no tracked games, any goals or assists are completely off the record — the true output could be anything.");
    else if (pos === "playmaker")
      lines.push("A playmaker operating largely off the books — there are almost certainly assists and key moments buried in those unrecorded games.");
    else if (pos === "defender")
      lines.push("A defender who's shown up consistently — the defensive work across those appearances is entirely unrecorded but clearly there.");
  } else if (goals > 0 && tracked >= 2) {
    const projGoals = Math.round((goals/tracked) * total);
    if (projGoals > goals)
      lines.push(`${goals} goal${goals!==1?"s":""} from ${tracked} tracked game${tracked!==1?"s":""} — extrapolated across all ${total} appearances, the real total could be closer to ${projGoals}.`);
  }

  // ── Physical / age context ──
  const physiqueDesc = getPhysiqueDesc(height, build, age, pos, notesFull);
  if (physiqueDesc) lines.push(physiqueDesc);
  else if (age && age >= 40)
    lines.push(`At ${age}, still turning out regularly — that level of commitment across ${total} appearances says something in itself.`);
  else if (age && age <= 22)
    lines.push(`At ${age}, there's plenty of time for the full picture to develop.`);

  // ── Accolades ──
  if (stats.milestones && stats.milestones.length > 0) {
    const top = stats.milestones.find(m=>m.rarity==="obsidian"||m.rarity==="platinum") || stats.milestones[0];
    lines.push(`Already holds the ${top.label} accolade — so the data that does exist clearly tells a story.`);
  }

  // ── Closing ──
  lines.push(rng([
    "Worth tracking more consistently — there's clearly more to this player than the numbers currently show.",
    "The full picture is missing. What's there suggests it would be worth building on.",
    "More tracking needed — but the appearances alone show someone who keeps showing up.",
  ]));

  return lines.filter(Boolean).slice(0, 5).join(" ");
}


// Session detail modal
function SessionDetailModal({ w, weeks, allPlayers, player, stats, gameIndex=0, onClose, onEditMyStats }) {
  // Find the original week from weeks array by date + player
  const week = weeks && weeks.find(wk =>
    !wk.isSeason && wk.date === w.date &&
    wk.players.some(p => p.playerId === player.id)
  );

  const myEntry = week && week.players.find(p => p.playerId === player.id);

  // Teammates and opponents
  const teammates = week ? week.players
    .filter(p => p.playerId !== player.id && p.team === w.team)
    .map(p => ({ player: allPlayers.find(x => x.id === p.playerId), entry: p }))
    .filter(x => x.player)
    : [];
  const opponents = week ? week.players
    .filter(p => p.team && p.team !== w.team)
    .map(p => ({ player: allPlayers.find(x => x.id === p.playerId), entry: p }))
    .filter(x => x.player)
    : [];

  const resultColor = w.teamResult==="Win"?"#4caf50":w.teamResult==="Loss"?"#f44336":"#aaa";

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",
      zIndex:3000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"linear-gradient(135deg,#0a0a18,#10102a)",
        border:`1px solid ${resultColor}40`,
        borderRadius:20,padding:24,maxWidth:520,width:"100%",
        maxHeight:"85vh",overflowY:"auto",
        boxShadow:`0 24px 80px rgba(0,0,0,0.9), 0 0 40px ${resultColor}10`
      }}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
          <div>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:"#ffd700",letterSpacing:3}}>
              {w.date}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8,marginTop:4,flexWrap:"wrap"}}>
              {w.teamGoals>0 && w.conceded!==null && (
                <span style={{
                  fontSize:16,fontWeight:900,fontFamily:"'Bebas Neue',cursive",
                  color:resultColor,background:`${resultColor}15`,
                  borderRadius:8,padding:"2px 10px",border:`1px solid ${resultColor}40`
                }}>
                  {w.teamResult==="Win"?"W":w.teamResult==="Loss"?"L":"D"} {w.teamGoals}–{w.conceded}
                </span>
              )}
              {w.teamSide && w.teamSide!=="Equal" && (
                <span style={{fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:6,
                  background:w.teamSide==="Less"?"rgba(255,152,0,0.15)":"rgba(33,150,243,0.12)",
                  color:w.teamSide==="Less"?"#ff9800":"#64b5f6",
                  border:w.teamSide==="Less"?"1px solid rgba(255,152,0,0.3)":"1px solid rgba(33,150,243,0.25)"}}>
                  {w.teamSide==="Less"?"↓ Fewer players":"↑ More players"}
                </span>
              )}
            </div>
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5}}>
            <div style={{display:"flex",gap:6}}>
              {onEditMyStats && (
                <button onClick={onEditMyStats} style={{
                  background:"rgba(255,215,0,0.1)",border:"1px solid rgba(255,215,0,0.3)",
                  borderRadius:8,color:"#ffd700",cursor:"pointer",fontSize:12,
                  padding:"4px 11px",fontWeight:700,
                }}>✏️ Edit stats</button>
              )}
              <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",
                borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:13,padding:"4px 12px"}}>✕</button>
            </div>
            {week?.lastEdited && (
              <div style={{fontSize:10,color:"rgba(255,255,255,0.2)",fontStyle:"italic"}}>
                {(()=>{
                  const d = new Date(week.lastEdited);
                  const now = new Date();
                  const diffDays = Math.floor((now-d)/86400000);
                  if (diffDays === 0) return "edited today";
                  if (diffDays === 1) return "edited yesterday";
                  if (diffDays < 7) return `edited ${diffDays} days ago`;
                  return `edited ${d.getDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]} ${d.getFullYear()}`;
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Player stats for this session */}
        <div style={{background:"rgba(255,255,255,0.04)",borderRadius:12,padding:"12px 16px",marginBottom:14}}>
          <div style={{fontSize:10,color:"#555",letterSpacing:1,marginBottom:8}}>PLAYER STATS</div>
          <div style={{display:"flex",gap:16,flexWrap:"wrap",marginBottom:8}}>
            {[["⚽",w.goals,"Goals"],["🎯",w.assists,"Assists"],["🥇",w.matchWinGoal||0,"Win Goals"],["✨",w.flairMoment||0,"Flair"],["🙈",w.ownGoals||0,"Own Goals"],["🟡",w.penaltiesGiven||0,"Pens Given"]].map(([icon,val,lbl])=>val>0&&(
              <div key={lbl} style={{textAlign:"center"}}>
                <div style={{fontSize:18,fontWeight:900,color:"#ffd700"}}>{icon}{val}</div>
                <div style={{fontSize:9,color:"#555"}}>{lbl}</div>
              </div>
            ))}
            <div style={{textAlign:"center",marginLeft:"auto"}}>
              <div style={{fontSize:22,fontWeight:900,color:"#ffd700",fontFamily:"'Bebas Neue',cursive"}}>{w.rating}</div>
              <div style={{fontSize:9,color:"#555"}}>RATING</div>
            </div>
          </div>
          {/* Bad fouls */}
          {(myEntry?.badFouls||[]).length > 0 && (
            <div style={{marginTop:8,display:"flex",flexWrap:"wrap",gap:4}}>
              {(myEntry.badFouls||[]).map((f,i)=>(
                <span key={i} style={{fontSize:10,background:"rgba(255,87,34,0.15)",color:"#ff5722",
                  borderRadius:6,padding:"1px 8px",border:"1px solid rgba(255,87,34,0.3)"}}>
                  ⚠️ Bad foul{f.targetName?` on ${f.targetName}`:""}
                </span>
              ))}
            </div>
          )}
          {/* Goal type tags */}
          {(myEntry?.goalDetails||[]).filter(g=>g&&g.type&&g.type!=="normal").length > 0 && (
            <div style={{display:"flex",flexWrap:"wrap",gap:4,marginTop:6}}>
              {(myEntry.goalDetails||[]).map((g,i)=>g&&g.type&&g.type!=="normal"&&(
                <span key={i} style={{fontSize:10,background:"rgba(255,138,101,0.15)",color:"#ff8a65",
                  borderRadius:6,padding:"1px 7px",border:"1px solid rgba(255,138,101,0.25)"}}>
                  {GOAL_TYPES.find(t=>t.id===g.type)?.icon} Goal {i+1}: {GOAL_TYPES.find(t=>t.id===g.type)?.label||g.type}
                </span>
              ))}
            </div>
          )}
          {/* Flair tags */}
          {(myEntry?.flairDetails||[]).length > 0 && (
            <div style={{display:"flex",flexWrap:"wrap",gap:4,marginTop:4}}>
              {(myEntry.flairDetails||[]).map((f,i)=>{
                const tag = [...GOAL_TYPES,...PURE_FLAIR_TYPES].find(t=>t.id===f?.type);
                return tag ? (
                  <span key={i} style={{fontSize:10,background:"rgba(171,71,188,0.15)",color:"#ce93d8",
                    borderRadius:6,padding:"1px 7px",border:"1px solid rgba(171,71,188,0.25)"}}>
                    {tag.icon} {tag.label}
                  </span>
                ) : null;
              })}
            </div>
          )}
        </div>

        {/* Accolades unlocked this game */}
        {(()=>{
          const priorW = stats?.weekHistory?.slice(0, gameIndex) || [];
          const unlocked = getUnlockedAccolades(w, priorW);
          if (!unlocked.length) return null;
          return (
            <div style={{marginBottom:14}}>
              <div style={{fontSize:10,color:"#ffd700",letterSpacing:1,marginBottom:8,fontWeight:700}}>🏅 UNLOCKED THIS GAME</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {unlocked.map(m=>{
                  const r = RARITY[m.rarity]||RARITY.bronze;
                  return (
                    <div key={m.id} title={m.desc} style={{
                      display:"flex",alignItems:"center",gap:6,padding:"5px 10px",
                      background:`${r.color}18`,borderRadius:10,
                      border:`1px solid ${r.color}40`,cursor:"default"
                    }}>
                      <span style={{fontSize:16}}>{m.badge}</span>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,color:r.color}}>{m.label}</div>
                        <div style={{fontSize:9,color:"#555"}}>{r.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Match report */}
        <div style={{fontSize:12,color:"#888",lineHeight:1.6,fontStyle:"italic",
          background:"rgba(255,255,255,0.02)",borderRadius:10,padding:"10px 14px",marginBottom:14}}>
          {matchReport(w, {
            week, allPlayers, player,
            priorHistory: stats?.weekHistory?.slice(0, gameIndex) || [],
            gameIndex: gameIndex,
            seasonHistory: stats?.seasonHistory || [],
            playstyleLabel: stats?.playstyle?.label || "",
            ...(gameIndex === (stats?.weekHistory?.length ?? 0) - 1 ? { careerGoals: stats?.goals ?? null, careerAssists: stats?.assists ?? null } : {}),
          })}
        </div>

        {/* Game description */}
        {w.matchDesc && (
          <div style={{marginBottom:14}}>
            <div style={{fontSize:10,color:"#555",letterSpacing:1,marginBottom:6}}>GAME DESCRIPTION</div>
            <div style={{fontSize:12,color:"#666",lineHeight:1.5,background:"rgba(255,255,255,0.02)",
              borderRadius:8,padding:"8px 12px"}}>
              <HighlightedDesc desc={w.matchDesc}/>
            </div>
          </div>
        )}

        {/* Player notes — shown fully here */}
        {w.notes && (
          <div style={{marginBottom:14}}>
            <div style={{fontSize:10,color:"#555",letterSpacing:1,marginBottom:6}}>PLAYER NOTES</div>
            <div style={{fontSize:12,color:"#888",lineHeight:1.5,background:"rgba(255,255,255,0.02)",
              borderRadius:8,padding:"8px 12px",fontStyle:"italic"}}>
              <HighlightedNotes notes={w.notes}/>
            </div>
          </div>
        )}

        {/* Who else played */}
        {(teammates.length > 0 || opponents.length > 0) && (
          <div>
            <div style={{fontSize:10,color:"#555",letterSpacing:1,marginBottom:10}}>WHO PLAYED</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {teammates.length > 0 && (
                <div>
                  <div style={{fontSize:10,color:w.team==="red"?"#f44336":"#2196f3",
                    fontWeight:700,letterSpacing:1,marginBottom:6}}>
                    {w.team==="red"?"🟥":"🟦"} TEAMMATES
                  </div>
                  {teammates.map(({player:p,entry:e})=>(
                    <div key={p.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
                      marginBottom:5,fontSize:11}}>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <PlayerAvatar player={p} size={20}/>
                        <span style={{color:"#aaa"}}>{p.name}</span>
                      </div>
                      <span style={{color:"#555",fontSize:10}}>
                        {e.goals||0}G {e.assists||0}A
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {opponents.length > 0 && (
                <div>
                  <div style={{fontSize:10,
                    color:w.team==="red"?"#2196f3":"#f44336",
                    fontWeight:700,letterSpacing:1,marginBottom:6}}>
                    {w.team==="red"?"🟦":"🟥"} OPPOSITION
                  </div>
                  {opponents.map(({player:p,entry:e})=>(
                    <div key={p.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
                      marginBottom:5,fontSize:11}}>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <PlayerAvatar player={p} size={20}/>
                        <span style={{color:"#666"}}>{p.name}</span>
                      </div>
                      <span style={{color:"#555",fontSize:10}}>
                        {e.goals||0}G {e.assists||0}A
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// HISTORY TAB COMPONENT
// Clean entry cards + click to open SessionDetailModal
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// Get accolades unlocked in a specific game
// priorHistory = weekHistory entries BEFORE this game
// ─────────────────────────────────────────────
function getUnlockedAccolades(w, priorHistory) {
  if (!w || w.appearanceOnly) return [];
  const priorW = priorHistory || [];
  const priorGoals   = priorW.reduce((s,h)=>s+(h.goals||0),0);
  const priorAssists = priorW.reduce((s,h)=>s+(h.assists||0),0);
  const priorGames   = priorW.filter(h=>!h.appearanceOnly).length;
  const priorWins    = priorW.filter(h=>h.teamResult==="Win").length;
  const priorErrors  = priorW.reduce((s,h)=>s+(h.errLeadToGoal||0),0);
  const priorMW      = priorW.reduce((s,h)=>s+(h.matchWinGoal||0),0);
  const priorFlair   = priorW.reduce((s,h)=>s+(h.flairMoment||0),0);
  const priorBlocks  = priorW.reduce((s,h)=>s+(h.defBlock||0),0);
  const priorBSG     = Math.max(...priorW.map(h=>h.goals||0), 0);
  const ratedPrior   = priorW.filter(h=>h.rating!==null&&!h.appearanceOnly);
  const priorAvgRtg  = ratedPrior.length ? ratedPrior.reduce((s,h)=>s+h.rating,0)/ratedPrior.length : 0;

  const hadBefore = new Set(
    ACCOLADES.filter(m=>m.check(priorGames,priorGoals,priorAssists,priorWins,priorErrors,priorMW,priorFlair,priorBlocks,priorAvgRtg,priorBSG)).map(m=>m.id)
  );

  const nowGoals   = priorGoals   + (w.goals||0);
  const nowAssists = priorAssists + (w.assists||0);
  const nowGames   = priorGames   + 1;
  const nowWins    = priorWins    + (w.teamResult==="Win"?1:0);
  const nowErrors  = priorErrors  + (w.errLeadToGoal||0);
  const nowMW      = priorMW      + (w.matchWinGoal||0);
  const nowFlair   = priorFlair   + (w.flairMoment||0);
  const nowBlocks  = priorBlocks  + (w.defBlock||0);
  const nowBSG     = Math.max(priorBSG, w.goals||0);
  const ratedNow   = [...ratedPrior, ...(w.rating?[{rating:w.rating}]:[])];
  const nowAvgRtg  = ratedNow.length ? ratedNow.reduce((s,h)=>s+h.rating,0)/ratedNow.length : 0;

  return ACCOLADES.filter(m =>
    !hadBefore.has(m.id) &&
    m.check(nowGames,nowGoals,nowAssists,nowWins,nowErrors,nowMW,nowFlair,nowBlocks,nowAvgRtg,nowBSG)
  );
}


// Full player modal
function PlayerModal({ player, stats, weeks, allPlayers, onClose, onEdit, playerAbsences={}, onShowAbsences, onEditWeekForPlayer }) {
  const [tab,setTab]     = useState("history");
  const [statTab,setStatTab] = useState("individual");
  const attributeMode = getPlayerAttributeMode(player || {});
  const attributeSummary = attributeMode === "advanced" ? getAttributeSummary(player || {}) : null;
  const recentFormEntries = getRecentFormEntries(stats);
  const recentResultEntries = getRecentResultEntries(stats, 20);
  const recentRatings = recentFormEntries.map((entry) => entry.rating).filter((rating) => typeof rating === "number");
  const recentAvg = recentRatings.length ? recentRatings.reduce((sum, rating) => sum + rating, 0) / recentRatings.length : null;
  const expectedImpact = getExpectedImpactValue(stats, attributeSummary);
  const formStatus = getFormStatus(recentAvg, expectedImpact);
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"linear-gradient(135deg,#0f0f1a,#1a1a2e)",border:"1px solid rgba(255,215,0,0.25)",
        borderRadius:20,padding:32,maxWidth:860,width:"100%",maxHeight:"88vh",overflowY:"auto",
        boxShadow:"0 20px 80px rgba(0,0,0,0.9)"
      }}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20}}>
          <div style={{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:8}}>
            {/* Avatar + edit pencil stacked */}
            <div style={{display:"none",position:"relative",flexShrink:0}}>
              {onEdit && (
                <button onClick={e=>{e.stopPropagation();onEdit(player);onClose();}}
                  style={{
                    position:"absolute",bottom:-4,right:-4,
                    background:"#1a1a2e",border:"1px solid #333",
                    borderRadius:"50%",width:22,height:22,
                    cursor:"pointer",fontSize:11,color:"#888",
                    display:"flex",alignItems:"center",justifyContent:"center",
                    lineHeight:1,padding:0,
                  }}
                  title="Edit player">✏️</button>
              )}
            </div>
            {/* Name + badges */}
            <div>
              <div style={{display:"none",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:34,color:"#ffd700",letterSpacing:3}}>{player.name}</div>
                {onEdit && (
                  <button onClick={e=>{e.stopPropagation();onEdit(player);onClose();}}
                    style={{background:"none",border:"none",cursor:"pointer",fontSize:11,color:"#888",padding:"2px 6px",lineHeight:1,fontWeight:700,letterSpacing:1}}
                    title="Edit player">EDIT</button>
                )}
                {stats.games > 0 && (
                  <span title={stats.experienceBadge.desc} style={{
                    fontSize:12,padding:"3px 10px",borderRadius:10,fontWeight:700,
                    background:`${stats.experienceBadge.color}20`,color:stats.experienceBadge.color,
                    border:`1px solid ${stats.experienceBadge.color}44`
                  }}>{stats.experienceBadge.badge} {stats.experienceBadge.label}</span>
                )}
              </div>
              {stats.games > 0 && (
                <span title={stats.experienceBadge.desc} style={{
                  width:"fit-content",fontSize:12,padding:"3px 10px",borderRadius:10,fontWeight:700,
                  background:`${stats.experienceBadge.color}20`,color:stats.experienceBadge.color,
                  border:`1px solid ${stats.experienceBadge.color}44`
                }}>{stats.experienceBadge.badge} {stats.experienceBadge.label}</span>
              )}
              <div style={{display:"none",gap:8,alignItems:"center",marginTop:4,flexWrap:"wrap"}}>
                {false && <PosBadge pos={player.defaultPosition} size="normal"/>}
                {onEdit && (
                  <button onClick={e=>{e.stopPropagation();onEdit(player);onClose();}}
                    style={{background:"none",border:"1px solid #333",cursor:"pointer",fontSize:11,color:"#aaa",padding:"5px 9px",lineHeight:1,fontWeight:700,letterSpacing:1,borderRadius:8}}
                    title="Edit player">EDIT</button>
                )}
                <span style={{color:"#555",fontSize:12}}>Since {player.joinedYear}{stats.spanYears>0?" · "+stats.spanYears.toFixed(1)+"yr tracked":""}{stats.joinYearsAgo>0&&stats.joinYearsAgo-stats.spanYears>=2?" ("+stats.joinYearsAgo.toFixed(1)+"yr total)":""}</span>
              </div>

            </div>
          </div>
          <button onClick={onClose} style={{background:"none",border:"1px solid #333",color:"#888",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:18}}>✕</button>
        </div>

        {attributeMode !== "advanced" && (
          <div style={{
            display:"flex",
            alignItems:"center",
            justifyContent:"space-between",
            gap:14,
            marginBottom:20,
            padding:"14px 16px",
            background:"rgba(255,255,255,0.04)",
            border:"1px solid rgba(255,255,255,0.08)",
            borderRadius:16,
          }}>
            <div style={{display:"flex",alignItems:"center",gap:14,minWidth:0}}>
              <PlayerAvatar player={player} size={72}/>
              <div style={{minWidth:0}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:34,color:"#ffd700",letterSpacing:3,lineHeight:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                  {player.name}
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center",marginTop:6,flexWrap:"wrap"}}>
                  <PosBadge pos={player.defaultPosition} size="normal"/>
                  <span style={{color:"#555",fontSize:12}}>Since {player.joinedYear}{stats.spanYears>0?" · "+stats.spanYears.toFixed(1)+"yr tracked":""}{stats.joinYearsAgo>0&&stats.joinYearsAgo-stats.spanYears>=2?" ("+stats.joinYearsAgo.toFixed(1)+"yr total)":""}</span>
                </div>
              </div>
              <div style={{display:"flex",gap:10,alignItems:"center",marginTop:6,flexWrap:"wrap"}}>
                <span style={{color:"#666",fontSize:12}}>Since {player.joinedYear}{stats.spanYears>0?" · "+stats.spanYears.toFixed(1)+"yr tracked":""}{stats.joinYearsAgo>0&&stats.joinYearsAgo-stats.spanYears>=2?" ("+stats.joinYearsAgo.toFixed(1)+"yr total)":""}</span>
                {onEdit && (
                  <button onClick={e=>{e.stopPropagation();onEdit(player);onClose();}}
                    style={{background:"linear-gradient(135deg,#ffec9e,#d8a92e)",border:"1px solid rgba(255,215,112,0.7)",cursor:"pointer",fontSize:11,color:"#352508",padding:"6px 12px",lineHeight:1,fontWeight:900,letterSpacing:0.8,borderRadius:10,boxShadow:"0 8px 18px rgba(216,169,46,0.24)"}}
                    title="Edit player">EDIT PLAYER</button>
                )}
              </div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:38,color:stats.avgRating?"#fff":"#444",lineHeight:1}}>
                {stats.avgRating || "—"}
              </div>
              <div style={{fontSize:11,color:"#888",letterSpacing:1,fontWeight:700}}>
                {getAvgRatingLabel(stats)}
              </div>
            </div>
          </div>
        )}

        {attributeMode === "advanced" && (
        <>
        <div style={{
          display:"flex",
          alignItems:"center",
          justifyContent:"space-between",
          gap:12,
          marginBottom:16,
          padding:"12px 14px",
          background:"rgba(255,255,255,0.04)",
          border:"1px solid rgba(255,255,255,0.08)",
          borderRadius:14,
          flexWrap:"wrap"
        }}>
          <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",minWidth:0}}>
            <PosBadge pos={player.defaultPosition} size="normal"/>
            <span style={{color:"#888",fontSize:12}}>Since {player.joinedYear}{stats.spanYears>0?" · "+stats.spanYears.toFixed(1)+"yr tracked":""}{stats.joinYearsAgo>0&&stats.joinYearsAgo-stats.spanYears>=2?" ("+stats.joinYearsAgo.toFixed(1)+"yr total)":""}</span>
          </div>
          {onEdit && (
            <button onClick={e=>{e.stopPropagation();onEdit(player);onClose();}}
              style={{background:"linear-gradient(135deg,#ffec9e,#d8a92e)",border:"1px solid rgba(255,215,112,0.7)",cursor:"pointer",fontSize:11,color:"#352508",padding:"7px 13px",lineHeight:1,fontWeight:900,letterSpacing:0.8,borderRadius:10,boxShadow:"0 8px 18px rgba(216,169,46,0.24)"}}
              title="Edit player">EDIT PLAYER</button>
          )}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"296px minmax(0,1fr)",gap:18,alignItems:"start",marginBottom:20}}>
          <div style={{display:"grid",gap:12}}>
            <FifaAttributeCard
              player={player}
              attributeSummary={attributeSummary}
              size="large"
              avgRating={stats.avgRating}
              avgRatingLabel={getAvgRatingLabel(stats)}
            />
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:"12px 14px"}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10}}>
                <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"10px 12px"}}>
                  <div style={{fontSize:10,color:"#666",fontWeight:700,letterSpacing:1,marginBottom:6}}>LAST 5 AVG</div>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:30,lineHeight:1,color:recentAvg != null ? getRatingHeatColor(recentAvg) : "#ffd700"}}>
                    {recentAvg != null ? recentAvg.toFixed(1) : "â€”"}
                  </div>
                </div>
                <div style={{background:formStatus.bg,border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"10px 12px"}}>
                  <div style={{fontSize:10,color:"#666",fontWeight:700,letterSpacing:1,marginBottom:6}}>FORM STATUS</div>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,lineHeight:1,color:formStatus.color}}>
                    {formStatus.label}
                  </div>
                </div>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10,paddingTop:10,borderTop:"1px solid rgba(255,255,255,0.07)",gap:10}}>
                <div style={{fontSize:10,color:"#666",fontWeight:700,letterSpacing:1}}>EXPECTED IMPACT</div>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#bdbdbd",letterSpacing:1}}>
                  {expectedImpact.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
          <div style={{display:"grid",gap:12}}>
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:"12px 14px"}}>
              <div style={{fontSize:11,color:"#666",fontWeight:700,letterSpacing:1,marginBottom:10}}>LAST 5 RESULTS</div>
              <RecentResultsStrip entries={recentFormEntries} allEntries={recentResultEntries}/>
            </div>
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:"12px 14px"}}>
              <div style={{fontSize:11,color:"#666",fontWeight:700,letterSpacing:1,marginBottom:10}}>RECENT FORM</div>
              <RecentFormChart entries={recentFormEntries}/>
            </div>
            <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,padding:"12px 14px"}}>
              <div style={{fontSize:11,color:"#666",fontWeight:700,letterSpacing:1,marginBottom:8}}>KNOWN FOR</div>
              {player.attributes?.length
                ? <KnownForChips attributes={player.attributes}/>
                : <div style={{fontSize:12,color:"#666"}}>No standout traits yet — the attribute numbers are still fairly balanced.</div>}
            </div>
          </div>
        </div>
        </>
        )}
        {attributeMode === "basic" && (
          <div style={{marginBottom:20}}>
            <BasicAttributePanel attributes={player.attributes || []} negativeAttributes={player.negativeAttributes || []} />
          </div>
        )}

        {/* Playstyle banner */}
        <div style={{
          background:`${stats.playstyle.color}12`,border:`1px solid ${stats.playstyle.color}33`,
          borderRadius:14,padding:"14px 18px",marginBottom:20,display:"flex",alignItems:"center",gap:16
        }}>
          <span style={{fontSize:36}}>{stats.playstyle.icon}</span>
          <div>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:stats.playstyle.color,letterSpacing:2}}>{stats.playstyle.label}</div>
            <div style={{fontSize:13,color:"#888",marginTop:2}}>
              {(()=>{
                const wh = stats.weekHistory||[];
                const total = wh.length;
                const appOnly = wh.filter(w=>w.appearanceOnly).length;
                const trackedPct = total > 0 ? (total-appOnly)/total : 1;
                if (total >= 3 && trackedPct < 0.5) {
                  const desc = generateUntrackedDesc(player, stats);
                  if (desc) return desc;
                }
                return stats.playstyle.desc;
              })()}
            </div>
          </div>
          {/* Rating + Position breakdown */}
          <div style={{marginLeft:"auto",display:"flex",flexDirection:"column",gap:8,alignItems:"flex-end",flexShrink:0}}>
            {/* Rating — tinted box, colour reflects score, shiny for 9+ */}
            {false && stats.avgRating != null && (()=>{
              const r = stats.avgRating;
              const isPlatinum = r >= 10;
              const isGold     = r >= 9 && r < 10;
              const ratingColor = r >= 8.5 ? "#ffd700" : r >= 7.5 ? "#ffb300" : r >= 6.5 ? "#81c784" : r >= 5.5 ? "#64b5f6" : r >= 4.5 ? "#ff9800" : "#f44336";
              const isApprox = (()=>{const wh=stats.weekHistory||[];const tr=wh.filter(w=>!w.appearanceOnly).length;return wh.length>0&&tr/wh.length<0.5;})();
              const shimmerStyle = isPlatinum ? {
                background:"linear-gradient(135deg,rgba(220,230,255,0.12),rgba(180,210,255,0.08),rgba(255,255,255,0.14))",
                border:"1px solid rgba(200,220,255,0.5)",
                boxShadow:"0 0 12px rgba(200,220,255,0.25), inset 0 1px 0 rgba(255,255,255,0.2)",
              } : isGold ? {
                background:"linear-gradient(135deg,rgba(255,215,0,0.15),rgba(255,180,0,0.08),rgba(255,230,100,0.18))",
                border:"1px solid rgba(255,215,0,0.55)",
                boxShadow:"0 0 10px rgba(255,215,0,0.2), inset 0 1px 0 rgba(255,230,100,0.3)",
              } : {
                background:`${ratingColor}12`,
                border:`1px solid ${ratingColor}30`,
              };
              const numColor = isPlatinum
                ? "linear-gradient(135deg,#c8d8ff,#e8f0ff,#a0c0ff)"
                : isGold
                  ? "linear-gradient(135deg,#ffd700,#ffe066,#ffaa00)"
                  : null;
              return (
                <div style={{borderRadius:10,padding:"8px 12px",textAlign:"right",...shimmerStyle}}>
                  {numColor ? (
                    <div style={{
                      fontFamily:"'Bebas Neue',cursive",fontSize:32,letterSpacing:1,lineHeight:1,
                      background:numColor,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
                      backgroundClip:"text",
                    }}>{r}</div>
                  ) : (
                    <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:32,color:ratingColor,letterSpacing:1,lineHeight:1}}>{r}</div>
                  )}
                  <div style={{fontSize:9,letterSpacing:1,fontWeight:700,marginTop:2,
                    color: isPlatinum ? "rgba(200,220,255,0.6)" : isGold ? "rgba(255,215,0,0.6)" : `${ratingColor}88`}}>
                    {isPlatinum ? "✦ PERFECT RATING" : isGold ? "✦ AVG RATING" : isApprox ? "AVG RATING ~" : "AVG RATING"}
                  </div>
                  <div style={{marginTop:6,fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#f0e4b8",lineHeight:1}}>{attributeSummary?.overall ?? "—"}</div>
                  <div style={{fontSize:9,color:"#9a8f69",letterSpacing:1,fontWeight:700}}>PLAYER OVR</div>
                </div>
              );
            })()}
            {/* Position breakdown — bar + chips grouped together */}
            {(()=>{
              const total = POSITIONS.reduce((s,p)=>s+(stats.positionCounts[p]||0),0);
              if (total === 0) return null;
              const dominant = POSITIONS.reduce((a,b)=>(stats.positionCounts[b]||0)>(stats.positionCounts[a]||0)?b:a,"attacker");
              const mismatch = dominant !== player.defaultPosition && (stats.positionCounts[dominant]||0) > (stats.positionCounts[player.defaultPosition]||0);
              return (
                <div style={{display:"flex",flexDirection:"column",gap:5,alignItems:"flex-end",marginTop:4}}>
                  {/* Bar sits directly above the chips it represents */}
                  <div style={{display:"flex",gap:2,height:4,width:140,borderRadius:4,overflow:"hidden"}}>
                    {POSITIONS.map(p=>{
                      const pct = total ? ((stats.positionCounts[p]||0)/total)*100 : 0;
                      return pct > 0 ? <div key={p} style={{flex:pct,background:POS_META[p].color,opacity:0.7}}/> : null;
                    })}
                  </div>
                  <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"flex-end"}}>
                    {POSITIONS.filter(p=>(stats.positionCounts[p]||0)>0).map(p => {
                      const count = stats.positionCounts[p];
                      const abbr = POS_META[p].label.slice(0,3).toUpperCase();
                      const isPrimary = p === dominant;
                      return (
                        <div key={p} style={{
                          display:"flex",alignItems:"center",gap:4,
                          background:isPrimary?`${POS_META[p].color}18`:"rgba(255,255,255,0.04)",
                          borderRadius:7,padding:"3px 8px",
                          border:`1px solid ${isPrimary?POS_META[p].color+"44":"rgba(255,255,255,0.06)"}`,
                        }}>
                          <span style={{fontSize:11}}>{POS_META[p].icon}</span>
                          <span style={{fontSize:11,fontWeight:700,color:"#fff"}}>{count}</span>
                          <span style={{fontSize:9,color:"#555",fontWeight:600}}>as {abbr}</span>
                        </div>
                      );
                    })}
                  </div>
                  {mismatch && (
                    <div style={{fontSize:10,color:"#ffb74d",textAlign:"right",maxWidth:160,lineHeight:1.4}}>
                      ⚠️ Mainly plays {POS_META[dominant].label} despite {POS_META[player.defaultPosition].label} role
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Stats grid — Individual / Team tabs */}
        {(()=>{
          const b=player.dob?new Date(player.dob):null,now=new Date();
          const age=b?now.getFullYear()-b.getFullYear()-(now<new Date(now.getFullYear(),b.getMonth(),b.getDate())?1:0):null;
          const ts=stats.teamStats||{};
          const presenceStats=stats.presenceStats||{};
          const statCell = (k,v,highlight) => (
            <div key={k} style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"12px 8px",textAlign:"center"}}>
              <div style={{fontSize:11,color:"#888",marginBottom:4}}>{k}</div>
              <div style={{fontSize:20,fontWeight:800,color:highlight||"#ffd700"}}>{v??'—'}</div>
            </div>
          );
          const formatDiff = (value) => value > 0 ? `+${value}` : `${value || 0}`;
          const contextCard = (label, value, subtitle, accent) => (
            <div style={{
              background:"rgba(255,255,255,0.04)",
              borderRadius:12,
              padding:"12px 10px",
              border:`1px solid ${accent}22`,
              textAlign:"center"
            }}>
              <div style={{fontSize:10,color:"#888",letterSpacing:1,marginBottom:6}}>{label}</div>
              <div style={{fontSize:22,fontWeight:800,color:accent,marginBottom:4}}>{formatDiff(value)}</div>
              <div style={{fontSize:11,color:"#cfcfcf"}}>{subtitle}</div>
            </div>
          );
          return (
            <div style={{marginBottom:20}}>
              {/* Sub-tab toggle */}
              <div style={{display:"flex",gap:0,marginBottom:12,background:"rgba(255,255,255,0.04)",borderRadius:10,padding:3,width:"fit-content"}}>
                {[["individual","👤 Individual"],["team","👥 Team"]].map(([k,l])=>(
                  <button key={k} onClick={()=>setStatTab(k)} style={{
                    padding:"6px 18px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
                    background:statTab===k?"rgba(255,215,0,0.15)":"none",
                    color:statTab===k?"#ffd700":"#555",
                    outline:"none"
                  }}>{l}</button>
                ))}
              </div>

              {statTab==="individual" && (
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
                  {[["⚽ Goals",stats.goals],["🎯 Assists",stats.assists],["🎮 Games",stats.games],["⭐ Avg Rtg",stats.avgRating],
                    ["📈 GpG",stats.gpg],["🎪 ApG",stats.apg],["🔥 GIpG",stats.gipg],["✨ Flairs",stats.flairs],
                    ["🥇 Win Goals",stats.matchWins],["❌ Errors",stats.errors],["🛡 Blocks",stats.blocks],
                    ["📅 Span",stats.spanYears>0?stats.spanYears.toFixed(1)+"yr":"—"],
                    ["⏱️ Last Seen",stats.inactivity?Math.round(stats.monthsInactive)+"mo ago":"Active"],
                    ...(age!==null?[["🎂 Age",age+"y"]]:[] ),
                    ...(player.height?[["📏 Height",player.height+"cm"]]:[]),
                    ...(player.build?[["💪 Build",player.build]]:[]),
                  ].map(([k,v])=>statCell(k,v))}
                  {/* Missed weeks count — clickable */}
                  {onShowAbsences && (() => {
                    const missedCount = weeks.filter(w=>!w.isSeason&&w.date&&!w.players?.some(p=>p.playerId===player.id)).length;
                    if (missedCount === 0) return null;
                    return (
                      <div onClick={()=>onShowAbsences(player)}
                        style={{background:"rgba(255,152,0,0.08)",border:"1px solid rgba(255,152,0,0.2)",
                          borderRadius:10,padding:"12px 8px",textAlign:"center",cursor:"pointer",
                          transition:"background 0.15s"}}
                        onMouseEnter={e=>e.currentTarget.style.background="rgba(255,152,0,0.15)"}
                        onMouseLeave={e=>e.currentTarget.style.background="rgba(255,152,0,0.08)"}
                      >
                        <div style={{fontSize:11,color:"#ff9800",marginBottom:4}}>📅 Missed</div>
                        <div style={{fontSize:20,fontWeight:800,color:"#ff9800"}}>{missedCount}</div>
                        <div style={{fontSize:9,color:"#ff9800",opacity:0.6}}>tap to view</div>
                      </div>
                    );
                  })()}
                  {/* Individual single-game record */}
                  {stats.bestSingleGame>0&&(
                    <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"12px 8px",textAlign:"center"}}>
                      <div style={{fontSize:11,color:"#888",marginBottom:4}}>
                        ⚽ Most Goals in Single Game
                      </div>
                      <div style={{fontSize:20,fontWeight:800,color:"#ffd700"}}>
                        {stats.bestSingleGame}{stats.bestSingleGame>=6?" 🎩🎩":stats.bestSingleGame>=4?" 🎩⚽":stats.bestSingleGame>=3?" 🎩":""}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {statTab==="team" && (
                <div>
                  {ts.ctxGames===0
                    ? <div style={{color:"#555",textAlign:"center",padding:20,fontSize:13}}>No team context data yet — needs to be assigned to a team in match sessions.</div>
                    : <>
                      {/* Tracking window notice */}
                      {(()=>{
                        const fmt = d => { if(!d) return "?"; const dt=new Date(d); return `${dt.getDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getMonth()]} ${dt.getFullYear()}`; };
                        const totalGames = stats.games || 0;
                        const untracked = totalGames - ts.ctxGames;
                        return (
                          <div style={{background:"rgba(255,193,7,0.07)",border:"1px solid rgba(255,193,7,0.2)",borderRadius:10,padding:"10px 14px",marginBottom:12,fontSize:11,color:"#888",lineHeight:1.6}}>
                            <span style={{color:"#ffc107",fontWeight:700}}>📊 Tracked from {fmt(ts.firstTrackedDate)}</span>
                            {ts.lastTrackedDate&&ts.lastTrackedDate!==ts.firstTrackedDate&&<span> → {fmt(ts.lastTrackedDate)}</span>}
                            <span style={{display:"block",marginTop:2}}>
                              Stats cover <span style={{color:"#fff",fontWeight:700}}>{ts.ctxGames} of {totalGames} total games</span>
                              {untracked>0&&<span style={{color:"#555"}}> — {untracked} game{untracked!==1?"s":""} played before team tracking began are excluded</span>}
                            </span>
                          </div>
                        );
                      })()}
                      {/* Record row */}
                      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:8}}>
                        {statCell("🏆 Wins",    ts.wins,    "#4caf50")}
                        {statCell("❌ Losses",  ts.losses,  "#f44336")}
                        {statCell("🤝 Draws",   ts.draws,   "#888")}
                      </div>
                      {/* Goals row */}
                      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:8}}>
                        {statCell("⚽ Goals For",  ts.gf)}
                        {statCell("🛡 Goals Against", ts.ga)}
                        {statCell("↕️ Goal Diff",  (ts.gd>=0?"+":"")+ts.gd, ts.gd>0?"#4caf50":ts.gd<0?"#f44336":"#888")}
                        {statCell("📊 Win Rate",   ts.winRate!==null?ts.winRate+"%":"—", ts.winRate>=60?"#4caf50":ts.winRate>=40?"#ffd700":"#f44336")}
                      </div>
                      {(presenceStats.timelineMatches > 0 || presenceStats.absent?.games > 0) && (
                        <div style={{marginBottom:8}}>
                          <div style={{fontSize:10,color:"#555",letterSpacing:1,marginBottom:6}}>PITCH CONTEXT</div>
                          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
                            {contextCard(
                              "On Pitch GD",
                              presenceStats.onPitch?.gd || 0,
                              `${presenceStats.onPitch?.gf || 0} GF • ${presenceStats.onPitch?.ga || 0} GA`,
                              (presenceStats.onPitch?.gd || 0) > 0 ? "#4caf50" : (presenceStats.onPitch?.gd || 0) < 0 ? "#f44336" : "#9e9e9e"
                            )}
                            {contextCard(
                              "Off Pitch GD",
                              presenceStats.offPitch?.gd || 0,
                              `${presenceStats.offPitch?.gf || 0} GF • ${presenceStats.offPitch?.ga || 0} GA`,
                              (presenceStats.offPitch?.gd || 0) > 0 ? "#81c784" : (presenceStats.offPitch?.gd || 0) < 0 ? "#ff8a65" : "#9e9e9e"
                            )}
                            {contextCard(
                              "Absent GD",
                              presenceStats.absent?.gd || 0,
                              `${presenceStats.absent?.games || 0} match${(presenceStats.absent?.games || 0) !== 1 ? "es" : ""}`,
                              (presenceStats.absent?.gd || 0) > 0 ? "#4fc3f7" : (presenceStats.absent?.gd || 0) < 0 ? "#ef5350" : "#9e9e9e"
                            )}
                          </div>
                          {presenceStats.unresolvedGoalsFor > 0 || presenceStats.unresolvedGoalsAgainst > 0 ? (
                            <div style={{fontSize:10,color:"#888",lineHeight:1.5,marginTop:8}}>
                              Some subbed periods are only partly split so far, because {presenceStats.unresolvedGoalsFor + presenceStats.unresolvedGoalsAgainst} goal{presenceStats.unresolvedGoalsFor + presenceStats.unresolvedGoalsAgainst !== 1 ? "s" : ""} in those matches still have no usable minute in commentary.
                            </div>
                          ) : (
                            <div style={{fontSize:10,color:"#666",lineHeight:1.5,marginTop:8}}>
                              On/off splits come from the match timeline. Rolling subs switch back to on-pitch tracking as soon as the player returns.
                            </div>
                          )}
                        </div>
                      )}
                      {/* Team composition */}
                      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:8}}>
                        {statCell("⚖️ Equal Teams",    ts.equalPlayers)}
                        {statCell("📉 Fewer Players",  ts.lessPlayers,  ts.lessPlayers>0?"#ff9800":"#ffd700")}
                        {statCell("📈 More Players",   ts.morePlayers,  ts.morePlayers>0?"#4fc3f7":"#ffd700")}
                      </div>
                      {/* Awards */}
                      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:8}}>
                        {statCell("🎮 Tracked Games",  ts.ctxGames)}
                        {statCell("🏅 Best on Team",   ts.bestOnTeam,  ts.bestOnTeam>0?"#ce93d8":"#ffd700")}
                        {statCell("🎖️ Player of Game", ts.playerOfGame, ts.playerOfGame>0?"#ffd700":"#ffd700")}
                      </div>
                      {/* Records */}
                      {(ts.biggestWin||ts.biggestLoss||ts.mostScored||ts.mostConceded) && (
                        <div style={{marginBottom:8}}>
                          <div style={{fontSize:10,color:"#555",letterSpacing:1,marginBottom:6}}>RECORDS</div>
                          <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8}}>
                            {ts.biggestWin&&statCell("🏆 Biggest Win",   ts.biggestWin,   "#4caf50")}
                            {ts.biggestLoss&&statCell("💔 Biggest Loss",  ts.biggestLoss,  "#f44336")}
                            {ts.mostScored!==null&&(
                              <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"12px 8px",textAlign:"center"}}>
                                <div style={{fontSize:10,color:"#888",marginBottom:4}}>
                                  ⚽ Most Scored in Single Game
                                  <span style={{display:"block",fontSize:9,color:"rgba(255,255,255,0.25)",marginTop:1}}>team</span>
                                </div>
                                <div style={{fontSize:20,fontWeight:800,color:"#ffd700"}}>{ts.mostScored}</div>
                              </div>
                            )}
                            {ts.mostConceded!==null&&(
                              <div style={{background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"12px 8px",textAlign:"center"}}>
                                <div style={{fontSize:10,color:"#888",marginBottom:4}}>
                                  🛡 Most Conceded in Single Game
                                  <span style={{display:"block",fontSize:9,color:"rgba(255,255,255,0.25)",marginTop:1}}>team</span>
                                </div>
                                <div style={{fontSize:20,fontWeight:800,color:"#f44336"}}>{ts.mostConceded}</div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      {/* Contribution bar */}
                      {stats.avgContrib!==null && (
                        <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"14px 18px",marginTop:4}}>
                          <div style={{fontSize:11,color:"#888",marginBottom:8,letterSpacing:1}}>AVERAGE TEAM CONTRIBUTION</div>
                          {(()=>{
                            const tier=stats.avgContrib>=70?"carried":stats.avgContrib>=50?"dominant":stats.avgContrib>=30?"key":stats.avgContrib>=15?"contributor":"low";
                            const labels={carried:"Carried",dominant:"Dominant",key:"Key Role",contributor:"Contributor",low:"Low Impact"};
                            return <ContribBar pct={stats.avgContrib} label={labels[tier]} tier={tier}/>;
                          })()}
                        </div>
                      )}
                    </>
                  }
                </div>
              )}
            </div>
          );
        })()}

        {/* Tabs */}
        <div style={{display:"flex",gap:4,marginBottom:16,flexWrap:"wrap"}}>
          {[["history","📅 Session History"],["years","📅 Years"],["accolades","🏅 Accolades"],["teammates","🤝 Teammates"],["rivals","⚔️ Opponents"]].map(([k,l])=>(
            <button key={k} onClick={()=>setTab(k)} style={{
              padding:"7px 14px",borderRadius:8,border:"none",cursor:"pointer",fontSize:13,
              background:tab===k?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.05)",
              color:tab===k?"#ffd700":"#888",
              borderBottom:tab===k?"2px solid #ffd700":"2px solid transparent"
            }}>{l}</button>
          ))}
        </div>

        {tab==="history" && (
          <HistoryTab stats={stats} weeks={weeks} allPlayers={allPlayers} player={player} onEditWeekForPlayer={onEditWeekForPlayer}/>
        )}



        {tab==="accolades" && (
          <div>
            {(!stats.milestones || stats.milestones.length===0) && (
              <div style={{color:"#555",fontSize:12,textAlign:"center",padding:30}}>No accolades yet — keep playing and the achievements will come.</div>
            )}
            {["obsidian","platinum","gold","silver","bronze"].map(rarity=>{
              const list=(stats.milestones||[]).filter(m=>m.rarity===rarity);
              if(!list.length) return null;
              const r=RARITY[rarity];
              return (
                <div key={rarity} style={{marginBottom:16}}>
                  <div style={{fontSize:10,fontWeight:700,color:r.color,letterSpacing:2,marginBottom:8,
                    textShadow:`0 0 8px ${r.glow}`}}>{r.label.toUpperCase()}</div>
                  <div style={{display:"flex",flexDirection:"column",gap:6}}>
                    {list.map(m=>(
                      <div key={m.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",
                        background:`${r.color}0d`,borderRadius:12,border:`1px solid ${r.color}30`,
                        boxShadow:`0 0 12px ${r.glow}`}}>
                        <span style={{fontSize:24,flexShrink:0}}>{m.badge}</span>
                        <div>
                          <div style={{fontWeight:700,fontSize:13,color:r.color}}>{m.label}</div>
                          <div style={{fontSize:11,color:"#666",marginTop:2,lineHeight:1.5}}>{m.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab==="years" && (
          <YearsTab
            yearlyBreakdown={stats.yearlyBreakdown||[]}
            weekHistory={stats.weekHistory||[]}
            player={player}
            weeks={weeks}
            allPlayers={allPlayers}
          />
        )}

        {tab==="teammates" && (
          <div>
            <div style={{color:"#666",fontSize:12,marginBottom:14}}>Who {player.name} has been on the <span style={{color:"#4fc3f7"}}>same team</span> with most</div>
            {stats.togetherList.length===0&&<div style={{color:"#555",textAlign:"center",padding:20}}>No team data yet</div>}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {stats.togetherList.map(({player:p,count},i)=>(
                <div key={p.id} style={{display:"flex",alignItems:"center",gap:14,background:"rgba(79,195,247,0.06)",border:"1px solid rgba(79,195,247,0.15)",borderRadius:12,padding:"12px 16px"}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#4fc3f7",width:24}}>{i+1}</div>
                  <span style={{fontSize:28}}>{p.emoji}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:16}}>{p.name}</div>
                    <div style={{fontSize:12,color:"#888"}}>Same team {count} time{count!==1?"s":""}</div>
                  </div>
                  <div style={{background:"rgba(79,195,247,0.15)",borderRadius:8,padding:"6px 14px",fontWeight:900,fontSize:20,color:"#4fc3f7",fontFamily:"'Bebas Neue',cursive"}}>{count}x</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==="rivals" && (
          <div>
            <div style={{color:"#666",fontSize:12,marginBottom:14}}>Who {player.name} has faced on <span style={{color:"#f48fb1"}}>opposite teams</span> most</div>
            {stats.againstList.length===0&&<div style={{color:"#555",textAlign:"center",padding:20}}>No team data yet</div>}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {stats.againstList.map(({player:p,count},i)=>(
                <div key={p.id} style={{display:"flex",alignItems:"center",gap:14,background:"rgba(244,143,177,0.06)",border:"1px solid rgba(244,143,177,0.15)",borderRadius:12,padding:"12px 16px"}}>
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#f48fb1",width:24}}>{i+1}</div>
                  <span style={{fontSize:28}}>{p.emoji}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:16}}>{p.name}</div>
                    <div style={{fontSize:12,color:"#888"}}>Faced {count} time{count!==1?"s":""}</div>
                  </div>
                  <div style={{background:"rgba(244,143,177,0.15)",borderRadius:8,padding:"6px 14px",fontWeight:900,fontSize:20,color:"#f48fb1",fontFamily:"'Bebas Neue',cursive"}}>{count}x</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



export { PlayerModal, SessionDetailModal };

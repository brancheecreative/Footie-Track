import React, { Suspense, lazy, useMemo, useState } from 'react';
import { getGoalsConceded, defBoost, getContrib, calcRating } from '../constants';
import { calcSeasonRating } from '../utils/helpers';
import { buildCompetitiveSeasonInsights } from '../services/competitiveSeasonInsights';
import { getPlayerCommentaryText } from '../utils/commentary';
import { FootballLoadingState, PosBadge, ContribBar } from './SharedUI';

function lazyNamed(factory, exportName) {
  return lazy(() =>
    factory().then(module => ({
      default: module[exportName],
    }))
  );
}

const CommentaryFeed = lazyNamed(() => import('./SessionCommentary'), 'CommentaryFeed');
const ExpandedCommentaryModal = lazyNamed(() => import('./SessionCommentary'), 'ExpandedCommentaryModal');
const SessionPitchView = lazyNamed(() => import('./SessionPitchView'), 'SessionPitchView');

function getCompetitiveSideMeta(week, competitiveConfig, team) {
  if (!competitiveConfig) {
    return team === "red"
      ? { name: "Red", color: "#f44336", badge: "🟥" }
      : { name: "Blue", color: "#2196f3", badge: "🟦" };
  }
  if (team === "red") {
    return {
      name: competitiveConfig.team?.name || "Our Team",
      color: competitiveConfig.team?.color || "#f44336",
      badge: competitiveConfig.team?.badge || "🛡️",
    };
  }
  const opponent = (competitiveConfig.opponents || []).find((entry) =>
    (week?.opponentId && entry.id === week.opponentId)
    || (!week?.opponentId && week?.opponent && entry.name === week.opponent)
  );
  return {
    name: opponent?.name || week?.opponent || competitiveConfig.opponent?.name || "Opposition",
    color: opponent?.color || competitiveConfig.opponent?.color || "#2196f3",
    badge: opponent?.badge || competitiveConfig.opponent?.badge || "🛡️",
  };
}

function getCompetitiveOpponentMeta(competitiveConfig, opponentId) {
  return (competitiveConfig?.opponents || []).find((entry) => String(entry.id) === String(opponentId || '')) || null;
}

function OtherMatchDayScores({ week, competitiveConfig }) {
  const fixtures = Array.isArray(week?.otherFixtures) ? week.otherFixtures : [];

  if (!fixtures.length) {
    return (
      <div style={{borderRadius:16,border:"1px solid rgba(255,255,255,0.08)",background:"rgba(255,255,255,0.03)",padding:14}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#fff",letterSpacing:2,marginBottom:6}}>OTHER SCORES</div>
        <div style={{color:"#77807e",fontSize:12,lineHeight:1.55}}>
          No other league fixtures were logged for this match day yet.
        </div>
      </div>
    );
  }

  return (
    <div style={{borderRadius:16,border:"1px solid rgba(255,255,255,0.08)",background:"rgba(255,255,255,0.03)",padding:14}}>
      <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:17,color:"#fff",letterSpacing:2,marginBottom:7}}>OTHER SCORES</div>
      <div style={{display:"flex",flexDirection:"column",gap:7}}>
        {fixtures.map((fixture, index) => {
          const home = getCompetitiveOpponentMeta(competitiveConfig, fixture.homeOpponentId);
          const away = getCompetitiveOpponentMeta(competitiveConfig, fixture.awayOpponentId);
          const homeName = home?.name || "Home Team";
          const awayName = away?.name || "Away Team";
          const homeBadge = home?.badge || "🛡️";
          const awayBadge = away?.badge || "🛡️";
          const homeColor = home?.color || "#8be28b";
          const awayColor = away?.color || "#8bd3ff";
          const homeScore = fixture.homeScore ?? 0;
          const awayScore = fixture.awayScore ?? 0;
          return (
            <div key={fixture.id || index} style={{borderRadius:11,border:"1px solid rgba(255,255,255,0.07)",background:"rgba(255,255,255,0.03)",padding:"8px 10px"}}>
              <div style={{fontSize:8,color:"#687270",fontWeight:800,letterSpacing:1,marginBottom:5}}>FIXTURE {index + 1}</div>
              <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto minmax(0,1fr)",gap:7,alignItems:"center"}}>
                <div style={{minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,justifyContent:"flex-start"}}>
                    <span style={{fontSize:13}}>{homeBadge}</span>
                    <span style={{color:homeColor,fontWeight:800,fontSize:11,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{homeName}</span>
                  </div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:7,padding:"4px 8px",borderRadius:9,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.06)"}}>
                  <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#fff",lineHeight:1}}>{homeScore}</span>
                  <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:11,color:"#56615e"}}>-</span>
                  <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#fff",lineHeight:1}}>{awayScore}</span>
                </div>
                <div style={{minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,justifyContent:"flex-end"}}>
                    <span style={{color:awayColor,fontWeight:800,fontSize:11,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{awayName}</span>
                    <span style={{fontSize:13}}>{awayBadge}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatchdayOverlayShell({ title, subtitle = '', onClose, children }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 2300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 980, maxHeight: 'calc(100vh - 40px)', overflowY: 'auto', borderRadius: 24, border: '1px solid rgba(255,255,255,0.08)', background: 'linear-gradient(180deg, rgba(17,19,32,0.98), rgba(12,14,24,0.98))', padding: 22, boxShadow: '0 28px 70px rgba(0,0,0,0.46)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', marginBottom: 18 }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, color: '#fff', letterSpacing: 2 }}>{title}</div>
            {subtitle ? <div style={{ color: '#91a29a', fontSize: 13, marginTop: 4 }}>{subtitle}</div> : null}
          </div>
          <button onClick={onClose} style={{ width: 38, height: 38, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontSize: 18 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function RoundTableSnapshotModal({ week, competitiveConfig, roundSnapshot, onClose }) {
  if (!week || !roundSnapshot) return null;
  return (
    <MatchdayOverlayShell
      title="Match Day Table"
      subtitle={`Table at the end of ${week.date || 'this round'} — this snapshot is tied to that specific match day.`}
      onClose={onClose}
    >
      <div style={{ display: 'grid', gap: 18 }}>
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 20, color: '#ffd700', letterSpacing: 2 }}>ROUND RESULTS</div>
          {(roundSnapshot.fixtures || []).map((fixture) => (
            <div key={fixture.id} style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: fixture.isPrimary ? 'rgba(255,215,0,0.06)' : 'rgba(255,255,255,0.03)', padding: '12px 14px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)', gap: 10, alignItems: 'center' }}>
              <div style={{ color: fixture.isPrimary ? (competitiveConfig?.team?.color || '#69d77d') : '#d9ebe0', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fixture.homeTeamName}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)' }}>
                <span style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 22, color: '#fff' }}>{fixture.homeScore ?? '-'}</span>
                <span style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 12, color: '#586560' }}>-</span>
                <span style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 22, color: '#fff' }}>{fixture.awayScore ?? '-'}</span>
              </div>
              <div style={{ color: fixture.isPrimary ? getCompetitiveSideMeta(week, competitiveConfig, 'blue').color : '#d9ebe0', fontWeight: 800, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fixture.awayTeamName}</div>
            </div>
          ))}
        </div>

        <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 16 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 22, color: '#fff', letterSpacing: 2, marginBottom: 12 }}>ROUND TABLE</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
              <thead>
                <tr style={{ color: '#74847d', fontSize: 11, letterSpacing: 1 }}>
                  <th style={{ textAlign: 'left', padding: '0 0 8px' }}>#</th>
                  <th style={{ textAlign: 'left', padding: '0 0 8px' }}>TEAM</th>
                  {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'PTS'].map((label) => (
                    <th key={label} style={{ textAlign: 'center', padding: '0 0 8px' }}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(roundSnapshot.table || []).map((row) => (
                  <tr key={row.id} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '10px 0', color: row.isOurs ? '#ffd700' : '#9fb3aa', fontWeight: 800 }}>{row.position}</td>
                    <td style={{ padding: '10px 0', color: row.isOurs ? '#fff' : '#d8e7df', fontWeight: row.isOurs ? 800 : 700 }}>{row.badge} {row.name}</td>
                    {[row.played, row.wins, row.draws, row.losses, row.goalsFor, row.goalsAgainst, row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference, row.points].map((value, index) => (
                      <td key={`${row.id}-${index}`} style={{ textAlign: 'center', color: '#c7d5ce', fontSize: 13 }}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </MatchdayOverlayShell>
  );
}

function buildCompetitiveHeadToHead(competitions, teamMeta, targetWeek) {
  if (!targetWeek) return null;
  const targetOpponentId = targetWeek.opponentId ? String(targetWeek.opponentId) : null;
  const targetOpponentName = targetWeek.opponent || '';
  const rows = [];
  let opponentMeta = null;

  (competitions || []).forEach((competition) => {
    (competition?.seasons || []).forEach((season) => {
      if (!opponentMeta) {
        opponentMeta = (season?.opponents || []).find((opponent) => (
          targetOpponentId
            ? String(opponent?.id || '') === targetOpponentId
            : targetOpponentName && opponent?.name === targetOpponentName
        )) || opponentMeta;
      }
      (season?.matchdays || []).forEach((matchday) => {
        const sameOpponent = targetOpponentId
          ? String(matchday?.opponentId || '') === targetOpponentId
          : targetOpponentName && matchday?.opponent === targetOpponentName;
        if (!sameOpponent) return;
        const ourScore = Number.isFinite(Number(matchday?.redScore)) ? Number(matchday.redScore) : null;
        const oppScore = Number.isFinite(Number(matchday?.blueScore)) ? Number(matchday.blueScore) : null;
        const result = ourScore === null || oppScore === null ? '—' : ourScore > oppScore ? 'Win' : ourScore < oppScore ? 'Loss' : 'Draw';
        rows.push({
          id: matchday.id,
          competitionName: competition?.name || 'Competition',
          seasonName: season?.name || 'Season',
          date: matchday?.date || '',
          opponentName: matchday?.opponent || targetOpponentName || 'Opponent',
          ourScore,
          oppScore,
          result,
        });
      });
    });
  });

  rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')));

  const summary = rows.reduce((acc, row) => {
    if (row.ourScore !== null && row.oppScore !== null) {
      acc.played += 1;
      acc.goalsFor += row.ourScore;
      acc.goalsAgainst += row.oppScore;
      if (row.result === 'Win') acc.wins += 1;
      else if (row.result === 'Loss') acc.losses += 1;
      else if (row.result === 'Draw') acc.draws += 1;
    }
    return acc;
  }, { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 });

  return {
    teamName: teamMeta?.name || 'Our Team',
    teamBadge: teamMeta?.badge || '🛡️',
    teamColor: teamMeta?.color || '#69d77d',
    opponentName: targetOpponentName || rows[0]?.opponentName || 'Opponent',
    opponentBadge: opponentMeta?.badge || '🛡️',
    opponentColor: opponentMeta?.color || '#8bd3ff',
    rows,
    summary,
  };
}

function HeadToHeadModal({ data, onClose }) {
  if (!data) return null;
  return (
    <MatchdayOverlayShell
      title="Head-To-Head"
      subtitle={`${data.teamName} vs ${data.opponentName} across all recorded seasons.`}
      onClose={onClose}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(120px,0.7fr) minmax(0,1fr)', gap: 14, alignItems: 'center' }}>
            <div style={{ display: 'grid', justifyItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 28 }}>{data.teamBadge}</span>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: 16 }}>{data.teamName}</span>
              </div>
              <div style={{ minWidth: 78, padding: '10px 18px', borderRadius: 999, background: data.teamColor, color: '#fff', textAlign: 'center', fontFamily: "'Bebas Neue',cursive", fontSize: 32, lineHeight: 1 }}>{data.summary.wins}</div>
              <div style={{ color: '#dfe9e4', fontWeight: 800, fontSize: 15 }}>Wins</div>
            </div>

            <div style={{ display: 'grid', justifyItems: 'center', gap: 10 }}>
              <div style={{ width: 74, height: 74, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Bebas Neue',cursive", fontSize: 34, color: '#fff', lineHeight: 1 }}>
                {data.summary.draws}
              </div>
              <div style={{ color: '#dfe9e4', fontWeight: 800, fontSize: 15 }}>Draws</div>
            </div>

            <div style={{ display: 'grid', justifyItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: 16 }}>{data.opponentName}</span>
                <span style={{ fontSize: 28 }}>{data.opponentBadge}</span>
              </div>
              <div style={{ minWidth: 78, padding: '10px 18px', borderRadius: 999, background: data.opponentColor, color: '#fff', textAlign: 'center', fontFamily: "'Bebas Neue',cursive", fontSize: 32, lineHeight: 1 }}>{data.summary.losses}</div>
              <div style={{ color: '#dfe9e4', fontWeight: 800, fontSize: 15 }}>Wins</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          {[
            ['Played', data.summary.played],
            ['Goals For', data.summary.goalsFor],
            ['Goals Against', data.summary.goalsAgainst],
          ].map(([label, value]) => (
            <div key={label} style={{ borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: '#7f9088', fontWeight: 800, letterSpacing: 1 }}>{label.toUpperCase()}</div>
              <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: '#fff', lineHeight: 1, marginTop: 6 }}>{value}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          {data.rows.length === 0 ? (
            <div style={{ borderRadius: 16, border: '1px dashed rgba(255,255,255,0.12)', padding: 18, color: '#93a59d' }}>
              No previous meetings with this team have been recorded yet.
            </div>
          ) : data.rows.map((row) => (
            <div key={row.id} style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: '14px 16px', display: 'grid', gridTemplateColumns: '140px minmax(0, 1fr) 130px', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#8ca098', fontSize: 13, fontWeight: 700 }}>{row.date || 'No date'}</div>
              <div style={{ display: 'grid', gap: 5, justifyItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#fff', fontWeight: 800, width: '100%', justifyContent: 'center' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180, textAlign: 'right' }}>{data.teamName}</span>
                  <span style={{ fontSize: 18 }}>{data.teamBadge}</span>
                  <span style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, lineHeight: 1 }}>{row.ourScore ?? '-'}</span>
                  <span style={{ color: '#6d7a75', fontFamily: "'Bebas Neue',cursive", fontSize: 14 }}>-</span>
                  <span style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, lineHeight: 1 }}>{row.oppScore ?? '-'}</span>
                  <span style={{ fontSize: 18 }}>{data.opponentBadge}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>{row.opponentName}</span>
                </div>
              </div>
              <div style={{ justifySelf: 'end', textAlign: 'right' }}>
                <div style={{ color: '#d9e6e0', fontWeight: 700, fontSize: 13 }}>{row.competitionName}</div>
                <div style={{ color: '#8ca098', fontSize: 12, marginTop: 4 }}>{row.seasonName}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </MatchdayOverlayShell>
  );
}

function InlineFeatureLoadingFallback({ label }) {
  return <FootballLoadingState label={`Loading ${label}`} compact={true} />;
}

function hasSessionPitchData(week) {
  return Boolean(
    week &&
    !week.isSeason &&
    Array.isArray(week.players) &&
    week.players.some((player) => player.team === "red" || player.team === "blue")
  );
}

function SessionsTab({
  players,
  weeks,
  onOpenPlayer,
  onOpenImport,
  onOpenAddWeek,
  onOpenAddSeason,
  onEditSeason,
  onEditWeek,
  onOpenWeekPlayerEditor,
  setConfirm,
  deleteWeek,
  title = "SESSIONS",
  subtitle = "All sessions recorded",
  addLabel = "+ ADD SESSION",
  showImportButton = true,
  showAddSeasonOption = true,
  competitiveConfig = null,
  competitiveSeason = null,
  competitiveCompetitions = [],
}) {
  const [selectedWeeks, setSelWeeks] = useState(new Set());
  const [addMenuOpen, setAddMenu] = useState(false);
  const [expandedCommentaryWeek, setExpandedCommentaryWeek] = useState(null);
  const [competitiveOverlay, setCompetitiveOverlay] = useState(null);

  const sortDate = (week) => week.isSeason
    ? new Date(`${week.seasonLabel || "1970"}-12-31`)
    : new Date(week.date || "1970-01-01");
  const sorted = [...weeks].sort((a, b) => sortDate(b) - sortDate(a));

  return (
    <>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:selectedWeeks.size>0?10:24}}>
        <div>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:32,color:"#fff",letterSpacing:3}}>{title}</div>
          <div style={{color:"#666",fontSize:13}}>{subtitle}</div>
        </div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={onOpenImport} style={{padding:"10px 18px",background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:12,color:"#aaa",fontWeight:700,cursor:"pointer",fontSize:14}}>📥 Import Stats</button>
          <div style={{position:"relative"}}>
            <div style={{display:"flex",borderRadius:12,overflow:"hidden",boxShadow:"0 2px 12px rgba(0,0,0,0.4)"}}>
              <button
                onClick={() => { onOpenAddWeek(); setAddMenu(false); }}
                style={{padding:"10px 18px",background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2,borderRight:"1px solid rgba(0,0,0,0.15)"}}
              >
                {addLabel}
              </button>
              <button
                onClick={() => setAddMenu((open) => !open)}
                style={{padding:"10px 14px",background:"linear-gradient(135deg,#ffaa00,#ff8800)",border:"none",color:"#000",cursor:"pointer",fontSize:16,fontWeight:900,transition:"background 0.15s"}}
              >
                {addMenuOpen ? "▴" : "▾"}
              </button>
            </div>
            {addMenuOpen && (
              <>
                <div onClick={() => setAddMenu(false)} style={{position:"fixed",inset:0,zIndex:199}}/>
                <div style={{position:"absolute",top:"calc(100% + 6px)",right:0,background:"#0f0f1a",border:"1px solid rgba(255,215,0,0.25)",borderRadius:12,overflow:"hidden",zIndex:200,minWidth:220,boxShadow:"0 8px 32px rgba(0,0,0,0.7)"}}>
                  <button
                    onClick={() => { onOpenAddWeek(); setAddMenu(false); }}
                    style={{display:"flex",alignItems:"center",gap:12,width:"100%",padding:"14px 16px",background:"none",border:"none",color:"#fff",cursor:"pointer",fontSize:14,textAlign:"left",borderBottom:"1px solid rgba(255,255,255,0.06)"}}
                    onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,215,0,0.08)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                  >
                    <span style={{fontSize:20}}>📅</span>
                    <div>
                      <div style={{fontWeight:700}}>Match Day</div>
                      <div style={{fontSize:11,color:"#666"}}>Full game stats</div>
                    </div>
                  </button>
                  <button
                    onClick={() => { onOpenAddSeason(); setAddMenu(false); }}
                    style={{display:"flex",alignItems:"center",gap:12,width:"100%",padding:"14px 16px",background:"none",border:"none",color:"#fff",cursor:"pointer",fontSize:14,textAlign:"left"}}
                    onMouseEnter={(e) => e.currentTarget.style.background = "rgba(171,71,188,0.12)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                  >
                    <span style={{fontSize:20}}>📊</span>
                    <div>
                      <div style={{fontWeight:700}}>Season Stats</div>
                      <div style={{fontSize:11,color:"#666"}}>Bulk totals · 0.4× rating weight</div>
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16,minHeight:36}}>
        <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",userSelect:"none"}}>
          <input
            type="checkbox"
            checked={sorted.length>0 && selectedWeeks.size===sorted.length}
            ref={el=>{ if(el) el.indeterminate = selectedWeeks.size>0 && selectedWeeks.size<sorted.length; }}
            onChange={e=>setSelWeeks(e.target.checked ? new Set(sorted.map(w=>w.id)) : new Set())}
            style={{width:16,height:16,cursor:"pointer",accentColor:"#ffd700"}}
          />
          <span style={{fontSize:13,color:"#666"}}>
            {selectedWeeks.size===0 ? "Select all" : selectedWeeks.size===sorted.length ? `All ${sorted.length} selected` : `${selectedWeeks.size} selected`}
          </span>
        </label>
        {selectedWeeks.size>0 && (
          <button
            onClick={() => setConfirm({
              title:"Delete Selected",
              message:`Permanently delete ${selectedWeeks.size} week${selectedWeeks.size!==1?"s":""}? This can't be undone.`,
              danger:true,
              onConfirm:()=>{
                selectedWeeks.forEach(id=>deleteWeek(id));
                setSelWeeks(new Set());
                setConfirm(null);
              }
            })}
            style={{display:"flex",alignItems:"center",gap:6,padding:"6px 14px",background:"rgba(244,67,54,0.15)",border:"1px solid rgba(244,67,54,0.4)",borderRadius:8,color:"#f44336",cursor:"pointer",fontWeight:700,fontSize:13}}
          >
            🗑️ Delete {selectedWeeks.size}
          </button>
        )}
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:16}}>
        {sorted.map((week) => {
          if (week.isSeason) {
            return (
              <div key={week.id} style={{background:"linear-gradient(135deg,#1a0a2e,#120a20)",border:`1px solid ${selectedWeeks.has(week.id)?"rgba(255,215,0,0.4)":"rgba(171,71,188,0.3)"}`,borderRadius:16,padding:"18px 22px",transition:"border-color 0.15s"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <input
                      type="checkbox"
                      checked={selectedWeeks.has(week.id)}
                      onChange={e=>{setSelWeeks(prev=>{const next=new Set(prev); e.target.checked ? next.add(week.id) : next.delete(week.id); return next;});}}
                      onClick={e=>e.stopPropagation()}
                      style={{width:16,height:16,cursor:"pointer",accentColor:"#ffd700",flexShrink:0}}
                    />
                    <span style={{fontSize:20}}>📊</span>
                    <div>
                      <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#ce93d8",letterSpacing:2}}>{week.seasonLabel || "Season Stats"}</div>
                      <div style={{fontSize:11,color:"#666"}}>Season totals</div>
                    </div>
                    <button onClick={() => onEditSeason(week)} style={{marginLeft:8,background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:7,padding:"4px 9px",cursor:"pointer",color:"#888",fontSize:12}}>✏️</button>
                    <button
                      onClick={() => setConfirm({
                        title:"Delete Season Entry",
                        message:`Remove "${week.seasonLabel}" stats? This can't be undone.`,
                        danger:true,
                        onConfirm:()=>{ deleteWeek(week.id); setConfirm(null); }
                      })}
                      style={{marginLeft:4,background:"rgba(244,67,54,0.1)",border:"1px solid rgba(244,67,54,0.3)",borderRadius:7,padding:"4px 9px",cursor:"pointer",color:"#f44336",fontSize:12}}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
                  {week.players.map((weekPlayer) => {
                    const player = players.find((p) => p.id === weekPlayer.playerId);
                    if (!player) return null;
                    const gpg = weekPlayer.gamesInEntry ? (weekPlayer.goals / weekPlayer.gamesInEntry).toFixed(2) : 0;
                    const apg = weekPlayer.gamesInEntry ? (weekPlayer.assists / weekPlayer.gamesInEntry).toFixed(2) : 0;
                    const rating = calcSeasonRating(+gpg, +apg);
                    return (
                      <div key={weekPlayer.playerId} style={{opacity:weekPlayer.appearanceOnly?0.5:1,background:"rgba(171,71,188,0.08)",border:"1px solid rgba(171,71,188,0.2)",borderRadius:12,padding:"12px 16px",minWidth:160}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                          <span style={{fontSize:20}}>{player.emoji}</span>
                          <span style={{fontWeight:700,fontSize:14}}>{player.name}</span>
                          <span style={{marginLeft:"auto",fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#ce93d8"}}>{rating}</span>
                        </div>
                        <div style={{fontSize:12,color:"#888"}}>🎮{weekPlayer.gamesInEntry} ⚽{weekPlayer.goals} 🎯{weekPlayer.assists}</div>
                        <div style={{fontSize:11,color:"#666",marginTop:2}}>{gpg} GpG · {apg} ApG</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }

          const red = week.players.filter((player) => player.team === "red");
          const blue = week.players.filter((player) => player.team === "blue");
          const unassigned = week.players.filter((player) => !player.team);
          const hasTeams = red.length > 0 || blue.length > 0;
          const redMeta = getCompetitiveSideMeta(week, competitiveConfig, "red");
          const blueMeta = getCompetitiveSideMeta(week, competitiveConfig, "blue");
          const teamMetaBySide = { red: redMeta, blue: blueMeta };
          const matchdayActions = competitiveConfig ? [
            { id: 'commentary', label: 'Commentary', disabled: !Array.isArray(week.commentary) || week.commentary.length === 0 },
            { id: 'table', label: 'Table', disabled: !competitiveSeason },
            { id: 'head', label: 'Head-To-Head', disabled: !(week.opponentId || week.opponent) },
          ] : [];

          const renderRow = (weekPlayer) => {
            const player = players.find((p) => p.id === weekPlayer.playerId);
            if (!player) return null;
            const isAppearance = weekPlayer.appearanceOnly;
            const conceded = getGoalsConceded(weekPlayer, week.players);
            const rating = isAppearance ? null : calcRating({
              ...weekPlayer,
              matchDesc: week.matchDesc || '',
              commentaryText: getPlayerCommentaryText(week.commentary, { id: weekPlayer.playerId, name: player.name }),
            }, conceded);
            const contrib = isAppearance ? { pct:null } : getContrib(weekPlayer.goals, weekPlayer.assists, weekPlayer.teamGoals);
            const def = isAppearance ? { boost:0, label:"" } : defBoost(conceded);

            return (
              <div key={weekPlayer.playerId} onClick={() => onOpenPlayer(player)} style={{background:isAppearance?"rgba(255,255,255,0.02)":"rgba(255,255,255,0.03)",borderRadius:10,padding:"12px 14px",cursor:"pointer",opacity:isAppearance?0.6:1,borderLeft:`3px solid ${isAppearance?"#444":weekPlayer.teamResult==="Win"?"#4caf50":weekPlayer.teamResult==="Loss"?"#f44336":"#888"}`}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
                  <span style={{fontSize:20}}>{player.emoji}</span>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <span style={{fontWeight:700,fontSize:14}}>{player.name}</span>
                      <PosBadge pos={weekPlayer.position || player.defaultPosition}/>
                      {isAppearance && <span style={{fontSize:10,color:"#555",background:"rgba(255,255,255,0.05)",borderRadius:4,padding:"1px 6px"}}>no stats</span>}
                    </div>
                    <div style={{fontSize:12,color:"#888",marginTop:2}}>
                      {isAppearance ? (
                        <span style={{color:"#555",fontStyle:"italic"}}>Appearance only</span>
                      ) : (
                        <>
                          ⚽{weekPlayer.goals} 🎯{weekPlayer.assists}
                          {weekPlayer.teamGoals>0 && <span style={{color:"#555"}}> / {weekPlayer.teamGoals} scored · {conceded!==null?conceded:"?"} conceded</span>}
                          {weekPlayer.flairMoment>0 && ` ✨${weekPlayer.flairMoment}`}
                          {weekPlayer.matchWinGoal>0 && " 🥇"}
                        </>
                      )}
                    </div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    {isAppearance ? (
                      <div style={{fontSize:11,color:"#555"}}>—</div>
                    ) : (
                      <>
                        <div style={{fontWeight:900,color:"#ffd700",fontSize:18,fontFamily:"'Bebas Neue',cursive"}}>{rating}</div>
                        <div style={{fontSize:10,color:weekPlayer.teamResult==="Win"?"#4caf50":weekPlayer.teamResult==="Loss"?"#f44336":"#888"}}>{weekPlayer.teamResult}</div>
                      </>
                    )}
                  </div>
                </div>
                {!isAppearance && (
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                    {contrib.pct!==null && <ContribBar pct={contrib.pct} label={contrib.label} tier={contrib.tier} size="small"/>}
                    {conceded!==null && def.boost>0 && (
                      <div style={{fontSize:11,color:conceded===0?"#4fc3f7":conceded<=2?"#81c784":"#ffb74d",fontWeight:700}}>
                        🛡 {def.label} <span style={{color:"#4fc3f7"}}>+{def.boost}</span>
                      </div>
                    )}
                  </div>
                )}
                {weekPlayer.notes && <div style={{fontSize:11,color:"#666",fontStyle:"italic",marginTop:4}}>"{weekPlayer.notes}"</div>}
              </div>
            );
          };

          return (
            <div key={week.id} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:`1px solid ${selectedWeeks.has(week.id)?"rgba(255,215,0,0.4)":"rgba(255,255,255,0.07)"}`,borderRadius:16,padding:"20px 22px",transition:"border-color 0.15s"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <input
                    type="checkbox"
                    checked={selectedWeeks.has(week.id)}
                    onChange={e=>{setSelWeeks(prev=>{const next=new Set(prev); e.target.checked ? next.add(week.id) : next.delete(week.id); return next;});}}
                    onClick={e=>e.stopPropagation()}
                    style={{width:16,height:16,cursor:"pointer",accentColor:"#ffd700",flexShrink:0}}
                  />
                  <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#ffd700",letterSpacing:2}}>📅 {week.date}</div>
                  <button onClick={() => onEditWeek(week)} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:7,padding:"4px 9px",cursor:"pointer",color:"#888",fontSize:12}}>✏️ Edit</button>
                  <button
                    onClick={() => setConfirm({
                      title:"Delete Week",
                      message:`Remove the session from ${week.date}? This can't be undone.`,
                      danger:true,
                      onConfirm:()=>{ deleteWeek(week.id); setConfirm(null); }
                    })}
                    style={{background:"rgba(244,67,54,0.1)",border:"1px solid rgba(244,67,54,0.3)",borderRadius:7,padding:"4px 9px",cursor:"pointer",color:"#f44336",fontSize:12}}
                  >
                    🗑️
                  </button>
                </div>
                {(week.redScore!=null&&week.redScore!==undefined&&week.blueScore!=null&&week.blueScore!==undefined) && (
                  <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,overflow:"hidden"}}>
                    <div style={{padding:"6px 16px",background:`${redMeta.color}1f`,textAlign:"center"}}>
                      <div style={{fontSize:9,color:redMeta.color,fontWeight:700,letterSpacing:1}}>{redMeta.name.toUpperCase()}</div>
                      <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:(week.redScore>week.blueScore)?"#fff":"#888",lineHeight:1}}>{week.redScore??0}</div>
                    </div>
                    <div style={{padding:"0 10px",fontFamily:"'Bebas Neue',cursive",fontSize:14,color:"#444"}}>—</div>
                    <div style={{padding:"6px 16px",background:`${blueMeta.color}1f`,textAlign:"center"}}>
                      <div style={{fontSize:9,color:blueMeta.color,fontWeight:700,letterSpacing:1}}>{blueMeta.name.toUpperCase()}</div>
                      <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:(week.blueScore>week.redScore)?"#fff":"#888",lineHeight:1}}>{week.blueScore??0}</div>
                    </div>
                  </div>
                )}
              </div>
              {hasTeams && hasSessionPitchData(week) ? (
                competitiveConfig ? (
                  <div style={{display:"grid",gap:12}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',padding:'4px 2px'}}>
                      {matchdayActions.map((action) => (
                        <button
                          key={action.id}
                          disabled={action.disabled}
                          onClick={() => {
                            if (action.disabled) return;
                            if (action.id === 'commentary') setExpandedCommentaryWeek(week);
                            if (action.id === 'table' && competitiveSeason && competitiveConfig) {
                              const insights = buildCompetitiveSeasonInsights(competitiveSeason, {
                                id: competitiveConfig.team?.id || '__our-team__',
                                name: competitiveConfig.team?.name || 'Our Team',
                                badge: competitiveConfig.team?.badge || '🛡️',
                                color: competitiveConfig.team?.color || '#69d77d',
                              });
                              const roundSnapshot = (insights.timeline || []).find((round) => String(round.matchdayId) === String(week.id)) || null;
                              if (roundSnapshot) {
                                setCompetitiveOverlay({ type: 'table', week, roundSnapshot });
                              }
                            }
                            if (action.id === 'head' && competitiveConfig) {
                              setCompetitiveOverlay({
                                type: 'head',
                                data: buildCompetitiveHeadToHead(competitiveCompetitions, competitiveConfig.team, week),
                              });
                            }
                          }}
                          style={{
                            padding:'9px 14px',
                            borderRadius:999,
                            border:`1px solid ${action.disabled ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)'}`,
                            background:action.disabled ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.05)',
                            color:action.disabled ? '#5c6663' : '#eaf4ef',
                            cursor:action.disabled ? 'not-allowed' : 'pointer',
                            fontWeight:800,
                            fontSize:12,
                            letterSpacing:0.3,
                          }}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1.42fr) minmax(190px,0.58fr)",gap:12,alignItems:"start"}}>
                      <Suspense fallback={<InlineFeatureLoadingFallback label="pitch view" />}>
                        <SessionPitchView
                          week={week}
                          allPlayers={players}
                          weeks={weeks}
                          competitiveConfig={competitiveConfig}
                          compact={true}
                          allowEditGame={false}
                          onOpenPlayer={onOpenPlayer}
                          onEditPlayerStats={(playerId) => onOpenWeekPlayerEditor(week, playerId)}
                        />
                      </Suspense>
                      <div style={{display:"flex",flexDirection:"column",gap:12}}>
                        <OtherMatchDayScores week={week} competitiveConfig={competitiveConfig} />
                        <div style={{borderRadius:15,border:"1px solid rgba(255,255,255,0.08)",background:"rgba(255,255,255,0.03)",padding:12}}>
                          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:16,color:"#fff",letterSpacing:2,marginBottom:5}}>MATCH FACTS</div>
                          <div style={{color:"#7b8583",fontSize:11,lineHeight:1.5}}>
                            Click any player on the pitch to open their match facts and game review for this match day.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Suspense fallback={<InlineFeatureLoadingFallback label="pitch view" />}>
                    <SessionPitchView
                      week={week}
                      allPlayers={players}
                      weeks={weeks}
                      competitiveConfig={competitiveConfig}
                      onOpenPlayer={onOpenPlayer}
                      onEditPlayerStats={(playerId) => onOpenWeekPlayerEditor(week, playerId)}
                    />
                  </Suspense>
                )
              ) : hasTeams ? (
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div style={{background:`${redMeta.color}12`,border:`1px solid ${redMeta.color}2f`,borderRadius:12,padding:14}}>
                    <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:13,color:redMeta.color,letterSpacing:2,marginBottom:10}}>{redMeta.badge} {redMeta.name.toUpperCase()}</div>
                    <div style={{display:"flex",flexDirection:"column",gap:8}}>{red.map(renderRow)}{red.length===0&&<div style={{color:"#555",fontSize:12}}>No players</div>}</div>
                  </div>
                  <div style={{background:`${blueMeta.color}12`,border:`1px solid ${blueMeta.color}2f`,borderRadius:12,padding:14}}>
                    <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:13,color:blueMeta.color,letterSpacing:2,marginBottom:10}}>{blueMeta.badge} {blueMeta.name.toUpperCase()}</div>
                    <div style={{display:"flex",flexDirection:"column",gap:8}}>{blue.map(renderRow)}{blue.length===0&&<div style={{color:"#555",fontSize:12}}>No players</div>}</div>
                  </div>
                </div>
              ) : (
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(230px,1fr))",gap:10}}>
                  {unassigned.map(renderRow)}
                </div>
              )}
              {!competitiveConfig && Array.isArray(week.commentary) && week.commentary.length > 0 && (
                <Suspense fallback={<InlineFeatureLoadingFallback label="commentary" />}>
                  <CommentaryFeed
                    commentary={week.commentary}
                    players={players}
                    teamMetaBySide={teamMetaBySide}
                    sessionDate={week.date || null}
                    onExpand={() => setExpandedCommentaryWeek(week)}
                    onEdit={() => { setExpandedCommentaryWeek(null); onEditWeek(week); }}
                    maxHeight={280}
                  />
                </Suspense>
              )}
            </div>
          );
        })}
      </div>

      <Suspense fallback={<InlineFeatureLoadingFallback label="commentary" />}>
        {expandedCommentaryWeek && (
          <ExpandedCommentaryModal
            commentary={expandedCommentaryWeek.commentary}
            players={players}
            teamMetaBySide={expandedCommentaryWeek ? {
              red: getCompetitiveSideMeta(expandedCommentaryWeek, competitiveConfig, "red"),
              blue: getCompetitiveSideMeta(expandedCommentaryWeek, competitiveConfig, "blue"),
            } : null}
            onEdit={() => { onEditWeek(expandedCommentaryWeek); setExpandedCommentaryWeek(null); }}
            onClose={() => setExpandedCommentaryWeek(null)}
          />
        )}
      </Suspense>

      {competitiveOverlay?.type === 'table' && competitiveOverlay.week && competitiveOverlay.roundSnapshot && (
        <RoundTableSnapshotModal
          week={competitiveOverlay.week}
          competitiveConfig={competitiveConfig}
          roundSnapshot={competitiveOverlay.roundSnapshot}
          onClose={() => setCompetitiveOverlay(null)}
        />
      )}

      {competitiveOverlay?.type === 'head' && competitiveOverlay.data && (
        <HeadToHeadModal
          data={competitiveOverlay.data}
          onClose={() => setCompetitiveOverlay(null)}
        />
      )}
    </>
  );
}

export { SessionsTab };

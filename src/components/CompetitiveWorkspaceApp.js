import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { POS_META } from '../constants';
import { ConfirmDialog, FootballLoadingState, PlayerAvatar } from './SharedUI';
import { COMPETITIVE_FORMATS, COMPETITIVE_SCHEMA_VERSION, COMPETITIVE_SUBSTITUTION_MODES, OPPONENT_EMOJIS, buildCompetitivePlayerSummary, createCompetitiveCompetition, createCompetitiveMatch, createCompetitiveMatchFromWeek, createCompetitiveSeason, createCompetitiveWeekFromMatch, getFormatSideCount, normaliseCompetitiveData, normaliseCompetitiveOpponent, normaliseCompetitivePlayer, normaliseCompetitiveWeek } from '../services/competitiveWorkspace';
import { buildCompetitiveSeasonInsights } from '../services/competitiveSeasonInsights.js';
import { parseWorkspaceBackup } from '../services/workspaceBackups';

function lazyNamed(factory, exportName) {
  return lazy(() =>
    factory().then((module) => ({
      default: module[exportName],
    }))
  );
}

const EditPlayerModal = lazyNamed(() => import('./PlayerModals'), 'EditPlayerModal');
const AddPlayerModal = lazyNamed(() => import('./PlayerModals'), 'AddPlayerModal');
const PlayerProfileModal = lazyNamed(() => import('./PlayerProfileModal'), 'PlayerProfileModal');
const EditWeekModal = lazyNamed(() => import('./SessionModals'), 'EditWeekModal');
const AddWeekModal = lazyNamed(() => import('./SessionModals'), 'AddWeekModal');
const SquadTab = lazyNamed(() => import('./SquadTab'), 'SquadTab');
const SessionsTab = lazyNamed(() => import('./SessionsTab'), 'SessionsTab');

const WORKSPACE_SAVE_DEBOUNCE_MS = 250;

function getResultMeta(match) {
  if (!match) return { label: 'D', color: '#888', bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.08)' };
  if (match.teamScore > match.opponentScore) return { label: 'W', color: '#69d77d', bg: 'rgba(89,180,99,0.15)', border: 'rgba(89,180,99,0.4)' };
  if (match.teamScore < match.opponentScore) return { label: 'L', color: '#ff8a80', bg: 'rgba(244,67,54,0.15)', border: 'rgba(244,67,54,0.4)' };
  return { label: 'D', color: '#d7d7d7', bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)' };
}

const COMPETITIVE_THEME = {
  shellTop: '#101916',
  shellBottom: '#0a100e',
  panelTop: 'rgba(20,31,26,0.94)',
  panelBottom: 'rgba(12,18,16,0.94)',
  panelBorder: 'rgba(112,199,143,0.14)',
  textMuted: '#8a9b92',
  title: '#b9f5c9',
  accent: '#69d77d',
  accentSoft: '#d6ffe2',
};

function hexToRgba(hex, alpha) {
  if (typeof hex !== 'string') return `rgba(105,215,125,${alpha})`;
  const cleaned = hex.replace('#', '');
  const full = cleaned.length === 3
    ? cleaned.split('').map((char) => char + char).join('')
    : cleaned;
  const numeric = Number.parseInt(full, 16);
  if (!Number.isFinite(numeric)) return `rgba(105,215,125,${alpha})`;
  const r = (numeric >> 16) & 255;
  const g = (numeric >> 8) & 255;
  const b = numeric & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function getCompetitionAccent(competition) {
  return competition?.accentColor || COMPETITIVE_THEME.accent;
}

function getSeasonOpponentStats(season, opponent) {
  const matches = (season?.matchdays || []).filter((match) => (
    (opponent?.id && match?.opponentId === opponent.id)
    || (!match?.opponentId && opponent?.name && match?.opponent === opponent.name)
  ));
  const summary = {
    matches: matches.length,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDiff: 0,
  };

  matches.forEach((match) => {
    const oppGoals = Number(match?.opponentScore ?? match?.blueScore) || 0;
    const ourGoals = Number(match?.teamScore ?? match?.redScore) || 0;
    summary.goalsFor += oppGoals;
    summary.goalsAgainst += ourGoals;
    if (oppGoals > ourGoals) summary.wins += 1;
    else if (oppGoals < ourGoals) summary.losses += 1;
    else summary.draws += 1;
  });

  summary.goalDiff = summary.goalsFor - summary.goalsAgainst;
  return summary;
}

function SeasonInsightModalShell({ title, accent, onClose, children, maxWidth = 980 }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth, maxHeight: 'calc(100vh - 40px)', overflowY: 'auto', borderRadius: 22, border: `1px solid ${hexToRgba(accent, 0.22)}`, background: 'linear-gradient(135deg,#101917,#141f1b)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 18 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 30, letterSpacing: 2, color: accent }}>{title}</div>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PositionTrendChart({ history = [] }) {
  const rounds = Math.max(0, ...history.map((entry) => entry.positions?.length || 0));
  const teamCount = Math.max(1, history.length);
  if (!rounds) {
    return <div style={{ color: '#8ea198', fontSize: 13 }}>The position graph appears once match days have been recorded.</div>;
  }

  const width = 820;
  const height = 320;
  const padding = { top: 24, right: 30, bottom: 34, left: 40 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const roundStep = rounds > 1 ? innerWidth / (rounds - 1) : 0;
  const positionStep = teamCount > 1 ? innerHeight / (teamCount - 1) : 0;

  const lines = history.map((team) => {
    const points = (team.positions || []).map((entry, index) => {
      const x = padding.left + (rounds > 1 ? index * roundStep : innerWidth / 2);
      const y = padding.top + ((entry.position || 1) - 1) * positionStep;
      return `${x},${y}`;
    }).join(' ');
    return {
      ...team,
      polyline: points,
    };
  });

  return (
    <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.025)', padding: 16 }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {Array.from({ length: teamCount }, (_, index) => {
          const y = padding.top + index * positionStep;
          return (
            <g key={`grid-${index}`}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="5 6" />
              <text x={padding.left - 10} y={y + 4} fill="#7f938a" fontSize="11" textAnchor="end">{index + 1}</text>
            </g>
          );
        })}
        {Array.from({ length: rounds }, (_, index) => {
          const x = padding.left + (rounds > 1 ? index * roundStep : innerWidth / 2);
          return (
            <text key={`round-${index}`} x={x} y={height - 10} fill="#7f938a" fontSize="11" textAnchor="middle">
              MD {index + 1}
            </text>
          );
        })}
        {lines.map((team) => (
          <g key={team.teamId}>
            <polyline
              fill="none"
              stroke={team.color || '#8bd3ff'}
              strokeWidth={team.isOurs ? 4 : 2.2}
              opacity={team.isOurs ? 1 : 0.72}
              points={team.polyline}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {(team.positions || []).map((entry, index) => {
              const x = padding.left + (rounds > 1 ? index * roundStep : innerWidth / 2);
              const y = padding.top + ((entry.position || 1) - 1) * positionStep;
              return <circle key={`${team.teamId}-${index}`} cx={x} cy={y} r={team.isOurs ? 5 : 3.5} fill={team.color || '#8bd3ff'} />;
            })}
          </g>
        ))}
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
        {history.map((team) => (
          <div key={team.teamId} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '6px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ width: 12, height: 12, borderRadius: 999, background: team.color || '#8bd3ff', display: 'inline-block' }} />
            <span style={{ color: team.isOurs ? '#ffffff' : '#c7d9d1', fontSize: 12, fontWeight: team.isOurs ? 800 : 700 }}>{team.teamName}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SeasonReviewModal({ season, insights, accent, onClose }) {
  return (
    <SeasonInsightModalShell title={`${season?.name || 'Season'} Review`} accent={accent} onClose={onClose}>
      <div style={{ display: 'grid', gap: 18 }}>
        <div style={{ borderRadius: 18, border: `1px solid ${hexToRgba(accent, 0.2)}`, background: hexToRgba(accent, 0.08), padding: 18 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: accent, marginBottom: 8 }}>{insights.review.headline}</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {(insights.review.summaryLines || []).map((line) => (
              <div key={line} style={{ color: '#d7e8e0', fontSize: 14, lineHeight: 1.65 }}>{line}</div>
            ))}
          </div>
        </div>

        <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.025)', padding: 18 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, letterSpacing: 2, color: accent, marginBottom: 12 }}>MATCH DAY REVIEWS</div>
          <div style={{ display: 'grid', gap: 12 }}>
            {(insights.review.matchdayReviews || []).length ? insights.review.matchdayReviews.map((review) => (
              <div key={review.title} style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.16)', padding: 14 }}>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 15, marginBottom: 6 }}>{review.title}</div>
                <div style={{ color: '#d7e8e0', fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>{review.summary}</div>
                {review.otherResults.length ? (
                  <div style={{ color: '#9cb0a6', fontSize: 12, lineHeight: 1.55, marginBottom: 6 }}>Other results: {review.otherResults.join(' • ')}</div>
                ) : null}
                {review.leaderText ? <div style={{ color: accent, fontSize: 12, fontWeight: 700 }}>{review.leaderText}</div> : null}
              </div>
            )) : (
              <div style={{ color: '#93a59d', fontSize: 13 }}>No match days have been recorded yet, so the season review will grow once results start coming in.</div>
            )}
          </div>
        </div>
      </div>
    </SeasonInsightModalShell>
  );
}

function SeasonTableModal({ season, insights, accent, onClose }) {
  return (
    <SeasonInsightModalShell title={`${season?.name || 'Season'} Table`} accent={accent} onClose={onClose} maxWidth={1080}>
      <div style={{ display: 'grid', gap: 18 }}>
        <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.025)', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '56px minmax(180px, 1.5fr) repeat(8, minmax(60px, 1fr))', gap: 0, padding: '12px 16px', color: '#7f938a', fontSize: 11, fontWeight: 800, letterSpacing: 0.8, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {['POS', 'TEAM', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'PTS'].map((label) => <div key={label}>{label}</div>)}
          </div>
          {(insights.table || []).map((row) => (
            <div key={row.id} style={{ display: 'grid', gridTemplateColumns: '56px minmax(180px, 1.5fr) repeat(8, minmax(60px, 1fr))', gap: 0, padding: '13px 16px', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', background: row.isOurs ? hexToRgba(accent, 0.08) : 'transparent' }}>
              <div style={{ color: row.isOurs ? '#fff' : '#d7e8e0', fontWeight: 900 }}>{row.position}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontWeight: row.isOurs ? 900 : 700 }}>
                <span>{row.badge}</span>
                <span>{row.name}</span>
              </div>
              {[row.played, row.wins, row.draws, row.losses, row.goalsFor, row.goalsAgainst, row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference, row.points].map((value, index) => (
                <div key={`${row.id}-${index}`} style={{ color: row.isOurs ? '#fff' : '#c7d9d1', fontWeight: index === 7 ? 900 : 700 }}>{value}</div>
              ))}
            </div>
          ))}
        </div>

        <div>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, letterSpacing: 2, color: accent, marginBottom: 12 }}>POSITION GRAPH</div>
          <PositionTrendChart history={insights.positionHistory} />
        </div>
      </div>
    </SeasonInsightModalShell>
  );
}

function ModalLoadingFallback() {
  return <FootballLoadingState label="Loading" sublabel="Opening screen..." overlay={true} />;
}

function CompetitivePlayerRemovalModal({ player, onClose, onKeepHistory, onRemoveHistory }) {
  if (!player) return null;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 5200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 460, borderRadius: 20, border: '1px solid rgba(255,215,0,0.18)', background: 'linear-gradient(135deg,#111325,#16182d)', padding: 24, boxShadow: '0 24px 60px rgba(0,0,0,0.58)' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: '#ffd700', marginBottom: 8 }}>REMOVE SQUAD PLAYER</div>
        <div style={{ color: '#aaa', lineHeight: 1.65, fontSize: 14, marginBottom: 18 }}>
          {player.name} can be removed from the competitive squad only, or removed together with all their competitive match involvements.
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          <button
            onClick={onKeepHistory}
            style={{ padding: '12px 14px', borderRadius: 14, border: '1px solid rgba(255,215,0,0.22)', background: 'rgba(255,215,0,0.1)', color: '#ffd700', cursor: 'pointer', fontWeight: 800, textAlign: 'left' }}
          >
            Remove from squad only
            <div style={{ marginTop: 4, fontSize: 12, color: '#d8c57a', fontWeight: 500 }}>Keep their old competitive match history attached as a past player record.</div>
          </button>
          <button
            onClick={onRemoveHistory}
            style={{ padding: '12px 14px', borderRadius: 14, border: '1px solid rgba(244,67,54,0.28)', background: 'rgba(244,67,54,0.1)', color: '#ff8a80', cursor: 'pointer', fontWeight: 800, textAlign: 'left' }}
          >
            Remove squad player and all match involvements
            <div style={{ marginTop: 4, fontSize: 12, color: '#d9a3a3', fontWeight: 500 }}>This removes them from the squad and strips them out of every linked competitive match entry.</div>
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function CompetitiveMatchModal({ teamName, squad = [], match, onClose, onSave, onDelete }) {
  const initialMatch = createCompetitiveMatchFromWeek(match || {});
  const [date, setDate] = useState(initialMatch.date || new Date().toISOString().slice(0, 10));
  const [opponent, setOpponent] = useState(initialMatch.opponent || '');
  const [competition, setCompetition] = useState(initialMatch.competition || '');
  const [venue, setVenue] = useState(initialMatch.venue || 'home');
  const [teamScore, setTeamScore] = useState(String(initialMatch.teamScore ?? 0));
  const [opponentScore, setOpponentScore] = useState(String(initialMatch.opponentScore ?? 0));
  const [playerEntries, setPlayerEntries] = useState(Array.isArray(initialMatch.playerEntries) ? initialMatch.playerEntries : []);
  const [notes, setNotes] = useState(initialMatch.notes || '');

  const selectedIds = new Set(playerEntries.map((entry) => String(entry.playerId)));
  const linkedGoals = playerEntries.reduce((total, entry) => total + (entry.goals || 0), 0);
  const linkedAssists = playerEntries.reduce((total, entry) => total + (entry.assists || 0), 0);

  const togglePlayer = (player) => {
    const key = String(player.id);
    setPlayerEntries((prev) => {
      const exists = prev.some((entry) => String(entry.playerId) === key);
      if (exists) {
        return prev.filter((entry) => String(entry.playerId) !== key);
      }
      return [
        ...prev,
        {
          playerId: player.id,
          playerName: player.name,
          playerDefaultPosition: player.defaultPosition || 'attacker',
          playerColor: player.color || '#90a4ae',
          playerPhoto: player.photo || '',
          role: 'starter',
          position: player.defaultPosition || 'attacker',
          goals: 0,
          assists: 0,
          rating: null,
          note: '',
        },
      ];
    });
  };

  const updatePlayerEntry = (playerId, patch) => {
    setPlayerEntries((prev) => prev.map((entry) => String(entry.playerId) === String(playerId) ? { ...entry, ...patch } : entry));
  };

  const removePlayerEntry = (playerId) => {
    setPlayerEntries((prev) => prev.filter((entry) => String(entry.playerId) !== String(playerId)));
  };

  const submit = () => {
    onSave(createCompetitiveMatch({
      ...match,
      date,
      opponent,
      competition,
      venue,
      teamScore,
      opponentScore,
      playerEntries,
      notes,
    }));
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 20, overflowY: 'auto' }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 620, maxHeight: 'calc(100vh - 40px)', overflowY: 'auto', borderRadius: 22, border: '1px solid rgba(255,215,0,0.16)', background: 'linear-gradient(135deg,#111325,#16182d)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: '#ffd700', marginBottom: 6 }}>{match ? 'EDIT MATCH' : 'ADD MATCH'}</div>
        <div style={{ color: '#888', fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>This is the competitive match layer, kept separate from pickup match days.</div>

        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>DATE</div>
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>COMPETITION</div>
              <input value={competition} onChange={(event) => setCompetition(event.target.value)} placeholder="League, Cup, Friendly..." style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }} />
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>OPPONENT</div>
            <input value={opponent} onChange={(event) => setOpponent(event.target.value)} placeholder="Opponent name" style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 8, letterSpacing: 0.5 }}>VENUE</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                ['home', `${teamName} Home`],
                ['away', 'Away'],
                ['neutral', 'Neutral'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setVenue(value)}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: venue === value ? '1px solid rgba(255,215,0,0.34)' : '1px solid rgba(255,255,255,0.08)',
                    background: venue === value ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.04)',
                    color: venue === value ? '#ffd700' : '#bbb',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 1fr', gap: 12, alignItems: 'end' }}>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>{teamName.toUpperCase()} SCORE</div>
              <input type="number" min="0" value={teamScore} onChange={(event) => setTeamScore(event.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15, textAlign: 'center' }} />
            </div>
            <div style={{ textAlign: 'center', color: '#666', fontWeight: 800, paddingBottom: 12 }}>VS</div>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>OPP SCORE</div>
              <input type="number" min="0" value={opponentScore} onChange={(event) => setOpponentScore(event.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15, textAlign: 'center' }} />
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>MATCH NOTES</div>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} placeholder="How did the match go?" style={{ width: '100%', resize: 'vertical', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 14 }} />
          </div>

          <div style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: '#666', fontWeight: 700, letterSpacing: 0.5 }}>PLAYER MATCH ENTRIES</div>
                <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>Link this match to real squad players. This is separate from pickup player-session logic.</div>
              </div>
              <div style={{ textAlign: 'right', fontSize: 12, color: '#bbb' }}>
                <div>Goals linked <span style={{ color: linkedGoals === Number(teamScore || 0) ? '#69d77d' : '#ffd700', fontWeight: 800 }}>{linkedGoals}/{Math.max(0, Number(teamScore || 0))}</span></div>
                <div>Assists linked <span style={{ color: '#ffd700', fontWeight: 800 }}>{linkedAssists}</span></div>
              </div>
            </div>

            {squad.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: playerEntries.length ? 14 : 0 }}>
                {squad.map((player) => {
                  const isSelected = selectedIds.has(String(player.id));
                  return (
                    <button
                      key={player.id}
                      onClick={() => togglePlayer(player)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '7px 10px',
                        borderRadius: 999,
                        border: isSelected ? '1px solid rgba(255,215,0,0.32)' : '1px solid rgba(255,255,255,0.08)',
                        background: isSelected ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.04)',
                        color: isSelected ? '#ffd700' : '#ddd',
                        cursor: 'pointer',
                      }}
                    >
                      <PlayerAvatar player={player} size={24} />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{player.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div style={{ borderRadius: 14, border: '1px dashed rgba(255,255,255,0.12)', padding: 14, color: '#777', fontSize: 12, marginBottom: playerEntries.length ? 14 : 0 }}>
                Add squad players first, then you can link real players into this competitive match.
              </div>
            )}

            {playerEntries.length === 0 ? (
              <div style={{ borderRadius: 14, border: '1px dashed rgba(255,255,255,0.12)', padding: 14, color: '#777', fontSize: 12 }}>
                No players linked to this match yet. Select squad players above to start building player-level competitive history.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {playerEntries.map((entry) => {
                  const player = squad.find((candidate) => String(candidate.id) === String(entry.playerId));
                  const playerView = player || {
                    id: entry.playerId,
                    name: entry.playerName || 'Former Player',
                    defaultPosition: entry.playerDefaultPosition || 'attacker',
                    color: entry.playerColor || '#90a4ae',
                    photo: entry.playerPhoto || '',
                  };
                  return (
                    <div key={entry.playerId} style={{ borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <PlayerAvatar player={playerView} size={38} />
                          <div>
                            <div style={{ fontWeight: 800, color: '#fff', fontSize: 14 }}>{playerView.name}</div>
                            <div style={{ fontSize: 11, color: '#777' }}>{POS_META[playerView.defaultPosition || 'attacker']?.label || 'Player'}{player ? '' : ' • Former squad player'}</div>
                          </div>
                        </div>
                        <button onClick={() => removePlayerEntry(entry.playerId)} style={{ padding: '6px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                          Remove
                        </button>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 72px 72px 82px', gap: 10, alignItems: 'end', marginBottom: 10 }}>
                        <div>
                          <div style={{ fontSize: 10, color: '#666', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>ROLE</div>
                          <select value={entry.role} onChange={(event) => updatePlayerEntry(entry.playerId, { role: event.target.value })} style={{ width: '100%', background: '#1a1a2e', border: '1px solid #333', borderRadius: 10, padding: '9px 8px', color: '#fff', fontSize: 12 }}>
                            <option value="starter">Starter</option>
                            <option value="bench">Bench</option>
                          </select>
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: '#666', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>POSITION</div>
                          <select value={entry.position} onChange={(event) => updatePlayerEntry(entry.playerId, { position: event.target.value })} style={{ width: '100%', background: '#1a1a2e', border: '1px solid #333', borderRadius: 10, padding: '9px 8px', color: '#fff', fontSize: 12 }}>
                            {Object.entries(POS_META).map(([value, meta]) => (
                              <option key={value} value={value}>{meta.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: '#666', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>GOALS</div>
                          <input type="number" min="0" value={entry.goals} onChange={(event) => updatePlayerEntry(entry.playerId, { goals: event.target.value })} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 10, padding: '9px 8px', color: '#fff', fontSize: 12, textAlign: 'center' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: '#666', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>AST</div>
                          <input type="number" min="0" value={entry.assists} onChange={(event) => updatePlayerEntry(entry.playerId, { assists: event.target.value })} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 10, padding: '9px 8px', color: '#fff', fontSize: 12, textAlign: 'center' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 10, color: '#666', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>RATING</div>
                          <input type="number" min="0" max="10" step="0.1" value={entry.rating ?? ''} onChange={(event) => updatePlayerEntry(entry.playerId, { rating: event.target.value })} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 10, padding: '9px 8px', color: '#fff', fontSize: 12, textAlign: 'center' }} />
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={entry.note || ''}
                        onChange={(event) => updatePlayerEntry(entry.playerId, { note: event.target.value })}
                        placeholder="What did this player do in the match?"
                        style={{ width: '100%', resize: 'vertical', background: 'rgba(255,255,255,0.04)', border: '1px solid #333', borderRadius: 10, padding: '9px 10px', color: '#fff', fontSize: 12 }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 22 }}>
          <div>
            {onDelete ? (
              <button onClick={onDelete} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,67,54,0.28)', background: 'rgba(244,67,54,0.1)', color: '#ff8a80', cursor: 'pointer', fontWeight: 700 }}>Delete Match</button>
            ) : null}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
            <button onClick={submit} style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.24)', background: 'linear-gradient(135deg, rgba(255,215,0,0.18), rgba(255,170,0,0.12))', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>
              Save Match
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MatchResultPill({ match }) {
  const meta = getResultMeta(match);
  return (
    <div style={{
      minWidth: 44,
      height: 44,
      borderRadius: 14,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 900,
      color: meta.color,
      background: meta.bg,
      border: `1px solid ${meta.border}`,
    }}>
      {meta.label}
    </div>
  );
}

function MatchCard({ teamName, match, squadById, onEdit }) {
  const meta = getResultMeta(match);
  const linkedPlayers = Array.isArray(match.playerEntries) ? match.playerEntries.length : 0;
  const safeVenue = typeof match?.venue === 'string' && match.venue ? match.venue : 'home';
  const scorers = (match.playerEntries || [])
    .filter((entry) => (entry.goals || 0) > 0)
    .map((entry) => {
      const player = squadById?.[String(entry.playerId)];
      return `${player?.name || entry.playerName || 'Unknown'}${entry.goals > 1 ? ` x${entry.goals}` : ''}`;
    });
  return (
    <button
      onClick={onEdit}
      style={{
        width: '100%',
        textAlign: 'left',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 18,
        padding: 16,
        cursor: 'pointer',
        display: 'grid',
        gridTemplateColumns: 'auto 1fr auto',
        gap: 14,
        alignItems: 'center',
      }}
    >
      <MatchResultPill match={match} />
      <div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontWeight: 800, color: '#fff', fontSize: 16 }}>{teamName} {match.teamScore}-{match.opponentScore} {match.opponent}</span>
          {match.competition ? <span style={{ fontSize: 11, color: '#ffd700', border: '1px solid rgba(255,215,0,0.2)', borderRadius: 999, padding: '2px 8px' }}>{match.competition}</span> : null}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', color: '#777', fontSize: 12 }}>
          <span>{new Date(match.date).toLocaleDateString('en-GB')}</span>
          <span style={{ color: meta.color }}>{meta.label === 'W' ? 'Win' : meta.label === 'L' ? 'Loss' : 'Draw'}</span>
          <span>{safeVenue.charAt(0).toUpperCase() + safeVenue.slice(1)}</span>
          {linkedPlayers > 0 ? <span>{linkedPlayers} player{linkedPlayers === 1 ? '' : 's'} linked</span> : null}
        </div>
        {scorers.length > 0 ? <div style={{ marginTop: 8, color: '#ffd700', fontSize: 12, fontWeight: 700 }}>Scorers: {scorers.join(', ')}</div> : null}
        {match.notes ? <div style={{ marginTop: 8, color: '#aaa', fontSize: 13, lineHeight: 1.5 }}>{match.notes}</div> : null}
      </div>
      <div style={{ fontSize: 13, fontWeight: 800, color: '#ffd700' }}>Edit →</div>
    </button>
  );
}

function HistoryButtons({ canUndo, canRedo, onUndo, onRedo }) {
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <button
        onClick={onUndo}
        disabled={!canUndo}
        title="Undo"
        style={{
          padding: '8px 10px',
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.1)',
          background: canUndo ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)',
          color: canUndo ? '#ddd' : '#555',
          cursor: canUndo ? 'pointer' : 'not-allowed',
          fontSize: 15,
          lineHeight: 1,
        }}
      >
        ↶
      </button>
      <button
        onClick={onRedo}
        disabled={!canRedo}
        title="Redo"
        style={{
          padding: '8px 10px',
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.1)',
          background: canRedo ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)',
          color: canRedo ? '#ddd' : '#555',
          cursor: canRedo ? 'pointer' : 'not-allowed',
          fontSize: 15,
          lineHeight: 1,
        }}
      >
        ↷
      </button>
    </div>
  );
}

function CompetitiveSettingsModalLegacy({
  teamName,
  teamBadge,
  teamColors,
  notes,
  currentSchemaVersion,
  settingsSection,
  setSettingsSection,
  backupExportGroups,
  selectedBackupExportId,
  setSelectedBackupExportId,
  backupPreview,
  backupError,
  onDownloadBackup,
  onSelectBackupFile,
  onRestoreBackup,
  onClearBackupPreview,
  onClose,
  onSave,
}) {
  const [name, setName] = useState(teamName);
  const [badge, setBadge] = useState(teamBadge);
  const [primary, setPrimary] = useState(teamColors.primary);
  const [secondary, setSecondary] = useState(teamColors.secondary);
  const [localNotes, setLocalNotes] = useState(notes || '');
  const selectedExportOption = (backupExportGroups || [])
    .flatMap(group => group.options || [])
    .find(option => option.id === selectedBackupExportId) || null;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 540, borderRadius: 22, border: '1px solid rgba(255,215,0,0.16)', background: 'linear-gradient(135deg,#111325,#16182d)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: '#ffd700', marginBottom: 6 }}>TEAM SETTINGS</div>
        <div style={{ color: '#888', fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>Keep the serious team identity separate here. Pickup-only rules stay out of this workspace.</div>

        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>TEAM NAME</div>
            <input value={name} onChange={(event) => setName(event.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>TEAM BADGE</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['🛡️', '⚽', '🏆', '🦁', '🐺', '⚡', '🔥', '⭐'].map((option) => (
                <button
                  key={option}
                  onClick={() => setBadge(option)}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    border: badge === option ? '2px solid #ffd700' : '1px solid rgba(255,255,255,0.08)',
                    background: badge === option ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.05)',
                    color: '#fff',
                    cursor: 'pointer',
                    fontSize: 20,
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>PRIMARY COLOUR</div>
              <input type="color" value={primary} onChange={(event) => setPrimary(event.target.value)} style={{ width: '100%', height: 44, borderRadius: 12, border: '1px solid #333', background: 'rgba(255,255,255,0.06)', padding: 4 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>SECONDARY COLOUR</div>
              <input type="color" value={secondary} onChange={(event) => setSecondary(event.target.value)} style={{ width: '100%', height: 44, borderRadius: 12, border: '1px solid #333', background: 'rgba(255,255,255,0.06)', padding: 4 }} />
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>TEAM NOTES</div>
            <textarea value={localNotes} onChange={(event) => setLocalNotes(event.target.value)} rows={4} style={{ width: '100%', resize: 'vertical', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 14 }} />
          </div>
          <div style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 16, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 18, letterSpacing: 1.5, color: '#ffd700' }}>BACKUPS</div>
                <div style={{ color: '#888', fontSize: 12, lineHeight: 1.5 }}>Keep competitive restores here in the top-right settings flow.</div>
              </div>
              <div style={{ fontSize: 11, color: '#777' }}>Schema v{currentSchemaVersion || '?'}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>SAVE SCOPE</div>
              <select
                value={selectedBackupExportId}
                onChange={(event) => setSelectedBackupExportId?.(event.target.value)}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, rgba(105,215,125,0.12), rgba(255,255,255,0.04))',
                  border: '1px solid rgba(105,215,125,0.22)',
                  borderRadius: 12,
                  padding: '11px 14px',
                  color: '#e7ffe8',
                  fontSize: 14,
                  fontWeight: 700,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
                }}
              >
                {(backupExportGroups || []).map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {(group.options || []).map((option) => (
                      <option key={option.id} value={option.id} style={{ background: '#e6f4e9', color: '#0f1a12', fontWeight: 700 }}>
                        {option.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <button onClick={onDownloadBackup} style={{ width: '100%', padding: '11px 0', background: 'linear-gradient(135deg,#ffd700,#ffaa00)', border: 'none', borderRadius: 10, color: '#000', fontWeight: 800, cursor: 'pointer', fontFamily: "'Bebas Neue',cursive", fontSize: 16, letterSpacing: 1.2 }}>
              {selectedExportOption?.actionLabel || 'DOWNLOAD JSON'}
            </button>
            <label style={{ display: 'block', width: '100%', padding: '11px 0', background: 'rgba(255,255,255,0.07)', border: '1px solid #444', borderRadius: 10, color: '#aaa', cursor: 'pointer', fontWeight: 700, fontSize: 14, textAlign: 'center', boxSizing: 'border-box' }}>
              CHOOSE BACKUP FILE
              <input type="file" accept=".json" onChange={(event) => {
                onSelectBackupFile(event.target.files[0]);
                event.target.value = '';
              }} style={{ display: 'none' }} />
            </label>
            {backupError ? (
              <div style={{ borderRadius: 10, padding: '10px 12px', background: 'rgba(244,67,54,0.08)', border: '1px solid rgba(244,67,54,0.24)', color: '#ff8a80', fontSize: 12, lineHeight: 1.5 }}>
                {backupError}
              </div>
            ) : null}
            {backupPreview ? (
              <div style={{ borderRadius: 12, padding: '12px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 16, color: '#ffd700', letterSpacing: 1.5 }}>RESTORE PREVIEW</div>
                  <button onClick={onClearBackupPreview} style={{ background: 'none', border: 'none', color: '#777', cursor: 'pointer', fontSize: 11, fontWeight: 700, padding: 0 }}>CLEAR</button>
                </div>
                <div style={{ fontSize: 12, color: '#ddd' }}>{backupPreview.workspaceName || 'Competitive backup'} {backupPreview.workspaceBadge || ''}</div>
                <div style={{ fontSize: 11, color: '#777', lineHeight: 1.5 }}>
                  {backupPreview.sourceLabel}
                  {backupPreview.exportedAt ? ` · ${new Date(backupPreview.exportedAt).toLocaleString('en-GB')}` : ''}
                  {backupPreview.schemaVersion ? ` · schema v${backupPreview.schemaVersion}` : ''}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, color: '#bbb', padding: '4px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {backupPreview.summary?.players ?? 0} players
                  </span>
                  <span style={{ fontSize: 11, color: '#bbb', padding: '4px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {backupPreview.summary?.competitions ?? 0} competitions
                  </span>
                  <span style={{ fontSize: 11, color: '#bbb', padding: '4px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {backupPreview.summary?.matches ?? 0} matches
                  </span>
                </div>
                <button onClick={onRestoreBackup} style={{ width: '100%', padding: '11px 0', background: 'rgba(255,215,0,0.12)', border: '1px solid rgba(255,215,0,0.28)', borderRadius: 10, color: '#ffd700', fontWeight: 800, cursor: 'pointer', fontSize: 14 }}>
                  RESTORE THIS BACKUP
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
          <button
            onClick={() => onSave({
              teamName: (name || 'New Team').trim() || 'New Team',
              teamBadge: badge || '🛡️',
              teamColors: { primary, secondary },
              notes: localNotes,
            })}
            style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.24)', background: 'linear-gradient(135deg, rgba(255,215,0,0.18), rgba(255,170,0,0.12))', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function CompetitiveSettingsModal({
  teamName,
  teamBadge,
  teamColors,
  notes,
  currentSchemaVersion,
  settingsSection,
  setSettingsSection,
  backupExportGroups,
  selectedBackupExportId,
  setSelectedBackupExportId,
  backupPreview,
  backupError,
  onDownloadBackup,
  onSelectBackupFile,
  onRestoreBackup,
  onClearBackupPreview,
  onClose,
  onSave,
}) {
  const [name, setName] = useState(teamName);
  const [badge, setBadge] = useState(teamBadge);
  const [primary, setPrimary] = useState(teamColors.primary);
  const [secondary, setSecondary] = useState(teamColors.secondary);
  const [localNotes, setLocalNotes] = useState(notes || '');
  const selectedExportOption = (backupExportGroups || [])
    .flatMap(group => group.options || [])
    .find(option => option.id === selectedBackupExportId) || null;

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:2400,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"20px 16px",overflowY:"auto"}}>
      <div onClick={e => e.stopPropagation()} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.2)",borderRadius:20,padding:24,maxWidth:420,width:"100%",boxShadow:"0 20px 60px rgba(0,0,0,0.9)",marginTop:"auto",marginBottom:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#ffd700",letterSpacing:3}}>⚙️ SETTINGS</div>
          <button onClick={onClose} style={{background:"none",border:"1px solid #333",color:"#888",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:16}}>✕</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          <div style={{borderRadius:12,overflow:"hidden",border:"1px solid rgba(255,255,255,0.07)"}}>
            <button onClick={() => setSettingsSection(current => current==="backup" ? null : "backup")} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 16px",background:settingsSection==="backup" ? "rgba(255,215,0,0.07)" : "rgba(255,255,255,0.03)",border:"none",cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:17}}>💾</span>
              <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:15,color:settingsSection==="backup" ? "#ffd700" : "#aaa",letterSpacing:1.5,flex:1}}>LOAD / SAVE BACKUPS</span>
              <span style={{color:"#555",fontSize:11}}>{settingsSection==="backup" ? "▲" : "▼"}</span>
            </button>
            {settingsSection==="backup" && (
              <div style={{padding:"4px 16px 16px",background:"rgba(255,255,255,0.02)"}}>
                <div style={{display:"flex",flexDirection:"column",gap:10,paddingTop:10}}>
                  <div style={{fontSize:11,color:"#666",lineHeight:1.5}}>
                    Current competitive schema: <span style={{color:"#ffd700",fontWeight:700}}>v{currentSchemaVersion || "?"}</span>
                  </div>
                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>SAVE SCOPE</div>
                    <select
                      value={selectedBackupExportId}
                      onChange={(event) => setSelectedBackupExportId?.(event.target.value)}
                      style={{
                        width:"100%",
                        background:"linear-gradient(135deg, rgba(105,215,125,0.12), rgba(255,255,255,0.04))",
                        border:"1px solid rgba(105,215,125,0.22)",
                        borderRadius:12,
                        padding:"11px 14px",
                        color:"#e7ffe8",
                        fontSize:14,
                        fontWeight:700,
                        boxShadow:"inset 0 1px 0 rgba(255,255,255,0.04)",
                      }}
                    >
                      {(backupExportGroups || []).map((group) => (
                        <optgroup key={group.id} label={group.label}>
                          {(group.options || []).map((option) => (
                            <option key={option.id} value={option.id} style={{ background: '#e6f4e9', color: '#0f1a12', fontWeight: 700 }}>
                              {option.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <button onClick={onDownloadBackup} style={{width:"100%",padding:"11px 0",background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:16,letterSpacing:1.2}}>
                    {selectedExportOption?.actionLabel || "DOWNLOAD JSON"}
                  </button>
                  <label style={{display:"block",width:"100%",padding:"11px 0",background:"rgba(255,255,255,0.07)",border:"1px solid #444",borderRadius:10,color:"#aaa",cursor:"pointer",fontWeight:700,fontSize:14,textAlign:"center",boxSizing:"border-box"}}>
                    CHOOSE BACKUP FILE
                    <input type="file" accept=".json" onChange={(event) => {
                      onSelectBackupFile(event.target.files[0]);
                      event.target.value = "";
                    }} style={{display:"none"}}/>
                  </label>
                  {backupError ? (
                    <div style={{borderRadius:10,padding:"10px 12px",background:"rgba(244,67,54,0.08)",border:"1px solid rgba(244,67,54,0.24)",color:"#ff8a80",fontSize:12,lineHeight:1.5}}>
                      {backupError}
                    </div>
                  ) : null}
                  {backupPreview ? (
                    <div style={{borderRadius:12,padding:"12px 14px",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",display:"grid",gap:8}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
                        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:16,color:"#ffd700",letterSpacing:1.5}}>RESTORE PREVIEW</div>
                        <button onClick={onClearBackupPreview} style={{background:"none",border:"none",color:"#777",cursor:"pointer",fontSize:11,fontWeight:700,padding:0}}>CLEAR</button>
                      </div>
                      <div style={{fontSize:12,color:"#ddd"}}>{backupPreview.workspaceName || "Competitive backup"} {backupPreview.workspaceBadge || ""}</div>
                      <div style={{fontSize:11,color:"#777",lineHeight:1.5}}>
                        {backupPreview.sourceLabel}
                        {backupPreview.exportedAt ? ` · ${new Date(backupPreview.exportedAt).toLocaleString('en-GB')}` : ""}
                        {backupPreview.schemaVersion ? ` · schema v${backupPreview.schemaVersion}` : ""}
                      </div>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                        <span style={{fontSize:11,color:"#bbb",padding:"4px 8px",borderRadius:999,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}>
                          {backupPreview.summary?.players ?? 0} players
                        </span>
                        <span style={{fontSize:11,color:"#bbb",padding:"4px 8px",borderRadius:999,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}>
                          {backupPreview.summary?.competitions ?? 0} competitions
                        </span>
                        <span style={{fontSize:11,color:"#bbb",padding:"4px 8px",borderRadius:999,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}>
                          {backupPreview.summary?.matches ?? 0} matches
                        </span>
                      </div>
                      <button onClick={onRestoreBackup} style={{width:"100%",padding:"11px 0",background:"rgba(255,215,0,0.12)",border:"1px solid rgba(255,215,0,0.28)",borderRadius:10,color:"#ffd700",fontWeight:800,cursor:"pointer",fontSize:14}}>
                        RESTORE THIS BACKUP
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <div style={{borderRadius:12,overflow:"hidden",border:"1px solid rgba(255,255,255,0.07)"}}>
            <button onClick={() => setSettingsSection(current => current==="setup" ? null : "setup")} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 16px",background:settingsSection==="setup" ? "rgba(255,215,0,0.07)" : "rgba(255,255,255,0.03)",border:"none",cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:17}}>🛡️</span>
              <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:15,color:settingsSection==="setup" ? "#ffd700" : "#aaa",letterSpacing:1.5,flex:1}}>SET UP</span>
              <span style={{color:"#555",fontSize:11}}>{settingsSection==="setup" ? "▲" : "▼"}</span>
            </button>
            {settingsSection==="setup" && (
              <div style={{padding:"4px 16px 16px",background:"rgba(255,255,255,0.02)"}}>
                <div style={{display:"grid",gap:14,paddingTop:10}}>
                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>TEAM NAME</div>
                    <input value={name} onChange={(event) => setName(event.target.value)} style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:12,padding:"11px 14px",color:"#fff",fontSize:15}} />
                  </div>
                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>TEAM BADGE</div>
                    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                      {["🛡️", "⚽", "🏆", "🦁", "🐺", "⚡", "🔥", "⭐"].map((option) => (
                        <button
                          key={option}
                          onClick={() => setBadge(option)}
                          style={{
                            width:42,
                            height:42,
                            borderRadius:12,
                            border: badge === option ? "2px solid #ffd700" : "1px solid rgba(255,255,255,0.08)",
                            background: badge === option ? "rgba(255,215,0,0.12)" : "rgba(255,255,255,0.05)",
                            color:"#fff",
                            cursor:"pointer",
                            fontSize:20,
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                    <div>
                      <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>PRIMARY COLOUR</div>
                      <input type="color" value={primary} onChange={(event) => setPrimary(event.target.value)} style={{width:"100%",height:44,borderRadius:12,border:"1px solid #333",background:"rgba(255,255,255,0.06)",padding:4}} />
                    </div>
                    <div>
                      <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>SECONDARY COLOUR</div>
                      <input type="color" value={secondary} onChange={(event) => setSecondary(event.target.value)} style={{width:"100%",height:44,borderRadius:12,border:"1px solid #333",background:"rgba(255,255,255,0.06)",padding:4}} />
                    </div>
                  </div>
                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>TEAM NOTES</div>
                    <textarea value={localNotes} onChange={(event) => setLocalNotes(event.target.value)} rows={4} style={{width:"100%",resize:"vertical",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:12,padding:"11px 14px",color:"#fff",fontSize:14}} />
                  </div>
                  <button
                    onClick={() => onSave({
                      teamName: (name || "New Team").trim() || "New Team",
                      teamBadge: badge || "🛡️",
                      teamColors: { primary, secondary },
                      notes: localNotes,
                    })}
                    style={{width:"100%",padding:"11px 0",background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:16,letterSpacing:1.4}}
                  >
                    SAVE TEAM SETUP
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompetitionModal({ competition, onClose, onSave }) {
  const [name, setName] = useState(competition?.name || '');
  const [format, setFormat] = useState(competition?.format || '5v5');
  const [substitutionMode, setSubstitutionMode] = useState(competition?.substitutionMode || 'rolling');

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 480, borderRadius: 22, border: '1px solid rgba(255,215,0,0.16)', background: 'linear-gradient(135deg,#111325,#16182d)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: '#ffd700', marginBottom: 6 }}>{competition ? 'EDIT COMPETITION' : 'CREATE COMPETITION'}</div>
        <div style={{ color: '#888', fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>Formats stay locked at the competition level, so 5v5 and 7v7 live as separate league tracks.</div>
        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>COMPETITION NAME</div>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder={`${format} League`} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 8, letterSpacing: 0.5 }}>FORMAT</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(86px, 1fr))', gap: 8 }}>
              {COMPETITIVE_FORMATS.map((option) => (
                <button
                  key={option}
                  onClick={() => setFormat(option)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: format === option ? '1px solid rgba(255,215,0,0.34)' : '1px solid rgba(255,255,255,0.08)',
                    background: format === option ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.04)',
                    color: format === option ? '#ffd700' : '#bbb',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 8, letterSpacing: 0.5 }}>SUBSTITUTIONS</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
              {COMPETITIVE_SUBSTITUTION_MODES.map((option) => {
                const active = substitutionMode === option;
                return (
                  <button
                    key={option}
                    onClick={() => setSubstitutionMode(option)}
                    style={{
                      padding: '12px 12px',
                      borderRadius: 12,
                      border: active ? '1px solid rgba(255,215,0,0.34)' : '1px solid rgba(255,255,255,0.08)',
                      background: active ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.04)',
                      color: active ? '#ffd700' : '#bbb',
                      cursor: 'pointer',
                      fontWeight: 700,
                      textAlign: 'left',
                    }}
                  >
                    <div>{option === 'hard-limit' ? 'Hard Limit' : 'Rolling Subs'}</div>
                    <div style={{ marginTop: 4, fontSize: 11, color: active ? '#ffe8a3' : '#83918e', lineHeight: 1.45 }}>
                      {option === 'hard-limit'
                        ? 'Players who come off cannot come back on. Sub changes can be marked clearly.'
                        : 'Players can rotate on and off freely without tracked sub arrows.'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
          <button
            onClick={() => onSave(createCompetitiveCompetition({ ...competition, name: (name || `${format} League`).trim(), format, substitutionMode }))}
            style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.24)', background: 'linear-gradient(135deg, rgba(255,215,0,0.18), rgba(255,170,0,0.12))', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}
          >
            Save Competition
          </button>
        </div>
      </div>
    </div>
  );
}

function SeasonModal({ season, format, seasonNumber, onClose, onSave }) {
  const [name, setName] = useState(season?.name || `Season ${seasonNumber}`);

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 460, borderRadius: 22, border: '1px solid rgba(255,215,0,0.16)', background: 'linear-gradient(135deg,#111325,#16182d)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: '#ffd700', marginBottom: 6 }}>{season ? 'EDIT SEASON' : 'CREATE SEASON'}</div>
        <div style={{ color: '#888', fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>This season will inherit the competition format of {format}.</div>
        <div>
          <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>SEASON NAME</div>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder={`Season ${seasonNumber}`} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
          <button
            onClick={() => onSave(createCompetitiveSeason({ ...season, name: (name || `Season ${seasonNumber}`).trim() }, format))}
            style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.24)', background: 'linear-gradient(135deg, rgba(255,215,0,0.18), rgba(255,170,0,0.12))', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}
          >
            Save Season
          </button>
        </div>
      </div>
    </div>
  );
}

function OpponentsModal({ season, format, accent, onClose, onSave }) {
  const [opponents, setOpponents] = useState(Array.isArray(season?.opponents) ? season.opponents : []);
  const minPlayers = getFormatSideCount(format);

  const updateOpponent = (id, patch) => {
    setOpponents((prev) => prev.map((opponent) => (
      opponent.id === id ? { ...opponent, ...patch } : opponent
    )));
  };

  const addOpponent = () => {
    setOpponents((prev) => [
      ...prev,
      normaliseCompetitiveOpponent({
        id: `opp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `Opponent ${prev.length + 1}`,
      }, format),
    ]);
  };

  const removeOpponent = (id) => {
    setOpponents((prev) => prev.filter((opponent) => opponent.id !== id));
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 760, maxHeight: 'calc(100vh - 40px)', overflowY: 'auto', borderRadius: 22, border: `1px solid ${hexToRgba(accent, 0.22)}`, background: 'linear-gradient(135deg,#101917,#141f1b)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 18 }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: accent, marginBottom: 6 }}>SEASON OPPONENTS</div>
            <div style={{ color: '#9ab0a5', fontSize: 13, lineHeight: 1.6 }}>Add the teams in this season. Each team automatically starts with at least {minPlayers} players for {format} football.</div>
          </div>
          <button onClick={addOpponent} style={{ padding: '10px 14px', borderRadius: 12, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: `linear-gradient(135deg, ${hexToRgba(accent, 0.22)}, ${hexToRgba('#214531', 0.28)})`, color: accent, cursor: 'pointer', fontWeight: 800 }}>+ Add Team</button>
        </div>

        {opponents.length === 0 ? (
          <div style={{ borderRadius: 16, border: `1px dashed ${hexToRgba(accent, 0.2)}`, padding: 18, color: '#97aca2' }}>No opponents yet. Add the teams in this league here.</div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {opponents.map((opponent, index) => (
              <div key={opponent.id} style={{ borderRadius: 16, border: `1px solid ${hexToRgba(opponent.color || accent, 0.2)}`, background: 'rgba(255,255,255,0.03)', padding: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '72px 1fr auto', gap: 10, alignItems: 'end' }}>
                  <div>
                    <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>BADGE</div>
                    <select value={opponent.badge || '🛡️'} onChange={(event) => updateOpponent(opponent.id, { badge: event.target.value })} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #315043', borderRadius: 10, padding: '10px 8px', color: '#fff', fontSize: 15 }}>
                      {OPPONENT_EMOJIS.map((emoji) => <option key={emoji} value={emoji} style={{ color: '#111', background: '#fff' }}>{emoji}</option>)}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>TEAM NAME</div>
                    <input value={opponent.name} onChange={(event) => updateOpponent(opponent.id, { name: event.target.value })} placeholder={`Opponent ${index + 1}`} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #315043', borderRadius: 10, padding: '10px 12px', color: '#fff', fontSize: 14 }} />
                  </div>
                  <button onClick={() => removeOpponent(opponent.id)} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Remove</button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
                  <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, letterSpacing: 0.5 }}>TEAM COLOUR</div>
                  <input type="color" value={opponent.color || accent} onChange={(event) => updateOpponent(opponent.id, { color: event.target.value })} style={{ width: 38, height: 30, border: 'none', background: 'transparent', cursor: 'pointer' }} />
                  <div style={{ fontSize: 12, color: '#aac0b5' }}>{(opponent.players || []).length} players ready for the pitch</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
          <button
            onClick={() => onSave(opponents.map((opponent) => normaliseCompetitiveOpponent(opponent, format)).filter(Boolean))}
            style={{ padding: '10px 16px', borderRadius: 12, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: `linear-gradient(135deg, ${hexToRgba(accent, 0.22)}, ${hexToRgba('#214531', 0.28)})`, color: accent, cursor: 'pointer', fontWeight: 800 }}
          >
            Save Opponents
          </button>
        </div>
      </div>
    </div>
  );
}

function OpponentDetailModal({ opponent, format, accent, onClose, onSave }) {
  const minPlayers = getFormatSideCount(format);
  const [draft, setDraft] = useState(() => normaliseCompetitiveOpponent(opponent, format));

  if (!draft) return null;

  const updatePlayer = (id, name) => {
    setDraft((current) => ({
      ...current,
      players: (current.players || []).map((player) => player.id === id ? { ...player, name } : player),
    }));
  };

  const addPlayer = () => {
    setDraft((current) => ({
      ...current,
      players: [...(current.players || []), { id: `opp-player-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: `Player ${(current.players || []).length + 1}` }],
    }));
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 720, maxHeight: 'calc(100vh - 40px)', overflowY: 'auto', borderRadius: 22, border: `1px solid ${hexToRgba(accent, 0.22)}`, background: 'linear-gradient(135deg,#101917,#141f1b)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: accent }}>{draft.name.toUpperCase()}</div>
            <div style={{ color: '#9ab0a5', fontSize: 13, marginTop: 4 }}>Opponent details for {format}. Minimum matchday-ready players: {minPlayers}.</div>
          </div>
          <button onClick={addPlayer} style={{ padding: '10px 14px', borderRadius: 12, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: hexToRgba(accent, 0.14), color: accent, cursor: 'pointer', fontWeight: 800 }}>+ Extra Player</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '72px 1fr auto', gap: 12, alignItems: 'end', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>BADGE</div>
            <select value={draft.badge || '🛡️'} onChange={(event) => setDraft((current) => ({ ...current, badge: event.target.value }))} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #315043', borderRadius: 10, padding: '10px 8px', color: '#fff', fontSize: 15 }}>
              {OPPONENT_EMOJIS.map((emoji) => <option key={emoji} value={emoji} style={{ color: '#111', background: '#fff' }}>{emoji}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>TEAM NAME</div>
            <input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #315043', borderRadius: 10, padding: '10px 12px', color: '#fff', fontSize: 14 }} />
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, marginBottom: 5, letterSpacing: 0.5 }}>COLOUR</div>
            <input type="color" value={draft.color || accent} onChange={(event) => setDraft((current) => ({ ...current, color: event.target.value }))} style={{ width: 44, height: 38, border: 'none', background: 'transparent', cursor: 'pointer' }} />
          </div>
        </div>

        <div style={{ borderRadius: 16, border: `1px solid ${hexToRgba(accent, 0.18)}`, background: 'rgba(255,255,255,0.025)', padding: 16 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 22, color: accent, letterSpacing: 2, marginBottom: 10 }}>PLAYERS</div>
          <div style={{ color: '#96aba1', fontSize: 12, marginBottom: 12 }}>These stay basic on purpose. No cards, just names for opposition detail and matchday selection.</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {(draft.players || []).map((player, index) => (
              <div key={player.id} style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: 10, alignItems: 'center' }}>
                <div style={{ fontSize: 11, color: '#6f867b', fontWeight: 700 }}>PLAYER {index + 1}</div>
                <input value={player.name} onChange={(event) => updatePlayer(player.id, event.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #315043', borderRadius: 10, padding: '10px 12px', color: '#fff', fontSize: 14 }} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Close</button>
          <button onClick={() => onSave(normaliseCompetitiveOpponent(draft, format))} style={{ padding: '10px 16px', borderRadius: 12, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: `linear-gradient(135deg, ${hexToRgba(accent, 0.22)}, ${hexToRgba('#214531', 0.28)})`, color: accent, cursor: 'pointer', fontWeight: 800 }}>Save Team</button>
        </div>
      </div>
    </div>
  );
}

function SeasonOpponentsBrowserModal({ season, format, accent, onClose, onSave }) {
  const [opponents, setOpponents] = useState(Array.isArray(season?.opponents) ? season.opponents : []);
  const [detailOpponentId, setDetailOpponentId] = useState(null);
  const minPlayers = getFormatSideCount(format);
  const detailOpponent = opponents.find((opponent) => opponent.id === detailOpponentId) || null;

  const addOpponent = () => {
    setOpponents((prev) => [
      ...prev,
      normaliseCompetitiveOpponent({
        id: `opp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `Opponent ${prev.length + 1}`,
      }, format),
    ]);
  };

  const removeOpponent = (id) => {
    setOpponents((prev) => prev.filter((opponent) => opponent.id !== id));
    if (detailOpponentId === id) setDetailOpponentId(null);
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 820, maxHeight: 'calc(100vh - 40px)', overflowY: 'auto', borderRadius: 22, border: `1px solid ${hexToRgba(accent, 0.22)}`, background: 'linear-gradient(135deg,#101917,#141f1b)', padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 18 }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: accent, marginBottom: 6 }}>SEASON OPPONENTS</div>
            <div style={{ color: '#9ab0a5', fontSize: 13, lineHeight: 1.6 }}>Browse every team in this season, see their stats against you, then open a team to edit their details. Matchday opponent choice happens inside the matchday editor.</div>
          </div>
          <button onClick={addOpponent} style={{ padding: '10px 14px', borderRadius: 12, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: `linear-gradient(135deg, ${hexToRgba(accent, 0.22)}, ${hexToRgba('#214531', 0.28)})`, color: accent, cursor: 'pointer', fontWeight: 800 }}>+ Add Team</button>
        </div>

        <div style={{ fontSize: 12, color: '#8ea198', marginBottom: 14 }}>
          {opponents.length} opponent{opponents.length !== 1 ? 's' : ''} in this season. Each one starts with at least {minPlayers} players for {format}.
        </div>

        {opponents.length === 0 ? (
          <div style={{ borderRadius: 16, border: `1px dashed ${hexToRgba(accent, 0.2)}`, padding: 18, color: '#97aca2' }}>No opponents yet. Add the teams in this league here.</div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {opponents.map((opponent) => {
              const stats = getSeasonOpponentStats(season, opponent);
              return (
                <div key={opponent.id} style={{ borderRadius: 16, border: `1px solid ${hexToRgba(opponent.color || accent, 0.2)}`, background: 'rgba(255,255,255,0.03)', padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 800, color: '#fff' }}>
                        <span>{opponent.badge || '🛡️'}</span>
                        <span>{opponent.name}</span>
                      </div>
                      <div style={{ marginTop: 6, color: '#97aca2', fontSize: 12 }}>{(opponent.players || []).length} players ready for {format} matchdays</div>
                      <div style={{ marginTop: 4, color: '#6f867b', fontSize: 11 }}>
                        {stats.matches > 0 ? `${stats.matches} match${stats.matches !== 1 ? 'es' : ''} played vs your team this season` : 'No matches against your team yet this season'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, marginBottom: 12 }}>
                    {[
                      ['W-D-L', `${stats.wins}-${stats.draws}-${stats.losses}`],
                      ['GF', stats.goalsFor],
                      ['GA', stats.goalsAgainst],
                      ['GD', `${stats.goalDiff > 0 ? '+' : ''}${stats.goalDiff}`],
                    ].map(([label, value]) => (
                      <div key={label} style={{ borderRadius: 12, border: `1px solid ${hexToRgba(opponent.color || accent, 0.14)}`, background: 'rgba(255,255,255,0.025)', padding: '10px 8px', textAlign: 'center' }}>
                        <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, letterSpacing: 0.8, marginBottom: 4 }}>{label}</div>
                        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 22, color: '#fff', lineHeight: 1 }}>{value}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => setDetailOpponentId(opponent.id)} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#ddd', cursor: 'pointer', fontWeight: 700 }}>
                        View / Edit
                      </button>
                      <button onClick={() => removeOpponent(opponent.id)} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Close</button>
          <button
            onClick={() => onSave(opponents.map((opponent) => normaliseCompetitiveOpponent(opponent, format)).filter(Boolean))}
            style={{ padding: '10px 16px', borderRadius: 12, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: `linear-gradient(135deg, ${hexToRgba(accent, 0.22)}, ${hexToRgba('#214531', 0.28)})`, color: accent, cursor: 'pointer', fontWeight: 800 }}
          >
            Save Opponents
          </button>
        </div>

        {detailOpponent ? (
          <OpponentDetailModal
            opponent={detailOpponent}
            format={format}
            accent={detailOpponent.color || accent}
            onClose={() => setDetailOpponentId(null)}
            onSave={(nextOpponent) => {
              setOpponents((prev) => prev.map((opponent) => (
                opponent.id === nextOpponent.id ? normaliseCompetitiveOpponent(nextOpponent, format) : opponent
              )));
              setDetailOpponentId(null);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function SeasonTablePreview({ teamName, season }) {
  const rows = [
    { id: 'self', name: teamName },
    ...((season?.opponents || []).map((opponent) => ({ id: opponent.id, name: opponent.name }))),
  ].map((entry) => ({
    ...entry,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
  }));

  return (
    <div style={{ borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 16 }}>
      <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: '#ffd700', letterSpacing: 2, marginBottom: 12 }}>TABLE PREVIEW</div>
      {rows.length === 1 ? (
        <div style={{ color: '#888', fontSize: 13 }}>Add opponents to this season and the table will start filling out here.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
            <thead>
              <tr style={{ color: '#777', fontSize: 11, letterSpacing: 1 }}>
                <th style={{ textAlign: 'left', padding: '0 0 8px' }}>TEAM</th>
                {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'PTS'].map((label) => (
                  <th key={label} style={{ textAlign: 'center', padding: '0 0 8px' }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <td style={{ padding: '10px 0', color: row.id === 'self' ? '#ffd700' : '#fff', fontWeight: 700 }}>{row.name}</td>
                  {['played', 'won', 'drawn', 'lost', 'gf', 'ga', 'gd', 'pts'].map((key) => (
                    <td key={key} style={{ textAlign: 'center', color: '#bbb', fontSize: 13 }}>{row[key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function getCompetitionDateMeta(competition) {
  const dates = (competition?.seasons || [])
    .flatMap((season) => season.matchdays || [])
    .map((match) => match.date)
    .filter(Boolean)
    .sort();

  if (dates.length === 0) {
    return { first: null, last: null };
  }

  return {
    first: dates[0],
    last: dates[dates.length - 1],
  };
}

function SquadPlayerRow({ player, summary, onEdit }) {
  const avgRating = typeof summary?.avgRating === 'number' ? summary.avgRating.toFixed(1) : null;

  return (
    <button
      onClick={onEdit}
      style={{
        width: '100%',
        textAlign: 'left',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 18,
        padding: 14,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
        <PlayerAvatar player={player} size={52} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: '#fff', fontSize: 16 }}>{player.name}</div>
          <div style={{ marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap', color: '#777', fontSize: 12 }}>
            <span>{(player.defaultPosition || 'attacker').toUpperCase()}</span>
            {player.joinedYear ? <span>Since {player.joinedYear}</span> : null}
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap', color: '#bbb', fontSize: 12 }}>
            <span>Apps <strong style={{ color: '#fff' }}>{summary?.appearances || 0}</strong></span>
            <span>Goals <strong style={{ color: '#fff' }}>{summary?.goals || 0}</strong></span>
            <span>Assists <strong style={{ color: '#fff' }}>{summary?.assists || 0}</strong></span>
            {avgRating ? <span>Avg <strong style={{ color: '#ffd700' }}>{avgRating}</strong></span> : null}
          </div>
        </div>
      </div>
      <div style={{ fontSize: 13, fontWeight: 800, color: '#ffd700' }}>Edit →</div>
    </button>
  );
}

function CompetitiveWorkspaceApp({
  workspace,
  onSaveWorkspace,
  onBackToOverview,
  backupExportGroups = [],
  defaultBackupExportId = 'app:all',
  onDownloadBackupByOptionId,
  canUndo=false,
  canRedo=false,
  onUndo,
  onRedo,
}) {
  const initialState = useMemo(() => normaliseCompetitiveData(workspace?.data), [workspace?.id, workspace?.data]);

  const [teamName, setTeamName] = useState(initialState.teamName);
  const [teamBadge, setTeamBadge] = useState(initialState.teamBadge);
  const [teamColors, setTeamColors] = useState(initialState.teamColors);
  const [notes, setNotes] = useState(initialState.notes);
  const [squad, setSquad] = useState(initialState.squad);
  const [competitions, setCompetitions] = useState(initialState.competitions);
  const [tab, setTab] = useState('squad');
  const [selectedCompetitionId, setSelectedCompetitionId] = useState(null);
  const [selectedSeasonId, setSelectedSeasonId] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSection, setSettingsSection] = useState(null);
  const [selectedBackupExportId, setSelectedBackupExportId] = useState(defaultBackupExportId);
  const [backupPreview, setBackupPreview] = useState(null);
  const [backupError, setBackupError] = useState('');
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showAddWeek, setShowAddWeek] = useState(false);
  const [editingWeek, setEditingWeek] = useState(null);
  const [editingWeekFocus, setEditingWeekFocus] = useState(null);
  const [showCompetitionModal, setShowCompetitionModal] = useState(false);
  const [editingCompetition, setEditingCompetition] = useState(null);
  const [showSeasonModal, setShowSeasonModal] = useState(false);
  const [editingSeason, setEditingSeason] = useState(null);
  const [showOpponentsModal, setShowOpponentsModal] = useState(false);
  const [selectedOpponentId, setSelectedOpponentId] = useState(null);
  const [showOpponentDetail, setShowOpponentDetail] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [playerRemoval, setPlayerRemoval] = useState(null);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [editingMatch, setEditingMatch] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [seasonInsightModal, setSeasonInsightModal] = useState(null);
  const [showCompetitionMenu, setShowCompetitionMenu] = useState(false);
  const [hoveredCompetitionMenuId, setHoveredCompetitionMenuId] = useState(null);
  const incomingWorkspaceState = useMemo(() => normaliseCompetitiveData(workspace?.data), [workspace?.data]);
  const incomingWorkspaceSerialized = useMemo(() => JSON.stringify(incomingWorkspaceState), [incomingWorkspaceState]);
  const lastSyncedRef = useRef(incomingWorkspaceSerialized);
  const pendingWorkspaceSaveRef = useRef(null);
  const latestPendingSaveRef = useRef(null);
  const latestOnSaveWorkspaceRef = useRef(onSaveWorkspace);

  useEffect(() => {
    latestOnSaveWorkspaceRef.current = onSaveWorkspace;
  }, [onSaveWorkspace]);

  useEffect(() => {
    const nextState = incomingWorkspaceState;
    if (pendingWorkspaceSaveRef.current) {
      clearTimeout(pendingWorkspaceSaveRef.current);
      pendingWorkspaceSaveRef.current = null;
      latestPendingSaveRef.current = null;
    }
    if (lastSyncedRef.current === incomingWorkspaceSerialized) {
      return;
    }
    lastSyncedRef.current = incomingWorkspaceSerialized;
    setTeamName(nextState.teamName);
    setTeamBadge(nextState.teamBadge);
    setTeamColors(nextState.teamColors);
    setNotes(nextState.notes);
    setSquad(nextState.squad);
    setCompetitions(nextState.competitions);
    setTab('squad');
    setSelectedCompetitionId(null);
    setSelectedSeasonId(null);
    setShowSettings(false);
    setSettingsSection(null);
    setSelectedBackupExportId(defaultBackupExportId);
    setBackupPreview(null);
    setBackupError('');
    setShowAddPlayer(false);
    setSelectedPlayer(null);
    setShowAddWeek(false);
    setEditingWeek(null);
    setEditingWeekFocus(null);
    setShowCompetitionModal(false);
    setEditingCompetition(null);
    setShowSeasonModal(false);
    setEditingSeason(null);
    setShowOpponentsModal(false);
    setSelectedOpponentId(null);
    setShowOpponentDetail(false);
    setEditingPlayer(null);
    setPlayerRemoval(null);
    setShowMatchModal(false);
    setEditingMatch(null);
    setConfirm(null);
    setSeasonInsightModal(null);
    setShowCompetitionMenu(false);
    setHoveredCompetitionMenuId(null);
  }, [workspace?.id, incomingWorkspaceSerialized, incomingWorkspaceState]);

  useEffect(() => {
    setSelectedBackupExportId(defaultBackupExportId);
  }, [defaultBackupExportId]);

  useEffect(() => {
    const nextPayload = normaliseCompetitiveData({
      teamName,
      teamBadge,
      teamColors,
      notes,
      squad,
      competitions,
    });
    const serialized = JSON.stringify(nextPayload);
    if (lastSyncedRef.current === serialized) {
      return;
    }
    lastSyncedRef.current = serialized;
    latestPendingSaveRef.current = { workspaceId: workspace?.id, payload: nextPayload };
    if (pendingWorkspaceSaveRef.current) {
      clearTimeout(pendingWorkspaceSaveRef.current);
    }
    pendingWorkspaceSaveRef.current = window.setTimeout(() => {
      const pendingSave = latestPendingSaveRef.current;
      if (pendingSave) {
        latestOnSaveWorkspaceRef.current?.(pendingSave.workspaceId, pendingSave.payload);
      }
      pendingWorkspaceSaveRef.current = null;
      latestPendingSaveRef.current = null;
    }, WORKSPACE_SAVE_DEBOUNCE_MS);
  }, [workspace?.id, teamName, teamBadge, teamColors, notes, squad, competitions, onSaveWorkspace]);

  useEffect(() => () => {
    if (pendingWorkspaceSaveRef.current) {
      clearTimeout(pendingWorkspaceSaveRef.current);
      const pendingSave = latestPendingSaveRef.current;
      if (pendingSave) {
        latestOnSaveWorkspaceRef.current?.(pendingSave.workspaceId, pendingSave.payload);
      }
    }
  }, []);

  const exportCompetitiveBackup = React.useCallback(() => {
    onDownloadBackupByOptionId?.(selectedBackupExportId);
  }, [onDownloadBackupByOptionId, selectedBackupExportId]);

  const selectCompetitiveBackupFile = React.useCallback((file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const preview = parseWorkspaceBackup(event.target.result, 'competitive');
        setBackupPreview(preview);
        setBackupError('');
      } catch (error) {
        setBackupPreview(null);
        setBackupError(error?.message || 'Invalid file - could not load data.');
      }
    };
    reader.readAsText(file);
  }, []);

  const restoreCompetitiveBackup = React.useCallback(() => {
    if (!backupPreview?.payload) return;
    const nextData = normaliseCompetitiveData(backupPreview.payload);
    setTeamName(nextData.teamName);
    setTeamBadge(nextData.teamBadge);
    setTeamColors(nextData.teamColors);
    setNotes(nextData.notes);
    setSquad(nextData.squad);
    setCompetitions(nextData.competitions);
    setSelectedCompetitionId(null);
    setSelectedSeasonId(null);
    setBackupPreview(null);
    setBackupError('');
    setShowSettings(false);
  }, [backupPreview]);

  const clearCompetitiveBackupPreview = React.useCallback(() => {
    setBackupPreview(null);
    setBackupError('');
  }, []);

  const summary = useMemo(() => ({
    squadSize: squad.length,
    attackers: squad.filter((player) => player.defaultPosition === 'attacker').length,
    playmakers: squad.filter((player) => player.defaultPosition === 'playmaker').length,
    defenders: squad.filter((player) => player.defaultPosition === 'defender').length,
  }), [squad]);

  const squadById = useMemo(
    () => Object.fromEntries(squad.map((player) => [String(player.id), player])),
    [squad]
  );

  const allSeasonWeeks = useMemo(
    () => competitions.flatMap((competition) => (competition.seasons || []).flatMap((season) => season.matchdays || [])),
    [competitions]
  );

  const playerSummary = useMemo(() => buildCompetitivePlayerSummary(allSeasonWeeks), [allSeasonWeeks]);

  const competitionSummary = useMemo(() => ({
    competitions: competitions.length,
    seasons: competitions.reduce((total, competition) => total + (competition.seasons?.length || 0), 0),
  }), [competitions]);

  const selectedCompetition = useMemo(
    () => competitions.find((competition) => competition.id === selectedCompetitionId) || null,
    [competitions, selectedCompetitionId]
  );

  const selectedSeason = useMemo(
    () => selectedCompetition?.seasons?.find((season) => season.id === selectedSeasonId) || null,
    [selectedCompetition, selectedSeasonId]
  );
  const selectedOpponent = useMemo(
    () => selectedSeason?.opponents?.find((opponent) => opponent.id === selectedOpponentId) || null,
    [selectedSeason, selectedOpponentId]
  );
  const editingWeekOpponent = useMemo(() => {
    if (!editingWeek || !selectedSeason) return null;
    return (selectedSeason.opponents || []).find((opponent) => (
      (editingWeek.opponentId && opponent.id === editingWeek.opponentId)
      || (!editingWeek.opponentId && editingWeek.opponent && opponent.name === editingWeek.opponent)
    )) || null;
  }, [editingWeek, selectedSeason]);

  useEffect(() => {
    if (!selectedCompetition) {
      if (selectedSeasonId !== null) {
        setSelectedSeasonId(null);
      }
      return;
    }
    if (selectedSeasonId && !selectedSeason) {
      setSelectedSeasonId(null);
    }
  }, [selectedCompetition, selectedSeason, selectedSeasonId]);

  useEffect(() => {
    if (!selectedSeason) {
      if (selectedOpponentId !== null) {
        setSelectedOpponentId(null);
      }
      setShowOpponentDetail(false);
      return;
    }
    if (selectedOpponentId && !selectedOpponent) {
      setSelectedOpponentId(null);
      setShowOpponentDetail(false);
    }
  }, [selectedSeason, selectedOpponent, selectedOpponentId]);

  useEffect(() => {
    if (typeof window !== 'undefined' && (selectedCompetitionId || selectedSeasonId)) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedCompetitionId, selectedSeasonId]);

  const seasonMatches = selectedSeason?.matchdays || [];
  const competitionViewMode = selectedSeason ? 'season' : selectedCompetition ? 'competition' : 'overview';
  const selectedCompetitionAccent = getCompetitionAccent(selectedCompetition);
  const selectedSeasonAccent = getCompetitionAccent(selectedCompetition);

  useEffect(() => {
    if (tab === 'competitions' && competitionViewMode === 'season') {
      import('./SessionModals');
    }
  }, [tab, competitionViewMode]);

  const seasonPlayerPool = useMemo(() => {
    if (!selectedSeason) return squad;
    const opponentPlayers = (selectedSeason.opponents || []).flatMap((opponent) =>
      (opponent.players || []).map((player, index) => ({
        id: `season-${selectedSeason.id}-${opponent.id}-${player.id || index}`,
        name: player.name,
        defaultPosition: 'attacker',
        color: opponent.color || '#81c784',
        photo: '',
        team: 'blue',
      }))
    );
    return [...squad, ...opponentPlayers];
  }, [selectedSeason, squad]);

  const matchSummary = useMemo(() => {
    const wins = seasonMatches.filter((match) => match.teamScore > match.opponentScore).length;
    const draws = seasonMatches.filter((match) => match.teamScore === match.opponentScore).length;
    const losses = seasonMatches.filter((match) => match.teamScore < match.opponentScore).length;
    const goalsFor = seasonMatches.reduce((total, match) => total + (Number(match.teamScore) || 0), 0);
    const goalsAgainst = seasonMatches.reduce((total, match) => total + (Number(match.opponentScore) || 0), 0);
    return { wins, draws, losses, goalsFor, goalsAgainst };
  }, [seasonMatches]);
  const seasonInsights = useMemo(
    () => selectedSeason ? buildCompetitiveSeasonInsights(selectedSeason, {
      id: workspace?.id ? `${workspace.id}-team` : 'our-team',
      name: teamName,
      badge: teamBadge,
      color: teamColors?.primary,
    }) : null,
    [selectedSeason, workspace?.id, teamName, teamBadge, teamColors?.primary]
  );

  const upsertCompetition = (nextCompetition) => {
    setCompetitions((prev) => {
      const exists = prev.some((competition) => competition.id === nextCompetition.id);
      const next = exists
        ? prev.map((competition) => competition.id === nextCompetition.id ? nextCompetition : competition)
        : [...prev, nextCompetition];
      return next;
    });
    setSelectedCompetitionId(nextCompetition.id);
    setSelectedSeasonId(null);
    setShowCompetitionModal(false);
    setEditingCompetition(null);
  };

  const upsertSeason = (nextSeason) => {
    if (!selectedCompetition) return;
    const wasEditing = Boolean(editingSeason);
    setCompetitions((prev) => prev.map((competition) => (
      competition.id === selectedCompetition.id
        ? {
            ...competition,
            seasons: (() => {
              const exists = competition.seasons?.some((season) => season.id === nextSeason.id);
              return exists
                ? competition.seasons.map((season) => season.id === nextSeason.id ? nextSeason : season)
                : [...(competition.seasons || []), nextSeason];
            })(),
          }
        : competition
    )));
    setSelectedSeasonId(wasEditing ? nextSeason.id : null);
    setShowSeasonModal(false);
    setEditingSeason(null);
  };

  const updateSeasonOpponents = (nextOpponents) => {
    if (!selectedCompetition || !selectedSeason) return;
    setCompetitions((prev) => prev.map((competition) => (
      competition.id === selectedCompetition.id
        ? {
            ...competition,
            seasons: (competition.seasons || []).map((season) => (
              season.id === selectedSeason.id
                ? { ...season, opponents: nextOpponents.map((opponent) => normaliseCompetitiveOpponent(opponent, competition.format)).filter(Boolean) }
                : season
            )),
          }
        : competition
    )));
    setShowOpponentsModal(false);
  };

  const saveSelectedOpponent = (nextOpponent) => {
    if (!selectedCompetition || !selectedSeason || !nextOpponent) return;
    setCompetitions((prev) => prev.map((competition) => (
      competition.id === selectedCompetition.id
        ? {
            ...competition,
            seasons: (competition.seasons || []).map((season) => (
              season.id === selectedSeason.id
                ? {
                    ...season,
                    opponents: (season.opponents || []).map((opponent) => (
                      opponent.id === nextOpponent.id
                        ? normaliseCompetitiveOpponent(nextOpponent, competition.format)
                        : opponent
                    )),
                  }
                : season
            )),
          }
        : competition
    )));
  };

  const updateSelectedSeasonMatchdays = (updater) => {
    if (!selectedCompetition || !selectedSeason) return;
    setCompetitions((prev) => prev.map((competition) => (
      competition.id === selectedCompetition.id
        ? {
            ...competition,
            seasons: (competition.seasons || []).map((season) => (
              season.id === selectedSeason.id
                ? {
                    ...season,
                    matchdays: typeof updater === 'function'
                      ? updater(season.matchdays || [])
                      : updater,
                  }
                : season
            )),
          }
        : competition
    )));
  };

  const updateAllCompetitionMatchdays = (transform) => {
    setCompetitions((prev) => prev.map((competition) => ({
      ...competition,
      seasons: (competition.seasons || []).map((season) => ({
        ...season,
        matchdays: (season.matchdays || []).map((match) => transform(match, season, competition)),
      })),
    })));
  };

  const openSeasonForWeek = (weekId) => {
    for (const competition of competitions) {
      const season = (competition.seasons || []).find((candidate) => (candidate.matchdays || []).some((week) => week.id === weekId));
      if (season) {
        setTab('competitions');
        setSelectedCompetitionId(competition.id);
        setSelectedSeasonId(season.id);
        return { competition, season };
      }
    }
    return null;
  };

  const addSeasonWeek = (week) => {
    const nextWeek = normaliseCompetitiveWeek(week);
    updateSelectedSeasonMatchdays((current = []) => nextWeek ? [nextWeek, ...current] : current);
  };

  const saveSeasonWeek = (week) => {
    const nextWeek = normaliseCompetitiveWeek({ ...week, lastEdited: new Date().toISOString() });
    updateSelectedSeasonMatchdays((current = []) => current.map((entry) => (
      entry.id === week.id && nextWeek
        ? nextWeek
        : entry
    )));
  };

  const deleteSeasonWeek = (weekId) => {
    updateSelectedSeasonMatchdays((current = []) => current.filter((entry) => entry.id !== weekId));
  };

  return (
    <>
      <div style={{ background: `linear-gradient(180deg, ${COMPETITIVE_THEME.shellTop}, ${COMPETITIVE_THEME.shellBottom})`, borderBottom: `1px solid ${COMPETITIVE_THEME.panelBorder}`, padding: '0 24px', boxShadow: 'inset 0 -1px 0 rgba(255,255,255,0.03)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 72, gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              onClick={onBackToOverview}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: `1px solid ${COMPETITIVE_THEME.panelBorder}`,
                background: 'rgba(255,255,255,0.03)',
                color: '#c5d6cc',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              ← Teams
            </button>
            <div style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.12)',
              background: `linear-gradient(135deg, ${teamColors.primary}, ${teamColors.secondary})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              color: '#fff',
              boxShadow: `0 10px 24px ${hexToRgba(teamColors.primary || '#69d77d', 0.22)}`,
            }}>
              {teamBadge}
            </div>
            <div>
              <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: COMPETITIVE_THEME.title, letterSpacing: 4 }}>{teamName.toUpperCase()}</div>
              <div style={{ fontSize: 10, color: '#5d7267', letterSpacing: 2 }}>COMPETITIVE WORKSPACE</div>
              <button
                onClick={() => { setSettingsSection('setup'); setShowSettings(true); }}
                style={{
                  marginTop: 6,
                  padding: '5px 10px',
                  borderRadius: 999,
                  border: `1px solid ${COMPETITIVE_THEME.panelBorder}`,
                  background: 'rgba(255,255,255,0.04)',
                  color: '#cfe6d7',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: 0.7,
                }}
              >
                EDIT TEAM
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <HistoryButtons canUndo={canUndo} canRedo={canRedo} onUndo={onUndo} onRedo={onRedo} />
            <button
              onClick={() => setTab('squad')}
              style={{
                padding: '8px 18px',
                borderRadius: 10,
                border: 'none',
                cursor: 'pointer',
                background: tab === 'squad' ? 'rgba(105,215,125,0.14)' : 'transparent',
                color: tab === 'squad' ? COMPETITIVE_THEME.title : '#8ea198',
                fontFamily: "'DM Sans',sans-serif",
                fontWeight: 600,
                fontSize: 14,
                borderBottom: tab === 'squad' ? `2px solid ${COMPETITIVE_THEME.accent}` : '2px solid transparent',
              }}
            >
              👥 Squad
            </button>
            <div
              style={{ position: 'relative', paddingBottom: 10, marginBottom: -10 }}
              onMouseEnter={() => setShowCompetitionMenu(true)}
              onMouseLeave={() => { setShowCompetitionMenu(false); setHoveredCompetitionMenuId(null); }}
            >
              <button
                onClick={() => { setTab('competitions'); setSelectedCompetitionId(null); setSelectedSeasonId(null); }}
                style={{
                  padding: '8px 18px',
                  borderRadius: 10,
                  border: 'none',
                  cursor: 'pointer',
                  background: tab === 'competitions' ? 'rgba(105,215,125,0.14)' : 'transparent',
                  color: tab === 'competitions' ? COMPETITIVE_THEME.title : '#8ea198',
                  fontFamily: "'DM Sans',sans-serif",
                  fontWeight: 600,
                  fontSize: 14,
                  borderBottom: tab === 'competitions' ? `2px solid ${COMPETITIVE_THEME.accent}` : '2px solid transparent',
                }}
              >
                🏆 Competitions
              </button>
              {showCompetitionMenu && (
                <div style={{ position: 'absolute', top: 'calc(100% + 2px)', right: 0, minWidth: 260, borderRadius: 16, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'linear-gradient(180deg, rgba(15,23,20,0.98), rgba(10,16,14,0.98))', boxShadow: '0 24px 44px rgba(0,0,0,0.44)', padding: 10, zIndex: 80 }}>
                  <div style={{ fontSize: 10, color: '#698077', fontWeight: 800, letterSpacing: 1.1, margin: '2px 6px 8px' }}>LEAGUES & SEASONS</div>
                  {competitions.length === 0 ? (
                    <div style={{ padding: '10px 12px', color: '#7b9087', fontSize: 12 }}>No leagues yet.</div>
                  ) : competitions.map((competition) => {
                    const accent = getCompetitionAccent(competition);
                    const isHovered = hoveredCompetitionMenuId === competition.id;
                    return (
                      <div key={competition.id} style={{ position: 'relative' }} onMouseEnter={() => setHoveredCompetitionMenuId(competition.id)}>
                        <button
                          onClick={() => {
                            setTab('competitions');
                            setSelectedCompetitionId(competition.id);
                            setSelectedSeasonId(null);
                            setShowCompetitionMenu(false);
                            setHoveredCompetitionMenuId(null);
                          }}
                          style={{ width: '100%', textAlign: 'left', padding: '11px 12px', borderRadius: 12, border: 'none', background: isHovered ? hexToRgba(accent, 0.14) : 'transparent', color: '#ecfff1', cursor: 'pointer' }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                            <span style={{ fontWeight: 800 }}>{competition.name}</span>
                            <span style={{ fontSize: 10, color: accent, border: `1px solid ${hexToRgba(accent, 0.36)}`, borderRadius: 999, padding: '2px 8px' }}>{competition.format}</span>
                          </div>
                        </button>
                        {isHovered && (competition.seasons || []).length > 0 && (
                          <div style={{ position: 'absolute', top: 0, left: 'calc(100% + 2px)', minWidth: 220, borderRadius: 16, border: `1px solid ${hexToRgba(accent, 0.3)}`, background: 'linear-gradient(180deg, rgba(15,23,20,0.98), rgba(10,16,14,0.98))', boxShadow: '0 24px 44px rgba(0,0,0,0.44)', padding: 10 }}>
                            <div style={{ fontSize: 10, color: accent, fontWeight: 800, letterSpacing: 1.1, margin: '2px 6px 8px' }}>{competition.name.toUpperCase()}</div>
                            {(competition.seasons || []).map((season) => (
                              <button
                                key={season.id}
                                onClick={() => {
                                  setTab('competitions');
                                  setSelectedCompetitionId(competition.id);
                                  setSelectedSeasonId(season.id);
                                  setShowCompetitionMenu(false);
                                  setHoveredCompetitionMenuId(null);
                                }}
                                style={{ width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: 'none', background: 'transparent', color: '#d7ebe0', cursor: 'pointer', fontWeight: 700 }}
                              >
                                {season.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <button onClick={() => { setSettingsSection('backup'); setShowSettings(true); }} style={{ padding: '8px 10px', borderRadius: 10, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.03)', color: '#7e9489', cursor: 'pointer', fontSize: 16, lineHeight: 1 }} title="Team settings">⚙️</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 24px 40px', minHeight: 'calc(100vh - 72px)', background: 'linear-gradient(180deg, rgba(14,20,18,0), rgba(26,46,34,0.08) 38%, rgba(8,12,11,0))' }}>
        {!(tab === 'competitions' && competitionViewMode !== 'overview') && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 18, marginBottom: 22 }}>
          <div style={{ borderRadius: 26, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: `linear-gradient(135deg, ${COMPETITIVE_THEME.panelTop}, ${COMPETITIVE_THEME.panelBottom})`, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 34, color: COMPETITIVE_THEME.title, letterSpacing: 2, marginBottom: 8 }}>TEAM OVERVIEW</div>
                <div style={{ color: '#c8d8cf', lineHeight: 1.7, maxWidth: 540 }}>
                  This is the competitive side’s safe scaffold. Shared player editing can be reused here, but pickup-only rules like team balance, casual free-placement assumptions, and rotating mixed-team logic stay out of this workspace.
                </div>
              </div>
              <button
                onClick={() => { setSettingsSection('setup'); setShowSettings(true); }}
                style={{
                  padding: '11px 14px',
                  borderRadius: 14,
                  border: `1px solid ${COMPETITIVE_THEME.panelBorder}`,
                  background: 'rgba(255,255,255,0.03)',
                  color: '#d8e6de',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                EDIT TEAM
              </button>
            </div>
          </div>

          <div style={{ borderRadius: 26, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: `linear-gradient(135deg, ${COMPETITIVE_THEME.panelTop}, ${COMPETITIVE_THEME.panelBottom})`, padding: 22 }}>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: COMPETITIVE_THEME.title, letterSpacing: 2, marginBottom: 12 }}>SQUAD SNAPSHOT</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {[
                ['Players', summary.squadSize],
                ['Attackers', summary.attackers],
                ['Playmakers', summary.playmakers],
                ['Defenders', summary.defenders],
                ['Competitions', competitionSummary.competitions],
                ['Seasons', competitionSummary.seasons],
              ].map(([label, value]) => (
                  <div key={label} style={{ borderRadius: 16, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.025)', padding: 14 }}>
                    <div style={{ fontSize: 10, color: '#71867c', fontWeight: 700, letterSpacing: 1.1, marginBottom: 6 }}>{label.toUpperCase()}</div>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, lineHeight: 1, color: '#fff' }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        )}

        {tab === 'squad' && (
          <div style={{ borderRadius: 26, border: '1px solid rgba(255,255,255,0.08)', background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))', padding: 22 }}>
              <Suspense fallback={<FootballLoadingState label="Loading Competitive Squad" compact={true} />}>
              <SquadTab
                players={squad}
                weeks={allSeasonWeeks}
                playerAbsences={{}}
                onOpenPlayer={setSelectedPlayer}
                onEditPlayer={setEditingPlayer}
                onShowPlayerAbsences={() => {}}
                onShowAddPlayer={() => setShowAddPlayer(true)}
              />
            </Suspense>
          </div>
        )}

        {tab === 'competitions' && competitionViewMode === 'overview' && (
          <div style={{ display: 'grid', gap: 18 }}>
            <div style={{ borderRadius: 26, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: `linear-gradient(135deg, ${COMPETITIVE_THEME.panelTop}, ${COMPETITIVE_THEME.panelBottom})`, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 18 }}>
                <div>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, color: COMPETITIVE_THEME.title, letterSpacing: 2 }}>COMPETITIONS / LEAGUES</div>
                  <div style={{ color: COMPETITIVE_THEME.textMuted, fontSize: 13 }}>Create a competition track for each football format, then open that league to build seasons inside it.</div>
                </div>
                <button
                  onClick={() => { setEditingCompetition(null); setShowCompetitionModal(true); }}
                  style={{
                    padding: '11px 15px',
                    borderRadius: 14,
                    border: `1px solid ${hexToRgba(COMPETITIVE_THEME.accent, 0.3)}`,
                    background: `linear-gradient(135deg, ${hexToRgba(COMPETITIVE_THEME.accent, 0.22)}, ${hexToRgba('#2b6240', 0.18)})`,
                    color: COMPETITIVE_THEME.accentSoft,
                    cursor: 'pointer',
                    fontWeight: 800,
                  }}
                >
                  + CREATE COMPETITION
                </button>
              </div>

              {competitions.length === 0 ? (
                <div style={{ borderRadius: 18, border: `1px dashed ${COMPETITIVE_THEME.panelBorder}`, padding: 22, color: '#93a59d' }}>
                  No competitions yet. Create a format-based league track first, like 5v5 League or 7v7 League.
                </div>
              ) : !selectedCompetition ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                  {competitions.map((competition) => {
                    const dateMeta = getCompetitionDateMeta(competition);
                    const accent = getCompetitionAccent(competition);
                    return (
                      <button
                        key={competition.id}
                        onClick={() => {
                          setSelectedCompetitionId(competition.id);
                          setSelectedSeasonId(null);
                        }}
                        style={{
                          textAlign: 'left',
                          borderRadius: 22,
                          border: `1px solid ${hexToRgba(accent, 0.28)}`,
                          background: `linear-gradient(180deg, ${hexToRgba(accent, 0.14)}, rgba(255,255,255,0.025))`,
                          padding: 20,
                          minHeight: 220,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          boxShadow: `inset 0 1px 0 ${hexToRgba(accent, 0.12)}`,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 30, color: accent, letterSpacing: 2 }}>{competition.name}</div>
                            <span style={{ fontSize: 11, color: accent, border: `1px solid ${hexToRgba(accent, 0.36)}`, borderRadius: 999, padding: '2px 8px' }}>{competition.format}</span>
                          </div>
                          <div style={{ color: '#d6e3dc', fontSize: 13, marginBottom: 16 }}>
                            {(competition.seasons?.length || 0) === 0
                              ? 'No seasons yet'
                              : `Up to ${(competition.seasons || [])[competition.seasons.length - 1]?.name || 'Season 1'}`}
                          </div>
                        </div>

                        <div style={{ display: 'grid', gap: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#8ea198', fontSize: 12 }}>
                            <span>Latest season</span>
                            <strong style={{ color: '#fff' }}>{(competition.seasons || [])[competition.seasons.length - 1]?.name || 'Season 1'}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#8ea198', fontSize: 12 }}>
                            <span>First recorded</span>
                            <strong style={{ color: '#fff' }}>{dateMeta.first ? new Date(dateMeta.first).toLocaleDateString('en-GB') : 'None yet'}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#8ea198', fontSize: 12 }}>
                            <span>Last recorded</span>
                            <strong style={{ color: '#fff' }}>{dateMeta.last ? new Date(dateMeta.last).toLocaleDateString('en-GB') : 'None yet'}</strong>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                    <div>
                      <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: '#ffd700', letterSpacing: 2 }}>{selectedCompetition.name.toUpperCase()}</div>
                      <div style={{ color: '#888', fontSize: 12 }}>League page · {selectedCompetition.format} football</div>
                    </div>
                    <div style={{ padding: '8px 12px', borderRadius: 999, border: '1px solid rgba(255,215,0,0.22)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', fontSize: 12, fontWeight: 800 }}>
                      Seasons
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                    <button onClick={() => { setSelectedCompetitionId(null); setSelectedSeasonId(null); }} style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>
                      ← All Competitions
                    </button>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button onClick={() => { setEditingCompetition(selectedCompetition); setShowCompetitionModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#ddd', cursor: 'pointer', fontWeight: 700 }}>Edit Competition</button>
                      <button onClick={() => { setEditingSeason(null); setShowSeasonModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.28)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>+ Add Season</button>
                    </div>
                  </div>

                  {!selectedSeason ? (
                    <>
                      <div style={{ borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 18 }}>
                        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 30, color: '#ffd700', letterSpacing: 2, marginBottom: 6 }}>{selectedCompetition.name.toUpperCase()}</div>
                        <div style={{ color: '#888', fontSize: 13 }}>Locked format: {selectedCompetition.format}. Create seasons here, then click into a season to manage that season’s opponents and matches.</div>
                      </div>

                      {(selectedCompetition.seasons || []).length === 0 ? (
                        <div style={{ borderRadius: 18, border: '1px dashed rgba(255,255,255,0.12)', padding: 22, color: '#999' }}>
                          No seasons yet. Add the first season inside this competition.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: 14 }}>
                          {(selectedCompetition.seasons || []).map((season) => (
                            <button
                              key={season.id}
                              onClick={() => setSelectedSeasonId(season.id)}
                              style={{
                                textAlign: 'left',
                                borderRadius: 22,
                                border: '1px solid rgba(255,255,255,0.08)',
                                background: 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))',
                                padding: 20,
                                minHeight: 148,
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 16,
                              }}
                            >
                              <div>
                                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, color: '#ffd700', letterSpacing: 2, marginBottom: 6 }}>{season.name}</div>
                                <div style={{ color: '#bbb', fontSize: 13 }}>{selectedCompetition.format} football</div>
                              </div>
                              <div style={{ display: 'grid', gap: 8, minWidth: 180 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#888', fontSize: 12 }}>
                                  <span>Opponents</span>
                                  <strong style={{ color: '#fff' }}>{season.opponents?.length || 0}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#888', fontSize: 12 }}>
                                  <span>Matches</span>
                                  <strong style={{ color: '#fff' }}>{season.matchdays?.length || 0}</strong>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ display: 'grid', gap: 16 }}>
                      <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                        <div>
                          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: '#ffd700', letterSpacing: 2 }}>{selectedSeason.name.toUpperCase()}</div>
                          <div style={{ color: '#888', fontSize: 12 }}>Season page · {selectedCompetition.name} · {selectedCompetition.format}</div>
                        </div>
                        <div style={{ padding: '8px 12px', borderRadius: 999, border: '1px solid rgba(255,215,0,0.22)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', fontSize: 12, fontWeight: 800 }}>
                          Overview
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                        <button onClick={() => setSelectedSeasonId(null)} style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>
                          ← Back To Seasons
                        </button>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <button onClick={() => { setEditingSeason(selectedSeason); setShowSeasonModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#ddd', cursor: 'pointer', fontWeight: 700 }}>Edit Season</button>
                          <button onClick={() => setShowOpponentsModal(true)} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.28)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>Manage Opponents</button>
                          <button onClick={() => { setEditingMatch(null); setShowMatchModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.28)', background: 'linear-gradient(135deg, rgba(255,215,0,0.18), rgba(255,170,0,0.12))', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>+ Add Match</button>
                        </div>
                      </div>

                      <div style={{ borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 18 }}>
                        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 30, color: '#ffd700', letterSpacing: 2, marginBottom: 6 }}>{selectedSeason.name.toUpperCase()}</div>
                        <div style={{ color: '#888', fontSize: 13 }}>Inside {selectedCompetition.name} • {selectedCompetition.format} football</div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                        {[
                          ['Opponents', selectedSeason.opponents?.length || 0],
                          ['Matches', seasonMatches.length],
                          ['Wins', matchSummary.wins],
                          ['Draws', matchSummary.draws],
                          ['Losses', matchSummary.losses],
                          ['Goals For', matchSummary.goalsFor],
                          ['Goals Against', matchSummary.goalsAgainst],
                        ].map(([label, value]) => (
                          <div key={label} style={{ borderRadius: 16, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 14 }}>
                            <div style={{ fontSize: 10, color: '#666', fontWeight: 700, letterSpacing: 1.1, marginBottom: 6 }}>{String(label).toUpperCase()}</div>
                            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, lineHeight: 1, color: '#fff' }}>{value}</div>
                          </div>
                        ))}
                      </div>

                      <div style={{ borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 18 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                          <div>
                            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: '#ffd700', letterSpacing: 2 }}>OPPONENT TEAMS</div>
                            <div style={{ color: '#888', fontSize: 13 }}>The teams for this season live here. Adding their players later stays optional.</div>
                          </div>
                          <button onClick={() => setShowOpponentsModal(true)} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.28)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>Manage Opponents</button>
                        </div>

                        {selectedSeason.opponents?.length ? (
                          <div style={{ display: 'grid', gap: 10 }}>
                            {selectedSeason.opponents.map((opponent) => (
                              <div key={opponent.id} style={{ borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 14 }}>
                                <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>{opponent.name}</div>
                                <div style={{ marginTop: 4, color: '#888', fontSize: 12 }}>Optional opposition players: {opponent.playerCount || 0}</div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ borderRadius: 16, border: '1px dashed rgba(255,255,255,0.12)', padding: 18, color: '#888' }}>
                            No opposition teams added yet for this season.
                          </div>
                        )}
                      </div>

                      <div style={{ borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 18 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                          <div>
                            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: '#ffd700', letterSpacing: 2 }}>MATCHES</div>
                            <div style={{ color: '#888', fontSize: 13 }}>This season’s matches live here. This is where the competition-specific schedule grows.</div>
                          </div>
                          <button onClick={() => { setEditingMatch(null); setShowMatchModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.28)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>+ Add Match</button>
                        </div>

                        {seasonMatches.length === 0 ? (
                          <div style={{ borderRadius: 16, border: '1px dashed rgba(255,255,255,0.12)', padding: 18, color: '#888' }}>
                            No matches yet for this season.
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gap: 12 }}>
                            {seasonMatches.map((match) => (
                              <MatchCard
                                key={match.id}
                                teamName={teamName}
                                match={match}
                                squadById={squadById}
                                onEdit={() => {
                                  setEditingMatch(match);
                                  setShowMatchModal(true);
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'competitions' && competitionViewMode === 'competition' && selectedCompetition && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ borderRadius: 18, border: `1px solid ${hexToRgba(selectedCompetitionAccent, 0.32)}`, background: `linear-gradient(135deg, ${hexToRgba(selectedCompetitionAccent, 0.16)}, rgba(255,255,255,0.03))`, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, boxShadow: `0 18px 36px ${hexToRgba(selectedCompetitionAccent, 0.08)}` }}>
              <div>
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: selectedCompetitionAccent, letterSpacing: 2 }}>{selectedCompetition.name.toUpperCase()}</div>
                <div style={{ color: '#9fb1a8', fontSize: 12 }}>League page · {selectedCompetition.format} football</div>
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 999, border: `1px solid ${hexToRgba(selectedCompetitionAccent, 0.3)}`, background: hexToRgba(selectedCompetitionAccent, 0.16), color: selectedCompetitionAccent, fontSize: 12, fontWeight: 800 }}>
                Seasons
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <button onClick={() => { setSelectedCompetitionId(null); setSelectedSeasonId(null); }} style={{ padding: '8px 12px', borderRadius: 10, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.03)', color: '#c4d6cd', cursor: 'pointer', fontWeight: 700 }}>
                ← All Competitions
              </button>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => { setEditingCompetition(selectedCompetition); setShowCompetitionModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.03)', color: '#dceae3', cursor: 'pointer', fontWeight: 700 }}>Edit Competition</button>
                <button onClick={() => { setEditingSeason(null); setShowSeasonModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${hexToRgba(selectedCompetitionAccent, 0.3)}`, background: hexToRgba(selectedCompetitionAccent, 0.14), color: selectedCompetitionAccent, cursor: 'pointer', fontWeight: 800 }}>+ Add Season</button>
              </div>
            </div>

            {(selectedCompetition.seasons || []).length === 0 ? (
              <div style={{ borderRadius: 18, border: `1px dashed ${COMPETITIVE_THEME.panelBorder}`, padding: 22, color: '#99aba3' }}>
                No seasons yet. Add the first season inside this competition.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {(selectedCompetition.seasons || []).map((season) => (
                  <button
                    key={season.id}
                    onClick={() => setSelectedSeasonId(season.id)}
                    style={{
                      textAlign: 'left',
                      borderRadius: 22,
                      border: `1px solid ${hexToRgba(selectedCompetitionAccent, 0.22)}`,
                      background: `linear-gradient(180deg, ${hexToRgba(selectedCompetitionAccent, 0.12)}, rgba(255,255,255,0.02))`,
                      padding: 20,
                      minHeight: 148,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, color: selectedCompetitionAccent, letterSpacing: 2, marginBottom: 6 }}>{season.name}</div>
                      <div style={{ color: '#ceddd6', fontSize: 13 }}>{selectedCompetition.format} football</div>
                    </div>
                    <div style={{ display: 'grid', gap: 8, minWidth: 180 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#8ea198', fontSize: 12 }}>
                        <span>Opponents</span>
                        <strong style={{ color: '#fff' }}>{season.opponents?.length || 0}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#8ea198', fontSize: 12 }}>
                        <span>Matches</span>
                        <strong style={{ color: '#fff' }}>{season.matchdays?.length || 0}</strong>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'competitions' && competitionViewMode === 'season' && selectedCompetition && selectedSeason && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ borderRadius: 18, border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.34)}`, background: `linear-gradient(135deg, ${hexToRgba(selectedSeasonAccent, 0.16)}, rgba(255,255,255,0.03))`, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, boxShadow: `0 18px 36px ${hexToRgba(selectedSeasonAccent, 0.08)}` }}>
              <div>
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: selectedSeasonAccent, letterSpacing: 2 }}>{selectedSeason.name.toUpperCase()}</div>
                <div style={{ color: '#a4b6ae', fontSize: 12 }}>{selectedCompetition.name} · {selectedCompetition.format} football</div>
              </div>
              <div style={{ padding: '8px 12px', borderRadius: 999, border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.34)}`, background: hexToRgba(selectedSeasonAccent, 0.16), color: selectedSeasonAccent, fontSize: 12, fontWeight: 800 }}>
                IN THIS SEASON
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <button onClick={() => setSelectedSeasonId(null)} style={{ padding: '8px 12px', borderRadius: 10, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.03)', color: '#c5d6cd', cursor: 'pointer', fontWeight: 700 }}>
                ← Back To Seasons
              </button>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => { setEditingSeason(selectedSeason); setShowSeasonModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.03)', color: '#dceae3', cursor: 'pointer', fontWeight: 700 }}>Edit Season</button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
              {[
                ['Matches', seasonMatches.length],
                ['Wins', matchSummary.wins],
                ['Draws', matchSummary.draws],
                ['Losses', matchSummary.losses],
                ['Goals For', matchSummary.goalsFor],
                ['Goals Against', matchSummary.goalsAgainst],
              ].map(([label, value]) => (
                <div key={label} style={{ borderRadius: 16, border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.2)}`, background: 'rgba(255,255,255,0.025)', padding: 14 }}>
                  <div style={{ fontSize: 10, color: '#6f867b', fontWeight: 700, letterSpacing: 1.1, marginBottom: 6 }}>{String(label).toUpperCase()}</div>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, lineHeight: 1, color: '#fff' }}>{value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 0.82fr) minmax(260px, 1fr) minmax(260px, 1fr)', gap: 16 }}>
              <button
                onClick={() => setShowOpponentsModal(true)}
                style={{
                  borderRadius: 20,
                  border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.22)}`,
                  background: `linear-gradient(135deg, ${hexToRgba(selectedSeasonAccent, 0.12)}, rgba(255,255,255,0.03))`,
                  padding: 18,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: 10,
                  boxShadow: `0 18px 36px ${hexToRgba('#000000', 0.16)}`,
                }}
              >
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: selectedSeasonAccent, letterSpacing: 2 }}>OPPONENTS</div>
                <div style={{ fontSize: 48, lineHeight: 0.9, color: '#ffffff', fontWeight: 900 }}>{selectedSeason.opponents?.length || 0}</div>
                <div style={{ color: '#93a59d', fontSize: 13, lineHeight: 1.55 }}>
                  Click to open every team in this season, then browse, edit, and check their stats against you.
                </div>
                <div style={{ color: selectedSeasonAccent, fontSize: 12, fontWeight: 800, letterSpacing: 0.6 }}>OPEN OPPONENT BROWSER</div>
              </button>

              <button
                onClick={() => setSeasonInsightModal('review')}
                style={{
                  borderRadius: 20,
                  border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.22)}`,
                  background: `linear-gradient(135deg, ${hexToRgba(selectedSeasonAccent, 0.12)}, rgba(255,255,255,0.03))`,
                  padding: 18,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: 12,
                  boxShadow: `0 18px 36px ${hexToRgba('#000000', 0.16)}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: selectedSeasonAccent, letterSpacing: 2 }}>SEASON REVIEW</div>
                  <div style={{ color: selectedSeasonAccent, fontSize: 12, fontWeight: 800, letterSpacing: 0.6 }}>OPEN</div>
                </div>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 18, lineHeight: 1.35 }}>
                  {seasonInsights?.review?.headline || `No season review yet for ${selectedSeason.name}.`}
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {(seasonInsights?.review?.summaryLines || []).slice(0, 2).map((line) => (
                    <div key={line} style={{ color: '#93a59d', fontSize: 13, lineHeight: 1.55 }}>{line}</div>
                  ))}
                  {!(seasonInsights?.review?.summaryLines || []).length ? (
                    <div style={{ color: '#93a59d', fontSize: 13, lineHeight: 1.55 }}>
                      Add match days and the season review will start telling the story of your campaign and every other team around you.
                    </div>
                  ) : null}
                </div>
              </button>

              <button
                onClick={() => setSeasonInsightModal('table')}
                style={{
                  borderRadius: 20,
                  border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.22)}`,
                  background: `linear-gradient(135deg, ${hexToRgba(selectedSeasonAccent, 0.12)}, rgba(255,255,255,0.03))`,
                  padding: 18,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: 12,
                  boxShadow: `0 18px 36px ${hexToRgba('#000000', 0.16)}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: selectedSeasonAccent, letterSpacing: 2 }}>SEASON TABLE</div>
                  <div style={{ color: selectedSeasonAccent, fontSize: 12, fontWeight: 800, letterSpacing: 0.6 }}>OPEN</div>
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {(seasonInsights?.table || []).slice(0, 4).map((row) => (
                    <div key={row.id} style={{ display: 'grid', gridTemplateColumns: '36px minmax(0, 1fr) 48px', gap: 8, alignItems: 'center', color: row.isOurs ? '#fff' : '#d0e0d8', fontWeight: row.isOurs ? 800 : 700 }}>
                      <div>{row.position}</div>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.badge} {row.name}</div>
                      <div style={{ textAlign: 'right' }}>{row.points}</div>
                    </div>
                  ))}
                  {!(seasonInsights?.table || []).length ? (
                    <div style={{ color: '#93a59d', fontSize: 13, lineHeight: 1.55 }}>
                      Once match days and the rest of the league’s fixtures are recorded, the live table and ranking graph will build here.
                    </div>
                  ) : null}
                </div>
              </button>
            </div>

            <div style={{ display: 'none', borderRadius: 20, border: `1px solid ${COMPETITIVE_THEME.panelBorder}`, background: 'rgba(255,255,255,0.025)', padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                <div>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: selectedSeasonAccent, letterSpacing: 2 }}>OPPONENTS</div>
                  <div style={{ color: '#93a59d', fontSize: 13 }}>Pick a team to inspect or edit their names, color, badge, and extra players.</div>
                </div>
                <button onClick={() => setShowOpponentsModal(true)} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.28)}`, background: hexToRgba(selectedSeasonAccent, 0.12), color: selectedSeasonAccent, cursor: 'pointer', fontWeight: 800 }}>Manage Opponents</button>
              </div>

              {selectedSeason.opponents?.length ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      value={selectedOpponentId || ''}
                      onChange={(event) => setSelectedOpponentId(event.target.value || null)}
                      style={{ minWidth: 240, background: 'rgba(255,255,255,0.06)', border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.22)}`, borderRadius: 12, padding: '10px 12px', color: '#fff', fontSize: 13, fontWeight: 700 }}
                    >
                      <option value="" style={{ color: '#111', background: '#fff' }}>Select opponent…</option>
                      {selectedSeason.opponents.map((opponent) => (
                        <option key={opponent.id} value={opponent.id} style={{ color: '#111', background: '#fff' }}>
                          {opponent.badge || '🛡️'} {opponent.name}
                        </option>
                      ))}
                    </select>
                    {selectedOpponent && (
                      <button onClick={() => setSelectedOpponentId(selectedOpponent.id)} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${hexToRgba(selectedOpponent.color || selectedSeasonAccent, 0.28)}`, background: hexToRgba(selectedOpponent.color || selectedSeasonAccent, 0.12), color: selectedOpponent.color || selectedSeasonAccent, cursor: 'pointer', fontWeight: 800 }}>
                        {selectedOpponent.badge || '🛡️'} {selectedOpponent.name}
                      </button>
                    )}
                  </div>

                  {selectedOpponent ? (
                    <div style={{ borderRadius: 14, border: `1px solid ${hexToRgba(selectedOpponent.color || selectedSeasonAccent, 0.18)}`, background: 'rgba(255,255,255,0.025)', padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                        <div>
                          <div style={{ fontWeight: 800, color: '#fff', fontSize: 16 }}>{selectedOpponent.badge || '🛡️'} {selectedOpponent.name}</div>
                          <div style={{ marginTop: 4, color: '#8fa49a', fontSize: 12 }}>{(selectedOpponent.players || []).length} players ready for {selectedCompetition.format} matchdays</div>
                        </div>
                        <button onClick={() => setShowOpponentDetail(true)} style={{ padding: '10px 12px', borderRadius: 12, border: `1px solid ${hexToRgba(selectedOpponent.color || selectedSeasonAccent, 0.26)}`, background: hexToRgba(selectedOpponent.color || selectedSeasonAccent, 0.14), color: selectedOpponent.color || selectedSeasonAccent, cursor: 'pointer', fontWeight: 800 }}>
                          Edit Team
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ borderRadius: 16, border: `1px dashed ${COMPETITIVE_THEME.panelBorder}`, padding: 18, color: '#93a59d' }}>
                      Pick one of the season’s opponent teams to inspect their details.
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ borderRadius: 16, border: `1px dashed ${COMPETITIVE_THEME.panelBorder}`, padding: 18, color: '#93a59d' }}>
                  No opposition teams added yet for this season.
                </div>
              )}
            </div>

            <div style={{ display: 'none', borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                <div>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: '#ffd700', letterSpacing: 2 }}>MATCHES</div>
                  <div style={{ color: '#888', fontSize: 13 }}>This season’s matches live here. This is where the competition-specific schedule grows.</div>
                </div>
                <button onClick={() => { setEditingMatch(null); setShowMatchModal(true); }} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,215,0,0.28)', background: 'rgba(255,215,0,0.12)', color: '#ffd700', cursor: 'pointer', fontWeight: 800 }}>+ Add Match</button>
              </div>

              {seasonMatches.length === 0 ? (
                <div style={{ borderRadius: 16, border: '1px dashed rgba(255,255,255,0.12)', padding: 18, color: '#888' }}>
                  No matches yet for this season.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {seasonMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      teamName={teamName}
                      match={match}
                      squadById={squadById}
                      onEdit={() => {
                        setEditingMatch(match);
                        setShowMatchModal(true);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div style={{ borderRadius: 20, border: `1px solid ${hexToRgba(selectedSeasonAccent, 0.18)}`, background: `linear-gradient(180deg, ${hexToRgba(selectedSeasonAccent, 0.06)}, rgba(255,255,255,0.02))`, padding: 18 }}>
              <Suspense fallback={<FootballLoadingState label="Loading Match Days" compact={true} />}>
                <SessionsTab
                  players={seasonPlayerPool}
                  weeks={seasonMatches}
                  title="MATCH DAYS"
                  subtitle="All match days recorded"
                  addLabel="+ ADD MATCH DAY"
                  competitiveSeason={selectedSeason}
                  competitiveCompetitions={competitions}
                  competitiveConfig={{
                    team: {
                      name: teamName,
                      badge: teamBadge,
                      color: teamColors?.primary,
                    },
                    opponents: selectedSeason?.opponents || [],
                  }}
                  onOpenPlayer={(player) => {
                    if (player && squadById[String(player.id)]) {
                      setSelectedPlayer(player);
                    }
                  }}
                  onOpenImport={() => {}}
                  onOpenAddWeek={() => { setEditingWeek(null); setEditingWeekFocus(null); setShowAddWeek(true); }}
                  onOpenAddSeason={() => {}}
                  onEditSeason={() => {}}
                  onEditWeek={(week) => { setEditingWeek(week); setEditingWeekFocus(null); }}
                  onOpenWeekPlayerEditor={(week, playerId) => { setEditingWeek(week); setEditingWeekFocus(playerId); }}
                  setConfirm={setConfirm}
                  deleteWeek={deleteSeasonWeek}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>

      <Suspense fallback={<ModalLoadingFallback />}>
        {showSettings && (
          <CompetitiveSettingsModal
            teamName={teamName}
            teamBadge={teamBadge}
            teamColors={teamColors}
            notes={notes}
            currentSchemaVersion={COMPETITIVE_SCHEMA_VERSION}
            settingsSection={settingsSection}
            setSettingsSection={setSettingsSection}
            backupExportGroups={backupExportGroups}
            selectedBackupExportId={selectedBackupExportId}
            setSelectedBackupExportId={setSelectedBackupExportId}
            backupPreview={backupPreview}
            backupError={backupError}
            onDownloadBackup={exportCompetitiveBackup}
            onSelectBackupFile={selectCompetitiveBackupFile}
            onRestoreBackup={restoreCompetitiveBackup}
            onClearBackupPreview={clearCompetitiveBackupPreview}
            onClose={() => {
              setShowSettings(false);
              setSettingsSection(null);
              setBackupPreview(null);
              setBackupError('');
            }}
            onSave={({ teamName: nextName, teamBadge: nextBadge, teamColors: nextColors, notes: nextNotes }) => {
              setTeamName(nextName);
              setTeamBadge(nextBadge);
              setTeamColors(nextColors);
              setNotes(nextNotes);
              setSettingsSection(null);
              setBackupPreview(null);
              setBackupError('');
              setShowSettings(false);
            }}
          />
        )}
        {showCompetitionModal && (
          <CompetitionModal
            competition={editingCompetition}
            onClose={() => {
              setShowCompetitionModal(false);
              setEditingCompetition(null);
            }}
            onSave={upsertCompetition}
          />
        )}
        {showSeasonModal && selectedCompetition && (
          <SeasonModal
            season={editingSeason}
            format={selectedCompetition.format}
            seasonNumber={(selectedCompetition.seasons?.length || 0) + (editingSeason ? 0 : 1)}
            onClose={() => {
              setShowSeasonModal(false);
              setEditingSeason(null);
            }}
            onSave={upsertSeason}
          />
        )}
        {showOpponentsModal && selectedSeason && (
          <SeasonOpponentsBrowserModal
            season={selectedSeason}
            format={selectedCompetition?.format || selectedSeason.format}
            accent={selectedSeasonAccent}
            onClose={() => setShowOpponentsModal(false)}
            onSave={updateSeasonOpponents}
          />
        )}
        {seasonInsightModal === 'review' && selectedSeason && seasonInsights && (
          <SeasonReviewModal
            season={selectedSeason}
            insights={seasonInsights}
            accent={selectedSeasonAccent}
            onClose={() => setSeasonInsightModal(null)}
          />
        )}
        {seasonInsightModal === 'table' && selectedSeason && seasonInsights && (
          <SeasonTableModal
            season={selectedSeason}
            insights={seasonInsights}
            accent={selectedSeasonAccent}
            onClose={() => setSeasonInsightModal(null)}
          />
        )}
        {showOpponentDetail && selectedOpponent && selectedCompetition && (
          <OpponentDetailModal
            opponent={selectedOpponent}
            format={selectedCompetition.format}
            accent={selectedOpponent.color || selectedSeasonAccent}
            onClose={() => setShowOpponentDetail(false)}
            onSave={(nextOpponent) => {
              saveSelectedOpponent(nextOpponent);
              setShowOpponentDetail(false);
            }}
          />
        )}
        {showAddPlayer && (
          <AddPlayerModal
            onAdd={(player) => {
              const nextPlayer = normaliseCompetitivePlayer({
                id: `comp-player-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                ...player,
              });
              setSquad((prev) => [nextPlayer, ...prev]);
              setSelectedPlayer(null);
              setSelectedCompetitionId(null);
              setSelectedSeasonId(null);
              setTab('squad');
              setShowAddPlayer(false);
            }}
            onClose={() => setShowAddPlayer(false)}
          />
        )}
        {editingPlayer && (
          <EditPlayerModal
            player={editingPlayer}
            onSave={(updated) => {
              const nextPlayer = normaliseCompetitivePlayer(updated);
              setSquad((prev) => prev.map((player) => player.id === updated.id ? nextPlayer : player));
              updateAllCompetitionMatchdays((match) => ({
                ...match,
                players: (match.players || []).map((entry) => (
                  String(entry.playerId) === String(updated.id)
                    ? {
                        ...entry,
                        playerName: nextPlayer.name,
                        playerDefaultPosition: nextPlayer.defaultPosition || 'attacker',
                        playerColor: nextPlayer.color || '#90a4ae',
                        playerPhoto: nextPlayer.photo || '',
                        position: entry.position || nextPlayer.defaultPosition || 'attacker',
                      }
                    : entry
                )),
                playerEntries: (match.playerEntries || []).map((entry) => (
                  String(entry.playerId) === String(updated.id)
                    ? {
                        ...entry,
                        playerName: nextPlayer.name,
                        playerDefaultPosition: nextPlayer.defaultPosition || 'attacker',
                        playerColor: nextPlayer.color || '#90a4ae',
                        playerPhoto: nextPlayer.photo || '',
                      }
                    : entry
                )),
              }));
              setEditingPlayer(null);
            }}
            onClose={() => setEditingPlayer(null)}
            onDelete={() => setPlayerRemoval(editingPlayer)}
          />
        )}
        {selectedPlayer && (
          <PlayerProfileModal
            player={selectedPlayer}
            weeks={allSeasonWeeks}
            allPlayers={squad}
            onClose={() => setSelectedPlayer(null)}
            onEdit={(player) => { setSelectedPlayer(null); setEditingPlayer(player); }}
            playerAbsences={{}}
            onShowAbsences={() => {}}
            onEditWeekForPlayer={(week, playerId) => {
              openSeasonForWeek(week.id);
              setSelectedPlayer(null);
              setEditingWeek(week);
              setEditingWeekFocus(playerId);
            }}
          />
        )}
        {showAddWeek && selectedSeason && (
          <AddWeekModal
            players={squad}
            competitiveConfig={{
              sideCount: getFormatSideCount(selectedCompetition?.format),
              format: selectedCompetition?.format || selectedSeason.format,
              substitutionMode: selectedCompetition?.substitutionMode || 'rolling',
              team: {
                name: teamName,
                badge: teamBadge,
                color: teamColors?.primary,
                secondaryColor: teamColors?.secondary,
              },
              opponent: null,
              opponents: selectedSeason?.opponents || [],
            }}
            onAdd={(week) => {
              addSeasonWeek(week);
              setShowAddWeek(false);
            }}
            onClose={() => setShowAddWeek(false)}
          />
        )}
        {editingWeek && (
          <EditWeekModal
            week={editingWeek}
            players={squad}
            focusPlayerId={editingWeekFocus}
            competitiveConfig={{
              sideCount: getFormatSideCount(selectedCompetition?.format),
              format: selectedCompetition?.format || selectedSeason?.format,
              substitutionMode: selectedCompetition?.substitutionMode || 'rolling',
              team: {
                name: teamName,
                badge: teamBadge,
                color: teamColors?.primary,
                secondaryColor: teamColors?.secondary,
              },
              opponent: editingWeekOpponent ? {
                id: editingWeekOpponent.id,
                name: editingWeekOpponent.name,
                badge: editingWeekOpponent.badge,
                color: editingWeekOpponent.color,
                players: editingWeekOpponent.players || [],
              } : null,
              opponents: selectedSeason?.opponents || [],
            }}
            onSave={(week) => {
              saveSeasonWeek(week);
              setEditingWeek(null);
              setEditingWeekFocus(null);
            }}
            onClose={() => {
              setEditingWeek(null);
              setEditingWeekFocus(null);
            }}
          />
        )}
        {showMatchModal && (
          <CompetitiveMatchModal
            teamName={teamName}
            squad={squad}
            match={editingMatch}
            onClose={() => {
              setShowMatchModal(false);
              setEditingMatch(null);
            }}
            onSave={(nextMatch) => {
              const nextWeek = createCompetitiveWeekFromMatch(nextMatch);
              updateSelectedSeasonMatchdays((prev) => {
                if (!nextWeek) return prev;
                const next = editingMatch
                  ? prev.map((match) => match.id === nextWeek.id ? nextWeek : match)
                  : [nextWeek, ...prev];
                return next.sort((a, b) => String(b.date).localeCompare(String(a.date)));
              });
              setShowMatchModal(false);
              setEditingMatch(null);
            }}
            onDelete={editingMatch ? () => setConfirm({
              title: 'Delete Match',
              message: `Remove the match against ${editingMatch.opponent}?`,
              danger: true,
              onConfirm: () => {
                updateSelectedSeasonMatchdays((prev) => prev.filter((match) => match.id !== editingMatch.id));
                setShowMatchModal(false);
                setEditingMatch(null);
                setConfirm(null);
              },
            }) : null}
          />
        )}
      </Suspense>

      {playerRemoval && (
        <CompetitivePlayerRemovalModal
          player={playerRemoval}
          onClose={() => setPlayerRemoval(null)}
          onKeepHistory={() => {
            setSquad((prev) => prev.filter((player) => player.id !== playerRemoval.id));
            updateAllCompetitionMatchdays((match) => ({
              ...match,
              players: (match.players || []).map((entry) => (
                String(entry.playerId) === String(playerRemoval.id)
                  ? {
                      ...entry,
                      playerName: playerRemoval.name,
                      playerDefaultPosition: playerRemoval.defaultPosition || 'attacker',
                      playerColor: playerRemoval.color || '#90a4ae',
                      playerPhoto: '',
                    }
                  : entry
              )),
              playerEntries: (match.playerEntries || []).map((entry) => (
                String(entry.playerId) === String(playerRemoval.id)
                  ? {
                      ...entry,
                      playerName: playerRemoval.name,
                      playerDefaultPosition: playerRemoval.defaultPosition || 'attacker',
                      playerColor: playerRemoval.color || '#90a4ae',
                      playerPhoto: '',
                    }
                  : entry
              )),
            }));
            setEditingPlayer(null);
            setPlayerRemoval(null);
          }}
          onRemoveHistory={() => {
            setSquad((prev) => prev.filter((player) => player.id !== playerRemoval.id));
            updateAllCompetitionMatchdays((match) => ({
              ...match,
              players: (match.players || []).filter((entry) => String(entry.playerId) !== String(playerRemoval.id)),
              playerEntries: (match.playerEntries || []).filter((entry) => String(entry.playerId) !== String(playerRemoval.id)),
            }));
            setEditingPlayer(null);
            setPlayerRemoval(null);
          }}
        />
      )}

      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} danger={confirm.danger} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
    </>
  );
}

export { CompetitiveWorkspaceApp };

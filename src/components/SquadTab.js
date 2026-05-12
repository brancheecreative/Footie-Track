import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { getPlayerStats } from '../services/playerStats';
import { getAttributeSummary } from '../utils/playerAttributes';
import { FootballLoadingState, PlayerCard } from './SharedUI';

function lazyNamed(factory, exportName) {
  return lazy(() =>
    factory().then(module => ({
      default: module[exportName],
    }))
  );
}

const LeaderboardSection = lazyNamed(() => import('./PlayerCard'), 'LeaderboardSection');
const SORT_OPTIONS = [
  { value: "quality", label: "Quality score" },
  { value: "rating", label: "Match rating" },
  { value: "goals", label: "Goals" },
  { value: "assists", label: "Assists" },
  { value: "gipg", label: "Goal involvements per game" },
  { value: "games", label: "Games played" },
];

function InlineFeatureLoadingFallback({ label }) {
  return <FootballLoadingState label={`Loading ${label}`} compact={true} />;
}

function SquadTab({ players, weeks, playerAbsences, onOpenPlayer, onEditPlayer, onShowPlayerAbsences, onShowAddPlayer }) {
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [sortKey, setSortKey] = useState("quality");
  const [sortDirection, setSortDirection] = useState("desc");

  useEffect(() => {
    setShowLeaderboard(false);
    let timeoutId = null;
    let idleId = null;

    const reveal = () => setShowLeaderboard(true);

    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(reveal, { timeout: 350 });
    } else {
      timeoutId = window.setTimeout(reveal, 180);
    }

    return () => {
      if (typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function' && idleId !== null) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [players, weeks]);

  const playerStatsMap = useMemo(() => {
    const nextMap = new Map();
    players.forEach((player) => {
      nextMap.set(player.id, getPlayerStats(player.id, weeks, players));
    });
    return nextMap;
  }, [players, weeks]);

  const sortedPlayers = useMemo(() => {
    const getQualityScore = (player) => {
      if (Number.isFinite(Number(player.attributeOverall))) return Number(player.attributeOverall);
      return getAttributeSummary(player || {}).overall || 0;
    };
    const getSortValue = (player) => {
      const stats = playerStatsMap.get(player.id) || {};
      if (sortKey === "quality") return getQualityScore(player);
      if (sortKey === "rating") return Number(stats.avgRating) || 0;
      if (sortKey === "goals") return Number(stats.goals) || 0;
      if (sortKey === "assists") return Number(stats.assists) || 0;
      if (sortKey === "gipg") {
        if (Number.isFinite(Number(stats.gipg))) return Number(stats.gipg);
        const games = Number(stats.games) || 0;
        return games ? ((Number(stats.goals) || 0) + (Number(stats.assists) || 0)) / games : 0;
      }
      if (sortKey === "games") return Number(stats.games) || 0;
      return 0;
    };
    return [...players].sort((a, b) => {
      const diff = getSortValue(b) - getSortValue(a);
      if (diff !== 0) return sortDirection === "desc" ? diff : -diff;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }, [players, playerStatsMap, sortDirection, sortKey]);

  const chooseSort = (nextKey) => {
    setSortKey(nextKey);
    setSortDirection("desc");
  };

  return (
    <>
      <style>{`
        .ff-squad-player-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        @media (min-width: 900px) {
          .ff-squad-player-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (min-width: 1240px) {
          .ff-squad-player-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }

        @media (min-width: 1920px) {
          .ff-squad-player-grid {
            grid-template-columns: repeat(5, minmax(0, 1fr));
          }
        }

        .ff-squad-sort-control + div {
          display: none;
        }
      `}</style>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,gap:16,flexWrap:"wrap"}}>
        <div>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:32,color:"#fff",letterSpacing:3}}>PLAYERS</div>
          <label className="ff-squad-sort-control" style={{display:"flex",alignItems:"center",gap:8,marginTop:6,color:"#777",fontSize:13,flexWrap:"wrap"}}>
            <span style={{fontWeight:800,letterSpacing:1,textTransform:"uppercase",fontSize:11}}>Sort by</span>
            <select
              value={sortKey}
              onChange={(event) => chooseSort(event.target.value)}
              style={{
                background:"rgba(255,255,255,0.06)",
                border:"1px solid rgba(255,255,255,0.14)",
                borderRadius:10,
                color:"#f4f4f4",
                padding:"7px 12px",
                fontWeight:800,
                outline:"none",
                cursor:"pointer",
              }}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value} style={{background:"#10131f",color:"#f4f4f4"}}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                setSortDirection((current) => current === "desc" ? "asc" : "desc");
              }}
              aria-label="Toggle sort direction"
              title="Toggle sort direction"
              style={{
                display:"inline-flex",
                alignItems:"center",
                gap:6,
                border:"none",
                background:"transparent",
                color:"#ffd700",
                fontWeight:900,
                fontSize:12,
                cursor:"pointer",
                padding:"4px 2px",
              }}
            >
              <span aria-hidden="true" style={{fontSize:12,lineHeight:1}}>
                {sortDirection === "desc" ? "↓" : "↑"}
              </span>
              <span>{sortDirection === "desc" ? "High to low" : "Low to high"}</span>
              <span aria-hidden="true" style={{fontSize:12,lineHeight:1,opacity:0.45}}>
                {sortDirection === "desc" ? "↑" : "↓"}
              </span>
            </button>
          </label>
          <div style={{color:"#666",fontSize:13}}>Hover for quick stats · Click to open profile</div>
        </div>
        <button onClick={onShowAddPlayer} style={{padding:"10px 20px",background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:12,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>+ ADD PLAYER</button>
      </div>

      <div className="ff-squad-player-grid">
        {sortedPlayers.map(player => (
          <PlayerCard
            key={player.id}
            player={player}
            stats={playerStatsMap.get(player.id)}
            onClick={onOpenPlayer}
            onEdit={onEditPlayer}
            weeks={weeks}
            playerAbsences={playerAbsences}
            onShowAbsences={onShowPlayerAbsences}
          />
        ))}
      </div>

      {showLeaderboard ? (
        <Suspense fallback={<InlineFeatureLoadingFallback label="leaderboard" />}>
          <LeaderboardSection players={players} weeks={weeks} onOpenPlayer={onOpenPlayer}/>
        </Suspense>
      ) : (
        <InlineFeatureLoadingFallback label="leaderboard" />
      )}
    </>
  );
}

export { SquadTab };

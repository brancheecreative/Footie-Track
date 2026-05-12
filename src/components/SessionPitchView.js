import React, { useMemo, useState } from "react";
import { calcRating, defBoost, getContrib, getGoalsConceded } from "../constants";
import { getMatchInteractionSummary, getPlayerStats, matchReport } from "../services/playerStats";
import { getAllLineupSlots, getDefaultFormation, normalisePitchAssignments, parseSquadCount } from "../utils/lineup";
import { getPlayerCommentaryText, resolveCommentaryTeams } from "../utils/commentary";
import { ContribBar, PlayerAvatar, PosBadge } from "./SharedUI";

function getRatingColors(rating) {
  if (rating === null || rating === undefined) {
    return {
      bg: "rgba(255,255,255,0.1)",
      border: "rgba(255,255,255,0.18)",
      text: "#bbb",
    };
  }
  if (rating >= 8.5) return { bg: "#46d36b", border: "#a8f0b8", text: "#fff" };
  if (rating >= 7) return { bg: "#68d65b", border: "#c0f0a7", text: "#fff" };
  if (rating >= 6) return { bg: "#ff9d2f", border: "#ffd18d", text: "#fff" };
  if (rating >= 5) return { bg: "#ff7c43", border: "#ffc0a0", text: "#fff" };
  return { bg: "#f15b5b", border: "#ffb0b0", text: "#fff" };
}

function sameId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function getTeamResultLabel(team, week) {
  const redScore = Number.isFinite(Number(week?.redScore)) ? Number(week.redScore) : null;
  const blueScore = Number.isFinite(Number(week?.blueScore)) ? Number(week.blueScore) : null;
  if (redScore === null || blueScore === null) return "—";
  if (redScore === blueScore) return "Draw";
  if (team === "red") return redScore > blueScore ? "Win" : "Loss";
  return blueScore > redScore ? "Win" : "Loss";
}

function projectSlotForDisplay(slot, { compact = false, hasBench = false, fieldTop = 4, fieldBottom = 4 }) {
  if (!compact || !hasBench || !slot) return slot;
  const fieldHeight = 100 - fieldTop - fieldBottom;
  if (isBenchSlot(slot)) {
    return {
      ...slot,
      y: Math.max(fieldTop + fieldHeight + 6, slot.y),
    };
  }
  return {
    ...slot,
    y: fieldTop + ((slot.y / 100) * fieldHeight),
  };
}

function getCompetitiveSideMeta(week, competitiveConfig, team) {
  if (!competitiveConfig) {
    return team === "red"
      ? { name: "Red", color: "#ff8a80", badge: "🟥" }
      : { name: "Blue", color: "#90caf9", badge: "🟦" };
  }
  if (team === "red") {
    return {
      name: competitiveConfig.team?.name || "Our Team",
      color: competitiveConfig.team?.color || "#ff8a80",
      badge: competitiveConfig.team?.badge || "🛡️",
    };
  }
  const opponent = (competitiveConfig.opponents || []).find((entry) =>
    (week?.opponentId && entry.id === week.opponentId)
    || (!week?.opponentId && week?.opponent && entry.name === week.opponent)
  );
  return {
    name: opponent?.name || week?.opponent || competitiveConfig.opponent?.name || "Opposition",
    color: opponent?.color || competitiveConfig.opponent?.color || "#90caf9",
    badge: opponent?.badge || competitiveConfig.opponent?.badge || "🛡️",
  };
}

function normaliseFreePitchPlayers(entries = []) {
  return (Array.isArray(entries) ? entries : [])
    .map((entry) => {
      const playerId = entry?.playerId;
      if (playerId === null || playerId === undefined || playerId === "") return null;
      const x = Number(entry?.x);
      const y = Number(entry?.y);
      const safeX = Number.isFinite(x) ? Math.max(4, Math.min(96, x)) : null;
      const safeY = Number.isFinite(y) ? Math.max(6, Math.min(94, y)) : null;
      if (safeX === null || safeY === null) return null;
      return {
        id: entry?.id || `free-${playerId}`,
        playerId,
        x: safeX,
        y: safeY,
        team: entry?.team === "red" || entry?.team === "blue" ? entry.team : safeX < 50 ? "red" : "blue",
      };
    })
    .filter(Boolean);
}

function isBenchSlot(slot) {
  return Boolean(slot && (slot.role === "bench" || slot.position === "bench" || String(slot.id || "").includes("-bench-")));
}

function getBenchSlotsPerTeam(week) {
  return week?.substitutionMode === "hard-limit"
    || (week?.pitchAssignments && Object.keys(week.pitchAssignments).some((slotId) => String(slotId).includes("-bench-")))
    || (Array.isArray(week?.substitutions) && week.substitutions.length > 0)
    ? 5
    : 0;
}

function getSubstitutionLookup(week, playerTeamMap = {}) {
  const lookup = new Map();
  const commentarySubs = resolveCommentaryTeams(week?.commentary, playerTeamMap)
    .filter((entry) => entry.type === "substitution");

  const register = (playerId, direction, minute) => {
    if (playerId === null || playerId === undefined || playerId === "") return;
    lookup.set(String(playerId), {
      direction,
      minute: Number.isFinite(Number(minute)) ? Math.max(1, Number(minute)) : null,
    });
  };

  (Array.isArray(week?.substitutions) ? week.substitutions : []).forEach((entry) => {
    const commentaryEntry = commentarySubs.find((commentaryItem) =>
      commentaryItem.team === entry?.team
      && sameId(commentaryItem.playerId, entry?.offPlayerId)
      && sameId(commentaryItem.assistPlayerId, entry?.onPlayerId)
    );
    const minute = Number.isFinite(Number(commentaryEntry?.minute)) ? Number(commentaryEntry.minute) : entry?.minute;
    register(entry?.offPlayerId, "off", minute);
    register(entry?.onPlayerId, "on", minute);
  });

  commentarySubs.forEach((entry) => {
    register(entry?.playerId, "off", entry?.minute);
    register(entry?.assistPlayerId, "on", entry?.minute);
  });

  return lookup;
}

function inferSessionLineup(week) {
  const freePitchPlayers = normaliseFreePitchPlayers(week?.freePitchPlayers);
  if (week?.freePitchMode && freePitchPlayers.length > 0) {
    const assignments = {};
    const slots = [];
    const assignedIds = new Set();

    freePitchPlayers.forEach((entry) => {
      assignments[entry.id] = entry.playerId;
      assignedIds.add(String(entry.playerId));
      slots.push({
        id: entry.id,
        team: entry.team,
        x: entry.x,
        y: entry.y,
        position: null,
      });
    });

    return {
      redCount: parseSquadCount(week.redCount),
      blueCount: parseSquadCount(week.blueCount),
      redFormation: "",
      blueFormation: "",
      slots,
      assignments,
      unplaced: (week.players || []).filter((playerStat) => playerStat.team && !assignedIds.has(String(playerStat.playerId))),
      freePitchMode: true,
    };
  }

  const redPlayers = (week.players || []).filter((player) => player.team === "red");
  const bluePlayers = (week.players || []).filter((player) => player.team === "blue");
  const redCount = parseSquadCount(week.redCount) ?? (redPlayers.length || null);
  const blueCount = parseSquadCount(week.blueCount) ?? (bluePlayers.length || null);
  const redFormation = week.redFormation || getDefaultFormation(redCount);
  const blueFormation = week.blueFormation || getDefaultFormation(blueCount);
  const slots = getAllLineupSlots({
    redCount,
    blueCount,
    redFormation,
    blueFormation,
    benchSlotsPerTeam: getBenchSlotsPerTeam(week),
  });
  const validSlotIds = slots.map((slot) => slot.id);
  const savedAssignments = normalisePitchAssignments(week.pitchAssignments, validSlotIds);
  const assignments = { ...savedAssignments };

  const filledIds = new Set(Object.values(assignments).map((playerId) => String(playerId)));
  const emptySlotsByTeam = {
    red: slots.filter((slot) => slot.team === "red" && !assignments[slot.id]),
    blue: slots.filter((slot) => slot.team === "blue" && !assignments[slot.id]),
  };
  const positionRank = { defender: 0, playmaker: 1, attacker: 2 };

  ["red", "blue"].forEach((team) => {
    const pendingPlayers = (week.players || [])
      .filter((playerStat) => playerStat.team === team && !filledIds.has(String(playerStat.playerId)))
      .sort((a, b) => (positionRank[a.position] ?? 1) - (positionRank[b.position] ?? 1));
    const pendingSlots = emptySlotsByTeam[team] || [];

    pendingPlayers.forEach((playerStat) => {
      const preferredIndex = pendingSlots.findIndex((slot) => slot.position === playerStat.position);
      const slotIndex = preferredIndex >= 0 ? preferredIndex : 0;
      const nextSlot = pendingSlots.splice(slotIndex, 1)[0];
      if (!nextSlot) return;
      assignments[nextSlot.id] = playerStat.playerId;
      filledIds.add(String(playerStat.playerId));
    });
  });

  const assignedIds = new Set(Object.values(assignments).map((playerId) => String(playerId)));
  const unplaced = (week.players || []).filter((playerStat) => playerStat.team && !assignedIds.has(String(playerStat.playerId)));

  return {
    redCount,
    blueCount,
    redFormation,
    blueFormation,
    slots,
    assignments,
    unplaced,
    freePitchMode: false,
  };
}

function PlayerHoverCard({ data, slot, teamMetaBySide = null }) {
  const teamMeta = teamMetaBySide?.[data.team] || (data.team === "red"
    ? { name: "Red", color: "#ff8a80" }
    : { name: "Blue", color: "#90caf9" });
  const tooltipStyle = {
    position: "absolute",
    left: `${Math.max(14, Math.min(86, slot.x))}%`,
    top: slot.y < 34 ? `calc(${slot.y}% + 56px)` : `calc(${slot.y}% - 18px)`,
    transform: slot.y < 34 ? "translateX(-50%)" : "translate(-50%, -100%)",
    width: 220,
    pointerEvents: "none",
    zIndex: 80,
    background: "rgba(12, 20, 16, 0.95)",
    border: "1px solid rgba(255,255,255,0.14)",
    borderRadius: 16,
    padding: 12,
    boxShadow: "0 18px 40px rgba(0,0,0,0.32)",
  };

  return (
    <div style={tooltipStyle}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <PlayerAvatar player={data.player} size={34} />
        <div style={{ minWidth: 0 }}>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {data.player.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3 }}>
            <PosBadge pos={data.position} size="small" />
            <span style={{ color: teamMeta.color, fontSize: 10, fontWeight: 800 }}>
              {teamMeta.name.toUpperCase()}
            </span>
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px 10px", fontSize: 12 }}>
        <div><span style={{ color: "#7a8b80" }}>Goals </span><span style={{ color: "#fff", fontWeight: 700 }}>{data.goals}</span></div>
        <div><span style={{ color: "#7a8b80" }}>Assists </span><span style={{ color: "#fff", fontWeight: 700 }}>{data.assists}</span></div>
        <div><span style={{ color: "#7a8b80" }}>Rating </span><span style={{ color: "#ffd54f", fontWeight: 700 }}>{data.ratingLabel}</span></div>
        <div><span style={{ color: "#7a8b80" }}>Result </span><span style={{ color: "#fff", fontWeight: 700 }}>{data.resultLabel}</span></div>
      </div>
      {!data.appearanceOnly && data.contrib.pct !== null && (
        <div style={{ marginTop: 10 }}>
          <ContribBar pct={data.contrib.pct} label={data.contrib.label} tier={data.contrib.tier} size="small" />
        </div>
      )}
      {data.notes && (
        <div style={{ marginTop: 8, color: "#9eb0a4", fontSize: 11, fontStyle: "italic", lineHeight: 1.45 }}>
          "{data.notes}"
        </div>
      )}
    </div>
  );
}

function PlayerSessionModal({ data, week, weeks, allPlayers, onClose, onEditGame, onOpenPlayer, teamMetaBySide = null, allowEditGame = true }) {
  const teamMeta = teamMetaBySide?.[data.team] || (data.team === "red"
    ? { name: "Red Team", color: "#ff8a80" }
    : { name: "Blue Team", color: "#90caf9" });
  const fullStats = useMemo(() => getPlayerStats(data.player.id, weeks, allPlayers), [data.player.id, weeks, allPlayers]);
  const historyIndex = useMemo(
    () => fullStats.weekHistory.findIndex((entry) => entry.date === week.date),
    [fullStats.weekHistory, week.date]
  );
  const reportEntry = historyIndex >= 0
    ? fullStats.weekHistory[historyIndex]
    : {
        date: week.date,
        goals: data.goals,
        assists: data.assists,
        rating: data.rating,
        notes: data.notes,
        appearanceOnly: data.appearanceOnly,
        teamGoals: data.teamGoals,
        teamResult: data.resultLabel,
      };
  const report = matchReport(reportEntry, {
    week,
    allPlayers,
    player: data.player,
    priorHistory: historyIndex >= 0 ? fullStats.weekHistory.slice(0, historyIndex) : [],
    gameIndex: Math.max(historyIndex, 0),
    seasonHistory: fullStats.seasonHistory || [],
    playstyleLabel: fullStats.playstyle?.label || "",
    careerGoals: fullStats.goals ?? null,
    careerAssists: fullStats.assists ?? null,
  });
  const interactionSummary = useMemo(() => getMatchInteractionSummary(reportEntry, {
    week,
    allPlayers,
    player: data.player,
  }), [reportEntry, week, allPlayers, data.player]);
  const [showInteractionStats, setShowInteractionStats] = useState(false);
  const ratingColors = getRatingColors(data.rating);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1400,
        background: "rgba(6,8,12,0.78)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 560,
          maxHeight: "calc(100vh - 40px)",
          background: "linear-gradient(180deg, rgba(12,18,18,0.98), rgba(15,15,28,0.98))",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 24,
          padding: 20,
          overflowY: "auto",
          overscrollBehavior: "contain",
          boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", marginBottom: 18 }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center", minWidth: 0 }}>
            <PlayerAvatar player={data.player} size={56} />
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#fff", fontSize: 22, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {data.player.name}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                <PosBadge pos={data.position} />
                <span style={{ color: teamMeta.color, fontSize: 12, fontWeight: 800 }}>
                  {teamMeta.name.toUpperCase()}
                </span>
                <span style={{ color: "#666", fontSize: 11 }}>{week.date}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.04)",
              color: "#aaa",
              cursor: "pointer",
              fontSize: 16,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10, marginBottom: 16 }}>
          {[
            { label: "Rating", value: data.ratingLabel, color: ratingColors.bg },
            { label: "Goals", value: data.goals, color: "rgba(255,193,7,0.18)" },
            { label: "Assists", value: data.assists, color: "rgba(33,150,243,0.18)" },
            { label: "Result", value: data.resultLabel, color: "rgba(255,255,255,0.07)" },
          ].map((item) => (
            <div key={item.label} style={{
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.08)",
              background: item.color,
              padding: "12px 10px",
              textAlign: "center",
            }}>
              <div style={{ color: "#666", fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>{item.label.toUpperCase()}</div>
              <div style={{ color: "#fff", fontSize: 24, fontFamily: "'Bebas Neue',cursive", lineHeight: 1.05, marginTop: 6 }}>{item.value}</div>
            </div>
          ))}
        </div>

        {!data.appearanceOnly && data.contrib.pct !== null && (
          <div style={{ marginBottom: 14 }}>
            <ContribBar pct={data.contrib.pct} label={data.contrib.label} tier={data.contrib.tier} />
          </div>
        )}

        {!data.appearanceOnly && data.conceded !== null && data.defense.boost > 0 && (
          <div style={{ marginBottom: 14, color: data.conceded === 0 ? "#81d4fa" : data.conceded <= 2 ? "#81c784" : "#ffb74d", fontSize: 13, fontWeight: 700 }}>
            {data.defense.label} <span style={{ color: "#4fc3f7" }}>+{data.defense.boost}</span>
          </div>
        )}

        <div style={{ borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 14, marginBottom: 14 }}>
          <div style={{ color: "#7b8b8d", fontSize: 11, fontWeight: 800, letterSpacing: 1, marginBottom: 8 }}>MATCH REVIEW</div>
          <div style={{ color: "#f2f5f4", fontSize: 14, lineHeight: 1.65 }}>
            {report || (data.notes ? data.notes : data.appearanceOnly ? "Appearance only for this session." : "No match review available for this performance yet.")}
          </div>
        </div>

        {!data.appearanceOnly && ((interactionSummary.opponents?.length || 0) > 0 || (interactionSummary.teammates?.length || 0) > 0) && (
          <div style={{ borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)", padding: 14, marginBottom: 14 }}>
            <button
              onClick={() => setShowInteractionStats((value) => !value)}
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: 0,
                background: "transparent",
                border: "none",
                color: "#f2f5f4",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{ color: "#7b8b8d", fontSize: 11, fontWeight: 800, letterSpacing: 1 }}>
                INTERACTION STATS
              </span>
              <span style={{ color: "#ffd54f", fontSize: 12, fontWeight: 800 }}>
                {showInteractionStats ? "Hide" : "Show"}
              </span>
            </button>

            {showInteractionStats && (
              <div style={{ marginTop: 12, display: "grid", gap: 14 }}>
                {interactionSummary.opponents?.length > 0 && (
                  <div>
                    <div style={{ color: "#ffb74d", fontSize: 11, fontWeight: 800, letterSpacing: 0.8, marginBottom: 8 }}>
                      DUELS
                    </div>
                    <div style={{ color: "#8fa09f", fontSize: 11, lineHeight: 1.45, marginBottom: 10 }}>
                      Won and lost only count clear outcomes. The rest were even or too unclear to call.
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {interactionSummary.opponents.map((item) => {
                        const neutralCount = Math.max(0, (item.duelCount || 0) - (item.duelWon || 0) - (item.duelLost || 0));
                        return (
                        <div key={`opp-${item.playerId || item.name}`} style={{
                          borderRadius: 12,
                          border: "1px solid rgba(255,255,255,0.08)",
                          background: "rgba(255,255,255,0.03)",
                          padding: 10,
                        }}>
                          <div style={{ color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                            Duels Against {item.name}
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Duels</div>
                              <div style={{ color: "#fff", fontSize: 16, fontWeight: 800 }}>{item.duelCount}</div>
                            </div>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Duels Won</div>
                              <div style={{ color: "#68d65b", fontSize: 16, fontWeight: 800 }}>{item.duelWon}</div>
                            </div>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Duels Lost</div>
                              <div style={{ color: "#f15b5b", fontSize: 16, fontWeight: 800 }}>{item.duelLost}</div>
                            </div>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Even / Unclear</div>
                              <div style={{ color: "#ffd54f", fontSize: 16, fontWeight: 800 }}>{neutralCount}</div>
                            </div>
                          </div>
                        </div>
                      )})}
                    </div>
                  </div>
                )}

                {interactionSummary.teammates?.length > 0 && (
                  <div>
                    <div style={{ color: "#81c784", fontSize: 11, fontWeight: 800, letterSpacing: 0.8, marginBottom: 8 }}>
                      TEAM LINKS
                    </div>
                    <div style={{ color: "#8fa09f", fontSize: 11, lineHeight: 1.45, marginBottom: 10 }}>
                      Positive and negative only count clear link-ups or breakdowns. The rest were neutral mentions.
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {interactionSummary.teammates.map((item) => {
                        const neutralCount = Math.max(0, (item.linkCount || 0) - (item.positiveLink || 0) - (item.negativeLink || 0));
                        return (
                        <div key={`mate-${item.playerId || item.name}`} style={{
                          borderRadius: 12,
                          border: "1px solid rgba(255,255,255,0.08)",
                          background: "rgba(255,255,255,0.03)",
                          padding: 10,
                        }}>
                          <div style={{ color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                            Link Up With {item.name}
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Links</div>
                              <div style={{ color: "#fff", fontSize: 16, fontWeight: 800 }}>{item.linkCount}</div>
                            </div>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Positive Link</div>
                              <div style={{ color: "#68d65b", fontSize: 16, fontWeight: 800 }}>{item.positiveLink}</div>
                            </div>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Negative Link</div>
                              <div style={{ color: "#f15b5b", fontSize: 16, fontWeight: 800 }}>{item.negativeLink}</div>
                            </div>
                            <div>
                              <div style={{ color: "#7b8b8d", fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>Neutral / Mixed</div>
                              <div style={{ color: "#ffd54f", fontSize: 16, fontWeight: 800 }}>{neutralCount}</div>
                            </div>
                          </div>
                        </div>
                      )})}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {data.notes && (
          <div style={{ borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)", padding: 14, marginBottom: 16 }}>
            <div style={{ color: "#7b8b8d", fontSize: 11, fontWeight: 800, letterSpacing: 1, marginBottom: 8 }}>PLAYER NOTES</div>
            <div style={{ color: "#adb8b7", fontSize: 13, lineHeight: 1.6, fontStyle: "italic" }}>
              "{data.notes}"
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {allowEditGame && (
            <button
              onClick={() => {
                onClose();
                onEditGame(data.player.id);
              }}
              style={{
                flex: "1 1 180px",
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid rgba(255,215,0,0.28)",
                background: "rgba(255,215,0,0.1)",
                color: "#ffd54f",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              Edit This Game
            </button>
          )}
          <button
            onClick={() => {
              onClose();
              onOpenPlayer(data.player);
            }}
            style={{
              flex: "1 1 180px",
              padding: "12px 14px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            View Main Card
          </button>
        </div>
      </div>
    </div>
  );
}

function PitchMarker({ data, slot, active, onHover, onLeave, onClick, compact = false }) {
  const ratingColors = getRatingColors(data.rating);
  const substitutionMeta = data.substitutionMeta || null;
  const subArrow = substitutionMeta?.direction === "off" ? "←" : "→";
  const subColor = substitutionMeta?.direction === "off" ? "#ff5a5a" : "#46d36b";
  const markerSize = compact ? 36 : 48;
  const avatarSize = compact ? 28 : 40;
  const ratingMinWidth = compact ? 24 : 36;
  const ratingPadding = compact ? "2px 5px" : "4px 8px";
  const ratingFontSize = compact ? 10 : 13;
  const labelFontSize = compact ? 9 : 12;
  const labelMaxWidth = compact ? 64 : 88;
  const labelGap = compact ? 4 : 6;
  const minuteFontSize = compact ? 10 : 11;
  const minutePadding = compact ? "2px 6px" : "3px 7px";
  const arrowSize = compact ? 18 : 22;
  const arrowFontSize = compact ? 10 : 12;
  return (
    <button
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onClick={onClick}
      style={{
        position: "absolute",
        left: `${slot.x}%`,
        top: `${slot.y}%`,
        transform: "translate(-50%, -50%)",
        background: "transparent",
        border: "none",
        padding: 0,
        cursor: "pointer",
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: labelGap,
        zIndex: active ? 3 : 2,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {substitutionMeta?.minute ? (
          <div style={{
            borderRadius: 999,
            background: "rgba(255,255,255,0.12)",
            border: "1px solid rgba(255,255,255,0.16)",
            color: "#fff",
            fontSize: minuteFontSize,
            fontWeight: 900,
            lineHeight: 1,
            padding: minutePadding,
            boxShadow: "0 8px 18px rgba(0,0,0,0.18)",
          }}>
            {`${substitutionMeta.minute}'`}
          </div>
        ) : null}
        {substitutionMeta ? (
          <div style={{
            width: arrowSize,
            height: arrowSize,
            borderRadius: "50%",
            background: `${subColor}22`,
            border: `2px solid ${subColor}`,
            color: subColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: arrowFontSize,
            fontWeight: 900,
            lineHeight: 1,
            boxShadow: "0 8px 18px rgba(0,0,0,0.18)",
          }}>
            {subArrow}
          </div>
        ) : null}
      </div>
      <div style={{
        position: "relative",
        width: markerSize,
        height: markerSize,
      }}>
        <div style={{
          width: markerSize,
          height: markerSize,
          borderRadius: "50%",
          background: "rgba(7,17,12,0.84)",
          border: `3px solid ${data.team === "red" ? "rgba(255,120,110,0.95)" : "rgba(100,181,246,0.95)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: active ? "0 0 0 6px rgba(255,255,255,0.12)" : "0 10px 24px rgba(0,0,0,0.24)",
          overflow: "hidden",
        }}>
          <PlayerAvatar player={data.player} size={avatarSize} />
        </div>
        {!isBenchSlot(slot) && (
          <div style={{
            position: "absolute",
            top: compact ? -5 : -4,
            right: compact ? -10 : 0,
            minWidth: ratingMinWidth,
            padding: ratingPadding,
            borderRadius: 999,
            background: ratingColors.bg,
            border: `1px solid ${ratingColors.border}`,
            color: ratingColors.text,
            fontSize: ratingFontSize,
            fontWeight: 900,
            lineHeight: 1,
            boxShadow: "0 8px 18px rgba(0,0,0,0.18)",
            transform: compact ? "translate(0, 0)" : "none",
          }}>
            {data.ratingLabel}
          </div>
        )}
      </div>
      <div style={{
        fontSize: labelFontSize,
        fontWeight: 800,
        textAlign: "center",
        textShadow: "0 2px 6px rgba(0,0,0,0.45)",
        maxWidth: labelMaxWidth,
        lineHeight: 1.15,
      }}>
        {data.player.name}
      </div>
    </button>
  );
}

function hasSessionPitchData(week) {
  return Boolean(
    week &&
    !week.isSeason &&
    Array.isArray(week.players) &&
    week.players.some((player) => player.team === "red" || player.team === "blue")
  );
}

function SessionPitchView({ week, allPlayers, weeks, onOpenPlayer, onEditPlayerStats, competitiveConfig = null, compact = false, allowEditGame = true }) {
  const [hoveredPlayerId, setHoveredPlayerId] = useState(null);
  const [activePlayerId, setActivePlayerId] = useState(null);
  const lineup = useMemo(() => inferSessionLineup(week), [week]);
  const hasBench = useMemo(() => lineup.slots.some((slot) => isBenchSlot(slot)), [lineup.slots]);
  const teamMetaBySide = useMemo(() => ({
    red: getCompetitiveSideMeta(week, competitiveConfig, "red"),
    blue: getCompetitiveSideMeta(week, competitiveConfig, "blue"),
  }), [competitiveConfig, week]);
  const playerTeamMap = useMemo(
    () => (Array.isArray(week?.players) ? week.players.reduce((map, entry) => {
      if (entry?.playerId !== null && entry?.playerId !== undefined && entry?.playerId !== "") {
        map[String(entry.playerId)] = entry.team || null;
      }
      return map;
    }, {}) : {}),
    [week]
  );
  const substitutionLookup = useMemo(
    () => getSubstitutionLookup(week, playerTeamMap),
    [week, playerTeamMap]
  );
  const fieldTop = 4;
  const fieldBottom = compact && hasBench ? 16 : 4;
  const fieldHeight = 100 - fieldTop - fieldBottom;
  const boxHeight = fieldHeight * 0.56;
  const sixYardHeight = fieldHeight * 0.28;
  const goalHeight = fieldHeight * 0.14;
  const centerY = fieldTop + (fieldHeight / 2);
  const boxTop = centerY - (boxHeight / 2);
  const sixYardTop = centerY - (sixYardHeight / 2);
  const goalTop = centerY - (goalHeight / 2);

  const playerMap = useMemo(
    () => {
      const map = new Map((allPlayers || []).map((player) => [String(player.id), player]));
      (competitiveConfig?.opponents || []).forEach((opponent) => {
        (opponent?.players || []).forEach((player) => {
          if (!player?.id) return;
          if (!map.has(String(player.id))) {
            map.set(String(player.id), {
              ...player,
              photo: player.photo || "",
            });
          }
        });
      });
      return map;
    },
    [allPlayers, competitiveConfig]
  );
  const teamAverageBySide = useMemo(() => {
    const buildAverage = (team) => {
      const ratings = (Array.isArray(week?.players) ? week.players : [])
        .filter((entry) => entry?.team === team && !entry?.appearanceOnly)
        .map((entry) => {
          const player = playerMap.get(String(entry.playerId));
          const commentaryText = getPlayerCommentaryText(week?.commentary, { id: entry.playerId, name: player?.name || entry.playerName || "" });
          return calcRating({ ...entry, matchDesc: week?.matchDesc || "", commentaryText }, getGoalsConceded(entry, week.players));
        })
        .filter((value) => Number.isFinite(Number(value)) && Number(value) > 0);
      if (!ratings.length) return null;
      return (ratings.reduce((sum, value) => sum + Number(value), 0) / ratings.length).toFixed(1);
    };
    return {
      red: buildAverage('red'),
      blue: buildAverage('blue'),
    };
  }, [playerMap, week]);
  const redTeamAverageColors = useMemo(
    () => getRatingColors(Number(teamAverageBySide.red)),
    [teamAverageBySide.red]
  );
  const blueTeamAverageColors = useMemo(
    () => getRatingColors(Number(teamAverageBySide.blue)),
    [teamAverageBySide.blue]
  );

  const markers = useMemo(() => {
    const bySlot = [];
    lineup.slots.forEach((slot) => {
      const playerId = lineup.assignments[slot.id];
      if (!playerId) return;
      const player = playerMap.get(String(playerId));
      const playerWeek = (week.players || []).find((entry) => sameId(entry.playerId, playerId))
        || (competitiveConfig && slot.team === "blue" ? {
          playerId,
          team: "blue",
          position: slot.position || "attacker",
          goals: 0,
          assists: 0,
          teamGoals: Number.isFinite(Number(week?.blueScore)) ? Number(week.blueScore) : 0,
          teamResult: getTeamResultLabel("blue", week),
          notes: "",
          appearanceOnly: true,
        } : null);
      if (!player || !playerWeek) return;
      const conceded = getGoalsConceded(playerWeek, week.players);
      const commentaryText = getPlayerCommentaryText(week?.commentary, { id: playerWeek.playerId, name: player?.name || playerWeek.playerName || "" });
      const rating = playerWeek.appearanceOnly ? null : calcRating({ ...playerWeek, matchDesc: week?.matchDesc || "", commentaryText }, conceded);
      const contrib = playerWeek.appearanceOnly ? { pct: null, label: "", tier: "" } : getContrib(playerWeek.goals, playerWeek.assists, playerWeek.teamGoals);
      const defense = playerWeek.appearanceOnly || conceded === null ? { boost: 0, label: "" } : defBoost(conceded);
      const displaySlot = projectSlotForDisplay(slot, {
        compact,
        hasBench,
        fieldTop,
        fieldBottom,
      });
      bySlot.push({
        id: String(player.id),
        player,
        slot: displaySlot,
        team: playerWeek.team,
        position: playerWeek.position || player.defaultPosition || slot.position,
        goals: playerWeek.goals || 0,
        assists: playerWeek.assists || 0,
        teamGoals: playerWeek.teamGoals || 0,
        notes: playerWeek.notes || "",
        appearanceOnly: Boolean(playerWeek.appearanceOnly),
        rating,
        ratingLabel: rating === null ? "AP" : Number(rating).toFixed(1),
        contrib,
        defense,
        conceded,
        substitutionMeta: week?.substitutionMode === "hard-limit" ? (substitutionLookup.get(String(player.id)) || null) : null,
        resultLabel: playerWeek.teamResult || "—",
      });
    });
    return bySlot;
  }, [allPlayers, compact, fieldBottom, fieldTop, hasBench, lineup.assignments, lineup.slots, playerMap, substitutionLookup, week?.commentary, week?.matchDesc, week?.substitutionMode, week.players]);

  const hoveredMarker = hoveredPlayerId ? markers.find((marker) => marker.id === hoveredPlayerId) : null;
  const activeMarker = activePlayerId ? markers.find((marker) => marker.id === activePlayerId) : null;

  if (!markers.length) return null;

  return (
    <>
      <div style={{
        position: "relative",
        borderRadius: 24,
        overflow: "visible",
        isolation: "isolate",
        border: "1px solid rgba(255,255,255,0.08)",
        background: "linear-gradient(180deg, rgba(9,68,39,0.98), rgba(16,116,66,0.98))",
        minHeight: compact ? 380 : 560,
      }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(255,255,255,0.05) 0 12.5%, transparent 12.5% 25%, rgba(255,255,255,0.05) 25% 37.5%, transparent 37.5% 50%, rgba(255,255,255,0.05) 50% 62.5%, transparent 62.5% 75%, rgba(255,255,255,0.05) 75% 87.5%, transparent 87.5% 100%)", opacity: 0.18 }} />
        <div style={{ position: "absolute", left: "3.5%", right: "3.5%", top: `${fieldTop}%`, bottom: `${fieldBottom}%`, border: "2px solid rgba(255,255,255,0.24)", borderRadius: 4 }} />
        <div style={{ position: "absolute", top: `${fieldTop}%`, bottom: `${fieldBottom}%`, left: "50%", width: 2, background: "rgba(255,255,255,0.25)", transform: "translateX(-50%)" }} />
        <div style={{ position: "absolute", left: "50%", top: `${centerY}%`, width: 120, height: 120, transform: "translate(-50%, -50%)", borderRadius: "50%", border: "2px solid rgba(255,255,255,0.18)" }} />
        <div style={{ position: "absolute", left: "3.5%", top: `${boxTop}%`, width: "16%", height: `${boxHeight}%`, border: "2px solid rgba(255,255,255,0.2)" }} />
        <div style={{ position: "absolute", left: "3.5%", top: `${sixYardTop}%`, width: "6%", height: `${sixYardHeight}%`, border: "2px solid rgba(255,255,255,0.2)" }} />
        <div style={{ position: "absolute", left: "1.2%", top: `${goalTop}%`, width: "2.3%", height: `${goalHeight}%`, border: "2px solid rgba(255,255,255,0.2)", borderRight: "none" }} />
        <div style={{ position: "absolute", right: "3.5%", top: `${boxTop}%`, width: "16%", height: `${boxHeight}%`, border: "2px solid rgba(255,255,255,0.2)" }} />
        <div style={{ position: "absolute", right: "3.5%", top: `${sixYardTop}%`, width: "6%", height: `${sixYardHeight}%`, border: "2px solid rgba(255,255,255,0.2)" }} />
        <div style={{ position: "absolute", right: "1.2%", top: `${goalTop}%`, width: "2.3%", height: `${goalHeight}%`, border: "2px solid rgba(255,255,255,0.2)", borderLeft: "none" }} />

        <div style={{ position: "absolute", top: 16, left: 18, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            padding: compact ? "5px 12px" : "6px 14px",
            borderRadius: 999,
            background: `linear-gradient(90deg, ${teamMetaBySide.red.color}2e 0%, ${teamMetaBySide.red.color}12 58%, rgba(255,255,255,0.02) 100%)`,
            border: `1px solid ${teamMetaBySide.red.color}33`,
            boxShadow: "0 10px 22px rgba(0,0,0,0.14)",
            backdropFilter: "blur(3px)",
          }}>
            <div style={{ color: teamMetaBySide.red.color, fontWeight: 900, letterSpacing: 1.5, fontSize: compact ? 11 : 12 }}>{teamMetaBySide.red.name.toUpperCase()}</div>
          </div>
          {teamAverageBySide.red ? (
            <div style={{
              padding: compact ? '4px 8px' : '5px 10px',
              borderRadius: 999,
              background: redTeamAverageColors.bg,
              border: `1px solid ${redTeamAverageColors.border}`,
              color: redTeamAverageColors.text,
              fontSize: compact ? 11 : 12,
              fontWeight: 900,
              lineHeight: 1,
            }}>
              {teamAverageBySide.red}
            </div>
          ) : null}
          {!lineup.freePitchMode && (
            <div style={{ color: "#fff", fontFamily: "'Bebas Neue',cursive", fontSize: 18 }}>{week.redFormation || lineup.redFormation || ""}</div>
          )}
        </div>
        <div style={{ position: "absolute", top: 16, right: 18, display: "flex", alignItems: "center", gap: 10 }}>
          {!lineup.freePitchMode && (
            <div style={{ color: "#fff", fontFamily: "'Bebas Neue',cursive", fontSize: 18 }}>{week.blueFormation || lineup.blueFormation || ""}</div>
          )}
          {teamAverageBySide.blue ? (
            <div style={{
              padding: compact ? '4px 8px' : '5px 10px',
              borderRadius: 999,
              background: blueTeamAverageColors.bg,
              border: `1px solid ${blueTeamAverageColors.border}`,
              color: blueTeamAverageColors.text,
              fontSize: compact ? 11 : 12,
              fontWeight: 900,
              lineHeight: 1,
            }}>
              {teamAverageBySide.blue}
            </div>
          ) : null}
          <div style={{
            padding: compact ? "5px 12px" : "6px 14px",
            borderRadius: 999,
            background: `linear-gradient(270deg, ${teamMetaBySide.blue.color}2e 0%, ${teamMetaBySide.blue.color}12 58%, rgba(255,255,255,0.02) 100%)`,
            border: `1px solid ${teamMetaBySide.blue.color}33`,
            boxShadow: "0 10px 22px rgba(0,0,0,0.14)",
            backdropFilter: "blur(3px)",
          }}>
            <div style={{ color: teamMetaBySide.blue.color, fontWeight: 900, letterSpacing: 1.5, fontSize: compact ? 11 : 12 }}>{teamMetaBySide.blue.name.toUpperCase()}</div>
          </div>
        </div>

        {markers.map((marker) => (
          <PitchMarker
            key={marker.id}
            data={marker}
            slot={marker.slot}
            active={marker.id === hoveredPlayerId || marker.id === activePlayerId}
            compact={compact}
            onHover={() => setHoveredPlayerId(marker.id)}
            onLeave={() => setHoveredPlayerId((current) => (current === marker.id ? null : current))}
            onClick={() => setActivePlayerId(marker.id)}
          />
        ))}

        {hoveredMarker && <PlayerHoverCard data={hoveredMarker} slot={hoveredMarker.slot} teamMetaBySide={teamMetaBySide} />}
      </div>

      {lineup.unplaced.length > 0 && (
        <div style={{
          marginTop: 12,
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.08)",
          background: "rgba(255,255,255,0.03)",
          padding: 12,
        }}>
          <div style={{ color: "#7f8b8a", fontSize: 11, fontWeight: 800, letterSpacing: 1, marginBottom: 8 }}>UNPLACED PLAYERS</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {lineup.unplaced.map((playerStat) => {
              const player = playerMap.get(String(playerStat.playerId));
              if (!player) return null;
              return (
                <button
                  key={player.id}
                  onClick={() => setActivePlayerId(String(player.id))}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 999,
                    padding: "6px 10px",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <PlayerAvatar player={player} size={26} />
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{player.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeMarker && (
        <PlayerSessionModal
          data={activeMarker}
          week={week}
          weeks={weeks}
          allPlayers={allPlayers}
          teamMetaBySide={teamMetaBySide}
          allowEditGame={allowEditGame}
          onClose={() => setActivePlayerId(null)}
          onEditGame={(playerId) => onEditPlayerStats(playerId)}
          onOpenPlayer={onOpenPlayer}
        />
      )}
    </>
  );
}

export { SessionPitchView, hasSessionPitchData };

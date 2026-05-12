import React, { useEffect, useMemo, useRef, useState } from "react";
import { PlayerAvatar } from "./SharedUI";
import { RollerNumberInput } from "./RollerNumberInput";
import {
  assignPlayerToSlot,
  clampFormation,
  deriveTeamSideFromCounts,
  deriveTeamQualityFromLineup,
  formatSquadCount,
  getAllLineupSlots,
  getDefaultFormation,
  getFormationOptions,
} from "../utils/lineup";

function sameId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function isBenchSlot(slot) {
  return Boolean(slot && (slot.role === "bench" || slot.position === "bench" || String(slot.id || "").includes("-bench-")));
}

function findAssignedSlotId(assignments = {}, playerId) {
  return Object.keys(assignments || {}).find((slotId) => sameId(assignments[slotId], playerId)) || null;
}

function hasBeenSubbedOff(substitutions = [], playerId) {
  return (substitutions || []).some((entry) => sameId(entry?.offPlayerId, playerId));
}

function appendSubstitutionEvent(substitutions = [], event) {
  const offPlayerId = event?.offPlayerId ?? null;
  const onPlayerId = event?.onPlayerId ?? null;
  if (!offPlayerId && !onPlayerId) return substitutions;
  const exists = (substitutions || []).some((entry) =>
    entry?.team === event?.team
    && sameId(entry?.offPlayerId, offPlayerId)
    && sameId(entry?.onPlayerId, onPlayerId)
  );
  if (exists) return substitutions;
  return [
    ...(substitutions || []),
    {
      id: `sub_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      team: event?.team === "blue" ? "blue" : "red",
      offPlayerId,
      onPlayerId,
      minute: null,
    },
  ];
}

function getReadableAccentText(color, fallback) {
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
}

function getSideMeta(team, competitiveConfig = null) {
  if (competitiveConfig) {
    const side = team === "red" ? competitiveConfig.team : competitiveConfig.opponent;
    if (team === "red") {
      const color = side?.color || "#f44336";
      return {
        color,
        textColor: getReadableAccentText(color, "#ff8a80"),
        name: side?.name || "Our Team",
        badge: side?.badge || "🛡️",
      };
    }
    const color = side?.color || "#2196f3";
    return {
      color,
      textColor: getReadableAccentText(color, "#90caf9"),
      name: side?.name || "Opposition",
      badge: side?.badge || "🛡️",
    };
  }
  const color = team === "red" ? "#f44336" : "#2196f3";
  return {
    color,
    textColor: getReadableAccentText(color, team === "red" ? "#ff8a80" : "#90caf9"),
    name: team === "red" ? "Red" : "Blue",
    badge: team === "red" ? "🟥" : "🟦",
  };
}

function TeamPill({ team, children, competitiveConfig = null }) {
  const { color, textColor } = getSideMeta(team, competitiveConfig);
  return (
    <span style={{
      padding: "4px 9px",
      borderRadius: 999,
      background: `${color}18`,
      border: `1px solid ${color}40`,
      color: textColor || color,
      fontSize: 11,
      fontWeight: 800,
      letterSpacing: 0.4,
    }}>
      {children}
    </span>
  );
}

function TeamCountInput({ team, value, onChange, disabled=false }) {
  const color = team === "red" ? "#f44336" : "#2196f3";
  const textColor = getReadableAccentText(color, team === "red" ? "#ff8a80" : "#90caf9");
  const label = team === "red" ? "RED SQUAD" : "BLUE SQUAD";

  return (
    <div style={{
      flex: "0 1 260px",
      width: 260,
      borderRadius: 16,
      padding: "14px 16px",
      background: `${color}12`,
      border: `1px solid ${color}2f`,
      opacity: disabled ? 0.45 : 1,
    }}>
      <div style={{ fontSize: 11, color: textColor, letterSpacing: 1.3, fontWeight: 800, marginBottom: 8 }}>{label}</div>
      <RollerNumberInput
        value={formatSquadCount(value)}
        onChange={disabled ? () => {} : onChange}
        min={0}
        max={11}
        allowBlank={true}
        accent={color}
        width={74}
        height={86}
        centerFontSize={26}
        sideFontSize={14}
        borderRadius={14}
        stepPixels={18}
        ariaLabel={`${label} size`}
      />
      <div style={{ marginTop: 8, fontSize: 11, color: "#96a3b5" }}>
        {disabled ? "Disabled while free placement mode is on" : "Scroll or drag to roll the squad size"}
      </div>
    </div>
  );
}

function FormationSelect({ team, count, value, onChange, disabled=false, competitiveConfig = null }) {
  const options = getFormationOptions(count);
  const { color, textColor, name, badge } = getSideMeta(team, competitiveConfig);

  if (disabled) {
    return (
      <div style={{
        flex: 1,
        minWidth: 160,
        borderRadius: 12,
        padding: "10px 12px",
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "#96a3b5",
        fontSize: 12,
        opacity: 0.6,
      }}>
        Formation disabled in free placement mode
      </div>
    );
  }

  if (!options.length) {
    return (
      <div style={{
        flex: 1,
        minWidth: 160,
        borderRadius: 12,
        padding: "10px 12px",
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "#96a3b5",
        fontSize: 12,
      }}>
        Add at least 4 players to unlock formations
      </div>
    );
  }

  return (
    <div style={{ flex: 1, minWidth: 160, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ fontSize: 11, color: textColor || color, letterSpacing: 1, fontWeight: 800 }}>
        {badge} {name.toUpperCase()}
      </div>
      <select
        value={clampFormation(count, value)}
        onChange={e => onChange(e.target.value)}
        style={{
          flex: 1,
          minWidth: 160,
          background: "rgba(255,255,255,0.06)",
          border: `1px solid ${color}35`,
          borderRadius: 12,
          padding: "10px 12px",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        {options.map((option) => (
          <option key={option} value={option} style={{ color: "#111", background: "#fff" }}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function SlotDot({ slot, player, selected, onClick, onHoverStart = () => {}, onHoverEnd = () => {}, competitiveConfig = null }) {
  const sideMeta = getSideMeta(slot.team, competitiveConfig);
  const teamColor = sideMeta.color;
  return (
    <button
      data-lineup-slot="true"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      onMouseEnter={(event) => {
        event.stopPropagation();
        onHoverStart();
      }}
      onMouseLeave={(event) => {
        event.stopPropagation();
        onHoverEnd();
      }}
      style={{
        position: "absolute",
        left: `${slot.x}%`,
        top: `${slot.y}%`,
        transform: "translate(-50%, -50%)",
        background: "transparent",
        border: "none",
        padding: 0,
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        minWidth: 54,
      }}
      title={slot.label}
    >
      {player ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            border: selected ? "3px solid #ffd700" : `2px solid ${teamColor}`,
            background: "rgba(8,23,18,0.94)",
            boxShadow: selected ? "0 0 0 4px rgba(255,215,0,0.16)" : "0 8px 16px rgba(0,0,0,0.18)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}>
            <PlayerAvatar player={player} size={32} />
          </div>
          <div style={{
            fontSize: 10,
            fontWeight: 800,
            whiteSpace: "nowrap",
            maxWidth: 76,
            overflow: "hidden",
            textOverflow: "ellipsis",
            textAlign: "center",
            textShadow: "0 1px 3px rgba(0,0,0,0.45)",
          }}>
            {player.name}
          </div>
        </div>
      ) : (
        <div style={{
          width: 28,
          height: 28,
          borderRadius: "50%",
          border: selected ? "3px solid #ffd700" : `2px solid ${teamColor}`,
          background: `${teamColor}18`,
          boxShadow: selected ? "0 0 0 4px rgba(255,215,0,0.16)" : "0 8px 16px rgba(0,0,0,0.18)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: teamColor,
          fontSize: 16,
          fontWeight: 800,
        }}>
          +
        </div>
      )}
    </button>
  );
}

function FreeMarker({ entry, player, selected, onClick }) {
  const teamColor = entry.team === "red" ? "#f44336" : "#2196f3";
  return (
    <button
      data-lineup-slot="true"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      style={{
        position: "absolute",
        left: `${entry.x}%`,
        top: `${entry.y}%`,
        transform: "translate(-50%, -50%)",
        background: "transparent",
        border: "none",
        padding: 0,
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        minWidth: 54,
      }}
    >
      <div style={{
        width: 40,
        height: 40,
        borderRadius: "50%",
        border: selected ? "3px solid #ffd700" : `2px solid ${teamColor}`,
        background: "rgba(8,23,18,0.9)",
        boxShadow: selected ? "0 0 0 4px rgba(255,215,0,0.16)" : "0 8px 16px rgba(0,0,0,0.18)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}>
        <PlayerAvatar player={player} size={32} />
      </div>
      <div style={{
        fontSize: 10,
        fontWeight: 800,
        whiteSpace: "nowrap",
        maxWidth: 76,
        overflow: "hidden",
        textOverflow: "ellipsis",
        textAlign: "center",
        textShadow: "0 1px 3px rgba(0,0,0,0.45)",
      }}>
        {player?.name || "Player"}
      </div>
    </button>
  );
}

function createFreePlacementId() {
  return `free_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

function PitchBoard({
  slots,
  assignments,
  playersById,
  activeSlot,
  activeSlotId,
  availablePlayers,
  activeAssignedPlayerId,
  onSelectSlot,
  onAssignPlayer,
  hardLimitSubs = false,
  onOpenMatchFacts = () => {},
  competitiveConfig = null,
}) {
  const [popupMode, setPopupMode] = useState("assign");
  const closeTimerRef = useRef(null);
  const popupLeft = activeSlot ? Math.max(20, Math.min(80, activeSlot.x)) : 50;
  const popupOpensBelow = activeSlot ? activeSlot.y < 26 : false;
  const activeSideMeta = activeSlot ? getSideMeta(activeSlot.team, competitiveConfig) : null;
  const showActionMenu = Boolean(competitiveConfig && activeAssignedPlayerId !== null && activeAssignedPlayerId !== undefined && popupMode === "actions");
  const popupStyle = activeSlot ? {
    position: "absolute",
    left: `${popupLeft}%`,
    top: popupOpensBelow ? `calc(${activeSlot.y}% + 22px)` : `calc(${activeSlot.y}% - 16px)`,
    transform: popupOpensBelow ? "translateX(-50%)" : "translate(-50%, -100%)",
    width: 246,
    maxHeight: 284,
    borderRadius: 18,
    padding: 12,
    background: "rgba(17, 20, 28, 0.96)",
    border: `1px solid ${activeSideMeta?.color || (activeSlot.team === "red" ? "rgba(244,67,54,0.45)" : "rgba(33,150,243,0.45)")}`,
    boxShadow: "0 18px 40px rgba(0,0,0,0.34)",
    zIndex: 6,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  } : null;

  useEffect(() => {
    if (!activeSlotId) {
      setPopupMode("assign");
      return;
    }
    if (competitiveConfig && activeAssignedPlayerId !== null && activeAssignedPlayerId !== undefined) {
      setPopupMode("actions");
      return;
    }
    setPopupMode("assign");
  }, [activeAssignedPlayerId, activeSlotId, competitiveConfig]);

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      onSelectSlot(null);
    }, 180);
  };

  return (
    <div style={{
      position: "relative",
      width: "100%",
      height: competitiveConfig ? 500 : 430,
      overflow: "visible",
    }} onClick={() => {
      if (activeSlot) onSelectSlot(null);
    }}>
      <div style={{
        position: "absolute",
        inset: 0,
        borderRadius: 22,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(90deg, #13864d 0%, #139655 50%, #13864d 100%)",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.04)",
      }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(255,255,255,0.05) 0 12.5%, transparent 12.5% 25%, rgba(255,255,255,0.05) 25% 37.5%, transparent 37.5% 50%, rgba(255,255,255,0.05) 50% 62.5%, transparent 62.5% 75%, rgba(255,255,255,0.05) 75% 87.5%, transparent 87.5% 100%)", opacity: 0.22 }} />
        <div style={{ position: "absolute", inset: competitiveConfig ? "4% 3.5% 18% 3.5%" : "4% 3.5%", border: "2px solid rgba(255,255,255,0.26)", borderRadius: 4 }} />
        <div style={{ position: "absolute", top: "4%", bottom: competitiveConfig ? "18%" : "4%", left: "50%", width: 2, background: "rgba(255,255,255,0.3)", transform: "translateX(-50%)" }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 96, height: 96, transform: "translate(-50%, -50%)", borderRadius: "50%", border: "2px solid rgba(255,255,255,0.22)" }} />
        <div style={{ position: "absolute", left: "3.5%", top: "22%", width: "16%", height: competitiveConfig ? "46%" : "56%", border: "2px solid rgba(255,255,255,0.28)" }} />
        <div style={{ position: "absolute", left: "3.5%", top: "36%", width: "6%", height: competitiveConfig ? "22%" : "28%", border: "2px solid rgba(255,255,255,0.28)" }} />
        <div style={{ position: "absolute", left: "1.2%", top: "43%", width: "2.3%", height: competitiveConfig ? "11%" : "14%", border: "2px solid rgba(255,255,255,0.28)", borderRight: "none" }} />
        <div style={{ position: "absolute", right: "3.5%", top: "22%", width: "16%", height: competitiveConfig ? "46%" : "56%", border: "2px solid rgba(255,255,255,0.28)" }} />
        <div style={{ position: "absolute", right: "3.5%", top: "36%", width: "6%", height: competitiveConfig ? "22%" : "28%", border: "2px solid rgba(255,255,255,0.28)" }} />
        <div style={{ position: "absolute", right: "1.2%", top: "43%", width: "2.3%", height: competitiveConfig ? "11%" : "14%", border: "2px solid rgba(255,255,255,0.28)", borderLeft: "none" }} />
        {competitiveConfig && (
          <>
            <div style={{ position: "absolute", left: "7%", width: "38%", bottom: "5%", height: 24, borderRadius: 999, border: "1px solid rgba(255,255,255,0.14)", background: "rgba(8,23,18,0.28)" }} />
            <div style={{ position: "absolute", right: "7%", width: "38%", bottom: "5%", height: 24, borderRadius: 999, border: "1px solid rgba(255,255,255,0.14)", background: "rgba(8,23,18,0.28)" }} />
          </>
        )}
      </div>
      {slots.map((slot) => (
        <SlotDot
          key={slot.id}
          slot={slot}
          player={playersById.get(String(assignments[slot.id])) || null}
          selected={activeSlotId === slot.id}
          onClick={() => onSelectSlot(slot.id)}
          onHoverStart={() => {
            if (!competitiveConfig) return;
            clearCloseTimer();
            if (assignments[slot.id] !== null && assignments[slot.id] !== undefined) {
              onSelectSlot(slot.id);
            }
          }}
          onHoverEnd={() => {
            if (!competitiveConfig || activeSlotId !== slot.id) return;
            scheduleClose();
          }}
          competitiveConfig={competitiveConfig}
        />
      ))}
      {activeSlot && popupStyle && (
        <div
          data-lineup-popup="true"
          style={popupStyle}
          onClick={(event) => event.stopPropagation()}
          onMouseEnter={clearCloseTimer}
          onMouseLeave={() => {
            if (competitiveConfig) scheduleClose();
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{
                color: activeSideMeta?.textColor || activeSideMeta?.color || (activeSlot.team === "red" ? "#ff8a80" : "#90caf9"),
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1,
                textTransform: "uppercase",
              }}>
                {(activeSideMeta?.name || activeSlot.team)} slot
              </div>
              <div style={{ color: "#fff", fontSize: 13, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {activeSlot.label}
              </div>
            </div>
            <button
              onClick={() => onSelectSlot(null)}
              style={{
                width: 24,
                height: 24,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.06)",
                color: "#bbb",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 800,
                flexShrink: 0,
              }}
              aria-label="Close player picker"
            >
              x
            </button>
          </div>

          {showActionMenu ? (
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => onAssignPlayer(null)}
                style={{
                  flex: 1,
                  padding: "10px 10px",
                  borderRadius: 10,
                  border: "1px solid rgba(244,67,54,0.28)",
                  background: "rgba(244,67,54,0.12)",
                  color: "#ff8a80",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                Remove Player
              </button>
              {activeSlot?.team === "red" && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectSlot(null);
                    onOpenMatchFacts(activeAssignedPlayerId, activeSlot.id);
                  }}
                  style={{
                    flex: 1,
                    padding: "10px 10px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,215,0,0.24)",
                    background: "rgba(255,215,0,0.12)",
                    color: "#ffd700",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  Add Match Stats
                </button>
              )}
            </div>
          ) : (
            <>
              {activeAssignedPlayerId !== null && activeAssignedPlayerId !== undefined && (
                <button
                  onClick={() => onAssignPlayer(null)}
                  style={{
                    width: "100%",
                    padding: "9px 10px",
                    borderRadius: 10,
                    border: "1px solid rgba(244,67,54,0.28)",
                    background: "rgba(244,67,54,0.12)",
                    color: "#ff8a80",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  Remove player
                </button>
              )}

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 8,
                overflowY: "auto",
                paddingRight: 2,
              }}>
                {availablePlayers.map((player) => {
                  const isSelected = activeAssignedPlayerId !== null && activeAssignedPlayerId !== undefined && String(activeAssignedPlayerId) === String(player.id);
                  return (
                    <button
                      key={player.id}
                      onClick={() => onAssignPlayer(player.id)}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 8,
                        width: "100%",
                        minHeight: 88,
                        padding: "10px 8px",
                        borderRadius: 12,
                        border: isSelected ? "1px solid rgba(255,215,0,0.42)" : "1px solid rgba(255,255,255,0.08)",
                        background: isSelected ? "rgba(255,215,0,0.1)" : "rgba(255,255,255,0.04)",
                        color: "#fff",
                        cursor: "pointer",
                        textAlign: "center",
                      }}
                    >
                      <span style={{
                        width: 38,
                        height: 38,
                        borderRadius: "50%",
                        overflow: "hidden",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(0,0,0,0.18)",
                        flexShrink: 0,
                      }}>
                        <PlayerAvatar player={player} size={38} />
                      </span>
                      <span style={{ minWidth: 0, width: "100%" }}>
                        <span style={{
                          fontSize: 11,
                          fontWeight: 700,
                          lineHeight: 1.2,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}>
                          {player.name}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {!availablePlayers.length && (
                  <div style={{ gridColumn: "1 / -1", color: "#7f8a98", fontSize: 12, textAlign: "center", padding: "10px 6px" }}>
                    No available {activeSideMeta?.name || activeSlot.team} players for this slot.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function FreePitchBoard({
  freePitchPlayers,
  playersById,
  activePlacementId,
  setActivePlacementId,
  onSavePlacement,
  onRemovePlacement,
  allPlayers,
}) {
  const [draftPlacement, setDraftPlacement] = useState(null);
  const activePlacement = draftPlacement
    ? draftPlacement
    : freePitchPlayers.find((entry) => entry.id === activePlacementId) || null;
  const popupLeft = activePlacement ? Math.max(20, Math.min(80, activePlacement.x)) : 50;
  const popupOpensBelow = activePlacement ? activePlacement.y < 26 : false;
  const popupStyle = activePlacement ? {
    position: "absolute",
    left: `${popupLeft}%`,
    top: popupOpensBelow ? `calc(${activePlacement.y}% + 22px)` : `calc(${activePlacement.y}% - 16px)`,
    transform: popupOpensBelow ? "translateX(-50%)" : "translate(-50%, -100%)",
    width: 246,
    maxHeight: 284,
    borderRadius: 18,
    padding: 12,
    background: "rgba(17, 20, 28, 0.96)",
    border: `1px solid ${activePlacement.team === "red" ? "rgba(244,67,54,0.45)" : "rgba(33,150,243,0.45)"}`,
    boxShadow: "0 18px 40px rgba(0,0,0,0.34)",
    zIndex: 6,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  } : null;

  const availablePlayers = (allPlayers || []).filter((player) => {
    const existing = (freePitchPlayers || []).find((entry) => sameId(entry.playerId, player.id));
    if (!existing) return true;
    return activePlacement && existing.id === activePlacement.id;
  });

  useEffect(() => {
    const activeId = draftPlacement ? draftPlacement.id : activePlacementId;
    if (!activeId && !draftPlacement) return undefined;

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        setActivePlacementId(null);
        setDraftPlacement(null);
        return;
      }
      if (target.closest("[data-lineup-popup='true']") || target.closest("[data-lineup-slot='true']")) return;
      setActivePlacementId(null);
      setDraftPlacement(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [activePlacementId, draftPlacement, setActivePlacementId]);

  const openAtPoint = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(4, Math.min(96, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(6, Math.min(94, ((event.clientY - rect.top) / rect.height) * 100));
    const id = createFreePlacementId();
    const team = x < 50 ? "red" : "blue";
    setActivePlacementId(id);
    setDraftPlacement({ id, playerId: null, x, y, team });
  };

  const closePopup = () => {
    setActivePlacementId(null);
    setDraftPlacement(null);
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: 430,
        overflow: "visible",
      }}
      onClick={openAtPoint}
    >
      <div style={{
        position: "absolute",
        inset: 0,
        borderRadius: 22,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.12)",
        background: "linear-gradient(90deg, #475566 0%, #55647b 50%, #465567 100%)",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.03)",
      }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(255,255,255,0.04) 0 12.5%, transparent 12.5% 25%, rgba(255,255,255,0.04) 25% 37.5%, transparent 37.5% 50%, rgba(255,255,255,0.04) 50% 62.5%, transparent 62.5% 75%, rgba(255,255,255,0.04) 75% 87.5%, transparent 87.5% 100%)", opacity: 0.16 }} />
        <div style={{ position: "absolute", inset: "4% 3.5%", border: "2px solid rgba(255,255,255,0.2)", borderRadius: 4 }} />
        <div style={{ position: "absolute", top: "4%", bottom: "4%", left: "50%", width: 2, background: "rgba(255,255,255,0.24)", transform: "translateX(-50%)" }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 96, height: 96, transform: "translate(-50%, -50%)", borderRadius: "50%", border: "2px solid rgba(255,255,255,0.18)" }} />
        <div style={{ position: "absolute", left: "3.5%", top: "22%", width: "16%", height: "56%", border: "2px solid rgba(255,255,255,0.22)" }} />
        <div style={{ position: "absolute", left: "3.5%", top: "36%", width: "6%", height: "28%", border: "2px solid rgba(255,255,255,0.22)" }} />
        <div style={{ position: "absolute", left: "1.2%", top: "43%", width: "2.3%", height: "14%", border: "2px solid rgba(255,255,255,0.22)", borderRight: "none" }} />
        <div style={{ position: "absolute", right: "3.5%", top: "22%", width: "16%", height: "56%", border: "2px solid rgba(255,255,255,0.22)" }} />
        <div style={{ position: "absolute", right: "3.5%", top: "36%", width: "6%", height: "28%", border: "2px solid rgba(255,255,255,0.22)" }} />
        <div style={{ position: "absolute", right: "1.2%", top: "43%", width: "2.3%", height: "14%", border: "2px solid rgba(255,255,255,0.22)", borderLeft: "none" }} />

        {(freePitchPlayers || []).map((entry) => {
          const player = playersById.get(String(entry.playerId));
          if (!player) return null;
          return (
            <FreeMarker
              key={entry.id}
              entry={entry}
              player={player}
              selected={(draftPlacement ? draftPlacement.id : activePlacementId) === entry.id}
              onClick={() => {
                setDraftPlacement(null);
                setActivePlacementId(entry.id);
              }}
            />
          );
        })}
      </div>

      {activePlacement && popupStyle && (
        <div data-lineup-popup="true" style={popupStyle} onClick={(event) => event.stopPropagation()}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{
                color: getReadableAccentText(activePlacement.team === "red" ? "#f44336" : "#2196f3", activePlacement.team === "red" ? "#ff8a80" : "#90caf9"),
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1,
                textTransform: "uppercase",
              }}>
                {activePlacement.team} side
              </div>
              <div style={{ color: "#fff", fontSize: 13, fontWeight: 800 }}>
                Free placement
              </div>
            </div>
            <button
              onClick={closePopup}
              style={{
                width: 24,
                height: 24,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.06)",
                color: "#bbb",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 800,
                flexShrink: 0,
              }}
              aria-label="Close player picker"
            >
              x
            </button>
          </div>

          {!draftPlacement && (
            <button
              onClick={() => {
                onRemovePlacement(activePlacement.id);
                closePopup();
              }}
              style={{
                width: "100%",
                padding: "9px 10px",
                borderRadius: 10,
                border: "1px solid rgba(244,67,54,0.28)",
                background: "rgba(244,67,54,0.12)",
                color: "#ff8a80",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Remove player
            </button>
          )}

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 8,
            overflowY: "auto",
            paddingRight: 2,
          }}>
            {availablePlayers.map((player) => (
              <button
                key={player.id}
                onClick={() => {
                  onSavePlacement({ ...activePlacement, playerId: player.id });
                  closePopup();
                }}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  minHeight: 88,
                  padding: "10px 8px",
                  borderRadius: 12,
                  border: "1px solid rgba(255,255,255,0.08)",
                  background: "rgba(255,255,255,0.04)",
                  color: "#fff",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <span style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  overflow: "hidden",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(0,0,0,0.18)",
                  flexShrink: 0,
                }}>
                  <PlayerAvatar player={player} size={38} />
                </span>
                <span style={{ minWidth: 0, width: "100%" }}>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    lineHeight: 1.2,
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}>
                    {player.name}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function convertAssignmentsToFreePitchPlayers(assignments, slots, currentFreePitchPlayers) {
  const slotMap = new Map((slots || []).map((slot) => [String(slot.id), slot]));
  const existingByPlayer = new Map((currentFreePitchPlayers || []).map((entry) => [String(entry.playerId), entry]));

  return Object.entries(assignments || {}).reduce((next, [slotId, playerId], index) => {
    const slot = slotMap.get(String(slotId));
    if (!slot || playerId === null || playerId === undefined || playerId === "") return next;
    const existing = existingByPlayer.get(String(playerId));
    next.push({
      id: existing?.id || `free_${index}_${String(playerId)}`,
      playerId,
      x: slot.x,
      y: slot.y,
      team: slot.team,
    });
    return next;
  }, []);
}

function LineupPitchEditor({
  allPlayers,
  stats,
  redCount,
  setRedCount,
  blueCount,
  setBlueCount,
  manualTeamSide,
  setManualTeamSide,
  teamQuality,
  setTeamQuality,
  redFormation,
  setRedFormation,
  blueFormation,
  setBlueFormation,
  assignments,
  setAssignments,
  substitutionMode="rolling",
  substitutions=[],
  setSubstitutions=() => {},
  activeSlotId,
  setActiveSlotId,
  freePitchMode,
  setFreePitchMode,
  freePitchPlayers,
  setFreePitchPlayers,
  lockTeamCounts=false,
  hideFreePlacement=false,
  onOpenMatchFacts=() => {},
  competitiveConfig=null,
}) {
  const autoFilledOpponentKeyRef = useRef(null);
  const isCompetitiveLineup = Boolean(competitiveConfig || (lockTeamCounts && hideFreePlacement));
  const redOptions = getFormationOptions(redCount);
  const blueOptions = getFormationOptions(blueCount);
  const slots = useMemo(
    () => getAllLineupSlots({ redCount, blueCount, redFormation, blueFormation, benchSlotsPerTeam: competitiveConfig ? 5 : 0 }),
    [redCount, blueCount, redFormation, blueFormation, competitiveConfig]
  );
  const slotMap = useMemo(() => new Map(slots.map((slot) => [slot.id, slot])), [slots]);
  const opponentPlayers = useMemo(
    () => Array.isArray(competitiveConfig?.opponent?.players) ? competitiveConfig.opponent.players.filter((player) => player?.id !== undefined && player?.id !== null) : [],
    [competitiveConfig]
  );
  const opponentPlayerIds = useMemo(
    () => new Set(opponentPlayers.map((player) => String(player.id))),
    [opponentPlayers]
  );
  const homePlayers = useMemo(
    () => competitiveConfig ? (allPlayers || []).filter((player) => !opponentPlayerIds.has(String(player.id))) : (allPlayers || []),
    [allPlayers, competitiveConfig, opponentPlayerIds]
  );
  const playersById = useMemo(
    () => new Map([...homePlayers, ...opponentPlayers].map((player) => [String(player.id), player])),
    [homePlayers, opponentPlayers]
  );
  const activeSlot = activeSlotId ? slotMap.get(activeSlotId) || null : null;
  const lineupActive = slots.length > 0;
  const effectiveLineupActive = !freePitchMode && lineupActive;
  const derivedTeamSide = freePitchMode ? manualTeamSide : deriveTeamSideFromCounts(redCount, blueCount, manualTeamSide);
  const derivedLineupQuality = useMemo(() => {
    if (isCompetitiveLineup || freePitchMode || !effectiveLineupActive) return null;
    return deriveTeamQualityFromLineup({
      slots,
      assignments,
      playersById,
      stats,
      threshold: 0.2,
    });
  }, [assignments, effectiveLineupActive, freePitchMode, isCompetitiveLineup, playersById, slots, stats]);
  const redMeta = getSideMeta("red", competitiveConfig);
  const blueMeta = getSideMeta("blue", competitiveConfig);
  const countLabels = {
    red: formatSquadCount(redCount) || "-",
    blue: formatSquadCount(blueCount) || "-",
  };
  const activeAssignedPlayerId = activeSlot ? assignments[activeSlot.id] : null;
  const hardLimitSubs = competitiveConfig && substitutionMode === "hard-limit";

  const activePool = isCompetitiveLineup
    ? (activeSlot?.team === "blue" ? opponentPlayers : homePlayers)
    : (allPlayers || []);
  const availablePlayers = activePool.filter((player) => {
    if (!activeSlot) return true;
    if (hardLimitSubs && !isBenchSlot(activeSlot) && hasBeenSubbedOff(substitutions, player.id)) {
      const currentSlotId = findAssignedSlotId(assignments, player.id);
      if (currentSlotId !== activeSlot.id) return false;
    }
    const currentSlotId = Object.keys(assignments).find((slotId) => sameId(assignments[slotId], player.id));
    if (!currentSlotId) return true;
    return currentSlotId === activeSlot.id;
  });

  useEffect(() => {
    if (!isCompetitiveLineup || freePitchMode || !slots.length || !opponentPlayers.length) return;
    const blueSlots = slots.filter((slot) => slot.team === "blue");
    if (!blueSlots.length) return;
    const autoFillKey = [
      competitiveConfig?.opponent?.id || "opposition",
      blueSlots.map((slot) => slot.id).join(","),
      opponentPlayers.map((player) => player.id).join(","),
    ].join("|");
    if (autoFilledOpponentKeyRef.current === autoFillKey) return;
    setAssignments((current) => {
      const normalisedCurrent = { ...(current || {}) };
      autoFilledOpponentKeyRef.current = autoFillKey;
      let next = normalisedCurrent;
      blueSlots.forEach((slot, index) => {
        const player = opponentPlayers[index];
        if (!player) return;
        next = assignPlayerToSlot(next, slot.id, player.id);
      });
      return next;
    });
  }, [freePitchMode, isCompetitiveLineup, opponentPlayers, setAssignments, slots]);

  useEffect(() => {
    if (!activeSlotId) return undefined;

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        setActiveSlotId(null);
        return;
      }
      if (target.closest("[data-lineup-popup='true']") || target.closest("[data-lineup-slot='true']")) {
        return;
      }
      setActiveSlotId(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [activeSlotId, setActiveSlotId]);

  useEffect(() => {
    if (!derivedLineupQuality) return;
    if (teamQuality === derivedLineupQuality.teamQuality) return;
    setTeamQuality(derivedLineupQuality.teamQuality);
  }, [derivedLineupQuality, setTeamQuality, teamQuality]);

  const assignActiveSlot = (playerId) => {
    if (!activeSlot) return;
    if (!hardLimitSubs || freePitchMode) {
      setAssignments((current) => assignPlayerToSlot(current, activeSlot.id, playerId || null));
      setActiveSlotId(null);
      return;
    }

    const activeIsBench = isBenchSlot(activeSlot);
    setAssignments((current) => {
      const currentAssignments = { ...(current || {}) };
      const currentPlayerId = currentAssignments[activeSlot.id] ?? null;
      const incomingSlotId = playerId ? findAssignedSlotId(currentAssignments, playerId) : null;
      const incomingSlot = incomingSlotId ? slotMap.get(incomingSlotId) || null : null;
      const incomingIsBench = isBenchSlot(incomingSlot);
      let nextAssignments = currentAssignments;
      let nextSubstitutions = substitutions;

      if (!playerId) {
        if (!currentPlayerId) return currentAssignments;
        if (!activeIsBench) {
          const emptyBenchSlot = slots.find((slot) => slot.team === activeSlot.team && isBenchSlot(slot) && !currentAssignments[slot.id]);
          nextAssignments = { ...currentAssignments };
          delete nextAssignments[activeSlot.id];
          if (emptyBenchSlot) nextAssignments[emptyBenchSlot.id] = currentPlayerId;
          nextSubstitutions = appendSubstitutionEvent(nextSubstitutions, { team: activeSlot.team, offPlayerId: currentPlayerId, onPlayerId: null });
          setSubstitutions(nextSubstitutions);
          return nextAssignments;
        }
        nextAssignments = { ...currentAssignments };
        delete nextAssignments[activeSlot.id];
        return nextAssignments;
      }

      if (!activeIsBench && hasBeenSubbedOff(substitutions, playerId) && !sameId(currentPlayerId, playerId)) {
        return currentAssignments;
      }

      if (!activeIsBench && incomingSlotId && incomingIsBench) {
        nextAssignments = { ...currentAssignments };
        delete nextAssignments[incomingSlotId];
        nextAssignments[activeSlot.id] = playerId;
        if (currentPlayerId && !sameId(currentPlayerId, playerId)) {
          nextAssignments[incomingSlotId] = currentPlayerId;
          nextSubstitutions = appendSubstitutionEvent(nextSubstitutions, { team: activeSlot.team, offPlayerId: currentPlayerId, onPlayerId: playerId });
        } else if (!currentPlayerId) {
          nextSubstitutions = appendSubstitutionEvent(nextSubstitutions, { team: activeSlot.team, offPlayerId: null, onPlayerId: playerId });
        }
        setSubstitutions(nextSubstitutions);
        return nextAssignments;
      }

      if (activeIsBench && incomingSlotId && incomingSlot && !incomingIsBench) {
        if (currentPlayerId && !sameId(currentPlayerId, playerId)) {
          return currentAssignments;
        }
        nextAssignments = { ...currentAssignments };
        delete nextAssignments[incomingSlotId];
        nextAssignments[activeSlot.id] = playerId;
        nextSubstitutions = appendSubstitutionEvent(nextSubstitutions, { team: activeSlot.team, offPlayerId: playerId, onPlayerId: null });
        setSubstitutions(nextSubstitutions);
        return nextAssignments;
      }

      if (incomingSlotId && currentPlayerId && !sameId(currentPlayerId, playerId)) {
        nextAssignments = { ...currentAssignments, [activeSlot.id]: playerId, [incomingSlotId]: currentPlayerId };
        return nextAssignments;
      }

      return assignPlayerToSlot(currentAssignments, activeSlot.id, playerId || null);
    });
    setActiveSlotId(null);
  };

  const saveFreePlacement = (entry) => {
    setFreePitchPlayers((current) => {
      const others = (current || []).filter((item) => item.id !== entry.id && !sameId(item.playerId, entry.playerId));
      return [...others, entry];
    });
  };

  return (
    <div style={{
      marginBottom: 20,
      borderRadius: 18,
      border: isCompetitiveLineup
        ? `1px solid ${redMeta.color}24`
        : "1px solid rgba(255,255,255,0.08)",
      background: isCompetitiveLineup
        ? `linear-gradient(135deg, ${redMeta.color}14 0%, rgba(255,255,255,0.03) 38%, rgba(255,255,255,0.03) 62%, ${blueMeta.color}14 100%)`
        : "rgba(255,255,255,0.03)",
      padding: 16,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15 }}>{isCompetitiveLineup ? "Match Lineup" : "Squad Setup"}</div>
          <div style={{ color: "#96a3b5", fontSize: 12 }}>
            {isCompetitiveLineup
              ? hardLimitSubs
                ? "Formation is locked to the competition format. Hard-limit substitutions are tracked here, and players who come off cannot return."
                : "Formation and pitch slots are locked to the competition format. Opposition spots use the selected opponent roster only."
              : freePitchMode
              ? "Free placement mode: click anywhere on the pitch to place players without using squad sizes."
              : "Set squad sizes, choose formations, then click a pitch slot to attach a player."}
          </div>
        </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <TeamPill team="red" competitiveConfig={competitiveConfig}>{redMeta.badge} {redMeta.name}{isCompetitiveLineup ? "" : ` ${countLabels.red}`}</TeamPill>
          <TeamPill team="blue" competitiveConfig={competitiveConfig}>{blueMeta.badge} {blueMeta.name}{isCompetitiveLineup ? "" : ` ${countLabels.blue}`}</TeamPill>
        </div>
      </div>

      {!isCompetitiveLineup && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginBottom: 12 }}>
          <TeamCountInput team="red" value={redCount} disabled={freePitchMode || lockTeamCounts} onChange={(value) => {
            setRedCount(value);
            setRedFormation((current) => clampFormation(value, current) || getDefaultFormation(value));
          }} />
          <TeamCountInput team="blue" value={blueCount} disabled={freePitchMode || lockTeamCounts} onChange={(value) => {
            setBlueCount(value);
            setBlueFormation((current) => clampFormation(value, current) || getDefaultFormation(value));
          }} />
        </div>
      )}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <FormationSelect team="red" count={redCount} value={redFormation} onChange={setRedFormation} disabled={freePitchMode} competitiveConfig={competitiveConfig} />
        <FormationSelect team="blue" count={blueCount} value={blueFormation} onChange={setBlueFormation} disabled={freePitchMode} competitiveConfig={competitiveConfig} />
      </div>

      <div style={{ marginBottom: 12, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        {!competitiveConfig && !effectiveLineupActive && (
          <>
            <label style={{ color: "#888", fontSize: 12, minWidth: 140 }}>TEAM BALANCE</label>
            <select
              value={manualTeamSide}
              onChange={e => setManualTeamSide(e.target.value)}
              style={{
                minWidth: 180,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 10,
                padding: "10px 12px",
                color: "#fff",
                fontSize: 13,
              }}
            >
              <option value="equal" style={{ color: "#111", background: "#fff" }}>Equal teams</option>
              <option value="red-less" style={{ color: "#111", background: "#fff" }}>Red had less</option>
              <option value="blue-less" style={{ color: "#111", background: "#fff" }}>Blue had less</option>
            </select>
          </>
        )}
        {!hideFreePlacement && (
          <button
            onClick={() => {
              const enablingFreePlacement = !freePitchMode;
              if (enablingFreePlacement) {
                const converted = convertAssignmentsToFreePitchPlayers(assignments, slots, freePitchPlayers);
                if (converted.length) {
                  setFreePitchPlayers(converted);
                }
                setManualTeamSide(deriveTeamSideFromCounts(redCount, blueCount, manualTeamSide));
              }
              setFreePitchMode(enablingFreePlacement);
              setActiveSlotId(null);
            }}
            style={{
              minWidth: 220,
              marginLeft: !effectiveLineupActive ? 0 : "auto",
              padding: "10px 14px",
              borderRadius: 10,
              border: freePitchMode ? "1px solid rgba(100,181,246,0.5)" : "1px solid rgba(255,255,255,0.12)",
              background: freePitchMode ? "rgba(100,181,246,0.12)" : "rgba(255,255,255,0.04)",
              color: freePitchMode ? "#90caf9" : "#aaa",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {freePitchMode ? "Disable Free Placement" : "Select Players Without Squad"}
          </button>
        )}
      </div>

      {!isCompetitiveLineup && (
        <div style={{ marginBottom: 14, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <label style={{ color: "#888", fontSize: 12, minWidth: 140 }}>
            {freePitchMode ? "TEAM FAIRNESS / STRENGTH" : "TEAM QUALITY"}
          </label>
          <select
            value={derivedLineupQuality?.teamQuality || teamQuality}
            onChange={e => setTeamQuality(e.target.value)}
            disabled={Boolean(derivedLineupQuality)}
            style={{
              minWidth: 180,
              background: derivedLineupQuality ? "rgba(255,215,0,0.08)" : "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 10,
              padding: "10px 12px",
              color: derivedLineupQuality ? "#f0e4b8" : "#fff",
              fontSize: 13,
              cursor: derivedLineupQuality ? "default" : "pointer",
            }}
          >
            <option value="fair" style={{ color: "#111", background: "#fff" }}>Fair matchup</option>
            <option value="red-better" style={{ color: "#111", background: "#fff" }}>Red stronger</option>
            <option value="blue-better" style={{ color: "#111", background: "#fff" }}>Blue stronger</option>
          </select>
          {derivedLineupQuality ? (
            <div style={{ color: "#96a3b5", fontSize: 12 }}>
              Auto from filled lineups:
              {` ${redMeta.name} ${derivedLineupQuality.redAverage.toFixed(1)}/10 vs ${blueMeta.name} ${derivedLineupQuality.blueAverage.toFixed(1)}/10 `}
              with a {derivedLineupQuality.threshold}-point margin for a fair matchup.
            </div>
          ) : (
            <div style={{ color: "#667487", fontSize: 12 }}>
              Manual until every on-pitch slot is filled. Once both teams are fully assigned, this switches to average player quality automatically, regardless of team size.
            </div>
          )}
        </div>
      )}

      {freePitchMode ? (
        <FreePitchBoard
          freePitchPlayers={freePitchPlayers}
          playersById={playersById}
          activePlacementId={activeSlotId}
          setActivePlacementId={setActiveSlotId}
          onSavePlacement={saveFreePlacement}
          onRemovePlacement={(placementId) => setFreePitchPlayers((current) => current.filter((entry) => entry.id !== placementId))}
          allPlayers={allPlayers}
        />
      ) : (
        <PitchBoard
          slots={slots}
          assignments={assignments}
          playersById={playersById}
          activeSlot={activeSlot}
          activeSlotId={activeSlotId}
          availablePlayers={availablePlayers}
          activeAssignedPlayerId={activeAssignedPlayerId}
          onSelectSlot={setActiveSlotId}
          onAssignPlayer={assignActiveSlot}
          hardLimitSubs={Boolean(hardLimitSubs)}
          onOpenMatchFacts={onOpenMatchFacts}
          competitiveConfig={competitiveConfig}
        />
      )}

      {effectiveLineupActive ? (
        <div style={{ marginTop: 12, color: "#96a3b5", fontSize: 12, lineHeight: 1.6 }}>
          {isCompetitiveLineup
            ? activeSlot
              ? hardLimitSubs
                ? `Hard-limit mode: use bench-to-pitch swaps to record who came on and who came off. Players taken off cannot return.`
                : `Pick from ${activeSlot.team === "red" ? redMeta.name : blueMeta.name}. Opposition slots can only use opposition players.`
              : hardLimitSubs
                ? `Click a pitch slot to make a substitution. In hard-limit leagues, bench players can come on once and off players cannot return.`
                : `Click any empty or filled pitch spot to open the player picker. ${blueMeta.name} starts filled by default, and you can remove or re-add their players there.`
            : activeSlot
              ? "Pick a player from the popup beside that position. Assigned players automatically move teams if you place them on the other side."
              : "Click any empty or filled pitch spot to open the player picker beside that position."}
        </div>
      ) : freePitchMode ? (
        <div style={{ marginTop: 12, color: "#8d98a8", fontSize: 12, lineHeight: 1.6 }}>
          Click anywhere on the pitch to place a player. Left side placements count as red team, right side placements count as blue team, without locking squad sizes.
        </div>
      ) : isCompetitiveLineup ? null : (
        <div style={{ marginTop: 12, color: "#96a3b5", fontSize: 12, lineHeight: 1.6 }}>
          Leave squad counts blank if you do not want to track full lineups. The app will fall back to the manual team balance selector.
        </div>
      )}

      {!!redOptions.length || !!blueOptions.length ? (
        <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
          {redOptions.length > 0 && <TeamPill team="red" competitiveConfig={competitiveConfig}>{redMeta.badge} {clampFormation(redCount, redFormation)}</TeamPill>}
          {blueOptions.length > 0 && <TeamPill team="blue" competitiveConfig={competitiveConfig}>{blueMeta.badge} {clampFormation(blueCount, blueFormation)}</TeamPill>}
        </div>
      ) : null}
    </div>
  );
}

export { LineupPitchEditor };

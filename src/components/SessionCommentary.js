import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ASSIST_TYPES, GOAL_TYPES } from '../constants';
import { HighlightedDesc, PlayerAvatar } from './SharedUI';
import {
  COMMENTARY_EVENT_META,
  COMMENTARY_EVENT_TYPES,
  SHOT_MAP_GEOMETRY,
  SHOT_MAP_HEIGHT,
  SHOT_MAP_WIDTH,
  createCommentaryEntry,
  deriveGoalType,
  deriveAssistType,
  getEntryTeam,
  getShotContext,
  insertCommentaryEntry,
  moveCommentaryEntry,
  normaliseCommentary,
  resolveEntryMentionDetails,
  sortCommentary,
  updateCommentaryEntry,
} from '../utils/commentary';

function TeamBadge({ team, teamMetaBySide = null }) {
  if (!team) return null;
  const meta = teamMetaBySide?.[team] || {
    color: team === "red" ? "#f44336" : "#2196f3",
    name: team === "red" ? "Red" : "Blue",
  };
  return (
    <span style={{
      padding: "3px 8px",
      borderRadius: 999,
      fontSize: 10,
      fontWeight: 800,
      letterSpacing: 1,
      color: meta.color,
      background: `${meta.color}1a`,
      border: `1px solid ${meta.color}40`,
      whiteSpace: "nowrap",
    }}>
      {meta.name.toUpperCase()}
    </span>
  );
}

function getTeamOutlineColor(team, fallback) {
  if (team === "red") return "rgba(244,67,54,0.5)";
  if (team === "blue") return "rgba(33,150,243,0.5)";
  return fallback;
}

function samePlayerId(a, b) {
  return a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
}

function findPlayerById(players = [], playerId) {
  return players.find((player) => samePlayerId(player.id, playerId)) || null;
}

function getPlayerNameParts(player) {
  const parts = String(player?.name || "").trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] || "";
  const lastName = parts[parts.length - 1] || "";
  const lastInitial = lastName ? lastName.charAt(0).toUpperCase() : "";
  return { firstName, lastName, lastInitial };
}

function getLockedMentionLabel(player, players = []) {
  const { firstName, lastInitial } = getPlayerNameParts(player);
  if (!firstName) return player?.name || "";
  const sameFirstName = (players || []).filter((option) => getPlayerNameParts(option).firstName.toLowerCase() === firstName.toLowerCase());
  if (sameFirstName.length <= 1) return firstName;
  const sameShort = sameFirstName.filter((option) => getPlayerNameParts(option).lastInitial === lastInitial);
  if (sameShort.length <= 1 && lastInitial) return `${firstName} ${lastInitial}`;
  return player?.name || firstName;
}

function getMentionSuggestions(query, players = []) {
  const trimmed = String(query || "").trim().toLowerCase();
  if (trimmed.length < 2) return [];
  return (players || [])
    .filter((player) => {
      const full = String(player?.name || "").toLowerCase();
      const { firstName, lastInitial } = getPlayerNameParts(player);
      const short = `${firstName} ${lastInitial}`.trim().toLowerCase();
      return full.startsWith(trimmed) || firstName.toLowerCase().startsWith(trimmed) || short.startsWith(trimmed);
    })
    .sort((a, b) => String(a?.name || "").localeCompare(String(b?.name || "")));
}

function getMentionDraft(text = "", caret = 0, players = []) {
  const safeCaret = Math.max(0, Math.min(Number.isFinite(caret) ? caret : String(text || "").length, String(text || "").length));
  const beforeCaret = String(text || "").slice(0, safeCaret);
  const match = beforeCaret.match(/(^|[\s(])([A-Za-z][A-Za-z.'-]{1,20}(?:\s+[A-Za-z])?)$/);
  if (!match) return null;
  const query = match[2] || "";
  if (query.trim().length < 2) return null;
  const start = safeCaret - query.length;
  const suggestions = getMentionSuggestions(query, players);
  if (!suggestions.length) return null;
  return { start, end: safeCaret, query, suggestions };
}

function escapeMentionRegExp(text = "") {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normaliseEditableText(text = "") {
  return String(text || "")
    .replace(/\u00a0/g, " ")
    .replace(/\r/g, "");
}

function getEditableSelectionOffset(root) {
  if (!root || typeof window === "undefined") return null;
  const selection = window.getSelection?.();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.endContainer)) return null;
  const preRange = range.cloneRange();
  preRange.selectNodeContents(root);
  preRange.setEnd(range.endContainer, range.endOffset);
  return preRange.toString().length;
}

function restoreEditableSelection(root, offset) {
  if (!root || typeof window === "undefined") return;
  const selection = window.getSelection?.();
  if (!selection) return;
  const targetOffset = Math.max(0, Number.isFinite(offset) ? offset : 0);
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = 0;
  let node = walker.nextNode();
  while (node) {
    const textLength = node.textContent?.length || 0;
    if (current + textLength >= targetOffset) {
      range.setStart(node, Math.max(0, targetOffset - current));
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      return;
    }
    current += textLength;
    node = walker.nextNode();
  }
  range.selectNodeContents(root);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function buildMentionRanges(text = "", mentionDetails = [], players = []) {
  const candidates = [];
  mentionDetails.forEach((detail, index) => {
    const player = detail.playerId ? findPlayerById(players, detail.playerId) : null;
    const { firstName, lastInitial } = player ? getPlayerNameParts(player) : { firstName: "", lastInitial: "" };
    const patterns = [];
    if (detail.query) patterns.push(detail.query);
    if (player?.name) patterns.push(player.name);
    if (firstName && lastInitial) patterns.push(`${firstName} ${lastInitial}`);
    if (firstName) patterns.push(firstName);
    const dedupedPatterns = [...new Set(patterns.filter(Boolean))].sort((a, b) => b.length - a.length);
    dedupedPatterns.forEach((pattern) => {
      const re = new RegExp(`\\b${escapeMentionRegExp(pattern)}\\b`, "gi");
      let match;
      while ((match = re.exec(text)) !== null) {
        candidates.push({
          key: `${index}-${match.index}-${pattern}`,
          start: match.index,
          end: match.index + match[0].length,
          text: match[0],
          detail,
          player,
        });
      }
    });
  });

  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return (b.end - b.start) - (a.end - a.start);
  });

  const ranges = [];
  let lastEnd = -1;
  candidates.forEach((candidate) => {
    if (candidate.start < lastEnd) return;
    ranges.push(candidate);
    lastEnd = candidate.end;
  });
  return ranges;
}

function getPrimaryPlayerLabel(entryType) {
  if (entryType === "substitution") return "OFF";
  if (entryType === "highlight") return "HIGHLIGHT";
  if (entryType === "chance") return "ATTEMPT";
  if (entryType === "importantBlock") return "BLOCK";
  if (entryType === "importantSave") return "SAVE";
  return "SCORER";
}

function getPlayerTeam(playerId, playerTeams = {}) {
  if (playerId === null || playerId === undefined) return null;
  if (playerTeams[playerId] !== undefined) return playerTeams[playerId];
  const key = String(playerId);
  return playerTeams[key] !== undefined ? playerTeams[key] : null;
}

function isOwnGoalEntryType(entry) {
  return entry?.type === "ownGoal" || entry?.goalTypeOverride === "own_goal";
}

function isAssistAllowed(entry, assistPlayerId, playerTeams = {}) {
  if (!assistPlayerId) return true;
  if (samePlayerId(entry.playerId, assistPlayerId)) return false;
  if (entry.type === "substitution") {
    const offTeam = getPlayerTeam(entry.playerId, playerTeams);
    const onTeam = getPlayerTeam(assistPlayerId, playerTeams);
    if (!offTeam || !onTeam) return true;
    return offTeam === onTeam;
  }
  if (entry.type !== "goal" && entry.type !== "ownGoal") return true;
  if (isOwnGoalEntryType(entry)) return true;
  const scorerTeam = getPlayerTeam(entry.playerId, playerTeams);
  const assistTeam = getPlayerTeam(assistPlayerId, playerTeams);
  if (!scorerTeam || !assistTeam) return true;
  return scorerTeam === assistTeam;
}

function getSubstitutionOffCandidates(players = [], entry, playerTeams = {}, substitutionPools = null, trackedSubstitutions = []) {
  if (entry?.type !== "substitution" || !substitutionPools) return players;
  const explicitTeam = entry?.team || getPlayerTeam(entry.assistPlayerId, playerTeams) || null;
  const candidateIds = explicitTeam
    ? (substitutionPools.offByTeam?.[explicitTeam] || [])
    : [ ...(substitutionPools.offByTeam?.red || []), ...(substitutionPools.offByTeam?.blue || []) ];
  const validIds = new Set(candidateIds.map((id) => String(id)));
  return players.filter((option) => {
    if (!validIds.has(String(option.id))) return false;
    if (samePlayerId(option.id, entry?.playerId)) return true;
    return !(trackedSubstitutions || []).some((substitution) => {
      if (substitution?.source === "commentary" && substitution?.commentaryEntryId === entry?.id) return false;
      return samePlayerId(substitution?.offPlayerId, option.id) || samePlayerId(substitution?.onPlayerId, option.id);
    });
  });
}

function getAssistCandidates(players = [], entry, playerTeams = {}, substitutionPools = null, trackedSubstitutions = []) {
  if (entry?.type === "substitution") {
    const sourceTeam = getPlayerTeam(entry.playerId, playerTeams) || entry?.team || null;
    const candidateIds = sourceTeam && substitutionPools ? (substitutionPools.onByTeam?.[sourceTeam] || []) : null;
    return players.filter((option) => {
      if (samePlayerId(entry.playerId, option.id)) return false;
      if (!samePlayerId(entry?.assistPlayerId, option.id) && (trackedSubstitutions || []).some((substitution) => {
        if (substitution?.source === "commentary" && substitution?.commentaryEntryId === entry?.id) return false;
        return samePlayerId(substitution?.offPlayerId, option.id) || samePlayerId(substitution?.onPlayerId, option.id);
      })) return false;
      if (candidateIds && !candidateIds.some((id) => samePlayerId(id, option.id))) return false;
      return !sourceTeam || getPlayerTeam(option.id, playerTeams) === sourceTeam;
    });
  }
  return players.filter((option) => isAssistAllowed(entry, option.id, playerTeams));
}

function ShotMap({ value, onChange, editable=false, height=150 }) {
  const VIEWBOX_WIDTH = SHOT_MAP_WIDTH;
  const VIEWBOX_HEIGHT = SHOT_MAP_HEIGHT;
  const G = SHOT_MAP_GEOMETRY;
  const aspectRatio = `${VIEWBOX_WIDTH} / ${VIEWBOX_HEIGHT}`;
  const svgRef = useRef(null);
  const dragRef = useRef(false);
  const dragStartRef = useRef(null);
  const mapRef = useRef(null);
  const pendingCommitRef = useRef(null);
  const [draftShot, setDraftShot] = useState(() => (value?.start && value?.end ? value : null));
  const [isDragging, setIsDragging] = useState(false);
  const [markerId] = useState(() => `shot-arrow-${Date.now()}-${Math.floor(Math.random() * 100000)}`);
  const maxDisplayWidth = Math.round(height * (VIEWBOX_WIDTH / VIEWBOX_HEIGHT));
  const shot = draftShot?.start && draftShot?.end ? draftShot : null;
  const shotKey = (shotValue) => {
    if (!shotValue?.start || !shotValue?.end) return "";
    return [
      shotValue.start.x,
      shotValue.start.y,
      shotValue.end.x,
      shotValue.end.y,
    ].join("|");
  };

  useEffect(() => {
    if (isDragging) return;
    if (pendingCommitRef.current) {
      if (shotKey(value) === shotKey(pendingCommitRef.current)) {
        pendingCommitRef.current = null;
      } else {
        return;
      }
    }
    setDraftShot(value?.start && value?.end ? value : null);
  }, [value, isDragging]);

  const getPoint = (event) => {
    const map = mapRef.current;
    if (!map) return null;
    const rect = map.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.max(0, Math.min(VIEWBOX_WIDTH, ((event.clientX - rect.left) / rect.width) * VIEWBOX_WIDTH)),
      y: Math.max(0, Math.min(VIEWBOX_HEIGHT, ((event.clientY - rect.top) / rect.height) * VIEWBOX_HEIGHT)),
    };
  };

  const handlePointerDown = (event) => {
    if (!editable) return;
    const point = getPoint(event);
    if (!point) return;
    dragRef.current = true;
    dragStartRef.current = point;
    setIsDragging(true);
    setDraftShot({ start: point, end: point });
    event.preventDefault();
  };

  const handlePointerMove = (event) => {
    if (!editable || !dragRef.current) return;
    const point = getPoint(event);
    if (!point) return;
    setDraftShot({
      start: dragStartRef.current || point,
      end: point,
    });
  };

  const handlePointerUp = (event) => {
    if (!editable || !dragRef.current) return;
    dragRef.current = false;
    const point = getPoint(event);
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setIsDragging(false);
    if (!point) return;
    const nextShot = {
      start: start || point,
      end: point,
    };
    pendingCommitRef.current = nextShot;
    setDraftShot(nextShot);
    onChange?.(nextShot);
  };

  useEffect(() => {
    if (!isDragging) return undefined;
    const handleWindowPointerMove = (event) => handlePointerMove(event);
    const handleWindowPointerUp = (event) => handlePointerUp(event);
    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    window.addEventListener("pointercancel", handleWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("pointercancel", handleWindowPointerUp);
    };
  }, [isDragging]);

  return (
    <div style={{
      borderRadius: 16,
      border: "1px solid rgba(255,255,255,0.1)",
      background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
      padding: 10,
    }}>
      <div
        ref={mapRef}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: maxDisplayWidth,
          aspectRatio,
          margin: "0 auto",
          cursor: editable ? "crosshair" : "default",
          touchAction: editable ? "none" : "auto",
        }}
        onPointerDown={handlePointerDown}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          preserveAspectRatio="none"
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            borderRadius: 12,
            background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
            pointerEvents: "none",
          }}
        >
          <defs>
            <marker id={markerId} markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L10,5 L0,10 z" fill="#ff3b30" />
            </marker>
          </defs>
          <rect x="0" y="0" width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="transparent" />
          <rect
            x={G.pitchLeft}
            y={G.pitchTop}
            width={G.pitchRight - G.pitchLeft}
            height={G.pitchBottom - G.pitchTop}
            rx="5"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1.5"
          />
          <line
            x1={G.pitchLeft}
            y1={G.halfwayY}
            x2={G.pitchRight}
            y2={G.halfwayY}
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.2"
          />
          <circle
            cx={G.centerX}
            cy={G.halfwayY}
            r={G.centerCircleR}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.2"
          />
          <circle cx={G.centerX} cy={G.halfwayY} r="1.5" fill="rgba(255,255,255,0.28)" />
          <rect
            x={G.penaltyLeft}
            y={G.penaltyTop}
            width={G.penaltyRight - G.penaltyLeft}
            height={G.penaltyBottom - G.penaltyTop}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.2"
          />
          <rect
            x={G.sixYardLeft}
            y={G.sixYardTop}
            width={G.sixYardRight - G.sixYardLeft}
            height={G.sixYardBottom - G.sixYardTop}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.2"
          />
          <rect
            x={G.goalLeft}
            y={G.goalTop}
            width={G.goalRight - G.goalLeft}
            height={G.goalBottom - G.goalTop}
            rx="1.2"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.2"
          />
          <circle
            cx={G.penaltySpotX}
            cy={G.penaltySpotY}
            r="1.4"
            fill="rgba(255,255,255,0.28)"
          />
          <path
            d={`M ${G.dLeftX} ${G.dY} A 22 22 0 0 0 ${G.dRightX} ${G.dY}`}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1.2"
          />
          <path
            d={`M ${G.pitchLeft} ${G.pitchTop + 8} Q ${G.pitchLeft} ${G.pitchTop} ${G.pitchLeft + 8} ${G.pitchTop}`}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
          <path
            d={`M ${G.pitchRight} ${G.pitchTop + 8} Q ${G.pitchRight} ${G.pitchTop} ${G.pitchRight - 8} ${G.pitchTop}`}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
          <path
            d={`M ${G.pitchLeft} ${G.pitchBottom - G.cornerRadius} Q ${G.pitchLeft} ${G.pitchBottom} ${G.pitchLeft + G.cornerRadius} ${G.pitchBottom}`}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
          <path
            d={`M ${G.pitchRight} ${G.pitchBottom - G.cornerRadius} Q ${G.pitchRight} ${G.pitchBottom} ${G.pitchRight - G.cornerRadius} ${G.pitchBottom}`}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
          {shot && (
            <>
              <line
                x1={shot.start.x}
                y1={shot.start.y}
                x2={shot.end.x}
                y2={shot.end.y}
                stroke="#ff3b30"
                strokeWidth="1.8"
                markerEnd={`url(#${markerId})`}
              />
              <circle cx={shot.start.x} cy={shot.start.y} r="3.4" fill="#ffffff" stroke="#ff3b30" strokeWidth="1.6" />
              <circle cx={shot.end.x} cy={shot.end.y} r="3" fill="#ff3b30" stroke="#ffffff" strokeWidth="1.2" />
            </>
          )}
        </svg>
      </div>
      {editable && (
        <div style={{ marginTop: 8, fontSize: 11, color: "#666", textAlign: "center" }}>
          Click and drag to draw the shot path
        </div>
      )}
    </div>
  );
}

function CommentaryCard({ entry, player, assistPlayer, team, players=[], playerTeams={}, substitutionPools=null, trackedSubstitutions=[], teamMetaBySide=null, editable=false, onKeywordClick, onDelete, onChange, onDragStart, onDragEnd, isDragging=false }) {
  const [editingMinute, setEditingMinute] = useState(false);
  const [showShotEditor, setShowShotEditor] = useState(Boolean(entry.shot));
  const [activeAmbiguousMentionKey, setActiveAmbiguousMentionKey] = useState(null);
  const [mentionMenu, setMentionMenu] = useState(null);
  const [mentionDraft, setMentionDraft] = useState(null);
  const textAreaRef = useRef(null);
  const editorShellRef = useRef(null);
  const selectionOffsetRef = useRef(null);
  const shouldRestoreSelectionRef = useRef(false);
  const mentionMenuCloseRef = useRef(null);
  const meta = COMMENTARY_EVENT_META[entry.type] || COMMENTARY_EVENT_META.chance;
  const shotContext = entry.shot ? getShotContext(entry.shot) : null;
  const derivedGoalType = entry.type === "goal" || entry.type === "ownGoal" ? deriveGoalType(entry) : null;
  const derivedAssistType = entry.type === "goal" || entry.type === "ownGoal" ? deriveAssistType(entry) : null;
  const primaryPlayerLabel = getPrimaryPlayerLabel(entry.type);
  const offCandidates = getSubstitutionOffCandidates(players, entry, playerTeams, substitutionPools, trackedSubstitutions);
  const assistCandidates = getAssistCandidates(players, entry, playerTeams, substitutionPools, trackedSubstitutions);
  const goalTypeLabel = derivedGoalType === "own_goal"
    ? "own goal"
    : GOAL_TYPES.find((type) => type.id === derivedGoalType)?.label?.toLowerCase() || (derivedGoalType ? derivedGoalType.replaceAll("_", " ") : null);
  const assistTypeLabel = derivedAssistType
    ? (ASSIST_TYPES.find((type) => type.id === derivedAssistType)?.label || derivedAssistType.replaceAll("_", " "))
        .replace(/^Normal Assist$/i, "Highlight")
        .toLowerCase()
    : null;
  const outlineColor = getTeamOutlineColor(team, meta.border);
  const lockedMentionPlayers = useMemo(
    () => (entry.mentionedPlayerIds || [])
      .map((playerId) => findPlayerById(players, playerId))
      .filter(Boolean),
    [entry.mentionedPlayerIds, players]
  );
  const mentionDetails = useMemo(
    () => resolveEntryMentionDetails(entry, players, playerTeams),
    [entry, players, playerTeams]
  );
  const detectedMentionDetails = useMemo(
    () => mentionDetails.filter((detail) => detail.confidence !== "locked" && !detail.ambiguous && detail.playerId !== null && detail.playerId !== undefined),
    [mentionDetails]
  );
  const ambiguousMentionDetails = useMemo(
    () => mentionDetails.filter((detail) => detail.ambiguous),
    [mentionDetails]
  );
  const mentionRanges = useMemo(
    () => buildMentionRanges(entry.text || "", mentionDetails, players),
    [entry.text, mentionDetails, players]
  );
  const autoLockMentionIds = useMemo(
    () => detectedMentionDetails
      .map((detail) => detail.playerId)
      .filter((playerId) => playerId !== null && playerId !== undefined)
      .filter((playerId, index, values) => values.findIndex((value) => samePlayerId(value, playerId)) === index)
      .filter((playerId) => !lockedMentionPlayers.some((playerRef) => samePlayerId(playerRef?.id, playerId))),
    [detectedMentionDetails, lockedMentionPlayers]
  );

  const lockMentionSelection = (selectedPlayer) => {
    if (!selectedPlayer) return;
    const nextMentionIds = [...(entry.mentionedPlayerIds || [])];
    if (!nextMentionIds.some((id) => samePlayerId(id, selectedPlayer.id))) nextMentionIds.push(selectedPlayer.id);
    shouldRestoreSelectionRef.current = true;
    setActiveAmbiguousMentionKey(null);
    setMentionMenu(null);
    onChange({
      ...entry,
      mentionedPlayerIds: nextMentionIds,
    });
  };

  const refreshMentionDraft = (text, caret) => {
    setMentionDraft(getMentionDraft(text, caret, players));
  };

  const applyMentionSelection = (selectedPlayer) => {
    lockMentionSelection(selectedPlayer);
    setMentionDraft(null);
  };

  useEffect(() => {
    if (!editable || !autoLockMentionIds.length) return;
    onChange({
      ...entry,
      mentionedPlayerIds: [...(entry.mentionedPlayerIds || []), ...autoLockMentionIds]
        .filter((playerId, index, values) => values.findIndex((value) => samePlayerId(value, playerId)) === index),
    });
  }, [editable, autoLockMentionIds, entry, onChange]);

  useLayoutEffect(() => {
    const node = textAreaRef.current;
    if (!editable || !node) return;
    const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const text = entry.text || '';
    let html = '';
    let cursor = 0;
    if (mentionRanges.length > 0) {
      mentionRanges.forEach((range) => {
        if (range.start > cursor) html += escHtml(text.slice(cursor, range.start));
        const playerTeam = range.player ? getPlayerTeam(range.player.id, playerTeams) : null;
        const teamMeta = playerTeam ? (teamMetaBySide?.[playerTeam] || { color: playerTeam === 'red' ? '#f44336' : '#2196f3' }) : null;
        const isAmbiguous = range.detail.ambiguous;
        const color = isAmbiguous ? '#ffd180' : (teamMeta?.color || '#81c784');
        const bg = isAmbiguous ? 'rgba(255,183,77,0.16)' : `${color}22`;
        const border = isAmbiguous ? '#ffb74d' : color;
        const candidateNames = (range.detail.candidates || []).map(id => findPlayerById(players, id)?.name).filter(Boolean);
        const title = isAmbiguous ? `Needs assigning: ${candidateNames.join(' / ')}` : (range.player?.name || range.text);
        html += `<span data-range-key="${escHtml(range.key)}" title="${escHtml(title)}" style="color:${color};font-weight:800;background:${bg};border-radius:6px;padding:0 4px;border-bottom:1px solid ${border};cursor:pointer">${escHtml(range.text)}</span>`;
        cursor = range.end;
      });
      if (cursor < text.length) html += escHtml(text.slice(cursor));
    } else {
      html = escHtml(text);
    }
    const contentChanged = node.innerHTML !== html;
    if (contentChanged) node.innerHTML = html;
    if (
      contentChanged
      && shouldRestoreSelectionRef.current
      && selectionOffsetRef.current !== null
      && selectionOffsetRef.current !== undefined
      && document.activeElement === node
    ) {
      restoreEditableSelection(node, selectionOffsetRef.current);
    }
    shouldRestoreSelectionRef.current = false;
  }, [entry.text, mentionRanges, editable, playerTeams, teamMetaBySide, players]);

  useEffect(() => () => {
    if (mentionMenuCloseRef.current) window.clearTimeout(mentionMenuCloseRef.current);
  }, []);

  const removeLockedMention = (playerId) => {
    shouldRestoreSelectionRef.current = true;
    onChange({
      ...entry,
      mentionedPlayerIds: (entry.mentionedPlayerIds || []).filter((id) => !samePlayerId(id, playerId)),
    });
  };

  const syncEditorText = (nextText, options = {}) => {
    const textValue = normaliseEditableText(nextText);
    if (options.keepSelection !== false) {
      selectionOffsetRef.current = getEditableSelectionOffset(textAreaRef.current);
    }
    if (textValue === entry.text) return;
    onChange({ ...entry, text: textValue });
  };

  const hideMentionMenuSoon = () => {
    if (mentionMenuCloseRef.current) window.clearTimeout(mentionMenuCloseRef.current);
    mentionMenuCloseRef.current = window.setTimeout(() => setMentionMenu(null), 120);
  };

  const showMentionMenu = (range, target) => {
    if (!editable || !range?.detail?.ambiguous || !editorShellRef.current || !target) return;
    if (mentionMenuCloseRef.current) window.clearTimeout(mentionMenuCloseRef.current);
    const shellRect = editorShellRef.current.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    setMentionMenu({
      key: range.key,
      text: range.text,
      candidates: range.detail.candidates || [],
      top: targetRect.bottom - shellRect.top + 6,
      left: Math.max(12, targetRect.left - shellRect.left),
    });
  };

  const renderAnnotatedCommentary = (editableMode = false) => {
    const text = entry.text || "";
    if (!text) return null;
    if (!mentionRanges.length) return editableMode ? text : <HighlightedDesc desc={text} />;

    const parts = [];
    let cursor = 0;
    mentionRanges.forEach((range) => {
      if (range.start > cursor) {
        parts.push(
          <span key={`plain-${cursor}`}>
            {editableMode ? text.slice(cursor, range.start) : <HighlightedDesc desc={text.slice(cursor, range.start)} />}
          </span>
        );
      }

      const playerTeam = range.player ? getPlayerTeam(range.player.id, playerTeams) : null;
      const teamMeta = playerTeam ? (teamMetaBySide?.[playerTeam] || {
        color: playerTeam === "red" ? "#f44336" : "#2196f3",
        name: playerTeam === "red" ? "Red" : "Blue",
      }) : null;
      const isAmbiguous = range.detail.ambiguous;
      const borderColor = isAmbiguous ? "#ffb74d" : (teamMeta?.color || "#81c784");
      const bgColor = isAmbiguous ? "rgba(255,183,77,0.16)" : `${teamMeta?.color || "#81c784"}22`;
      const textColor = isAmbiguous ? "#ffd180" : (teamMeta?.color || "#cfe8ff");
      const candidateNames = (range.detail.candidates || [])
        .map((candidateId) => findPlayerById(players, candidateId)?.name)
        .filter(Boolean);
      const title = isAmbiguous
        ? `Needs assigning: ${candidateNames.join(" / ")}`
        : `${range.player?.name || range.text}${range.detail.confidence === "locked" ? " · Assigned" : range.detail.confidence === "high" ? " · Auto detected" : " · Likely auto detected"}`;

      parts.push(
        <span
          key={range.key}
          title={title}
          onClick={() => {
            if (!editable) return;
            if (isAmbiguous) {
              setActiveAmbiguousMentionKey(activeAmbiguousMentionKey === range.key ? null : range.key);
              return;
            }
            if (range.player && range.detail.confidence !== "locked") {
              lockMentionSelection(range.player);
            }
          }}
          style={{
            color: textColor,
            fontWeight: 800,
            background: bgColor,
            borderRadius: 6,
            padding: "0 4px",
            borderBottom: `1px solid ${borderColor}`,
            cursor: editable && (isAmbiguous || range.detail.confidence !== "locked") ? "pointer" : "help",
            transition: "background 0.18s ease, transform 0.18s ease",
          }}
        >
          {range.text}
        </span>
      );
      cursor = range.end;
    });
    if (cursor < text.length) {
      parts.push(
        <span key={`tail-${cursor}`}>
          {editableMode ? text.slice(cursor) : <HighlightedDesc desc={text.slice(cursor)} />}
        </span>
      );
    }
    return parts;
  };

  const activeAmbiguousMention = useMemo(
    () => mentionRanges.find((range) => range.key === activeAmbiguousMentionKey && range.detail.ambiguous) || null,
    [mentionRanges, activeAmbiguousMentionKey]
  );

  const handleMinuteChange = (value) => {
    if (value === "") {
      onChange({ ...entry, minute: null });
      return;
    }
    const minute = Math.max(1, Number.parseInt(value, 10) || 1);
    onChange({ ...entry, minute });
  };

  return (
    <div style={{
      borderRadius: 18,
      padding: 16,
      background: `linear-gradient(180deg, ${meta.tint}, rgba(255,255,255,0.03))`,
      border: `1px solid ${outlineColor}`,
      boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
    }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {editable ? (
            editingMinute ? (
              <input
                type="number"
                min="1"
                value={entry.minute ?? ""}
                autoFocus
                onChange={e => handleMinuteChange(e.target.value)}
                onBlur={() => setEditingMinute(false)}
                onKeyDown={e => { if (e.key === "Enter") setEditingMinute(false); }}
                style={{
                  width: 64,
                  background: "rgba(0,0,0,0.18)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 999,
                  padding: "7px 10px",
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 800,
                  textAlign: "center",
                }}
              />
            ) : (
              <button
                onClick={() => setEditingMinute(true)}
                style={{
                  background: meta.color,
                  border: "none",
                  borderRadius: 999,
                  padding: "7px 12px",
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 900,
                  cursor: "pointer",
                  minWidth: 56,
                }}
              >
                {entry.minute ? `${entry.minute}'` : "Add time"}
              </button>
            )
          ) : (
            <div style={{
              background: meta.color,
              borderRadius: 999,
              padding: "7px 12px",
              color: "#fff",
              fontSize: 14,
              fontWeight: 900,
              minWidth: 56,
              textAlign: "center",
            }}>
              {entry.minute ? `${entry.minute}'` : "Untimed"}
            </div>
          )}
          {editable ? (
            <select
              value={entry.type}
              onChange={e => {
                const nextEntry = { ...entry, type: e.target.value };
                if (e.target.value !== "goal" && e.target.value !== "ownGoal") {
                  nextEntry.assistPlayerId = null;
                  nextEntry.assistTypeOverride = null;
                }
                if (!isAssistAllowed(nextEntry, nextEntry.assistPlayerId, playerTeams)) {
                  nextEntry.assistPlayerId = null;
                  nextEntry.assistTypeOverride = null;
                }
                onChange(nextEntry);
              }}
              style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 10,
                padding: "8px 10px",
                color: "#fff",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {COMMENTARY_EVENT_TYPES.map(type => (
                <option key={type} value={type} style={{ color: "#111", background: "#fff" }}>
                  {COMMENTARY_EVENT_META[type].label}
                </option>
              ))}
            </select>
          ) : (
            <div style={{ fontSize: 17, fontWeight: 900, color: meta.color }}>
              {meta.label}
            </div>
          )}
          {!editable && <TeamBadge team={team} teamMetaBySide={teamMetaBySide} />}
        </div>
        {editable && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <button
              type="button"
              draggable
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              style={{
                padding: "6px 10px",
                borderRadius: 9,
                border: "1px solid rgba(255,255,255,0.12)",
                background: isDragging ? "rgba(255,215,0,0.16)" : "rgba(255,255,255,0.06)",
                color: isDragging ? "#ffd700" : "#bbb",
                cursor: "grab",
                fontSize: 11,
                fontWeight: 800,
              }}
              title="Drag to reorder commentary"
            >
              Drag
            </button>
            <button
              onClick={() => onKeywordClick(entry.id)}
              style={{
                padding: "6px 10px",
                borderRadius: 9,
                border: "1px solid rgba(255,215,0,0.22)",
                background: "rgba(255,215,0,0.08)",
                color: "#ffd700",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              Keywords
            </button>
            <button
              onClick={() => setShowShotEditor(open => !open)}
              style={{
                padding: "6px 10px",
                borderRadius: 9,
                border: "1px solid rgba(255,255,255,0.12)",
                background: showShotEditor ? "rgba(255,59,48,0.14)" : "rgba(255,255,255,0.06)",
                color: showShotEditor ? "#ff8a80" : "#aaa",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              {entry.shot ? "Shot Map" : "Add Shot"}
            </button>
            <button
              onClick={onDelete}
              style={{
                padding: "6px 10px",
                borderRadius: 9,
                border: "1px solid rgba(244,67,54,0.28)",
                background: "rgba(244,67,54,0.12)",
                color: "#f44336",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {editable && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
          <select
            value={entry.playerId !== null && entry.playerId !== undefined ? String(entry.playerId) : ""}
              onChange={e => {
                const selectedPlayer = findPlayerById(players, e.target.value);
                const nextEntry = {
                  ...entry,
                  playerId: selectedPlayer ? selectedPlayer.id : null,
                };
                const nextAssistCandidates = getAssistCandidates(players, nextEntry, playerTeams, substitutionPools, trackedSubstitutions);
                const assistStillAllowed = nextEntry.assistPlayerId !== null
                  && nextEntry.assistPlayerId !== undefined
                  && nextAssistCandidates.some((option) => samePlayerId(option.id, nextEntry.assistPlayerId));
                if (!assistStillAllowed && !isAssistAllowed(nextEntry, nextEntry.assistPlayerId, playerTeams)) {
                  nextEntry.assistPlayerId = null;
                  nextEntry.assistTypeOverride = null;
                }
                if (!assistStillAllowed && entry.type === "substitution") {
                  nextEntry.assistPlayerId = null;
                  nextEntry.assistTypeOverride = null;
                }
                onChange(nextEntry);
              }}
            style={{
              flex: "1 1 220px",
              minWidth: 180,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: 10,
              padding: "9px 10px",
              color: "#fff",
              fontSize: 13,
            }}
          >
            <option value="">{entry.type === "substitution" ? "No sub-off player linked" : "No player linked"}</option>
            {(entry.type === "substitution" ? offCandidates : players).map(option => (
              <option key={option.id} value={String(option.id)} style={{ color: "#111", background: "#fff" }}>
                {option.name}
              </option>
            ))}
          </select>
          {(entry.type === "goal" || entry.type === "ownGoal" || entry.type === "substitution") && (
            <select
              value={entry.assistPlayerId !== null && entry.assistPlayerId !== undefined ? String(entry.assistPlayerId) : ""}
              onChange={e => {
                const selectedAssist = findPlayerById(players, e.target.value);
                onChange({
                  ...entry,
                  assistPlayerId: selectedAssist ? selectedAssist.id : null,
                  assistTypeOverride: entry.type === "substitution"
                    ? null
                    : (selectedAssist ? (entry.assistTypeOverride || deriveAssistType(entry)) : null),
                });
              }}
              style={{
                flex: "1 1 180px",
                minWidth: 160,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 10,
                padding: "9px 10px",
                color: "#fff",
                fontSize: 13,
              }}
            >
              <option value="">{entry.type === "substitution" ? "No sub-on player linked" : "No assist linked"}</option>
              {assistCandidates.map(option => (
                <option key={option.id} value={String(option.id)} style={{ color: "#111", background: "#fff" }}>
                  {option.name}
                </option>
              ))}
            </select>
          )}
          {(entry.type === "goal" || entry.type === "ownGoal") && (
            <select
              value={derivedAssistType || "normal"}
              onChange={e => onChange({
                ...entry,
                assistTypeOverride: e.target.value,
              })}
              disabled={!entry.assistPlayerId}
              style={{
                flex: "1 1 170px",
                minWidth: 150,
                background: entry.assistPlayerId ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 10,
                padding: "9px 10px",
                color: entry.assistPlayerId ? "#fff" : "#666",
                fontSize: 13,
              }}
            >
              {ASSIST_TYPES.map(option => (
                <option key={option.id} value={option.id} style={{ color: "#111", background: "#fff" }}>
                  {option.id === "normal" ? "Highlight" : option.label}
                </option>
              ))}
            </select>
          )}
          <TeamBadge team={team} teamMetaBySide={teamMetaBySide} />
        </div>
      )}

      {editable && (
        <div ref={editorShellRef} style={{ position: "relative", marginTop: 10 }}>
          {!entry.text && (
            <span style={{
              position: "absolute", top: 12, left: 14,
              color: "#555", pointerEvents: "none", fontSize: 14,
              fontFamily: "sans-serif", lineHeight: 1.55, zIndex: 0,
            }}>
              Describe what happened in this minute...
            </span>
          )}
          <div
            ref={textAreaRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => {
              selectionOffsetRef.current = getEditableSelectionOffset(e.currentTarget);
              shouldRestoreSelectionRef.current = true;
              const plain = normaliseEditableText(e.currentTarget.textContent || "");
              onChange({ ...entry, text: plain });
              refreshMentionDraft(plain, selectionOffsetRef.current);
            }}
            onClick={(e) => {
              selectionOffsetRef.current = getEditableSelectionOffset(e.currentTarget);
              const plain = normaliseEditableText(e.currentTarget.textContent || "");
              const span = e.target.closest('[data-range-key]');
              if (span) {
                const key = span.dataset.rangeKey;
                const range = mentionRanges.find(r => r.key === key);
                if (range?.detail.ambiguous) {
                  setActiveAmbiguousMentionKey(activeAmbiguousMentionKey === key ? null : key);
                  return;
                }
              }
              setActiveAmbiguousMentionKey(null);
              refreshMentionDraft(plain, selectionOffsetRef.current);
            }}
            onMouseUp={(e) => {
              selectionOffsetRef.current = getEditableSelectionOffset(e.currentTarget);
              refreshMentionDraft(
                normaliseEditableText(e.currentTarget.textContent || ""),
                selectionOffsetRef.current
              );
            }}
            onKeyUp={(e) => {
              selectionOffsetRef.current = getEditableSelectionOffset(e.currentTarget);
              refreshMentionDraft(
                normaliseEditableText(e.currentTarget.textContent || ""),
                selectionOffsetRef.current
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (mentionDraft?.suggestions?.length) {
                  e.preventDefault();
                  applyMentionSelection(mentionDraft.suggestions[0]);
                } else {
                  e.preventDefault();
                  document.execCommand('insertText', false, '\n');
                }
                return;
              }
              if (e.key === "Tab" && mentionDraft?.suggestions?.length) {
                e.preventDefault();
                applyMentionSelection(mentionDraft.suggestions[0]);
                return;
              }
              if (e.key === "Escape" && mentionDraft) setMentionDraft(null);
            }}
            onPaste={(e) => {
              e.preventDefault();
              document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
            }}
            style={{
              width: "100%",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 12,
              padding: "12px 14px",
              color: "#fff",
              fontSize: 14,
              lineHeight: 1.55,
              minHeight: 88,
              boxSizing: "border-box",
              fontFamily: "sans-serif",
              outline: "none",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              cursor: "text",
            }}
          />
        </div>
      )}

      {editable && mentionDraft?.suggestions?.length > 0 && (
        <div style={{
          marginTop: 8,
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
          padding: "10px 12px",
          borderRadius: 12,
          border: "1px solid rgba(255,215,0,0.14)",
          background: "rgba(255,215,0,0.05)",
        }}>
          <span style={{ color: "#b9a86b", fontSize: 11, fontWeight: 800, letterSpacing: 0.6 }}>
            LINK PLAYER
          </span>
          {mentionDraft.suggestions.slice(0, 5).map((option) => (
            <button
              key={option.id}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => applyMentionSelection(option)}
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.08)",
                color: "#fff",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {option.name}
            </button>
          ))}
          <span style={{ color: "#777", fontSize: 11 }}>
            Press Enter to confirm the first match
          </span>
        </div>
      )}


      {editable && activeAmbiguousMention && (
        <div style={{
          marginTop: 10,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          padding: "10px 12px",
          borderRadius: 12,
          border: "1px solid rgba(255,183,77,0.22)",
          background: "rgba(255,183,77,0.08)",
        }}>
          <div style={{ color: "#ffd180", fontSize: 11, fontWeight: 800, letterSpacing: 0.6 }}>
            PICK A PLAYER FOR "{activeAmbiguousMention.text}"
          </div>
          <div style={{ color: "#d0b277", fontSize: 12 }}>
            This highlight matches more than one player. Click the right name to lock it in.
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {(activeAmbiguousMention.detail.candidates || []).map((candidateId) => {
              const candidate = findPlayerById(players, candidateId);
              if (!candidate) return null;
              const candidateTeam = getPlayerTeam(candidate.id, playerTeams);
              const candidateMeta = teamMetaBySide?.[candidateTeam] || {
                color: candidateTeam === "red" ? "#f44336" : candidateTeam === "blue" ? "#2196f3" : "#fff",
                name: candidateTeam === "red" ? "Red" : candidateTeam === "blue" ? "Blue" : "Player",
              };
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => lockMentionSelection(candidate)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 999,
                    border: `1px solid ${candidateMeta.color}55`,
                    background: `${candidateMeta.color}18`,
                    color: candidateMeta.color,
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                  title={`Assign ${activeAmbiguousMention.text} to ${candidate.name}`}
                >
                  {candidate.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!editable && entry.text && (
        <div style={{ fontSize: 14, color: "#fff", lineHeight: 1.6, fontWeight: 600, whiteSpace: "pre-wrap" }}>
          {renderAnnotatedCommentary()}
        </div>
      )}


      {(player || assistPlayer || team) && (
        <div style={{
          marginTop: 12,
          display: "flex",
          alignItems: "stretch",
          justifyContent: "space-between",
          gap: 8,
          background: "rgba(255,255,255,0.06)",
          borderRadius: 18,
          padding: "8px 10px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              {player ? <PlayerAvatar player={player} size={32} /> : (
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.12)",
                }} />
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ color: "#fff", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {player ? player.name : "No player linked"}
                </div>
                <div style={{ color: "#777", fontSize: 10, fontWeight: 700, letterSpacing: 0.4 }}>{primaryPlayerLabel}</div>
              </div>
            </div>
            {(entry.type === "goal" || entry.type === "ownGoal" || entry.type === "substitution") && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                {assistPlayer ? <PlayerAvatar player={assistPlayer} size={32} /> : (
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "rgba(255,255,255,0.08)",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }} />
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: "#fff", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {assistPlayer ? assistPlayer.name : (entry.type === "substitution" ? "No sub-on player linked" : "No assist linked")}
                  </div>
                  <div style={{ color: "#777", fontSize: 10, fontWeight: 700, letterSpacing: 0.4 }}>
                    {entry.type === "substitution" ? "ON" : (assistTypeLabel ? `ASSIST · ${assistTypeLabel.toUpperCase()}` : "ASSIST")}
                  </div>
                </div>
              </div>
            )}
          </div>
            <TeamBadge team={team} teamMetaBySide={teamMetaBySide} />
        </div>
      )}

      {(showShotEditor || (!editable && entry.shot)) && (
        <div style={{ marginTop: 12 }}>
          <ShotMap
            value={entry.shot}
            editable={editable}
            onChange={shot => onChange({ ...entry, shot })}
            height={editable ? 210 : 160}
          />
          {shotContext && (
            <div style={{
              marginTop: 10,
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
            }}>
              {goalTypeLabel && (
                <span
                  style={{
                    padding: "6px 10px",
                    borderRadius: 999,
                    background: "rgba(255,138,101,0.12)",
                    border: "1px solid rgba(255,138,101,0.22)",
                    color: "#ffab91",
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 0.2,
                  }}
                >
                  {goalTypeLabel}
                </span>
              )}
              {shotContext.tags.map(tag => (
                <span
                  key={tag}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#ddd",
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.2,
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          {editable && entry.shot && (
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
              <button
                onClick={() => onChange({ ...entry, shot: null })}
                style={{
                  background: "none",
                  border: "none",
                  color: "#888",
                  cursor: "pointer",
                  fontSize: 11,
                  textDecoration: "underline",
                }}
              >
                Clear shot map
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CommentaryEditor({ commentary, onChange, players, playerTeams, substitutionPools=null, trackedSubstitutions=[], teamMetaBySide=null, onKeywordClick, sessionDate=null }) {
  const entries = useMemo(() => normaliseCommentary(commentary), [commentary]);
  const [dragState, setDragState] = useState({ entryId: null, overEntryId: null, placement: "before" });
  const [hoveredInsertIndex, setHoveredInsertIndex] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [exporting, setExporting] = React.useState(false);

  const handleExport = async () => {
    if (exporting || !entries.length) return;
    setExporting(true);
    try {
      await exportCommentaryToDocx(entries, players, sessionDate);
    } finally {
      setExporting(false);
    }
  };
  const activePlayers = useMemo(() => {
    const byId = new Map();
    players.forEach(player => byId.set(String(player.id), player));
    return [...byId.values()];
  }, [players]);

  const updateEntry = (entryId, nextEntry) => {
    onChange(updateCommentaryEntry(entries, entryId, nextEntry));
  };

  const addEntry = () => {
    onChange([createCommentaryEntry(entries), ...entries]);
  };

  const addEntryAt = (index) => {
    onChange(insertCommentaryEntry(entries, index));
    setHoveredInsertIndex(null);
  };

  const removeEntry = (entryId) => {
    onChange(entries.filter(entry => entry.id !== entryId));
  };

  const clearDragState = () => {
    setDragState({ entryId: null, overEntryId: null, placement: "before" });
  };

  const handleDragStart = (entryId) => (event) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", entryId);
    setDragState({ entryId, overEntryId: null, placement: "before" });
  };

  const handleDragOver = (entryId) => (event) => {
    if (!dragState.entryId || dragState.entryId === entryId) return;
    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    const placement = event.clientY < bounds.top + (bounds.height / 2) ? "before" : "after";
    setDragState((current) => (
      current.overEntryId === entryId && current.placement === placement
        ? current
        : { ...current, overEntryId: entryId, placement }
    ));
  };

  const handleDrop = (entryId) => (event) => {
    event.preventDefault();
    const draggedEntryId = dragState.entryId || event.dataTransfer.getData("text/plain");
    if (!draggedEntryId || draggedEntryId === entryId) {
      clearDragState();
      return;
    }
    onChange(moveCommentaryEntry(entries, draggedEntryId, entryId, dragState.placement));
    clearDragState();
  };

  return (
    <div style={{
      borderRadius: 16,
      border: "1px solid rgba(255,255,255,0.08)",
      background: "rgba(255,255,255,0.03)",
      padding: 14,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ color: "#fff", fontWeight: 800, fontSize: 15 }}>Live Commentary</div>
          <div style={{ color: "#666", fontSize: 12 }}>
            {isCollapsed
              ? `${entries.length} event${entries.length !== 1 ? "s" : ""} hidden. Expand to edit minute-by-minute commentary.`
              : "Newest events stay on top. Matching a minute keeps an event at the top of that minute group, and drag lets you reorder entries directly."}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setIsCollapsed((current) => !current)}
            style={{
              padding: "9px 14px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(255,255,255,0.05)",
              color: "#ddd",
              cursor: "pointer",
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: 0.5,
            }}
          >
            {isCollapsed ? "Expand Commentary" : "Fold Commentary"}
          </button>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              title="Export commentary as Word document"
              style={{
                padding: "9px 12px",
                borderRadius: 10,
                border: "1px solid rgba(100,181,246,0.28)",
                background: exporting ? "rgba(100,181,246,0.04)" : "rgba(100,181,246,0.1)",
                color: exporting ? "#555" : "#90caf9",
                cursor: exporting ? "default" : "pointer",
                fontWeight: 800,
                fontSize: 12,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              {exporting ? "Exporting..." : "Download Commentary"}
            </button>
          )}
          <button
            onClick={addEntry}
            style={{
              padding: "9px 14px",
              borderRadius: 10,
              border: "1px solid rgba(255,215,0,0.32)",
              background: "rgba(255,215,0,0.1)",
              color: "#ffd700",
              cursor: "pointer",
              fontWeight: 800,
              fontSize: 12,
              letterSpacing: 0.6,
            }}
          >
            + Add Commentary
          </button>
        </div>
      </div>

      {isCollapsed ? (
        <div style={{
          borderRadius: 14,
          border: "1px dashed rgba(255,255,255,0.12)",
          padding: "16px 14px",
          color: "#777",
          fontSize: 13,
          textAlign: "center",
        }}>
          Commentary is folded. Expand it when you want to edit or reorder entries.
        </div>
      ) : entries.length === 0 ? (
        <div style={{
          borderRadius: 14,
          border: "1px dashed rgba(255,255,255,0.12)",
          padding: "18px 16px",
          color: "#666",
          fontSize: 13,
          textAlign: "center",
        }}>
          Add minute-by-minute notes here instead of using one single match description.
        </div>
      ) : (
        <div style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxHeight: 920,
          overflowY: "auto",
          paddingRight: 6,
        }}>
          <div
            onMouseEnter={() => setHoveredInsertIndex(0)}
            onMouseLeave={() => setHoveredInsertIndex((current) => (current === 0 ? null : current))}
            style={{
              position: "relative",
              height: hoveredInsertIndex === 0 ? 28 : 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "height 0.15s ease",
            }}
          >
            <div style={{ width: "100%", height: 1, background: hoveredInsertIndex === 0 ? "rgba(255,215,0,0.22)" : "rgba(255,255,255,0.06)" }} />
            {hoveredInsertIndex === 0 && (
              <button
                type="button"
                onClick={() => addEntryAt(0)}
                style={{
                  position: "absolute",
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  border: "1px solid rgba(255,215,0,0.35)",
                  background: "linear-gradient(180deg, rgba(255,215,0,0.18), rgba(255,215,0,0.08))",
                  color: "#ffd700",
                  fontSize: 18,
                  fontWeight: 900,
                  lineHeight: 1,
                  cursor: "pointer",
                }}
                title="Add commentary here"
              >
                +
              </button>
            )}
          </div>
          {entries.map(entry => {
            const player = entry.playerId ? findPlayerById(activePlayers, entry.playerId) : null;
            const assistPlayer = entry.assistPlayerId ? findPlayerById(activePlayers, entry.assistPlayerId) : null;
            const resolvedTeam = getEntryTeam(entry, playerTeams);
            const dropPlacement = dragState.overEntryId === entry.id ? dragState.placement : null;
            const insertIndex = entries.findIndex((candidate) => candidate.id === entry.id) + 1;
            return (
              <div key={entry.id}>
                <div
                  onDragOver={handleDragOver(entry.id)}
                  onDrop={handleDrop(entry.id)}
                  onDragEnd={clearDragState}
                  style={{
                    borderTop: dropPlacement === "before" ? "2px solid #ffd700" : "2px solid transparent",
                    borderBottom: dropPlacement === "after" ? "2px solid #ffd700" : "2px solid transparent",
                    paddingTop: dropPlacement === "before" ? 8 : 0,
                    paddingBottom: dropPlacement === "after" ? 8 : 0,
                    transition: "border-color 0.15s ease, padding 0.15s ease",
                  }}
                >
                  <CommentaryCard
                    entry={entry}
                    player={player}
                    assistPlayer={assistPlayer}
                    team={resolvedTeam}
                    players={activePlayers}
                    playerTeams={playerTeams}
                    substitutionPools={substitutionPools}
                    trackedSubstitutions={trackedSubstitutions}
                    teamMetaBySide={teamMetaBySide}
                    editable
                    onKeywordClick={onKeywordClick}
                    onDelete={() => removeEntry(entry.id)}
                    onDragStart={handleDragStart(entry.id)}
                    onDragEnd={clearDragState}
                    isDragging={dragState.entryId === entry.id}
                    onChange={nextEntry => updateEntry(entry.id, {
                      ...nextEntry,
                      team: getEntryTeam(nextEntry, playerTeams),
                    })}
                  />
                </div>
                <div
                  onMouseEnter={() => setHoveredInsertIndex(insertIndex)}
                  onMouseLeave={() => setHoveredInsertIndex((current) => (current === insertIndex ? null : current))}
                  style={{
                    position: "relative",
                    height: hoveredInsertIndex === insertIndex ? 28 : 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "height 0.15s ease",
                  }}
                >
                  <div style={{ width: "100%", height: 1, background: hoveredInsertIndex === insertIndex ? "rgba(255,215,0,0.22)" : "rgba(255,255,255,0.06)" }} />
                  {hoveredInsertIndex === insertIndex && (
                    <button
                      type="button"
                      onClick={() => addEntryAt(insertIndex)}
                      style={{
                        position: "absolute",
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        border: "1px solid rgba(255,215,0,0.35)",
                        background: "linear-gradient(180deg, rgba(255,215,0,0.18), rgba(255,215,0,0.08))",
                        color: "#ffd700",
                        fontSize: 18,
                        fontWeight: 900,
                        lineHeight: 1,
                        cursor: "pointer",
                      }}
                      title="Add commentary here"
                    >
                      +
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

async function exportCommentaryToDocx(entries, players, sessionDate) {
  const { Document, Packer, Paragraph, TextRun, AlignmentType } = await import("docx");
  const playerMap = new Map((players || []).map(p => [String(p.id), p]));
  const sorted = [...entries].sort((a, b) => {
    const m = (a.minute ?? 999) - (b.minute ?? 999);
    return m !== 0 ? m : (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });

  const titleText = sessionDate
    ? `Commentary — ${sessionDate}`
    : "Commentary";

  const children = [
    new Paragraph({
      children: [new TextRun({ text: titleText, bold: true, size: 36, font: "Arial", color: "1a1a2e" })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      border: { bottom: { style: "single", size: 6, color: "cccccc", space: 1 } },
      spacing: { after: 240 },
      children: [],
    }),
    ...sorted.map((entry) => {
      const label = COMMENTARY_EVENT_META[entry.type]?.label || entry.type || "Event";
      const minute = entry.minute != null ? `${entry.minute}'` : "—'";
      const playerName = entry.playerId ? playerMap.get(String(entry.playerId))?.name : null;
      const assistName = entry.assistPlayerId ? playerMap.get(String(entry.assistPlayerId))?.name : null;

      const playerPart = [playerName, assistName].filter(Boolean).join(" / ");
      const subLabel = playerPart ? `${label} · ${playerPart}` : label;
      const commentaryText = entry.text ? ` — ${entry.text}` : "";

      return new Paragraph({
        spacing: { after: 200 },
        children: [
          new TextRun({ text: `${minute}  `, bold: true, size: 22, font: "Arial", color: "777777" }),
          new TextRun({ text: subLabel, bold: true, size: 22, font: "Arial", color: "111111" }),
          new TextRun({ text: commentaryText, size: 22, font: "Arial", color: "222222" }),
        ],
      });
    }),
  ];

  const doc = new Document({
    sections: [{
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
      children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = sessionDate ? `commentary-${sessionDate}.docx` : "commentary.docx";
  a.click();
  URL.revokeObjectURL(url);
}

function CommentaryFeed({ commentary, players, teamMetaBySide=null, onExpand, onEdit, sessionDate=null, maxHeight=320, showControls=true }) {
  const entries = useMemo(() => normaliseCommentary(commentary), [commentary]);
  const playerMap = useMemo(() => new Map((players || []).map(player => [String(player.id), player])), [players]);
  const [exporting, setExporting] = React.useState(false);

  const handleExport = async () => {
    if (exporting || !entries.length) return;
    setExporting(true);
    try {
      await exportCommentaryToDocx(entries, players, sessionDate);
    } finally {
      setExporting(false);
    }
  };

  if (!entries.length) return null;

  return (
    <div style={{
      marginTop: 14,
      borderRadius: 16,
      border: "1px solid rgba(255,255,255,0.08)",
      background: "rgba(255,255,255,0.03)",
      padding: 14,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 18, color: "#ffd700", letterSpacing: 2 }}>COMMENTARY</div>
          <div style={{ color: "#666", fontSize: 12 }}>{entries.length} event{entries.length !== 1 ? "s" : ""}</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {/* Download button — always visible when there's commentary */}
          <button
            onClick={handleExport}
            disabled={exporting || !entries.length}
            title="Export commentary as Word document"
            style={{
              padding: "7px 10px",
              borderRadius: 9,
              border: "1px solid rgba(100,181,246,0.28)",
              background: exporting ? "rgba(100,181,246,0.04)" : "rgba(100,181,246,0.1)",
              color: exporting ? "#555" : "#90caf9",
              cursor: exporting ? "default" : "pointer",
              fontSize: 13,
              lineHeight: 1,
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontWeight: 700,
              transition: "background 0.15s",
            }}
          >
            {exporting ? "Exporting..." : "Download Commentary"}
          </button>
          {showControls && (
            <>
              <button
                onClick={onExpand}
                style={{
                  padding: "7px 11px",
                  borderRadius: 9,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#ccc",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Expand
              </button>
              <button
                onClick={onEdit}
                style={{
                  padding: "7px 11px",
                  borderRadius: 9,
                  border: "1px solid rgba(255,215,0,0.24)",
                  background: "rgba(255,215,0,0.08)",
                  color: "#ffd700",
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Edit
              </button>
            </>
          )}
        </div>
      </div>
      <div style={{ maxHeight, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, paddingRight: 4 }}>
        {entries.map(entry => (
          <CommentaryCard
            key={entry.id}
            entry={entry}
            player={entry.playerId ? playerMap.get(String(entry.playerId)) : null}
            assistPlayer={entry.assistPlayerId ? playerMap.get(String(entry.assistPlayerId)) : null}
            team={entry.team}
            players={players}
            teamMetaBySide={teamMetaBySide}
          />
        ))}
      </div>
    </div>
  );
}

function ExpandedCommentaryModal({ commentary, players, teamMetaBySide=null, onEdit, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.88)",
        zIndex: 1400,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 760,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "linear-gradient(135deg,#0f0f1a,#141428)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 22,
          padding: 22,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, color: "#ffd700", letterSpacing: 3 }}>COMMENTARY</div>
            <div style={{ color: "#666", fontSize: 13 }}>Expanded session commentary view</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={onEdit}
              style={{
                padding: "9px 14px",
                borderRadius: 10,
                border: "1px solid rgba(255,215,0,0.24)",
                background: "rgba(255,215,0,0.08)",
                color: "#ffd700",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Edit Session
            </button>
            <button
              onClick={onClose}
              style={{
                padding: "9px 14px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.06)",
                color: "#ccc",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Close
            </button>
          </div>
        </div>
        <CommentaryFeed commentary={commentary} players={players} teamMetaBySide={teamMetaBySide} maxHeight={9999} onEdit={onEdit} showControls={false} />
      </div>
    </div>
  );
}

export {
  CommentaryEditor,
  CommentaryFeed,
  ExpandedCommentaryModal,
};

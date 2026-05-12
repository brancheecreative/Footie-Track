import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { getMissedGameDays } from '../utils/gameDays';
import { normaliseCommentary } from '../utils/commentary';
import { ConfirmDialog, FootballLoadingState } from './SharedUI';
import { MissedWeekBanner } from './MissedWeekBanner';
import { createDefaultPickupData, normalisePickupData, normalisePickupPlayer, PICKUP_SCHEMA_VERSION } from '../services/pickupWorkspace';
import { parseWorkspaceBackup } from '../services/workspaceBackups';

function lazyNamed(factory, exportName) {
  return lazy(() =>
    factory().then((module) => ({
      default: module[exportName],
    }))
  );
}

const PlayerProfileModal = lazyNamed(() => import('./PlayerProfileModal'), 'PlayerProfileModal');
const EditWeekModal = lazyNamed(() => import('./SessionModals'), 'EditWeekModal');
const AddWeekModal = lazyNamed(() => import('./SessionModals'), 'AddWeekModal');
const ImportWeeksModal = lazyNamed(() => import('./ImportWeeksModal'), 'ImportWeeksModal');
const EditPlayerModal = lazyNamed(() => import('./PlayerModals'), 'EditPlayerModal');
const AddPlayerModal = lazyNamed(() => import('./PlayerModals'), 'AddPlayerModal');
const EditSeasonModal = lazyNamed(() => import('./SeasonModals'), 'EditSeasonModal');
const AddSeasonModal = lazyNamed(() => import('./SeasonModals'), 'AddSeasonModal');
const SquadTab = lazyNamed(() => import('./SquadTab'), 'SquadTab');
const SessionsTab = lazyNamed(() => import('./SessionsTab'), 'SessionsTab');
const MissedWeeksModal = lazyNamed(() => import('./AbsenceDialogs'), 'MissedWeeksModal');
const PlayerAbsencesModal = lazyNamed(() => import('./AbsenceDialogs'), 'PlayerAbsencesModal');
const SettingsModal = lazyNamed(() => import('./SettingsModal'), 'SettingsModal');

const WORKSPACE_SAVE_DEBOUNCE_MS = 250;

function ModalLoadingFallback() {
  return <FootballLoadingState label="Loading" sublabel="Opening screen..." overlay={true} />;
}

function InlineFeatureLoadingFallback({ label }) {
  return <FootballLoadingState label={`Loading ${label}`} compact={true} />;
}

function workspacePayloadFromState({ players, weeks, appName, appIcon, gameDays, missedWeekReasons, playerAbsences }) {
  return normalisePickupData({
    players,
    weeks: Array.isArray(weeks)
      ? weeks.map((week) => ({
          ...week,
          commentaryMode: week?.commentaryMode || (Array.isArray(week?.commentary) && week.commentary.length > 0 ? 'commentary' : 'description'),
          commentary: normaliseCommentary(week?.commentary),
        }))
      : [],
    appName,
    appIcon,
    gameDays,
    missedWeekReasons,
    playerAbsences,
  });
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

function PickupWorkspaceApp({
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
  const initialState = useMemo(() => normalisePickupData(workspace?.data), [workspace?.id, workspace?.data]);

  const [players, setPlayers] = useState(initialState.players);
  const [weeks, setWeeks] = useState(initialState.weeks);
  const [appName, setAppName] = useState(initialState.appName);
  const [appIcon, setAppIcon] = useState(initialState.appIcon);
  const [gameDays, setGameDays] = useState(initialState.gameDays);
  const [missedWeekReasons, setMissedWeekReasons] = useState(initialState.missedWeekReasons);
  const [playerAbsences, setPlayerAbsences] = useState(initialState.playerAbsences);
  const [dismissedBannerWeeks, setDismissedBannerWeeks] = useState(new Set());
  const [tab, setTab] = useState('squad');
  const [showAddPlayer, setShowAP] = useState(false);
  const [showAddWeek, setShowAW] = useState(false);
  const [selectedPlayer, setSelP] = useState(null);
  const [editingPlayer, setEditP] = useState(null);
  const [editingWeek, setEditW] = useState(null);
  const [editingWeekFocus, setEditWFocus] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [showAddSeason, setShowAS] = useState(false);
  const [editSeason, setEditSeason] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSection, setSettingsSection] = useState(null);
  const [selectedBackupExportId, setSelectedBackupExportId] = useState(defaultBackupExportId);
  const [backupPreview, setBackupPreview] = useState(null);
  const [backupError, setBackupError] = useState('');
  const [showMissedWeeks, setShowMissedWeeks] = useState(false);
  const [showPlayerAbsences, setShowPlayerAbsences] = useState(null);
  const incomingWorkspaceState = useMemo(() => normalisePickupData(workspace?.data), [workspace?.data]);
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
    setPlayers(nextState.players);
    setWeeks(nextState.weeks);
    setAppName(nextState.appName);
    setAppIcon(nextState.appIcon);
    setGameDays(nextState.gameDays);
    setMissedWeekReasons(nextState.missedWeekReasons);
    setPlayerAbsences(nextState.playerAbsences);
    setDismissedBannerWeeks(new Set());
    setTab('squad');
    setShowAP(false);
    setShowAW(false);
    setSelP(null);
    setEditP(null);
    setEditW(null);
    setEditWFocus(null);
    setConfirm(null);
    setShowImport(false);
    setShowAS(false);
    setEditSeason(null);
    setShowSettings(false);
    setSettingsSection(null);
    setSelectedBackupExportId(defaultBackupExportId);
    setBackupPreview(null);
    setBackupError('');
    setShowMissedWeeks(false);
    setShowPlayerAbsences(null);
  }, [workspace?.id, incomingWorkspaceSerialized, incomingWorkspaceState, defaultBackupExportId]);

  useEffect(() => {
    setSelectedBackupExportId(defaultBackupExportId);
  }, [defaultBackupExportId]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
  };

  const missedGameDays = useMemo(
    () => getMissedGameDays(gameDays, weeks, missedWeekReasons),
    [gameDays, weeks, missedWeekReasons]
  );

  const unloggedMissed = missedGameDays.filter((entry) => !entry.reason && !entry.dismissed && !dismissedBannerWeeks.has(entry.date));

  useEffect(() => {
    const nextPayload = workspacePayloadFromState({
      players,
      weeks,
      appName,
      appIcon,
      gameDays,
      missedWeekReasons,
      playerAbsences,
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
  }, [workspace?.id, players, weeks, appName, appIcon, gameDays, missedWeekReasons, playerAbsences, onSaveWorkspace]);

  useEffect(() => () => {
    if (pendingWorkspaceSaveRef.current) {
      clearTimeout(pendingWorkspaceSaveRef.current);
      const pendingSave = latestPendingSaveRef.current;
      if (pendingSave) {
        latestOnSaveWorkspaceRef.current?.(pendingSave.workspaceId, pendingSave.payload);
      }
    }
  }, []);

  const applyWorkspaceState = React.useCallback((nextState) => {
    setPlayers(nextState.players);
    setWeeks(nextState.weeks);
    setAppName(nextState.appName);
    setAppIcon(nextState.appIcon);
    setGameDays(nextState.gameDays);
    setMissedWeekReasons(nextState.missedWeekReasons);
    setPlayerAbsences(nextState.playerAbsences);
    setDismissedBannerWeeks(new Set());
  }, []);

  const saveData = () => {
    onDownloadBackupByOptionId?.(selectedBackupExportId);
  };

  const loadData = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const preview = parseWorkspaceBackup(event.target.result, 'pickup');
        setBackupPreview(preview);
        setBackupError('');
      } catch (error) {
        setBackupPreview(null);
        setBackupError(error?.message || 'Invalid file - could not load data.');
      }
    };
    reader.readAsText(file);
  };

  const restoreBackup = React.useCallback(() => {
    if (!backupPreview?.payload) return;
    applyWorkspaceState(normalisePickupData(backupPreview.payload));
    setBackupPreview(null);
    setBackupError('');
    setShowSettings(false);
    setSettingsSection(null);
  }, [applyWorkspaceState, backupPreview]);

  const clearBackupPreview = React.useCallback(() => {
    setBackupPreview(null);
    setBackupError('');
  }, []);

  const toggleGameDay = React.useCallback((dayIndex) => {
    setGameDays((prev) => prev.includes(dayIndex)
      ? prev.filter((day) => day !== dayIndex)
      : [...prev, dayIndex].sort()
    );
  }, []);

  const closeSettings = React.useCallback(() => {
    setShowSettings(false);
    setSettingsSection(null);
    setBackupPreview(null);
    setBackupError('');
  }, []);

  const resetWorkspaceData = React.useCallback(() => {
    if (window.confirm('Clear this pick up group and reset it? This cannot be undone.')) {
      applyWorkspaceState(createDefaultPickupData({
        appName: workspace?.name || 'Friday Football',
        appIcon: workspace?.badge || '⚽',
      }));
      closeSettings();
    }
  }, [applyWorkspaceState, closeSettings, workspace?.badge, workspace?.name]);

  const addPlayer = (data) => {
    const nextPlayer = normalisePickupPlayer({ id: Date.now(), ...data });
    setPlayers((prev) => [nextPlayer, ...prev]);
    setSelP(null);
    setTab('squad');
    setShowAP(false);
  };
  const savePlayer = (updated) => setPlayers((prev) => prev.map((player) => player.id === updated.id ? normalisePickupPlayer(updated) : player));
  const deletePlayer = (id) => {
    setPlayers((prev) => prev.filter((player) => player.id !== id));
    setWeeks((prev) => prev.map((week) => ({ ...week, players: week.players.filter((weekPlayer) => weekPlayer.playerId !== id) })));
    setEditP(null);
  };
  const addWeek = (week) => setWeeks((prev) => [week, ...prev]);
  const saveWeek = (week) => setWeeks((prev) => prev.map((existing) => existing.id === week.id ? week : existing));
  const deleteWeek = (id) => setWeeks((prev) => prev.filter((week) => week.id !== id));
  const importWeeks = (importedWeeks) => setWeeks((prev) => [...prev, ...importedWeeks]);

  return (
    <>
      <div style={{ background: 'linear-gradient(180deg,#0a0a18,#07070f)', borderBottom: '1px solid rgba(255,215,0,0.1)', padding: '0 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 72, gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              onClick={onBackToOverview}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.04)',
                color: '#bbb',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              ← Groups
            </button>
            {appIcon.startsWith('data:') || appIcon.startsWith('http')
              ? <img src={appIcon} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
              : <span style={{ fontSize: 28 }}>{appIcon}</span>}
            <div>
              <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 24, color: '#ffd700', letterSpacing: 4 }}>{appName.toUpperCase()}</div>
              <div style={{ fontSize: 10, color: '#555', letterSpacing: 2 }}>PICK UP WORKSPACE</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <HistoryButtons canUndo={canUndo} canRedo={canRedo} onUndo={onUndo} onRedo={onRedo} />
            {[['squad', '👥 Players'], ['weeks', '📆 Sessions']].map(([key, label]) => (
              <button
                key={key}
                onClick={() => switchTab(key)}
                style={{
                  padding: '8px 18px',
                  borderRadius: 10,
                  border: 'none',
                  cursor: 'pointer',
                  background: tab === key ? 'rgba(255,215,0,0.15)' : 'transparent',
                  color: tab === key ? '#ffd700' : '#888',
                  fontFamily: "'DM Sans',sans-serif",
                  fontWeight: 600,
                  fontSize: 14,
                  borderBottom: tab === key ? '2px solid #ffd700' : '2px solid transparent',
                }}
              >
                {label}
              </button>
            ))}
            <button onClick={() => setShowSettings(true)} style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: '#666', cursor: 'pointer', fontSize: 16, lineHeight: 1 }} title="Settings">⚙️</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 24px' }}>
        {unloggedMissed.length > 0 && (
          <MissedWeekBanner
            missed={missedGameDays.filter((entry) => !entry.dismissed && !dismissedBannerWeeks.has(entry.date))}
            onLog={() => setShowMissedWeeks(true)}
            onDismissAll={() => setDismissedBannerWeeks((prev) => {
              const next = new Set(prev);
              missedGameDays.forEach((entry) => next.add(entry.date));
              return next;
            })}
          />
        )}

        {tab === 'squad' && (
          <Suspense fallback={<InlineFeatureLoadingFallback label="players" />}>
            <SquadTab
              players={players}
              weeks={weeks}
              playerAbsences={playerAbsences}
              onOpenPlayer={setSelP}
              onEditPlayer={setEditP}
              onShowPlayerAbsences={setShowPlayerAbsences}
              onShowAddPlayer={() => setShowAP(true)}
            />
          </Suspense>
        )}

        {tab === 'weeks' && (
          <Suspense fallback={<InlineFeatureLoadingFallback label="sessions" />}>
            <SessionsTab
              players={players}
              weeks={weeks}
              onOpenPlayer={setSelP}
              onOpenImport={() => setShowImport(true)}
              onOpenAddWeek={() => setShowAW(true)}
              onOpenAddSeason={() => setShowAS(true)}
              onEditSeason={setEditSeason}
              onEditWeek={(week) => { setEditW(week); setEditWFocus(null); }}
              onOpenWeekPlayerEditor={(week, playerId) => { setEditW(week); setEditWFocus(playerId); }}
              setConfirm={setConfirm}
              deleteWeek={deleteWeek}
            />
          </Suspense>
        )}
      </div>

      <Suspense fallback={<ModalLoadingFallback />}>
        {showAddPlayer && <AddPlayerModal onAdd={addPlayer} onClose={() => setShowAP(false)} />}
        {showAddWeek && <AddWeekModal players={players} onAdd={addWeek} onClose={() => setShowAW(false)} />}
        {showAddSeason && (
          <AddSeasonModal
            players={players}
            onAdd={(week, firstGameFlags) => {
              if (firstGameFlags) {
                setPlayers((prev) => prev.map((player) => {
                  if (firstGameFlags[player.id] && !player.firstGameDate) {
                    return { ...player, firstGameDate: `${week.seasonLabel || new Date().getFullYear()}-01-01` };
                  }
                  return player;
                }));
              }
              addWeek(week);
            }}
            onClose={() => setShowAS(false)}
          />
        )}
        {editSeason && <EditSeasonModal week={editSeason} players={players} onSave={(week) => { setWeeks((prev) => prev.map((existing) => existing.id === week.id ? week : existing)); setEditSeason(null); }} onClose={() => setEditSeason(null)} />}
        {selectedPlayer && (
          <PlayerProfileModal
            player={selectedPlayer}
            weeks={weeks}
            allPlayers={players}
            onClose={() => setSelP(null)}
            onEdit={(player) => { setSelP(null); setEditP(player); }}
            playerAbsences={playerAbsences}
            onShowAbsences={setShowPlayerAbsences}
            onEditWeekForPlayer={(week, playerId) => { setSelP(null); setEditW(week); setEditWFocus(playerId); }}
          />
        )}
        {editingPlayer && (
          <EditPlayerModal
            player={editingPlayer}
            onSave={savePlayer}
            onClose={() => setEditP(null)}
            onDelete={() => setConfirm({
              title: 'Delete Player',
              message: `Remove ${editingPlayer.name} from the squad? All their entries will be wiped from every week.`,
              danger: true,
              onConfirm: () => { deletePlayer(editingPlayer.id); setConfirm(null); },
            })}
          />
        )}
        {editingWeek && <EditWeekModal week={editingWeek} players={players} onSave={(week) => { saveWeek({ ...week, lastEdited: new Date().toISOString() }); setEditW(null); setEditWFocus(null); }} onClose={() => { setEditW(null); setEditWFocus(null); }} focusPlayerId={editingWeekFocus} />}
        {showImport && <ImportWeeksModal players={players} onImport={importWeeks} onClose={() => setShowImport(false)} />}
        {showMissedWeeks && (
          <MissedWeeksModal
            missed={missedGameDays}
            onSave={(reasons) => {
              setMissedWeekReasons((prev) => {
                const next = { ...prev };
                Object.entries(reasons).forEach(([date, value]) => { next[date] = value; });
                return next;
              });
              setShowMissedWeeks(false);
            }}
            onClose={() => setShowMissedWeeks(false)}
          />
        )}
        {showPlayerAbsences && (
          <PlayerAbsencesModal
            player={showPlayerAbsences}
            weeks={weeks}
            playerAbsences={playerAbsences}
            onSave={(local, newFirstGameDate) => {
              setPlayerAbsences((prev) => ({ ...prev, ...local }));
              if (newFirstGameDate !== undefined) {
                setPlayers((prev) => prev.map((player) => player.id === showPlayerAbsences.id ? { ...player, firstGameDate: newFirstGameDate || undefined } : player));
              }
              setShowPlayerAbsences(null);
            }}
            onClose={() => setShowPlayerAbsences(null)}
            onEditWeek={(week) => { setShowPlayerAbsences(null); setEditW(week); }}
          />
        )}
        {showSettings && (
          <SettingsModal
            appName={appName}
            appIcon={appIcon}
            gameDays={gameDays}
            missedGameDays={missedGameDays}
            currentSchemaVersion={PICKUP_SCHEMA_VERSION}
            backupExportGroups={backupExportGroups}
            selectedBackupExportId={selectedBackupExportId}
            setSelectedBackupExportId={setSelectedBackupExportId}
            backupPreview={backupPreview}
            backupError={backupError}
            settingsSection={settingsSection}
            setSettingsSection={setSettingsSection}
            onAppNameChange={setAppName}
            onAppIconChange={setAppIcon}
            onToggleGameDay={toggleGameDay}
            onSaveData={saveData}
            onSelectBackupFile={loadData}
            onRestoreBackup={restoreBackup}
            onClearBackupPreview={clearBackupPreview}
            onOpenMissedWeeks={() => setShowMissedWeeks(true)}
            onResetAll={resetWorkspaceData}
            onClose={closeSettings}
          />
        )}
      </Suspense>

      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} danger={confirm.danger} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
    </>
  );
}

export { PickupWorkspaceApp };

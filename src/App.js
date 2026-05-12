import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildBackupExportGroups, createBackupDownloadForOption, getCurrentWorkspaceExportId } from './services/appBackups';
import { LazyMusicDock } from './components/LazyMusicDock';
import { CompetitiveWorkspaceApp } from './components/CompetitiveWorkspaceApp';
import { PickupWorkspaceApp } from './components/PickupWorkspaceApp';
import { createCompetitiveTeam } from './services/competitiveWorkspace';
import { createPickupGroup } from './services/pickupWorkspace';
import { runWorkspaceDiagnostics } from './services/workspaceDiagnostics';
import {
  commitWorkspaceHistory as commitWorkspaceHistoryState,
  redoWorkspaceHistory as redoWorkspaceHistoryState,
  seedWorkspaceHistoryEntry,
  undoWorkspaceHistory as undoWorkspaceHistoryState,
} from './services/workspaceHistory';
import { loadWorkspaceStore, saveWorkspaceStore } from './services/workspaces';

const SHELL_THEMES = {
  pickup: {
    title: '#ffd700',
    subtitle: '#777',
    backBorder: '1px solid rgba(255,255,255,0.08)',
    backBackground: 'rgba(255,255,255,0.04)',
    backColor: '#bbb',
    actionBorder: '1px solid rgba(255,215,0,0.28)',
    actionBackground: 'linear-gradient(135deg, rgba(255,215,0,0.18), rgba(255,170,0,0.12))',
    actionColor: '#ffd700',
    panelBorder: '1px solid rgba(255,255,255,0.08)',
    panelBackground: 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))',
    badgeBorder: '1px solid rgba(255,255,255,0.1)',
    badgeBackground: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), rgba(255,255,255,0.05))',
    metaLabel: '#777',
    metaValue: '#999',
    openColor: '#ffd700',
    emptyBorder: '1px solid rgba(255,255,255,0.08)',
    emptyBackground: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
    bodyColor: '#bbb',
    shellBackground: 'radial-gradient(circle at top, rgba(255,215,0,0.08), transparent 30%), linear-gradient(180deg,#090914,#06060d)',
    modalBorder: '1px solid rgba(255,215,0,0.16)',
    modalBackground: 'linear-gradient(135deg,#111325,#16182d)',
    modalTitle: '#ffd700',
  },
  competitive: {
    title: '#b9f5c9',
    subtitle: '#87988f',
    backBorder: '1px solid rgba(112,199,143,0.16)',
    backBackground: 'rgba(51,97,69,0.22)',
    backColor: '#d8f7df',
    actionBorder: '1px solid rgba(112,199,143,0.34)',
    actionBackground: 'linear-gradient(135deg, rgba(95,174,118,0.24), rgba(22,76,46,0.28))',
    actionColor: '#dffff0',
    panelBorder: '1px solid rgba(112,199,143,0.16)',
    panelBackground: 'linear-gradient(180deg, rgba(20,33,27,0.92), rgba(11,18,15,0.96))',
    badgeBorder: '1px solid rgba(112,199,143,0.18)',
    badgeBackground: 'radial-gradient(circle at 30% 30%, rgba(129,214,157,0.18), rgba(255,255,255,0.03))',
    metaLabel: '#7f9488',
    metaValue: '#9fb2a8',
    openColor: '#7ee29b',
    emptyBorder: '1px solid rgba(112,199,143,0.16)',
    emptyBackground: 'linear-gradient(135deg, rgba(18,31,26,0.96), rgba(10,18,15,0.98))',
    bodyColor: '#b7c9c0',
    shellBackground: 'radial-gradient(circle at top, rgba(112,199,143,0.14), transparent 34%), radial-gradient(circle at 80% 10%, rgba(72,133,98,0.08), transparent 24%), linear-gradient(180deg,#09110e,#060a08)',
    modalBorder: '1px solid rgba(112,199,143,0.18)',
    modalBackground: 'linear-gradient(135deg,#101917,#141f1b)',
    modalTitle: '#b9f5c9',
  },
};

const SHELL_SAVE_DEBOUNCE_MS = 250;

function WelcomeCard({ title, subtitle, badge, accent, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        border: `1px solid ${accent}40`,
        background: `linear-gradient(135deg, ${accent}20, rgba(255,255,255,0.04))`,
        borderRadius: 24,
        padding: 24,
        cursor: 'pointer',
        textAlign: 'left',
        color: '#fff',
        boxShadow: '0 18px 40px rgba(0,0,0,0.24)',
      }}
    >
      <div style={{ fontSize: 34, marginBottom: 14 }}>{badge}</div>
      <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 30, letterSpacing: 2, color: '#ffd700', marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 14, color: '#bbb', lineHeight: 1.6 }}>{subtitle}</div>
    </button>
  );
}

function SectionHeader({ title, subtitle, actionLabel, onAction, onBackHome, theme = SHELL_THEMES.pickup }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 22 }}>
      <div>
        <button
          onClick={onBackHome}
          style={{
            padding: '7px 11px',
            borderRadius: 10,
            border: theme.backBorder,
            background: theme.backBackground,
            color: theme.backColor,
            cursor: 'pointer',
            fontWeight: 700,
            marginBottom: 14,
          }}
        >
          ← Home
        </button>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 34, letterSpacing: 3, color: theme.title }}>{title}</div>
        <div style={{ color: theme.subtitle, fontSize: 13 }}>{subtitle}</div>
      </div>
      <button
        onClick={onAction}
        style={{
          padding: '12px 16px',
          borderRadius: 14,
          border: theme.actionBorder,
          background: theme.actionBackground,
          color: theme.actionColor,
          cursor: 'pointer',
          fontWeight: 800,
          letterSpacing: 0.4,
        }}
      >
        {actionLabel}
      </button>
    </div>
  );
}

function WorkspaceCard({ item, metaLabel, onOpen, theme = SHELL_THEMES.pickup }) {
  return (
    <button
      onClick={onOpen}
      style={{
        background: theme.panelBackground,
        border: theme.panelBorder,
        borderRadius: 22,
        padding: 18,
        textAlign: 'left',
        color: '#fff',
        cursor: 'pointer',
        minHeight: 168,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: '0 18px 36px rgba(0,0,0,0.2)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 62,
          height: 62,
          borderRadius: 18,
          border: theme.badgeBorder,
          background: theme.badgeBackground,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 28,
          overflow: 'hidden',
        }}>
          {typeof item.badge === 'string' && (item.badge.startsWith('data:') || item.badge.startsWith('http'))
            ? <img src={item.badge} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span>{item.badge || '⚽'}</span>}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, letterSpacing: 2, color: '#f5f5f5', lineHeight: 1 }}>{item.name}</div>
          <div style={{ marginTop: 6, fontSize: 11, color: theme.metaLabel, letterSpacing: 1.2 }}>{metaLabel}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={{ fontSize: 12, color: theme.metaValue }}>
          Updated {new Date(item.updatedAt).toLocaleDateString('en-GB')}
        </div>
        <div style={{ fontSize: 13, fontWeight: 800, color: '#ffd700' }}>Open →</div>
      </div>
    </button>
  );
}

function CreateWorkspaceModal({ title, subtitle, defaultName, defaultBadge, onClose, onCreate, theme = SHELL_THEMES.pickup }) {
  const [name, setName] = useState(defaultName);
  const [badge, setBadge] = useState(defaultBadge);

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.84)', zIndex: 2400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: 440, borderRadius: 22, border: theme.modalBorder, background: theme.modalBackground, padding: 24, boxShadow: '0 26px 60px rgba(0,0,0,0.46)' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, letterSpacing: 2, color: theme.modalTitle, marginBottom: 6 }}>{title}</div>
        <div style={{ color: theme.subtitle, fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>{subtitle}</div>

        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>NAME</div>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 12, padding: '11px 14px', color: '#fff', fontSize: 15 }}
              placeholder={defaultName}
            />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#666', fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>BADGE / ICON</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['⚽', '🛡️', '🏟️', '🔥', '⭐', '🏆', '🦁', '🐺', '⚡'].map((option) => (
                <button
                  key={option}
                  onClick={() => setBadge(option)}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    border: badge === option ? `2px solid ${theme.actionColor}` : '1px solid rgba(255,255,255,0.08)',
                    background: badge === option ? theme.backBackground : 'rgba(255,255,255,0.05)',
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
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: '#bbb', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
          <button
            onClick={() => onCreate({
              name: (name || defaultName).trim() || defaultName,
              badge: badge || defaultBadge,
            })}
            style={{ padding: '10px 16px', borderRadius: 12, border: theme.actionBorder, background: theme.actionBackground, color: theme.actionColor, cursor: 'pointer', fontWeight: 800 }}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [store, setStore] = useState(() => loadWorkspaceStore());
  const [createModal, setCreateModal] = useState(null);
  const [workspaceHistory, setWorkspaceHistory] = useState({});
  const pendingStoreSaveRef = useRef(null);
  const latestStoreRef = useRef(store);

  const dismissRuntimeNotice = useCallback(() => {
    setStore((prev) => {
      if (!prev?.runtimeNotice) return prev;
      const { runtimeNotice, ...rest } = prev;
      return rest;
    });
  }, []);

  const renderWithMusic = (content) => (
    <>
      <GlobalStyles />
      <RuntimeNoticeBanner notice={store.runtimeNotice} onDismiss={dismissRuntimeNotice} />
      {content}
      <LazyMusicDock />
    </>
  );

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    try {
      runWorkspaceDiagnostics();
    } catch (error) {
      console.error('Workspace diagnostics failed:', error);
    }
  }, []);

  useEffect(() => {
    latestStoreRef.current = store;
    if (pendingStoreSaveRef.current) {
      clearTimeout(pendingStoreSaveRef.current);
    }
    pendingStoreSaveRef.current = window.setTimeout(() => {
      saveWorkspaceStore(latestStoreRef.current);
      pendingStoreSaveRef.current = null;
    }, SHELL_SAVE_DEBOUNCE_MS);

    return () => {
      if (pendingStoreSaveRef.current) {
        clearTimeout(pendingStoreSaveRef.current);
      }
    };
  }, [store]);

  useEffect(() => () => {
    if (pendingStoreSaveRef.current) {
      clearTimeout(pendingStoreSaveRef.current);
      saveWorkspaceStore(latestStoreRef.current);
    }
  }, []);

  const selectedWorkspace = useMemo(() => {
    if (!store.selectedWorkspace) return null;
    const collection = store.selectedWorkspace.type === 'competitive' ? store.competitiveTeams : store.pickupGroups;
    return collection.find((entry) => entry.id === store.selectedWorkspace.id) || null;
  }, [store]);

  const workspaceHistoryKey = selectedWorkspace ? `${selectedWorkspace.type}:${selectedWorkspace.id}` : null;
  const selectedHistory = workspaceHistoryKey ? workspaceHistory[workspaceHistoryKey] : null;
  const canUndoWorkspace = Boolean(selectedHistory && selectedHistory.past.length > 0);
  const canRedoWorkspace = Boolean(selectedHistory && selectedHistory.future.length > 0);
  const backupExportGroups = useMemo(
    () => buildBackupExportGroups(store, selectedWorkspace),
    [selectedWorkspace, store],
  );
  const defaultBackupExportId = useMemo(
    () => getCurrentWorkspaceExportId(selectedWorkspace),
    [selectedWorkspace],
  );

  useEffect(() => {
    if (!workspaceHistoryKey || !selectedWorkspace) return;
    setWorkspaceHistory((prev) => seedWorkspaceHistoryEntry(prev, workspaceHistoryKey, selectedWorkspace.data));
  }, [selectedWorkspace, workspaceHistoryKey]);

  const getWorkspaceDataMeta = useCallback((type, data, fallbackName, fallbackBadge) => {
    if (type === 'competitive') {
      return {
        name: data?.teamName || fallbackName || 'New Team',
        badge: data?.teamBadge || fallbackBadge || '🛡️',
      };
    }
    return {
      name: data?.appName || fallbackName || 'Friday Football',
      badge: data?.appIcon || fallbackBadge || '⚽',
    };
  }, []);

  const replaceWorkspaceData = useCallback((type, id, nextData) => {
    setStore((prev) => {
      const collectionKey = type === 'competitive' ? 'competitiveTeams' : 'pickupGroups';
      const collection = prev[collectionKey] || [];
      return {
        ...prev,
        [collectionKey]: collection.map((workspace) => {
          if (workspace.id !== id) return workspace;
          const meta = getWorkspaceDataMeta(type, nextData, workspace.name, workspace.badge);
          return {
            ...workspace,
            data: nextData,
            name: meta.name,
            badge: meta.badge,
            updatedAt: new Date().toISOString(),
          };
        }),
      };
    });
  }, [getWorkspaceDataMeta]);

  const commitWorkspaceHistory = useCallback((type, id, nextData) => {
    const key = `${type}:${id}`;
    setWorkspaceHistory((prev) => commitWorkspaceHistoryState(prev, key, nextData));
  }, []);

  const openSection = (section) => {
    setStore((prev) => ({
      ...prev,
      hasSeenWelcome: true,
      currentSection: section,
      selectedWorkspace: null,
    }));
  };

  const openWorkspace = (type, id) => {
    setStore((prev) => ({
      ...prev,
      hasSeenWelcome: true,
      currentSection: type,
      selectedWorkspace: { type, id },
    }));
  };

  const updatePickupWorkspace = useCallback((id, nextData) => {
    replaceWorkspaceData('pickup', id, nextData);
    commitWorkspaceHistory('pickup', id, nextData);
  }, [commitWorkspaceHistory, replaceWorkspaceData]);

  const updateCompetitiveWorkspace = useCallback((id, nextData) => {
    replaceWorkspaceData('competitive', id, nextData);
    commitWorkspaceHistory('competitive', id, nextData);
  }, [commitWorkspaceHistory, replaceWorkspaceData]);

  const undoWorkspace = useCallback(() => {
    if (!workspaceHistoryKey) return;
    setWorkspaceHistory((prev) => {
      const nextState = undoWorkspaceHistoryState(prev, workspaceHistoryKey);
      if (!nextState.changed) return prev;
      const [type, id] = workspaceHistoryKey.split(':');
      replaceWorkspaceData(type, id, nextState.nextPresent);
      return nextState.historyMap;
    });
  }, [replaceWorkspaceData, workspaceHistoryKey]);

  const redoWorkspace = useCallback(() => {
    if (!workspaceHistoryKey) return;
    setWorkspaceHistory((prev) => {
      const nextState = redoWorkspaceHistoryState(prev, workspaceHistoryKey);
      if (!nextState.changed) return prev;
      const [type, id] = workspaceHistoryKey.split(':');
      replaceWorkspaceData(type, id, nextState.nextPresent);
      return nextState.historyMap;
    });
  }, [replaceWorkspaceData, workspaceHistoryKey]);

  const createPickupWorkspace = ({ name, badge }) => {
    const group = createPickupGroup({
      name,
      badge,
      data: {
        appName: name,
        appIcon: badge,
      },
    });
    setStore((prev) => ({
      ...prev,
      hasSeenWelcome: true,
      currentSection: 'pickup',
      selectedWorkspace: { type: 'pickup', id: group.id },
      pickupGroups: [...prev.pickupGroups, group],
    }));
    setCreateModal(null);
  };

  const createCompetitiveWorkspace = ({ name, badge }) => {
    const team = createCompetitiveTeam({ name, badge });
    setStore((prev) => ({
      ...prev,
      hasSeenWelcome: true,
      currentSection: 'competitive',
      selectedWorkspace: { type: 'competitive', id: team.id },
      competitiveTeams: [...prev.competitiveTeams, team],
    }));
    setCreateModal(null);
  };

  const downloadBackupByOptionId = useCallback((optionId) => {
    const option = backupExportGroups.flatMap((group) => group.options).find((entry) => entry.id === optionId);
    const download = createBackupDownloadForOption(store, option);
    if (!download) return;

    const data = JSON.stringify(download.backup, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${download.filenameBase || 'football-tracker-backup'}-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [backupExportGroups, store]);

  const backToOverview = () => {
    setStore((prev) => ({
      ...prev,
      selectedWorkspace: null,
    }));
  };

  const backHome = () => {
    setStore((prev) => ({
      ...prev,
      hasSeenWelcome: true,
      currentSection: null,
      selectedWorkspace: null,
    }));
  };

  if (selectedWorkspace?.type === 'pickup') {
    return renderWithMusic(
      <>
        <PickupWorkspaceApp
          key={selectedWorkspace.id}
          workspace={selectedWorkspace}
          onSaveWorkspace={updatePickupWorkspace}
          onBackToOverview={backToOverview}
          backupExportGroups={backupExportGroups}
          defaultBackupExportId={defaultBackupExportId}
          onDownloadBackupByOptionId={downloadBackupByOptionId}
          canUndo={canUndoWorkspace}
          canRedo={canRedoWorkspace}
          onUndo={undoWorkspace}
          onRedo={redoWorkspace}
        />
      </>
    );
  }

  if (selectedWorkspace?.type === 'competitive') {
    return renderWithMusic(
      <>
        <CompetitiveWorkspaceApp
          key={selectedWorkspace.id}
          workspace={selectedWorkspace}
          onSaveWorkspace={updateCompetitiveWorkspace}
          onBackToOverview={backToOverview}
          backupExportGroups={backupExportGroups}
          defaultBackupExportId={defaultBackupExportId}
          onDownloadBackupByOptionId={downloadBackupByOptionId}
          canUndo={canUndoWorkspace}
          canRedo={canRedoWorkspace}
          onUndo={undoWorkspace}
          onRedo={redoWorkspace}
        />
      </>
    );
  }

  const shellTheme = store.currentSection === 'competitive' ? SHELL_THEMES.competitive : SHELL_THEMES.pickup;

  return renderWithMusic(
    <>
      <div style={{ minHeight: '100vh', background: shellTheme.shellBackground }}>
        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '32px 24px 56px' }}>
          {!store.hasSeenWelcome && (
            <>
              <div style={{ maxWidth: 760, marginBottom: 28 }}>
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 56, lineHeight: 0.95, color: '#ffd700', letterSpacing: 3, marginBottom: 12 }}>WELCOME TO YOUR FOOTBALL TRACKER</div>
                <div style={{ color: '#bbb', lineHeight: 1.75, fontSize: 15 }}>
                  Start by choosing the kind of football you want to track. Pick up sessions keep the casual friend-group flow you already built. Competitive workspaces are kept separate so more serious team tracking can grow without tangling the current app.
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                <WelcomeCard
                  title="Pick Up"
                  subtitle="Track rotating teams, commentary, friend-group sessions, player form, and everything you’ve already built for casual football."
                  badge="⚽"
                  accent="#ffd700"
                  onClick={() => openSection('pickup')}
                />
                <WelcomeCard
                  title="Competitive"
                  subtitle="Create club-style team workspaces with their own badge and their own future match-management flow, kept separate from pick up logic."
                  badge="🛡️"
                  accent="#64b5f6"
                  onClick={() => openSection('competitive')}
                />
              </div>
            </>
          )}

          {store.hasSeenWelcome && !store.currentSection && (
            <>
              <div style={{ maxWidth: 760, marginBottom: 28 }}>
                <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 44, lineHeight: 0.95, color: '#ffd700', letterSpacing: 3, marginBottom: 12 }}>CHOOSE A TRACKING SPACE</div>
                <div style={{ color: '#bbb', lineHeight: 1.75, fontSize: 15 }}>
                  The shell is in place now. Pick up groups and competitive teams live in separate workspaces, so we can keep building each side safely.
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18, maxWidth: 760 }}>
                <WelcomeCard
                  title="Pick Up Groups"
                  subtitle={`${store.pickupGroups.length} group${store.pickupGroups.length === 1 ? '' : 's'} ready`}
                  badge="⚽"
                  accent="#ffd700"
                  onClick={() => openSection('pickup')}
                />
                <WelcomeCard
                  title="Competitive Teams"
                  subtitle={`${store.competitiveTeams.length} team${store.competitiveTeams.length === 1 ? '' : 's'} ready`}
                  badge="🏆"
                  accent="#64b5f6"
                  onClick={() => openSection('competitive')}
                />
              </div>
            </>
          )}

          {store.hasSeenWelcome && store.currentSection === 'pickup' && (
            <>
              <SectionHeader
                title="Pick Up Groups"
                subtitle="Each group gets its own players, sessions, settings, and history. Your previous single-app data has been moved here safely."
                actionLabel="+ Create Group"
                onAction={() => setCreateModal('pickup')}
                onBackHome={backHome}
                theme={SHELL_THEMES.pickup}
              />

              {store.pickupGroups.length === 0 ? (
                <EmptySection
                  title="No pick up groups yet"
                  body="Create your first group, like Friday Football, and the existing pickup tracker will live inside that workspace."
                  actionLabel="Create First Group"
                  onAction={() => setCreateModal('pickup')}
                  theme={SHELL_THEMES.pickup}
                />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
                  {store.pickupGroups.map((group) => (
                    <WorkspaceCard
                      key={group.id}
                      item={group}
                      metaLabel={`${group.data?.players?.length || 0} players • ${group.data?.weeks?.length || 0} sessions`}
                      onOpen={() => openWorkspace('pickup', group.id)}
                      theme={SHELL_THEMES.pickup}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {store.hasSeenWelcome && store.currentSection === 'competitive' && (
            <>
              <SectionHeader
                title="Competitive Teams"
                subtitle="Team workspaces are now separated from pickup logic, ready for competitive-only features without putting the current app at risk."
                actionLabel="+ Create Team"
                onAction={() => setCreateModal('competitive')}
                onBackHome={backHome}
                theme={SHELL_THEMES.competitive}
              />

              {store.competitiveTeams.length === 0 ? (
                <EmptySection
                  title="No competitive teams yet"
                  body="Create a team badge and workspace now, then we can build the serious match tracking flow inside this separate section."
                  actionLabel="Create First Team"
                  onAction={() => setCreateModal('competitive')}
                  theme={SHELL_THEMES.competitive}
                />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
                  {store.competitiveTeams.map((team) => (
                    <WorkspaceCard
                      key={team.id}
                      item={team}
                      metaLabel="Competitive workspace"
                      onOpen={() => openWorkspace('competitive', team.id)}
                      theme={SHELL_THEMES.competitive}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {createModal === 'pickup' && (
        <CreateWorkspaceModal
          title="Create Pick Up Group"
          subtitle="This keeps the current casual tracker inside its own workspace so later groups and future competitive work don’t collide."
          defaultName="Friday Football"
          defaultBadge="⚽"
          onClose={() => setCreateModal(null)}
          onCreate={createPickupWorkspace}
          theme={SHELL_THEMES.pickup}
        />
      )}
      {createModal === 'competitive' && (
        <CreateWorkspaceModal
          title="Create Competitive Team"
          subtitle="This creates a separate team workspace for the future competitive flow, while keeping the pickup side untouched."
          defaultName="New Team"
          defaultBadge="🛡️"
          onClose={() => setCreateModal(null)}
          onCreate={createCompetitiveWorkspace}
          theme={SHELL_THEMES.competitive}
        />
      )}
    </>
  );
}

function EmptySection({ title, body, actionLabel, onAction, theme = SHELL_THEMES.pickup }) {
  return (
    <div style={{ borderRadius: 28, border: theme.emptyBorder, background: theme.emptyBackground, padding: 28 }}>
      <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 34, color: theme.title, letterSpacing: 2, marginBottom: 8 }}>{title}</div>
      <div style={{ color: theme.bodyColor, lineHeight: 1.7, maxWidth: 720, marginBottom: 18 }}>{body}</div>
      <button
        onClick={onAction}
        style={{
          padding: '12px 16px',
          borderRadius: 14,
          border: theme.actionBorder,
          background: theme.actionBackground,
          color: theme.actionColor,
          cursor: 'pointer',
          fontWeight: 800,
        }}
      >
        {actionLabel}
      </button>
    </div>
  );
}

function RuntimeNoticeBanner({ notice, onDismiss }) {
  if (!notice) return null;
  const [showDetails, setShowDetails] = useState(false);
  const detailItems = Array.isArray(notice.details) ? notice.details : [];

  return (
    <div style={{
      position: 'fixed',
      top: 18,
      left: '50%',
      transform: 'translateX(-50%)',
      width: 'min(760px, calc(100vw - 32px))',
      zIndex: 3000,
      borderRadius: 18,
      border: '1px solid rgba(255,196,87,0.35)',
      background: 'linear-gradient(135deg, rgba(52,38,11,0.96), rgba(27,21,10,0.96))',
      boxShadow: '0 18px 44px rgba(0,0,0,0.4)',
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 14,
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: '#ffcf66', marginBottom: 4 }}>
          {notice.title || 'Storage notice'}
        </div>
        <div style={{ fontSize: 13, lineHeight: 1.6, color: '#f3dfb1' }}>
          {notice.message}
        </div>
        {detailItems.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <button
              onClick={() => setShowDetails((current) => !current)}
              style={{
                border: '1px solid rgba(255,207,102,0.2)',
                background: 'rgba(255,207,102,0.08)',
                color: '#ffdc8d',
                borderRadius: 10,
                padding: '7px 10px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              {showDetails ? 'Hide details' : 'Show details'}
            </button>
            {showDetails && (
              <div style={{
                marginTop: 10,
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.04)',
                padding: 12,
                display: 'grid',
                gap: 10,
              }}>
                {detailItems.map((item, index) => (
                  <div
                    key={`${item.workspaceType || 'workspace'}-${item.workspaceId || index}-${index}`}
                    style={{
                      borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.06)',
                      background: 'rgba(0,0,0,0.16)',
                      padding: 10,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#fff3cc', marginBottom: 4 }}>
                      {item.label || 'Workspace'}
                    </div>
                    <div style={{ fontSize: 12, lineHeight: 1.6, color: '#f3dfb1' }}>
                      {item.message}
                    </div>
                    <div style={{ marginTop: 6, fontSize: 11, color: '#d9c89b' }}>
                      Revision: {item.revision || 0}
                      {item.source ? ` | Source: ${item.source}` : ''}
                      {item.hadCorruption ? ' | Corruption detected' : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <button
        onClick={onDismiss}
        style={{
          border: '1px solid rgba(255,255,255,0.1)',
          background: 'rgba(255,255,255,0.05)',
          color: '#f7e9c8',
          borderRadius: 10,
          padding: '8px 10px',
          cursor: 'pointer',
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        Dismiss
      </button>
    </div>
  );
}

function GlobalStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;600;700&display=swap');
      *{margin:0;padding:0;box-sizing:border-box;}
      body{background:#07070f;color:#fff;font-family:'DM Sans',sans-serif;}
      ::-webkit-scrollbar{width:6px}
      ::-webkit-scrollbar-track{background:#111}
      ::-webkit-scrollbar-thumb{background:#333;border-radius:3px}
    `}</style>
  );
}

export default App;

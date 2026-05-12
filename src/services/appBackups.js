import { createCompetitiveTeam } from './competitiveWorkspace.js';
import { createPickupGroup } from './pickupWorkspace.js';
import { normaliseWorkspaceStore } from './workspaces.js';
import { createWorkspaceBackup } from './workspaceBackups.js';

const APP_EXPORT_FORMAT_VERSION = 1;

function createCollectionBackup({ workspaceType, workspaces = [] }) {
  const items = workspaceType === 'competitive'
    ? workspaces.map((workspace) => createCompetitiveTeam(workspace))
    : workspaces.map((workspace) => createPickupGroup(workspace));

  return {
    backupFormatVersion: APP_EXPORT_FORMAT_VERSION,
    backupKind: 'collection',
    workspaceType,
    exportedAt: new Date().toISOString(),
    payload: items,
  };
}

function createAppBackup(store) {
  return {
    backupFormatVersion: APP_EXPORT_FORMAT_VERSION,
    backupKind: 'app',
    exportedAt: new Date().toISOString(),
    payload: normaliseWorkspaceStore(store),
  };
}

function getCurrentWorkspaceExportId(workspace) {
  if (!workspace?.type || !workspace?.id) return 'app:all';
  return `workspace:${workspace.type}:${workspace.id}`;
}

function buildBackupExportGroups(store, currentWorkspace) {
  const groups = [
    {
      id: 'whole-app',
      label: 'Whole App',
      options: [
        {
          id: 'app:all',
          kind: 'app',
          label: 'All app data',
          actionLabel: 'MAKE A WHOLE APP SAVE FILE',
          filenameBase: 'football-tracker-all-data',
        },
      ],
    },
    {
      id: 'pickup-groups',
      label: 'Pick Up',
      options: [
        {
          id: 'collection:pickup',
          kind: 'collection',
          workspaceType: 'pickup',
          label: `All pick up groups (${store?.pickupGroups?.length || 0})`,
          actionLabel: 'MAKE A PICK UP SAVE FILE FOR ALL GROUPS',
          filenameBase: 'football-tracker-pickup-groups',
        },
        ...(Array.isArray(store?.pickupGroups) ? store.pickupGroups.map((group) => ({
          id: `workspace:pickup:${group.id}`,
          kind: 'workspace',
          workspaceType: 'pickup',
          workspaceId: group.id,
          label: `${currentWorkspace?.type === 'pickup' && currentWorkspace?.id === group.id ? 'Current group: ' : ''}${group.name}`,
          actionLabel: `MAKE A PICK UP SAVE FILE FOR ${String(group.name || 'THIS GROUP').toUpperCase()}`,
          filenameBase: `${String(group.name || 'pickup-group').toLowerCase().replace(/\s+/g, '-')}-pickup`,
        })) : []),
      ],
    },
    {
      id: 'competitive-teams',
      label: 'Competitive',
      options: [
        {
          id: 'collection:competitive',
          kind: 'collection',
          workspaceType: 'competitive',
          label: `All competitive teams (${store?.competitiveTeams?.length || 0})`,
          actionLabel: 'MAKE A COMPETITIVE SAVE FILE FOR ALL TEAMS',
          filenameBase: 'football-tracker-competitive-teams',
        },
        ...(Array.isArray(store?.competitiveTeams) ? store.competitiveTeams.map((team) => ({
          id: `workspace:competitive:${team.id}`,
          kind: 'workspace',
          workspaceType: 'competitive',
          workspaceId: team.id,
          label: `${currentWorkspace?.type === 'competitive' && currentWorkspace?.id === team.id ? 'Current team: ' : ''}${team.name}`,
          actionLabel: `MAKE A COMPETITIVE SAVE FILE FOR ${String(team.name || 'THIS TEAM').toUpperCase()}`,
          filenameBase: `${String(team.name || 'competitive-team').toLowerCase().replace(/\s+/g, '-')}-competitive`,
        })) : []),
      ],
    },
  ];

  return groups.map((group) => ({
    ...group,
    options: group.options.filter(Boolean),
  })).filter((group) => group.options.length > 0);
}

function createBackupDownloadForOption(store, option) {
  if (!option) return null;

  if (option.kind === 'app') {
    return {
      filenameBase: option.filenameBase,
      backup: createAppBackup(store),
    };
  }

  if (option.kind === 'collection') {
    const workspaces = option.workspaceType === 'competitive'
      ? store?.competitiveTeams || []
      : store?.pickupGroups || [];
    return {
      filenameBase: option.filenameBase,
      backup: createCollectionBackup({
        workspaceType: option.workspaceType,
        workspaces,
      }),
    };
  }

  if (option.kind === 'workspace') {
    const collection = option.workspaceType === 'competitive'
      ? store?.competitiveTeams || []
      : store?.pickupGroups || [];
    const workspace = collection.find((entry) => entry.id === option.workspaceId);
    if (!workspace) return null;
    return {
      filenameBase: option.filenameBase,
      backup: createWorkspaceBackup({
        workspaceType: option.workspaceType,
        workspaceName: workspace.name,
        workspaceBadge: workspace.badge,
        data: workspace.data,
      }),
    };
  }

  return null;
}

export {
  buildBackupExportGroups,
  createAppBackup,
  createBackupDownloadForOption,
  createCollectionBackup,
  getCurrentWorkspaceExportId,
};

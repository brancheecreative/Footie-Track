import { buildCompetitivePlayerSummary, createCompetitiveCompetition, createCompetitiveTeam, normaliseCompetitiveData } from './competitiveWorkspace';
import { createPickupGroup, normalisePickupData } from './pickupWorkspace';
import { createDefaultWorkspaceStore, normaliseWorkspaceStore } from './workspaces';

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function runWorkspaceDiagnostics() {
  const defaults = createDefaultWorkspaceStore();
  assertCondition(Array.isArray(defaults.pickupGroups), 'Default workspace store should expose pickupGroups.');
  assertCondition(Array.isArray(defaults.competitiveTeams), 'Default workspace store should expose competitiveTeams.');

  const pickupDefaults = normalisePickupData(null);
  assertCondition(Array.isArray(pickupDefaults.players), 'Pickup defaults should include a players array.');
  assertCondition(Array.isArray(pickupDefaults.weeks), 'Pickup defaults should include a weeks array.');

  const pickupGroup = createPickupGroup({
    name: 'Friday Football',
    badge: '⚽',
    data: {
      appName: 'Friday Football',
      appIcon: '⚽',
      players: [],
      weeks: [],
    },
  });
  assertCondition(pickupGroup.type === 'pickup', 'Created pickup group should be typed as pickup.');
  assertCondition(pickupGroup.data.appName === 'Friday Football', 'Pickup group should retain app name.');

  const competitiveDefaults = normaliseCompetitiveData(null);
  assertCondition(Array.isArray(competitiveDefaults.squad), 'Competitive defaults should include a squad array.');
  assertCondition(Array.isArray(competitiveDefaults.matches), 'Competitive defaults should include a matches array.');

  const linkedCompetitiveData = normaliseCompetitiveData({
    teamName: 'Linked Team',
    squad: [{ id: 1, name: 'Omar', defaultPosition: 'attacker' }],
    matches: [{
      id: 'm1',
      date: '2026-04-01',
      opponent: 'Rivals',
      teamScore: 2,
      opponentScore: 1,
      playerEntries: [{ playerId: 1, goals: 1, assists: 1, rating: 8.4 }],
    }],
  });
  assertCondition(linkedCompetitiveData.matches[0].playerEntries.length === 1, 'Competitive matches should preserve linked player entries.');

  const linkedSummary = buildCompetitivePlayerSummary(linkedCompetitiveData.matches);
  assertCondition(linkedSummary['1']?.goals === 1, 'Competitive player summary should count linked goals.');
  assertCondition(linkedSummary['1']?.assists === 1, 'Competitive player summary should count linked assists.');

  const competition = createCompetitiveCompetition({ format: '7v7', name: 'Summer 7s' });
  assertCondition(competition.format === '7v7', 'Competitive competitions should preserve format.');
  assertCondition(competition.seasons.length === 1, 'Competitive competitions should create a default season.');

  const competitiveTeam = createCompetitiveTeam({
    name: 'Test Team',
    badge: '🛡️',
    data: {
      teamName: 'Test Team',
      teamBadge: '🛡️',
      squad: [],
      matches: [],
    },
  });
  assertCondition(competitiveTeam.type === 'competitive', 'Created competitive workspace should be typed as competitive.');
  assertCondition(competitiveTeam.data.teamName === 'Test Team', 'Competitive workspace should retain team name.');

  const normalisedStore = normaliseWorkspaceStore({
    hasSeenWelcome: true,
    currentSection: 'pickup',
    selectedWorkspace: { type: 'pickup', id: pickupGroup.id },
    pickupGroups: [pickupGroup],
    competitiveTeams: [competitiveTeam],
  });
  assertCondition(normalisedStore.pickupGroups.length === 1, 'Workspace store should preserve pickup groups.');
  assertCondition(normalisedStore.competitiveTeams.length === 1, 'Workspace store should preserve competitive teams.');
  assertCondition(normalisedStore.selectedWorkspace?.id === pickupGroup.id, 'Workspace store should preserve selected workspace when valid.');

  return {
    ok: true,
    checkedAt: new Date().toISOString(),
  };
}

export { runWorkspaceDiagnostics };

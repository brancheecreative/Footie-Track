const MAX_WORKSPACE_HISTORY = 10;

function createWorkspaceHistoryEntry(present) {
  return {
    past: [],
    present,
    presentSerialized: JSON.stringify(present),
    future: [],
  };
}

function seedWorkspaceHistoryEntry(historyMap, key, present) {
  if (!key) return historyMap;
  const serialized = JSON.stringify(present);
  const existing = historyMap[key];

  if (!existing) {
    return {
      ...historyMap,
      [key]: createWorkspaceHistoryEntry(present),
    };
  }

  if (existing.presentSerialized === serialized) {
    return historyMap;
  }

  if (existing.past.length === 0 && existing.future.length === 0) {
    return {
      ...historyMap,
      [key]: createWorkspaceHistoryEntry(present),
    };
  }

  return historyMap;
}

function commitWorkspaceHistory(historyMap, key, nextPresent) {
  if (!key) return historyMap;
  const serialized = JSON.stringify(nextPresent);
  const existing = historyMap[key];

  if (!existing) {
    return {
      ...historyMap,
      [key]: createWorkspaceHistoryEntry(nextPresent),
    };
  }

  if (existing.presentSerialized === serialized) {
    return historyMap;
  }

  const nextPast = [...existing.past, existing.present].slice(-MAX_WORKSPACE_HISTORY);

  return {
    ...historyMap,
    [key]: {
      past: nextPast,
      present: nextPresent,
      presentSerialized: serialized,
      future: [],
    },
  };
}

function undoWorkspaceHistory(historyMap, key) {
  const existing = key ? historyMap[key] : null;
  if (!existing || existing.past.length === 0) {
    return { historyMap, nextPresent: null, changed: false };
  }

  const nextPresent = existing.past[existing.past.length - 1];
  return {
    changed: true,
    nextPresent,
    historyMap: {
      ...historyMap,
      [key]: {
        past: existing.past.slice(0, -1),
        present: nextPresent,
        presentSerialized: JSON.stringify(nextPresent),
        future: [existing.present, ...existing.future],
      },
    },
  };
}

function redoWorkspaceHistory(historyMap, key) {
  const existing = key ? historyMap[key] : null;
  if (!existing || existing.future.length === 0) {
    return { historyMap, nextPresent: null, changed: false };
  }

  const nextPresent = existing.future[0];
  return {
    changed: true,
    nextPresent,
    historyMap: {
      ...historyMap,
      [key]: {
        past: [...existing.past, existing.present],
        present: nextPresent,
        presentSerialized: JSON.stringify(nextPresent),
        future: existing.future.slice(1),
      },
    },
  };
}

export {
  commitWorkspaceHistory,
  createWorkspaceHistoryEntry,
  MAX_WORKSPACE_HISTORY,
  redoWorkspaceHistory,
  seedWorkspaceHistoryEntry,
  undoWorkspaceHistory,
};

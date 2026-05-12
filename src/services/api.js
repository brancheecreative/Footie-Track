// ─────────────────────────────────────────────────────────────────────
// services/api.js  —  localStorage persistence layer
// ─────────────────────────────────────────────────────────────────────

const LS_KEY = "friday-football-data-clean";

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

function saveToStorage(players, weeks, appName, appIcon, gameDays, missedWeekReasons, playerAbsences) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ players, weeks, appName, appIcon, gameDays, missedWeekReasons, playerAbsences }));
  } catch (e) {
    console.warn("Friday Football: save failed — localStorage may be full.", e);
  }
}

export { LS_KEY, loadFromStorage, saveToStorage };

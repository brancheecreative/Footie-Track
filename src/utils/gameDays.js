import { formatDateKey, parseDateKey } from './date';

const UK_BANK_HOLIDAYS = new Set([
  "01-01","12-25","12-26",
  "2020-04-10","2020-04-13","2020-05-08","2020-05-25","2020-08-31",
  "2021-04-02","2021-04-05","2021-05-03","2021-05-31","2021-08-30",
  "2022-04-15","2022-04-18","2022-05-02","2022-06-02","2022-06-03","2022-08-29","2022-09-19",
  "2023-04-07","2023-04-10","2023-05-01","2023-05-08","2023-05-29","2023-08-28",
  "2024-03-29","2024-04-01","2024-05-06","2024-05-27","2024-08-26",
  "2025-04-18","2025-04-21","2025-05-05","2025-05-26","2025-08-25",
  "2026-04-03","2026-04-06","2026-05-04","2026-05-25","2026-08-31",
  "2027-03-26","2027-03-29","2027-05-03","2027-05-31","2027-08-30",
  "2028-04-14","2028-04-17","2028-05-01","2028-05-29","2028-08-28",
  "2029-03-30","2029-04-02","2029-05-07","2029-05-28","2029-08-27",
  "2030-04-19","2030-04-22","2030-05-06","2030-05-27","2030-08-26",
]);

function isNearBankHoliday(dateStr) {
  const date = parseDateKey(dateStr);
  if (!date) return null;

  for (let offset = -3; offset <= 3; offset++) {
    const check = new Date(date);
    check.setDate(check.getDate() + offset);

    const mmdd = `${String(check.getMonth() + 1).padStart(2, "0")}-${String(check.getDate()).padStart(2, "0")}`;
    const full = formatDateKey(check);

    if (UK_BANK_HOLIDAYS.has(mmdd) || UK_BANK_HOLIDAYS.has(full)) {
      if (mmdd === "12-25" || mmdd === "12-26") return "Christmas";
      if (mmdd === "01-01") return "New Year";
      if (full.endsWith("-05-08") && full.startsWith("2020")) return "VE Day";
      if (full.endsWith("-06-02") || full.endsWith("-06-03")) return "Jubilee";
      if (full.endsWith("-09-19") && full.startsWith("2022")) return "State Funeral";
      const month = check.getMonth() + 1;
      if (month === 3 || month === 4) return "Easter";
      if (month === 5) return "May Bank Holiday";
      if (month === 8) return "Summer Bank Holiday";
      return "Bank Holiday";
    }
  }

  return null;
}

function getExpectedGameDays(gameDays, weeks) {
  if (!gameDays || gameDays.length === 0) return [];

  const allDates = weeks
    .filter(w => !w.isSeason && w.date)
    .map(w => w.date)
    .sort();

  if (allDates.length === 0) return [];

  const startDate = parseDateKey(allDates[0]);
  if (!startDate) return [];

  startDate.setDate(startDate.getDate() - startDate.getDay());

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const expected = [];
  const cursor = new Date(startDate);

  while (cursor <= today) {
    if (gameDays.includes(cursor.getDay())) {
      expected.push(formatDateKey(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return expected;
}

function getMissedGameDays(gameDays, weeks, missedWeekReasons = {}) {
  const expected = getExpectedGameDays(gameDays, weeks);
  if (!expected.length) return [];

  const recordedDates = new Set(
    weeks.filter(w => !w.isSeason && w.date).map(w => w.date)
  );

  return expected.filter(date => {
    const parsed = parseDateKey(date);
    if (!parsed) return false;

    for (let offset = -2; offset <= 2; offset++) {
      const check = new Date(parsed);
      check.setDate(check.getDate() + offset);
      if (recordedDates.has(formatDateKey(check))) return false;
    }

    return true;
  }).map(date => ({
    date,
    reason: missedWeekReasons[date]?.reason || null,
    note: missedWeekReasons[date]?.note || "",
    dismissed: missedWeekReasons[date]?.dismissed || false,
    nearHoliday: isNearBankHoliday(date),
    autoReason: isNearBankHoliday(date) ? "holiday" : null,
  }));
}

function getNextGameDay(gameDays, weeks) {
  if (!gameDays || gameDays.length === 0) return null;

  const recorded = weeks
    .filter(w => !w.isSeason && w.date)
    .map(w => w.date)
    .sort();

  const lastDate = recorded.length > 0 ? parseDateKey(recorded[recorded.length - 1]) : new Date();
  if (!lastDate) return null;

  lastDate.setHours(12, 0, 0, 0);
  lastDate.setDate(lastDate.getDate() + 1);

  for (let i = 0; i < 14; i++) {
    if (gameDays.includes(lastDate.getDay())) {
      return formatDateKey(lastDate);
    }
    lastDate.setDate(lastDate.getDate() + 1);
  }

  return null;
}

export {
  UK_BANK_HOLIDAYS,
  getExpectedGameDays,
  getMissedGameDays,
  getNextGameDay,
  isNearBankHoliday,
};

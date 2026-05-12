import React, { useState } from 'react';
import { formatDateKey, todayDateKey } from '../utils/date';

function ImportWeeksModal({ players, onImport, onClose }) {
  const [mode, setMode] = useState('weekly');
  const [inputMode, setInput] = useState('paste');
  const [raw, setRaw] = useState('');
  const [preview, setPreview] = useState(null);
  const [skipped, setSkipped] = useState([]);
  const [error, setError] = useState('');
  const importYear = new Date().getFullYear();
  const [seasonYear, setSeasonYear] = useState(importYear - 1);

  const norm = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const fieldKeywords = {
    date: ['week', 'date', 'matchdate', 'gamedate', 'weekdate'],
    player: ['player', 'name', 'playername', 'participant'],
    goals: ['goals', 'goal', 'goalsscored', 'scored'],
    assists: ['assists', 'assist', 'assisted'],
    teamGoals: ['teamgoals', 'teamgoal', 'totalgoals', 'totalteamgoals', 'teamtotal', 'goalsforteam'],
    team: ['team', 'colour', 'color', 'side', 'teamcolour', 'teamcolor', 'teamside'],
    teamSideRaw: ['playersonteam', 'playeronteam', 'teamsize', 'equalmore', 'moreless'],
    errLeadToGoal: ['error', 'err', 'errlead', 'errorlead', 'errleadtogoal', 'errorleadingtogo', 'errorsleadingtogoal'],
    defBlock: ['block', 'defblock', 'goalblock', 'defgoalblock', 'certaingoalblock', 'goalsaved', 'blockedgoal'],
    matchWinGoal: ['wingoal', 'gamewin', 'matchwing', 'matchwingoal', 'gamewinggoal', 'winninggol', 'matchwinning', 'goldgoal', 'wingoldgoal'],
    flairMoment: ['flair', 'flairmoment', 'flairassist', 'flairgoal', 'flairplay'],
    assessment: ['assessment', 'assesment', 'assessm', 'gameassesment', 'gameassessment', 'playerratng', 'playerrating', 'gamerating', 'gameassess', 'ratng'],
    teamResult: ['teamresult', 'result', 'gameresult', 'outcome'],
    notes: ['note', 'notes', 'comment', 'comments', 'description'],
    position: ['position', 'pos', 'role'],
    absence: ['absence', 'absent', 'missing', 'away'],
    gamesPlayed: ['games', 'gamesplayed', 'gameplayed', 'appearances', 'played', 'matches', 'matchesplayed'],
  };
  const assessmentMap = {
    belowaverage: 'Below Average', below: 'Below Average', poor: 'Below Average', bad: 'Below Average', terrible: 'Below Average',
    average: 'Average', avg: 'Average', ok: 'Average', okay: 'Average', fine: 'Average', mid: 'Average',
    good: 'Good', decent: 'Good', solid: 'Good', nice: 'Good',
    topperformance: 'Top Performance', top: 'Top Performance', toperformance: 'Top Performance', great: 'Top Performance',
    bestonteam: 'Best on team', best: 'Best on team', bot: 'Best on team', bestplayer: 'Best on team', topplayer: 'Best on team',
    playerofgame: 'Player of game', potm: 'Player of game', motm: 'Player of game', playerofmatch: 'Player of game', manofmatch: 'Player of game', mom: 'Player of game',
  };

  const findCol = (headers, field) => {
    const keywords = fieldKeywords[field] || [];
    for (let index = 0; index < headers.length; index += 1) {
      const header = norm(headers[index]);
      if (keywords.includes(header)) return index;
    }
    for (let index = 0; index < headers.length; index += 1) {
      const header = norm(headers[index]);
      if (keywords.some((keyword) => header.includes(keyword) || keyword.includes(header))) return index;
    }
    return undefined;
  };

  const normaliseAssessment = (value) => {
    if (value === null || value === undefined || String(value).trim() === '') return 'Average';
    return assessmentMap[norm(String(value))] || 'Average';
  };

  const normalisePosition = (value) => {
    if (!value) return null;
    const key = norm(String(value));
    if (key.includes('attack') || key.includes('striker') || key.includes('forward') || key === 'atk' || key === 'fwd') return 'attacker';
    if (key.includes('play') || key.includes('mid') || key === 'cam' || key === 'cm' || key === 'mkr') return 'playmaker';
    if (key.includes('def') || key.includes('back') || key === 'cb' || key === 'lb' || key === 'rb') return 'defender';
    return null;
  };

  const normaliseTeam = (value) => {
    if (!value) return null;
    const key = norm(String(value));
    if (key.includes('red') || key === 'r' || key === '1') return 'red';
    if (key.includes('blue') || key === 'b' || key === '2') return 'blue';
    return null;
  };

  const normaliseDate = (value) => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    let text = String(value).trim();
    const numeric = Number.parseFloat(text);
    if (!Number.isNaN(numeric) && numeric > 40000 && numeric < 60000) {
      return formatDateKey(new Date(Math.round((numeric - 25569) * 86400 * 1000)));
    }
    if (text.includes('T')) text = text.split('T')[0];
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(text)) {
      const [year, month, day] = text.split('-').map(Number);
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    const dmyMatch = text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (dmyMatch) {
      let [, day, month, year] = dmyMatch.map(Number);
      if (year < 100) year += 2000;
      if (day <= 12 && month > 12) [day, month] = [month, day];
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    const namedMatch = text.match(/(\d{1,2})\s+(\w+)\s+(\d{4})/);
    if (namedMatch) {
      const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
      const month = months[namedMatch[2].slice(0, 3).toLowerCase()];
      if (month) return `${namedMatch[3]}-${String(month).padStart(2, '0')}-${String(namedMatch[1]).padStart(2, '0')}`;
    }
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : formatDateKey(parsed);
  };

  const matchPlayer = (name) => {
    if (!name) return null;
    const candidate = norm(name);
    return players.find((player) => {
      const playerName = norm(player.name);
      return playerName === candidate || playerName.startsWith(candidate.slice(0, 4)) || candidate.startsWith(playerName.slice(0, 4)) || playerName.includes(candidate) || candidate.includes(playerName);
    }) || null;
  };

  const getNum = (row, index, fallback = 0) => {
    if (index === undefined || index === null) return fallback;
    const value = row[index];
    if (value === null || value === undefined || String(value).trim() === '') return fallback;
    const parsed = Number.parseFloat(String(value).replace(/[^0-9.\-]/g, ''));
    return Number.isNaN(parsed) ? fallback : parsed;
  };

  const parseWeekly = (rows, headers) => {
    const columnIndex = {};
    Object.keys(fieldKeywords).forEach((field) => { columnIndex[field] = findCol(headers, field); });
    const missing = [];
    if (columnIndex.date === undefined) missing.push('Week/Date');
    if (columnIndex.player === undefined) missing.push('Player');
    if (missing.length > 0) {
      setError(`Could not find: ${missing.join(', ')}.\n\nYour headers: ${headers.map((header) => `"${header}"`).join(', ')}`);
      return null;
    }

    const byDate = {};
    const skippedRows = [];
    const normaliseTeamSide = (value) => {
      if (!value) return 'Equal';
      const key = norm(String(value));
      if (key.includes('more') || key.includes('extra')) return 'More';
      if (key.includes('less') || key.includes('fewer') || key.includes('short')) return 'Less';
      return 'Equal';
    };
    const normaliseTeamResult = (value) => {
      if (!value) return null;
      const key = norm(String(value));
      if (key.includes('win') || key.includes('won')) return 'Win';
      if (key.includes('loss') || key.includes('lost') || key.includes('defeat')) return 'Loss';
      if (key.includes('draw') || key.includes('tie')) return 'Draw';
      return null;
    };

    rows.forEach((row, rowIndex) => {
      if (row.every((cell) => !cell || String(cell).trim() === '')) return;
      const rawDate = columnIndex.date !== undefined ? row[columnIndex.date] : null;
      const date = normaliseDate(rawDate);
      const rawName = columnIndex.player !== undefined ? row[columnIndex.player] : null;
      if (!date) {
        if (rawDate) skippedRows.push(`Row ${rowIndex + 2}: date "${rawDate}" could not be parsed`);
        return;
      }
      if (!rawName || String(rawName).trim() === '') return;
      const absenceValue = columnIndex.absence !== undefined ? row[columnIndex.absence] : null;
      if (absenceValue && norm(String(absenceValue)).includes('away')) return;
      if (absenceValue && norm(String(absenceValue)).includes('notenough')) return;

      const player = matchPlayer(rawName);
      if (!player) {
        skippedRows.push(`Row ${rowIndex + 2}: player "${rawName}" not found in squad`);
        return;
      }
      if (!byDate[date]) byDate[date] = { date, players: [] };

      const explicitResult = columnIndex.teamResult !== undefined ? normaliseTeamResult(row[columnIndex.teamResult]) : null;
      byDate[date].players.push({
        playerId: player.id,
        goals: getNum(row, columnIndex.goals),
        assists: getNum(row, columnIndex.assists),
        teamGoals: getNum(row, columnIndex.teamGoals),
        errLeadToGoal: getNum(row, columnIndex.errLeadToGoal),
        defBlock: getNum(row, columnIndex.defBlock),
        matchWinGoal: getNum(row, columnIndex.matchWinGoal),
        flairMoment: getNum(row, columnIndex.flairMoment),
        assessment: normaliseAssessment(columnIndex.assessment !== undefined ? row[columnIndex.assessment] : null),
        team: normaliseTeam(columnIndex.team !== undefined ? row[columnIndex.team] : null),
        teamSide: normaliseTeamSide(columnIndex.teamSideRaw !== undefined ? row[columnIndex.teamSideRaw] : null),
        position: player.defaultPosition,
        teamResult: explicitResult || 'Draw',
        _explicitResult: explicitResult,
        notes: columnIndex.notes !== undefined ? (row[columnIndex.notes] || '') : '',
      });
    });

    const weeks = Object.values(byDate).map((week) => {
      const redGoals = week.players.filter((player) => player.team === 'red').map((player) => player.teamGoals).filter((value) => value > 0);
      const blueGoals = week.players.filter((player) => player.team === 'blue').map((player) => player.teamGoals).filter((value) => value > 0);
      const redScore = redGoals.length > 0 ? Math.max(...redGoals) : null;
      const blueScore = blueGoals.length > 0 ? Math.max(...blueGoals) : null;
      const hasScore = redScore !== null || blueScore !== null;

      week.players.forEach((player) => {
        if (player._explicitResult) {
          player.teamResult = player._explicitResult;
        } else if (hasScore && player.team) {
          const ownGoals = player.team === 'red' ? (redScore || 0) : (blueScore || 0);
          const oppositionGoals = player.team === 'red' ? (blueScore || 0) : (redScore || 0);
          player.teamResult = ownGoals > oppositionGoals ? 'Win' : ownGoals < oppositionGoals ? 'Loss' : 'Draw';
        } else {
          player.teamResult = null;
        }
        delete player._explicitResult;
      });

      return { ...week, redScore, blueScore, id: `import_${week.date}_${Math.random().toString(36).slice(2, 6)}` };
    }).sort((left, right) => left.date.localeCompare(right.date));

    return { weeks, skippedRows };
  };

  const parseTotals = (rows, headers) => {
    const columnIndex = {};
    Object.keys(fieldKeywords).forEach((field) => { columnIndex[field] = findCol(headers, field); });
    if (columnIndex.player === undefined) {
      setError(`Could not find a Player column.\n\nYour headers: ${headers.map((header) => `"${header}"`).join(', ')}`);
      return null;
    }

    const entries = [];
    const skippedRows = [];
    rows.forEach((row, rowIndex) => {
      if (row.every((cell) => !cell || String(cell).trim() === '')) return;
      const rawName = row[columnIndex.player];
      const player = matchPlayer(rawName);
      if (!player) {
        if (rawName) skippedRows.push(`Row ${rowIndex + 2}: "${rawName}" not found in squad`);
        return;
      }
      entries.push({
        player,
        goals: getNum(row, columnIndex.goals),
        assists: getNum(row, columnIndex.assists),
        games: getNum(row, columnIndex.gamesPlayed, 1),
        assessment: normaliseAssessment(columnIndex.assessment !== undefined ? row[columnIndex.assessment] : null),
        notes: columnIndex.notes !== undefined ? (row[columnIndex.notes] || '') : '',
        position: columnIndex.position !== undefined ? normalisePosition(row[columnIndex.position]) : null,
      });
    });
    return { entries, skippedRows };
  };

  const parseText = (text, parseMode) => {
    setError('');
    const lines = text.trim().split('\n').map((line) => line.trimEnd()).filter((line) => line.trim() !== '');
    if (lines.length < 2) {
      setError('Need at least a header row and one data row.');
      return;
    }

    const firstLine = lines[0];
    const separator = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';
    const headers = firstLine.split(separator).map((header) => header.replace(/^["'\s]+|["'\s]+$/g, '').trim());
    const rows = lines.slice(1).map((line) => line.split(separator).map((cell) => cell.replace(/^["'\s]+|["'\s]+$/g, '').trim() || null));

    if (parseMode === 'weekly') {
      const result = parseWeekly(rows, headers);
      if (!result) return;
      if (result.weeks.length === 0) {
        setError(`No valid weeks found.\n\nSkipped: ${result.skippedRows.slice(0, 5).join('\n') || 'All rows were blank or unmatched.'}`);
        return;
      }
      setSkipped(result.skippedRows);
      setPreview({ type: 'weekly', data: result.weeks });
      return;
    }

    const result = parseTotals(rows, headers);
    if (!result) return;
    if (result.entries.length === 0) {
      setError('No players matched. Check that player names match your squad.');
      return;
    }
    setSkipped(result.skippedRows);
    setPreview({ type: 'totals', data: result.entries });
  };

  const handleFile = (file) => {
    if (!file) return;
    setError('');
    const extension = file.name.split('.').pop().toLowerCase();
    if (extension === 'csv') {
      const reader = new FileReader();
      reader.onload = (event) => parseText(event.target.result, mode);
      reader.readAsText(file);
      return;
    }
    setError('Please export the spreadsheet as CSV first, then upload that file.');
  };

  const doImport = () => {
    if (!preview) return;
    if (preview.type === 'weekly') {
      onImport(preview.data);
      onClose();
      return;
    }

    onImport([{
      id: `season_import_${Date.now()}`,
      isSeason: true,
      seasonLabel: String(seasonYear),
      date: todayDateKey(),
      players: preview.data.map((entry) => ({
        playerId: entry.player.id,
        gamesInEntry: entry.games,
        goals: entry.goals,
        assists: entry.assists,
        teamGoals: 0,
        errLeadToGoal: 0,
        defBlock: 0,
        matchWinGoal: 0,
        flairMoment: 0,
        assessment: 'Average',
        team: null,
        teamResult: null,
        teamSide: 'Equal',
        position: entry.position || entry.player.defaultPosition,
      })),
    }]);
    onClose();
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ background: 'linear-gradient(135deg,#0f0f1a,#141428)', border: '1px solid rgba(255,215,0,0.25)', borderRadius: 20, padding: 28, maxWidth: 700, width: '100%', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: '#ffd700', letterSpacing: 3, marginBottom: 6 }}>IMPORT DATA</div>

        {!preview && (
          <>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>WHAT ARE YOU IMPORTING?</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { value: 'weekly', label: 'Weekly match data', description: 'One row per player per game week' },
                  { value: 'totals', label: 'Season totals', description: 'One row per player, just goals, assists, and games' },
                ].map((option) => (
                  <button key={option.value} onClick={() => setMode(option.value)} style={{ flex: 1, padding: '12px 10px', borderRadius: 12, border: 'none', cursor: 'pointer', textAlign: 'left', background: mode === option.value ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.04)', outline: mode === option.value ? '2px solid rgba(255,215,0,0.5)' : 'none' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: mode === option.value ? '#ffd700' : '#aaa' }}>{option.label}</div>
                    <div style={{ fontSize: 11, color: '#666', marginTop: 3 }}>{option.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {mode === 'totals' && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>WHICH SEASON IS THIS DATA FROM?</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 0, background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 10, overflow: 'hidden', width: 'fit-content' }}>
                  <button onClick={() => setSeasonYear((year) => year - 1)} style={{ padding: '10px 16px', background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>&lsaquo;</button>
                  <input type="number" value={seasonYear} onChange={(event) => setSeasonYear(Number(event.target.value) || seasonYear)} style={{ width: 80, background: 'none', border: 'none', color: '#ffd700', fontSize: 22, fontWeight: 900, textAlign: 'center', fontFamily: "'Bebas Neue',cursive", outline: 'none' }} />
                  <button onClick={() => setSeasonYear((year) => year + 1)} style={{ padding: '10px 16px', background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>&rsaquo;</button>
                </div>
              </div>
            )}

            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 11, color: '#666', lineHeight: 1.7 }}>
              <div style={{ color: '#aaa', fontWeight: 700, marginBottom: 4 }}>COLUMN MATCHING - flexible, not exact</div>
              {mode === 'weekly'
                ? <span><span style={{ color: '#fff' }}>Week/Date</span> · <span style={{ color: '#fff' }}>Player</span> · Goals · Assists · Team Goals · Team Colour · Error Lead · Goal Block · Win Goal · Flair · Assessment · Notes</span>
                : <span><span style={{ color: '#fff' }}>Player</span> · Goals · Assists · <span style={{ color: '#fff' }}>Games</span> · Position · Assessment</span>}
              <div style={{ marginTop: 4 }}>Missing columns are okay. Those stats just will not be imported.</div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {[{ value: 'paste', label: 'Paste from Sheets' }, { value: 'file', label: 'Upload CSV' }].map((option) => (
                <button key={option.value} onClick={() => setInput(option.value)} style={{ flex: 1, padding: '9px 0', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, background: inputMode === option.value ? 'rgba(255,215,0,0.12)' : 'rgba(255,255,255,0.04)', color: inputMode === option.value ? '#ffd700' : '#666', outline: inputMode === option.value ? '2px solid rgba(255,215,0,0.4)' : 'none' }}>{option.label}</button>
              ))}
            </div>

            {inputMode === 'paste' && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>Copy the range including headers from your sheet, then paste it below.</div>
                <textarea value={raw} onChange={(event) => setRaw(event.target.value)} placeholder={'Week\tPlayers\tGoals\tAssists\tTeam goals\n2025-03-07\tOmar\t3\t2\t7'} style={{ width: '100%', height: 140, background: 'rgba(255,255,255,0.05)', border: '1px solid #333', borderRadius: 10, padding: '12px 14px', color: '#fff', fontSize: 12, fontFamily: 'monospace', resize: 'vertical', boxSizing: 'border-box' }} />
                <button onClick={() => parseText(raw, mode)} style={{ marginTop: 8, padding: '9px 22px', background: 'rgba(255,215,0,0.15)', border: '1px solid rgba(255,215,0,0.4)', borderRadius: 10, color: '#ffd700', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>Parse</button>
              </div>
            )}

            {inputMode === 'file' && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>Upload a CSV file exported from your spreadsheet.</div>
                <input type="file" accept=".csv" onChange={(event) => handleFile(event.target.files[0])} style={{ color: '#aaa', fontSize: 13 }} />
              </div>
            )}

            {error && (
              <div style={{ color: '#f44336', fontSize: 12, background: 'rgba(244,67,54,0.08)', border: '1px solid rgba(244,67,54,0.3)', borderRadius: 10, padding: '10px 14px', marginBottom: 12, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{error}</div>
            )}

            <button onClick={onClose} style={{ padding: '10px 20px', background: 'none', border: '1px solid #333', borderRadius: 10, color: '#888', cursor: 'pointer' }}>Cancel</button>
          </>
        )}

        {preview && (
          <div>
            <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 18, color: '#81c784', letterSpacing: 2, marginBottom: 4 }}>
              READY TO IMPORT {preview.type === 'weekly' ? `${preview.data.length} SESSIONS` : `${preview.data.length} PLAYERS - ${seasonYear} SEASON`}
            </div>
            {skipped.length > 0 && (
              <div style={{ background: 'rgba(255,183,0,0.08)', border: '1px solid rgba(255,183,0,0.2)', borderRadius: 10, padding: '8px 12px', marginBottom: 12, fontSize: 11, color: '#ffb74d' }}>
                {skipped.length} rows skipped: {skipped.slice(0, 3).join(' · ')}{skipped.length > 3 ? ` · +${skipped.length - 3} more` : ''}
              </div>
            )}

            <div style={{ maxHeight: 360, overflowY: 'auto', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {preview.type === 'weekly' && preview.data.map((week, index) => (
                <div key={index} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: '10px 14px' }}>
                  <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 14, color: '#ffd700', marginBottom: 6 }}>{week.date}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {week.players.map((weekPlayer, weekIndex) => {
                      const player = players.find((entry) => entry.id === weekPlayer.playerId);
                      return (
                        <div key={weekIndex} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '5px 10px', fontSize: 11, display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span>{player?.emoji}</span>
                          <span style={{ fontWeight: 700 }}>{player?.name}</span>
                          <span style={{ color: '#888' }}>G {weekPlayer.goals} A {weekPlayer.assists}</span>
                          {weekPlayer.teamGoals > 0 && <span style={{ color: '#555' }}>/ {weekPlayer.teamGoals}</span>}
                          {weekPlayer.team && <span>{weekPlayer.team === 'red' ? 'R' : 'B'}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {preview.type === 'totals' && preview.data.map((entry, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: '10px 14px' }}>
                  <span style={{ fontSize: 24 }}>{entry.player.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{entry.player.name}</div>
                    <div style={{ fontSize: 12, color: '#888' }}>G {entry.goals} · A {entry.assists} · Games {entry.games}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setPreview(null); setError(''); setSkipped([]); }} style={{ flex: 1, padding: 12, background: 'none', border: '1px solid #333', borderRadius: 10, color: '#888', cursor: 'pointer' }}>Back</button>
              <button onClick={doImport} style={{ flex: 2, padding: 12, background: 'linear-gradient(135deg,#81c784,#4caf50)', border: 'none', borderRadius: 10, color: '#000', fontWeight: 800, cursor: 'pointer', fontFamily: "'Bebas Neue',cursive", fontSize: 18, letterSpacing: 2 }}>
                IMPORT {preview.type === 'weekly' ? `${preview.data.length} SESSIONS` : `${preview.data.length} PLAYERS`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { ImportWeeksModal };

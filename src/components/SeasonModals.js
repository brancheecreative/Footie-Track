// ─────────────────────────────────────────────────────────────────────
// components/SeasonModals.js  —  EditSeasonModal, AddSeasonModal
// ─────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { POS_META, ASSESSMENTS } from '../constants';
import { POSITIONS, calcSeasonRating } from '../utils/helpers';
import { todayDateKey } from '../utils/date';

function EditSeasonModal({ week, players, onSave, onClose }) {
  const [label, setLabel]   = useState(week.seasonLabel || "");
  const [entries, setEntries] = useState(
    week.players.map(wp => ({
      playerId:    wp.playerId,
      games:       String(wp.gamesInEntry || 1),
      // blank = untracked; null stored value → show as blank
      goals:       wp.goals === null || wp.goals === undefined ? "" : String(wp.goals),
      assists:     wp.assists === null || wp.assists === undefined ? "" : String(wp.assists),
      position:    wp.position || players.find(p=>p.id===wp.playerId)?.defaultPosition || "attacker",
      untracked:   wp.untracked || false,
    }))
  );

  const upd = (pid, f, v) => setEntries(es => es.map(e => e.playerId===pid ? {...e,[f]:v} : e));
  const removeEntry = (pid) => setEntries(es => es.filter(e => e.playerId !== pid));
  const addPlayer = (pid) => {
    const p = players.find(x=>x.id===pid);
    if (!p || entries.find(e=>e.playerId===pid)) return;
    setEntries(es => [...es, {
      playerId: pid, games:"1", goals:"", assists:"",
      position: p.defaultPosition || "attacker", untracked: false
    }]);
  };

  // Can save if label set and every entry has games > 0
  const canSave = label.trim() && entries.every(e => e.games !== "" && +e.games > 0);

  const save = () => {
    onSave({
      ...week,
      seasonLabel: label.trim(),
      players: entries.map(e => ({
        ...week.players.find(wp=>wp.playerId===e.playerId),
        playerId:     e.playerId,
        gamesInEntry: +e.games || 1,
        // blank = null (untracked), not 0
        goals:        e.goals === "" ? null : +e.goals,
        assists:      e.assists === "" ? null : +e.assists,
        position:     e.position,
        untracked:    e.goals === "" && e.assists === "",
        // neutral defaults for fields not in season entries
        teamGoals:0, errLeadToGoal:0, defBlock:0, matchWinGoal:0,
        flairMoment:0, assessment:"Average", team:null, teamResult:null, teamSide:"Equal",
      })),
    });
    onClose();
  };

  const unaddedPlayers = players.filter(p => !entries.find(e=>e.playerId===p.id));

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:1001,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(171,71,188,0.4)",borderRadius:20,padding:28,maxWidth:560,width:"100%",maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#ce93d8",letterSpacing:3,marginBottom:20}}>EDIT SEASON STATS</div>

        {/* Label */}
        <div style={{marginBottom:18}}>
          <label style={{color:"#888",fontSize:12,display:"block",marginBottom:6}}>SEASON LABEL</label>
          <input value={label} onChange={e=>setLabel(e.target.value)}
            style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:15,boxSizing:"border-box"}}/>
        </div>

        {/* Per-player entries */}
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:16}}>
          {entries.map(e=>{
            const p = players.find(x=>x.id===e.playerId);
            if (!p) return null;
            const hasGoals   = e.goals !== "" && e.goals !== null;
            const hasAssists = e.assists !== "" && e.assists !== null;
            const gpg = hasGoals && e.games && +e.games > 0 ? ((+e.goals)/(+e.games)).toFixed(2) : null;
            const apg = hasAssists && e.games && +e.games > 0 ? ((+e.assists)/(+e.games)).toFixed(2) : null;
            const previewRating = gpg !== null ? calcSeasonRating(+gpg, apg ? +apg : 0) : null;
            const isUntracked = !hasGoals && !hasAssists;
            return (
              <div key={e.playerId} style={{
                background: isUntracked ? "rgba(255,255,255,0.03)" : "rgba(171,71,188,0.07)",
                border:`1px solid ${isUntracked?"rgba(255,255,255,0.08)":"rgba(171,71,188,0.2)"}`,
                borderRadius:12,padding:"12px 14px"
              }}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:20,opacity:isUntracked?0.4:1}}>{p.emoji}</span>
                    <div>
                      <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:16,color:isUntracked?"#555":"#ce93d8",letterSpacing:2}}>{p.name}</span>
                      {isUntracked && <div style={{fontSize:10,color:"#555"}}>Appearance only — games counted, no stats</div>}
                    </div>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    {previewRating !== null && (
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:18,fontWeight:900,color:"#fff",fontFamily:"'Bebas Neue',cursive"}}>{previewRating}</div>
                        <div style={{fontSize:9,color:"#555"}}>RTG</div>
                      </div>
                    )}
                    <button onClick={()=>removeEntry(e.playerId)} title="Remove from this season"
                      style={{background:"rgba(244,67,54,0.1)",border:"1px solid rgba(244,67,54,0.25)",borderRadius:7,padding:"4px 8px",cursor:"pointer",color:"#f44336",fontSize:11}}>✕</button>
                  </div>
                </div>
                <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"flex-end"}}>
                  {/* Games — always required */}
                  <div style={{display:"flex",flexDirection:"column",gap:3}}>
                    <label style={{fontSize:10,color:"#888",fontWeight:700}}>🎮 Games <span style={{color:"#f44336"}}>*</span></label>
                    <input type="number" min="1" value={e.games} onChange={ev=>upd(e.playerId,"games",ev.target.value)}
                      style={{width:60,background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:8,padding:"7px",color:"#fff",fontSize:15,textAlign:"center"}}/>
                  </div>
                  {/* Goals — blank = untracked */}
                  <div style={{display:"flex",flexDirection:"column",gap:3}}>
                    <label style={{fontSize:10,color:"#888",fontWeight:700}}>⚽ Goals <span style={{color:"#555",fontWeight:400,fontSize:9}}>blank=untracked</span></label>
                    <input type="number" min="0" value={e.goals} onChange={ev=>upd(e.playerId,"goals",ev.target.value)}
                      placeholder="—"
                      style={{width:60,background:"rgba(255,255,255,0.07)",border:`1px solid ${hasGoals?"#333":"rgba(255,255,255,0.05)"}`,borderRadius:8,padding:"7px",color:hasGoals?"#fff":"#444",fontSize:15,textAlign:"center"}}/>
                  </div>
                  {/* Assists — blank = untracked */}
                  <div style={{display:"flex",flexDirection:"column",gap:3}}>
                    <label style={{fontSize:10,color:"#888",fontWeight:700}}>🎯 Assists <span style={{color:"#555",fontWeight:400,fontSize:9}}>blank=untracked</span></label>
                    <input type="number" min="0" value={e.assists} onChange={ev=>upd(e.playerId,"assists",ev.target.value)}
                      placeholder="—"
                      style={{width:60,background:"rgba(255,255,255,0.07)",border:`1px solid ${hasAssists?"#333":"rgba(255,255,255,0.05)"}`,borderRadius:8,padding:"7px",color:hasAssists?"#fff":"#444",fontSize:15,textAlign:"center"}}/>
                  </div>
                  {/* Position */}
                  <div style={{display:"flex",flexDirection:"column",gap:3}}>
                    <label style={{fontSize:10,color:"#888",fontWeight:700}}>📍 Pos</label>
                    <div style={{display:"flex",gap:3}}>
                      {POSITIONS.map(pos=>{const m=POS_META[pos];return(
                        <button key={pos} onClick={()=>upd(e.playerId,"position",pos)} style={{
                          padding:"6px 7px",borderRadius:7,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                          background:e.position===pos?`${m.color}25`:"rgba(255,255,255,0.05)",
                          color:e.position===pos?m.color:"#555",
                          outline:e.position===pos?`1px solid ${m.color}`:"none"
                        }}>{m.icon}</button>
                      );})}
                    </div>
                  </div>
                </div>
                {(gpg!==null||apg!==null) && (
                  <div style={{fontSize:11,color:"#555",marginTop:6}}>
                    {gpg!==null?`${gpg} GpG`:"— GpG"} · {apg!==null?`${apg} ApG`:"— ApG"}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add players not yet in this season */}
        {unaddedPlayers.length > 0 && (
          <div style={{marginBottom:18}}>
            <div style={{fontSize:12,color:"#888",marginBottom:8}}>ADD PLAYER TO THIS SEASON</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
              {unaddedPlayers.map(p=>(
                <button key={p.id} onClick={()=>addPlayer(p.id)} style={{
                  padding:"6px 12px",borderRadius:10,border:"1px solid rgba(171,71,188,0.3)",
                  background:"rgba(171,71,188,0.08)",color:"#ce93d8",cursor:"pointer",fontSize:12,fontWeight:700,
                  display:"flex",alignItems:"center",gap:6
                }}>
                  <span>{p.emoji}</span><span>{p.name}</span><span style={{color:"#555",fontSize:14}}>+</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
          <button onClick={save} disabled={!canSave}
            style={{flex:2,padding:12,background:canSave?"linear-gradient(135deg,#ab47bc,#7b1fa2)":"#222",border:"none",borderRadius:10,color:canSave?"#fff":"#555",fontWeight:800,cursor:canSave?"pointer":"not-allowed",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
            SAVE SEASON
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Add Season Stats Modal ──
function AddSeasonModal({ players, onAdd, onClose }) {
  const CURRENT_YEAR          = new Date().getFullYear();
  const [year, setYear]       = useState(CURRENT_YEAR);
  const [selected, setSel]    = useState([]);
  const [stats, setStats]     = useState({});

  const blankStat = () => ({ games: "", goals: "", assists: "" });
  const toggle = id => {
    setSel(s => s.includes(id) ? s.filter(x=>x!==id) : [...s,id]);
    if (!stats[id]) setStats(s=>({...s,[id]:blankStat()}));
  };
  const upd = (pid,f,v) => setStats(s=>({...s,[pid]:{...s[pid],[f]:v}}));

  const canSave = selected.length > 0 &&
    selected.every(pid => {
      const s = stats[pid] || {};
      return s.games !== "" && +s.games > 0 && s.goals !== "";
    });

  const [firstGameFlags, setFirstGameFlags] = useState({});

  const save = () => {
    const seasonWeek = {
      id:          `season_${Date.now()}`,
      isSeason:    true,
      seasonLabel: String(year),
      date:        todayDateKey(),
      players:     selected.map(pid => {
        const s = stats[pid] || {};
        return {
          playerId:     pid,
          gamesInEntry: +s.games || 1,
          goals:        +s.goals || 0,
          assists:      +s.assists || 0,
          firstGameInSeason: !!firstGameFlags[pid],
          teamGoals:0, errLeadToGoal:0, defBlock:0, matchWinGoal:0,
          flairMoment:0, assessment:"Average", team:null,
          teamResult:"Draw", teamSide:"Equal",
          position: players.find(p=>p.id===pid)?.defaultPosition || "attacker",
        };
      }),
    };
    onAdd(seasonWeek, firstGameFlags);
    onClose();
  };

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.25)",borderRadius:20,padding:28,maxWidth:560,width:"100%",maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:26,color:"#ffd700",letterSpacing:3,marginBottom:4}}>ADD SEASON STATS</div>
        <div style={{fontSize:12,color:"#555",marginBottom:20}}>Bulk season data — rated at 0.4× weight vs tracked match days</div>

        {/* Year selector */}
        <div style={{marginBottom:18}}>
          <label style={{color:"#888",fontSize:12,display:"block",marginBottom:8}}>SEASON YEAR</label>
            <div style={{display:"flex",alignItems:"center",gap:0,background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,overflow:"hidden",width:"fit-content"}}>
              <button onClick={()=>setYear(y=>y-1)} style={{padding:"10px 16px",background:"none",border:"none",color:"#aaa",cursor:"pointer",fontSize:18,lineHeight:1}}>‹</button>
              <input type="number" value={year} onChange={e=>setYear(+e.target.value||year)}
                style={{width:80,background:"none",border:"none",color:"#ffd700",fontSize:22,fontWeight:900,textAlign:"center",fontFamily:"'Bebas Neue',cursive",outline:"none"}}/>
              <button onClick={()=>setYear(y=>y+1)} style={{padding:"10px 16px",background:"none",border:"none",color:"#aaa",cursor:"pointer",fontSize:18,lineHeight:1}}>›</button>
            </div>
        </div>

        {/* Player selection */}
        <div style={{color:"#888",fontSize:12,marginBottom:8}}>WHO'S PLAYING</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:8,marginBottom:20}}>
          {players.map(p=>(
            <button key={p.id} onClick={()=>toggle(p.id)} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 12px",background:selected.includes(p.id)?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.04)",border:selected.includes(p.id)?"2px solid #ffd700":"2px solid #333",borderRadius:12,cursor:"pointer",color:"#fff",fontSize:14}}>
              <span style={{fontSize:20}}>{p.emoji}</span>{p.name}
            </button>
          ))}
        </div>

        {/* Stats per selected player */}
        {selected.length > 0 && (
          <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:20}}>
            <div style={{color:"#888",fontSize:12,marginBottom:2}}>ENTER STATS</div>
            {selected.map(pid=>{
              const p = players.find(x=>x.id===pid);
              const s = stats[pid] || blankStat();
              const gamesOk = s.games !== "" && +s.games > 0;
              const goalsOk = s.goals !== "";
              const gpg = gamesOk && goalsOk ? ((+s.goals||0)/(+s.games)).toFixed(2) : null;
              const apg = gamesOk && s.assists !== "" ? ((+s.assists||0)/(+s.games)).toFixed(2) : null;
              const previewRating = gpg !== null ? calcSeasonRating(+gpg, apg ? +apg : 0) : null;
              return (
                <div key={pid} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"14px 16px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <span style={{fontSize:24}}>{p.emoji}</span>
                      <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#ffd700",letterSpacing:2}}>{p.name}</span>
                    </div>
                    {previewRating !== null && (
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:22,fontWeight:900,color:"#fff",fontFamily:"'Bebas Neue',cursive"}}>{previewRating}</div>
                        <div style={{fontSize:9,color:"#555"}}>SEASON RTG (0.4×)</div>
                      </div>
                    )}
                  </div>
                  {/* First game flag */}
                  <label style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,cursor:"pointer",
                    background:"rgba(255,215,0,0.05)",borderRadius:7,padding:"5px 10px",
                    border:"1px solid rgba(255,215,0,0.15)"}}>
                    <input type="checkbox"
                      checked={!!firstGameFlags[pid]}
                      onChange={e=>setFirstGameFlags(f=>({...f,[pid]:e.target.checked}))}
                      style={{accentColor:"#ffd700",width:13,height:13}}/>
                    <span style={{fontSize:11,color:firstGameFlags[pid]?"#ffd700":"#555",fontWeight:600}}>
                      🏆 This season includes their first ever game
                    </span>
                  </label>
                  <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
                    {/* Games — required */}
                    <div style={{display:"flex",flexDirection:"column",gap:4}}>
                      <label style={{fontSize:11,color:gamesOk?"#888":"#f44336",fontWeight:700}}>🎮 Games <span style={{color:"#f44336"}}>*</span></label>
                      <input type="number" min="1" value={s.games} onChange={e=>upd(pid,"games",e.target.value)} placeholder="e.g. 30"
                        style={{width:70,background:"rgba(255,255,255,0.07)",border:`1px solid ${gamesOk?"#333":"rgba(244,67,54,0.5)"}`,borderRadius:8,padding:"8px",color:"#fff",fontSize:16,textAlign:"center"}}/>
                    </div>
                    {/* Goals — required */}
                    <div style={{display:"flex",flexDirection:"column",gap:4}}>
                      <label style={{fontSize:11,color:goalsOk?"#888":"#f44336",fontWeight:700}}>⚽ Goals <span style={{color:"#f44336"}}>*</span></label>
                      <input type="number" min="0" value={s.goals} onChange={e=>upd(pid,"goals",e.target.value)} placeholder="e.g. 45"
                        style={{width:70,background:"rgba(255,255,255,0.07)",border:`1px solid ${goalsOk?"#333":"rgba(244,67,54,0.5)"}`,borderRadius:8,padding:"8px",color:"#fff",fontSize:16,textAlign:"center"}}/>
                    </div>
                    {/* Assists — optional */}
                    <div style={{display:"flex",flexDirection:"column",gap:4}}>
                      <label style={{fontSize:11,color:"#888"}}>🎯 Assists</label>
                      <input type="number" min="0" value={s.assists} onChange={e=>upd(pid,"assists",e.target.value)} placeholder="opt."
                        style={{width:70,background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:8,padding:"8px",color:"#fff",fontSize:16,textAlign:"center"}}/>
                    </div>
                    {/* Per-game preview */}
                    {gpg !== null && (
                      <div style={{display:"flex",flexDirection:"column",justifyContent:"flex-end",gap:4,paddingBottom:2}}>
                        <div style={{fontSize:11,color:"#555"}}>
                          {gpg} GpG{apg ? ` · ${apg} ApG` : ""}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
          <button onClick={save} disabled={!canSave}
            style={{flex:2,padding:12,background:canSave?"linear-gradient(135deg,#ab47bc,#7b1fa2)":"#222",border:"none",borderRadius:10,color:canSave?"#fff":"#555",fontWeight:800,cursor:canSave?"pointer":"not-allowed",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
            SAVE SEASON
          </button>
        </div>
      </div>
    </div>
  );
}

export { EditSeasonModal, AddSeasonModal };

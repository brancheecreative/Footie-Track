// ─────────────────────────────────────────────────────────────────────
// components/AbsenceModals.js  —  MissedWeekBanner, MissedWeeksModal,
//                                  PlayerAbsencesModal
// ─────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { DAY_SHORT, DAY_NAMES } from '../constants';

function MissedWeekBanner({ missed, onLog, onDismissAll }) {
  const unlogged = missed.filter(m => !m.reason && !m.dismissed);
  if (unlogged.length === 0) return null;

  return (
    <div style={{
      background:"linear-gradient(135deg,rgba(255,152,0,0.12),rgba(255,87,34,0.08))",
      border:"1px solid rgba(255,152,0,0.3)",borderRadius:12,
      padding:"12px 16px",marginBottom:16,
      display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"
    }}>
      <span style={{fontSize:18}}>📅</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:700,color:"#ff9800",fontSize:13}}>
          {unlogged.length} unlogged missed game day{unlogged.length>1?"s":""}
        </div>
        <div style={{fontSize:11,color:"#666",marginTop:2}}>
          {unlogged.slice(0,3).map(m=>{
            const d = new Date(m.date);
            return `${DAY_SHORT[d.getDay()]} ${m.date}${m.nearHoliday?` (near ${m.nearHoliday})`:""}`
          }).join(" · ")}{unlogged.length>3?` · +${unlogged.length-3} more`:""}
        </div>
      </div>
      <div style={{display:"flex",gap:8}}>
        <button onClick={onLog} style={{
          padding:"6px 14px",borderRadius:8,border:"none",cursor:"pointer",
          background:"rgba(255,152,0,0.2)",color:"#ff9800",fontWeight:700,fontSize:12
        }}>Log Reasons</button>
        <button onClick={onDismissAll} style={{
          padding:"6px 14px",borderRadius:8,border:"1px solid #333",cursor:"pointer",
          background:"none",color:"#555",fontSize:11
        }}>Dismiss</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MISSED WEEKS MODAL — log reasons for missed game days
// ─────────────────────────────────────────────
function MissedWeeksModal({ missed, onSave, onClose }) {
  const [reasons, setReasons] = React.useState(() => {
    const init = {};
    missed.forEach(m => {
      init[m.date] = {
        reason: m.reason || m.autoReason || "not_enough_players",
        note: m.note || "",
        dismissed: m.dismissed || false,
      };
    });
    return init;
  });

  const MISSED_REASONS = [
    { val:"not_enough_players", label:"Not enough players", icon:"👥" },
    { val:"holiday",            label:"Holiday / Bank holiday", icon:"🎉" },
    { val:"weather",            label:"Weather",                icon:"🌧️" },
    { val:"venue",              label:"Venue unavailable",      icon:"🏟️" },
    { val:"other",              label:"Other",                  icon:"❓" },
  ];

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",
      zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"linear-gradient(135deg,#0f0f1a,#141428)",
        border:"1px solid rgba(255,152,0,0.3)",borderRadius:20,padding:24,
        maxWidth:480,width:"100%",maxHeight:"85vh",overflowY:"auto"
      }}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#ff9800",letterSpacing:3}}>
            📅 MISSED GAME DAYS
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",
            borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:13,padding:"4px 12px"}}>✕</button>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {missed.map(m => {
            const d = new Date(m.date);
            const r = reasons[m.date] || { reason:"not_enough_players", note:"", dismissed:false };
            return (
              <div key={m.date} style={{
                background:"rgba(255,255,255,0.03)",borderRadius:12,padding:"14px 16px",
                borderLeft:`3px solid ${r.dismissed?"#333":"rgba(255,152,0,0.5)"}`,
                opacity: r.dismissed ? 0.5 : 1
              }}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                  <div>
                    <div style={{fontWeight:700,color:r.dismissed?"#555":"#fff"}}>
                      {DAY_NAMES[d.getDay()]} {m.date}
                    </div>
                    {m.nearHoliday && (
                      <div style={{fontSize:10,color:"#ff9800",marginTop:2}}>
                        🎉 Near {m.nearHoliday}
                      </div>
                    )}
                  </div>
                  <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:11,color:"#555"}}>
                    <input type="checkbox" checked={r.dismissed}
                      onChange={e=>setReasons(prev=>({...prev,[m.date]:{...r,dismissed:e.target.checked}}))}/>
                    Dismiss
                  </label>
                </div>
                {!r.dismissed && (
                  <>
                    <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:8}}>
                      {MISSED_REASONS.map(({val,label,icon})=>(
                        <button key={val} onClick={()=>setReasons(prev=>({...prev,[m.date]:{...r,reason:val}}))}
                          style={{
                            padding:"4px 10px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,
                            background:r.reason===val?"rgba(255,152,0,0.2)":"rgba(255,255,255,0.05)",
                            color:r.reason===val?"#ff9800":"#666",
                            outline:r.reason===val?"1px solid rgba(255,152,0,0.4)":"none",
                            fontWeight:r.reason===val?700:400
                          }}>{icon} {label}</button>
                      ))}
                    </div>
                    <input
                      value={r.note}
                      onChange={e=>setReasons(prev=>({...prev,[m.date]:{...r,note:e.target.value}}))}
                      placeholder="Optional note..."
                      style={{width:"100%",background:"rgba(255,255,255,0.04)",border:"1px solid #333",
                        borderRadius:8,padding:"6px 10px",color:"#888",fontSize:12,boxSizing:"border-box"}}/>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <button onClick={()=>onSave(reasons)} style={{
          width:"100%",marginTop:16,padding:12,
          background:"linear-gradient(135deg,#ff9800,#ff5722)",
          border:"none",borderRadius:10,color:"#fff",fontWeight:800,
          cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2
        }}>SAVE</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PLAYER ABSENCES MODAL — view/edit a player's missed weeks
// ─────────────────────────────────────────────
function PlayerAbsencesModal({ player, weeks, playerAbsences, onSave, onClose, onEditWeek }) {
  // Find all weeks this player was NOT in
  const missedEntries = weeks
    .filter(w => !w.isSeason && w.date)
    .filter(w => !w.players?.some(p => p.playerId === player.id))
    .sort((a,b) => b.date.localeCompare(a.date));

  const ABSENCE_REASONS = [
    { val:"away",    label:"Away",    icon:"✈️" },
    { val:"injured", label:"Injured", icon:"🚑" },
    { val:"sick",    label:"Sick",    icon:"🤒" },
    { val:"work",    label:"Work",    icon:"💼" },
    { val:"other",   label:"Other",   icon:"❓" },
  ];

  const [local, setLocal] = React.useState(() => {
    const init = {};
    missedEntries.forEach(w => {
      const key = `${player.id}_${w.date}`;
      init[key] = playerAbsences[key] || { reason:"away", note:"" };
    });
    return init;
  });
  const [firstGameDate, setFirstGameDate] = React.useState(player.firstGameDate || null);

  // All dates this player appears — played or missed
  const playedDates = weeks.filter(w=>!w.isSeason&&w.date&&w.players?.some(p=>p.playerId===player.id))
    .map(w=>w.date).sort();
  const earliestPlayed = playedDates[0] || null;
  const earliestMissed = missedEntries.length > 0 ? missedEntries[missedEntries.length - 1] : null;
  const overallEarliest = [earliestMissed?.date, earliestPlayed].filter(Boolean).sort()[0] || null;
  // Ticker shows on the earliest missed entry ONLY IF it is the overall earliest recorded session
  // (if earliest is a played game, no ticker needed in this modal — handled on match day card)
  const isFirstGameEntry = earliestMissed && earliestMissed.date === overallEarliest;

  if (missedEntries.length === 0) return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",
      zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"#0f0f1a",border:"1px solid #333",borderRadius:20,padding:32,
        maxWidth:360,width:"100%",textAlign:"center"
      }}>
        <div style={{fontSize:32,marginBottom:12}}>✅</div>
        <div style={{color:"#aaa",marginBottom:16}}>{player.name} hasn't missed any game days.</div>
        <button onClick={onClose} style={{padding:"8px 20px",background:"none",border:"1px solid #333",
          borderRadius:8,color:"#888",cursor:"pointer"}}>Close</button>
      </div>
    </div>
  );

  const handleSave = () => {
    // If first game is marked, auto-dismiss all entries before that date
    const saveLocal = {...local};
    if (firstGameDate) {
      Object.keys(saveLocal).forEach(key => {
        const date = key.split("_").slice(1).join("_");
        if (date < firstGameDate) {
          saveLocal[key] = {...saveLocal[key], dismissed:true, reason:"not_joined"};
        }
      });
    }
    onSave(saveLocal, firstGameDate !== player.firstGameDate ? firstGameDate : undefined);
  };

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",
      zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"linear-gradient(135deg,#0f0f1a,#141428)",
        border:"1px solid rgba(255,215,0,0.2)",borderRadius:20,padding:24,
        maxWidth:460,width:"100%",maxHeight:"85vh",overflowY:"auto"
      }}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:"#ffd700",letterSpacing:2}}>
              MISSED WEEKS
            </div>
            <div style={{fontSize:12,color:"#555"}}>{player.name} — {missedEntries.length} session{missedEntries.length!==1?"s":""} missed</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",
            borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:13,padding:"4px 12px"}}>✕</button>
        </div>

        {/* Bulk reason changer */}
        <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 14px",marginBottom:12}}>
          <div style={{fontSize:11,color:"#666",marginBottom:8,fontWeight:600}}>SET ALL REASONS AT ONCE</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {ABSENCE_REASONS.map(({val,label,icon})=>(
              <button key={val} onClick={()=>setLocal(prev=>{
                const next={...prev};
                Object.keys(next).forEach(k=>{ next[k]={...next[k],reason:val}; });
                return next;
              })} style={{
                padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,
                background:"rgba(255,255,255,0.07)",color:"#aaa",
                display:"flex",alignItems:"center",gap:5,
              }}>{icon} {label}</button>
            ))}
          </div>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {missedEntries.map((w,idx) => {
            const key = `${player.id}_${w.date}`;
            const r = local[key] || { reason:"away", note:"" };
            const d = new Date(w.date);
            const score = w.redScore!==null&&w.blueScore!==null ? `${w.redScore}–${w.blueScore}` : null;
            const isEarliest = idx === missedEntries.length - 1 && isFirstGameEntry;
            const isBeforeFirstGame = firstGameDate && w.date < firstGameDate;

            return (
              <div key={key} style={{
                background:isBeforeFirstGame?"rgba(100,181,246,0.04)":"rgba(255,255,255,0.03)",
                borderRadius:10,padding:"12px 14px",
                borderLeft:`2px solid ${isBeforeFirstGame?"rgba(100,181,246,0.3)":"rgba(255,215,0,0.15)"}`,
                opacity:isBeforeFirstGame?0.5:1,
              }}>
                {/* First game ticker — only on the earliest overall entry */}
                {isEarliest && (
                  <label style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,cursor:"pointer",
                    background:"rgba(255,215,0,0.06)",borderRadius:7,padding:"6px 10px",
                    border:"1px solid rgba(255,215,0,0.2)"}}>
                    <input type="checkbox"
                      checked={firstGameDate === w.date}
                      onChange={e=>setFirstGameDate(e.target.checked ? w.date : null)}
                      style={{accentColor:"#ffd700",width:14,height:14}}/>
                    <span style={{fontSize:11,color:"#ffd700",fontWeight:600}}>
                      🏆 This was their first ever game
                    </span>
                    <span style={{fontSize:10,color:"#555",marginLeft:2}}>
                      — all earlier missed dates will be dismissed (hadn't joined yet)
                    </span>
                  </label>
                )}
                {isBeforeFirstGame && (
                  <div style={{fontSize:10,color:"#64b5f6",marginBottom:6,fontStyle:"italic"}}>
                    Before {player.name}'s first game — will be auto-dismissed
                  </div>
                )}
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:isBeforeFirstGame?0:8}}>
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <span style={{fontWeight:600,fontSize:13}}>{DAY_SHORT[d.getDay()]} {w.date}</span>
                      {onEditWeek && !isBeforeFirstGame && (
                        <button
                          onClick={e=>{e.stopPropagation(); handleSave(); onEditWeek(w);}}
                          style={{fontSize:10,color:"#64b5f6",background:"rgba(100,181,246,0.08)",
                            border:"1px solid rgba(100,181,246,0.2)",borderRadius:5,
                            padding:"1px 7px",cursor:"pointer",fontWeight:600}}
                          title="Open match day editor">✏️ edit session</button>
                      )}
                    </div>
                    {score && <div style={{fontSize:10,color:"#555"}}>{score}</div>}
                  </div>
                  {!isBeforeFirstGame && (
                    <div style={{display:"flex",gap:4}}>
                      {ABSENCE_REASONS.map(({val,label,icon})=>(
                        <button key={val} onClick={()=>setLocal(prev=>({...prev,[key]:{...r,reason:val}}))}
                          style={{
                            padding:"3px 8px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10,
                            background:r.reason===val?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.04)",
                            color:r.reason===val?"#ffd700":"#555",
                            outline:r.reason===val?"1px solid rgba(255,215,0,0.3)":"none",
                            fontWeight:r.reason===val?700:400
                          }}>{icon}</button>
                      ))}
                    </div>
                  )}
                </div>
                {!isBeforeFirstGame && (
                  <input
                    value={r.note}
                    onChange={e=>setLocal(prev=>({...prev,[key]:{...r,note:e.target.value}}))}
                    placeholder={`Reason: ${ABSENCE_REASONS.find(x=>x.val===r.reason)?.label||"Away"}`}
                    style={{width:"100%",background:"rgba(255,255,255,0.04)",border:"1px solid #2a2a3a",
                      borderRadius:7,padding:"5px 9px",color:"#888",fontSize:11,boxSizing:"border-box"}}/>
                )}
              </div>
            );
          })}
        </div>

        <button onClick={handleSave} style={{
          width:"100%",marginTop:16,padding:12,
          background:"linear-gradient(135deg,#ffd700,#ffaa00)",
          border:"none",borderRadius:10,color:"#000",fontWeight:800,
          cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2
        }}>SAVE</button>
      </div>
    </div>
  );
}

export { MissedWeekBanner, MissedWeeksModal, PlayerAbsencesModal };

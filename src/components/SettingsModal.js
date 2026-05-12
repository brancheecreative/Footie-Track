import React from 'react';
import { DAY_NAMES, DAY_SHORT } from '../constants';

function SettingsModal({
  appName,
  appIcon,
  gameDays,
  missedGameDays,
  currentSchemaVersion,
  backupExportGroups,
  selectedBackupExportId,
  setSelectedBackupExportId,
  backupPreview,
  backupError,
  settingsSection,
  setSettingsSection,
  onAppNameChange,
  onAppIconChange,
  onToggleGameDay,
  onSaveData,
  onSelectBackupFile,
  onRestoreBackup,
  onClearBackupPreview,
  onOpenMissedWeeks,
  onResetAll,
  onClose,
}) {
  const selectedExportOption = (backupExportGroups || [])
    .flatMap(group => group.options || [])
    .find(option => option.id === selectedBackupExportId) || null;

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1000,display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"20px 16px",overflowY:"auto"}}>
      <div onClick={e => e.stopPropagation()} style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.2)",borderRadius:20,padding:24,maxWidth:420,width:"100%",boxShadow:"0 20px 60px rgba(0,0,0,0.9)",marginTop:"auto",marginBottom:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#ffd700",letterSpacing:3}}>⚙️ SETTINGS</div>
          <button onClick={onClose} style={{background:"none",border:"1px solid #333",color:"#888",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:16}}>✕</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          <div style={{borderRadius:12,overflow:"hidden",border:"1px solid rgba(255,255,255,0.07)"}}>
            <button onClick={() => setSettingsSection(current => current==="backup" ? null : "backup")} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 16px",background:settingsSection==="backup" ? "rgba(255,215,0,0.07)" : "rgba(255,255,255,0.03)",border:"none",cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:17}}>💾</span>
              <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:15,color:settingsSection==="backup" ? "#ffd700" : "#aaa",letterSpacing:1.5,flex:1}}>LOAD / SAVE BACKUPS</span>
              <span style={{color:"#555",fontSize:11}}>{settingsSection==="backup" ? "▲" : "▼"}</span>
            </button>
            {settingsSection==="backup" && (
              <div style={{padding:"4px 16px 16px",background:"rgba(255,255,255,0.02)"}}>
                <div style={{display:"flex",flexDirection:"column",gap:10,paddingTop:10}}>
                  <div style={{fontSize:11,color:"#666",lineHeight:1.5}}>
                    Current pickup schema: <span style={{color:"#ffd700",fontWeight:700}}>v{currentSchemaVersion || "?"}</span>
                  </div>
                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>SAVE SCOPE</div>
                    <select
                      value={selectedBackupExportId}
                      onChange={e => setSelectedBackupExportId?.(e.target.value)}
                      style={{
                        width:"100%",
                        background:"linear-gradient(135deg,rgba(255,215,0,0.08),rgba(255,255,255,0.04))",
                        border:"1px solid rgba(255,215,0,0.18)",
                        borderRadius:12,
                        padding:"11px 14px",
                        color:"#f7f0d0",
                        fontSize:14,
                        fontWeight:700,
                        boxShadow:"inset 0 1px 0 rgba(255,255,255,0.04)",
                      }}
                    >
                      {(backupExportGroups || []).map(group => (
                        <optgroup key={group.id} label={group.label}>
                          {(group.options || []).map(option => (
                            <option key={option.id} value={option.id} style={{background:"#f3edd8",color:"#201806",fontWeight:700}}>
                              {option.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <button onClick={onSaveData} style={{width:"100%",padding:"11px 0",background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:16,letterSpacing:1.2}}>
                    {selectedExportOption?.actionLabel || "DOWNLOAD JSON"}
                  </button>
                  <label style={{display:"block",width:"100%",padding:"11px 0",background:"rgba(255,255,255,0.07)",border:"1px solid #444",borderRadius:10,color:"#aaa",cursor:"pointer",fontWeight:700,fontSize:14,textAlign:"center",boxSizing:"border-box"}}>
                    CHOOSE BACKUP FILE
                    <input type="file" accept=".json" onChange={e => {
                      onSelectBackupFile(e.target.files[0]);
                      e.target.value = "";
                    }} style={{display:"none"}}/>
                  </label>
                  {backupError && (
                    <div style={{borderRadius:10,padding:"10px 12px",background:"rgba(244,67,54,0.08)",border:"1px solid rgba(244,67,54,0.24)",color:"#ff8a80",fontSize:12,lineHeight:1.5}}>
                      {backupError}
                    </div>
                  )}
                  {backupPreview && (
                    <div style={{borderRadius:12,padding:"12px 14px",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",display:"grid",gap:8}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
                        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:16,color:"#ffd700",letterSpacing:1.5}}>RESTORE PREVIEW</div>
                        <button onClick={onClearBackupPreview} style={{background:"none",border:"none",color:"#777",cursor:"pointer",fontSize:11,fontWeight:700,padding:0}}>CLEAR</button>
                      </div>
                      <div style={{fontSize:12,color:"#ddd"}}>{backupPreview.workspaceName || "Pickup backup"} {backupPreview.workspaceBadge || ""}</div>
                      <div style={{fontSize:11,color:"#777",lineHeight:1.5}}>
                        {backupPreview.sourceLabel}
                        {backupPreview.exportedAt ? ` · ${new Date(backupPreview.exportedAt).toLocaleString('en-GB')}` : ''}
                        {backupPreview.schemaVersion ? ` · schema v${backupPreview.schemaVersion}` : ''}
                      </div>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                        <span style={{fontSize:11,color:"#bbb",padding:"4px 8px",borderRadius:999,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}>
                          {backupPreview.summary?.players ?? 0} players
                        </span>
                        <span style={{fontSize:11,color:"#bbb",padding:"4px 8px",borderRadius:999,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}>
                          {backupPreview.summary?.sessions ?? 0} sessions
                        </span>
                      </div>
                      <button onClick={onRestoreBackup} style={{width:"100%",padding:"11px 0",background:"rgba(255,215,0,0.12)",border:"1px solid rgba(255,215,0,0.28)",borderRadius:10,color:"#ffd700",fontWeight:800,cursor:"pointer",fontSize:14}}>
                        RESTORE THIS BACKUP
                      </button>
                    </div>
                  )}
                  <div style={{fontSize:11,color:"#444",textAlign:"center"}}>Backups are previewed first, then restored into this pick up workspace.</div>
                </div>
              </div>
            )}
          </div>

          <div style={{borderRadius:12,overflow:"hidden",border:"1px solid rgba(255,255,255,0.07)"}}>
            <button onClick={() => setSettingsSection(current => current==="setup" ? null : "setup")} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 16px",background:settingsSection==="setup" ? "rgba(255,215,0,0.07)" : "rgba(255,255,255,0.03)",border:"none",cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:17}}>⚙️</span>
              <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:15,color:settingsSection==="setup" ? "#ffd700" : "#aaa",letterSpacing:1.5,flex:1}}>SET UP</span>
              <span style={{color:"#555",fontSize:11}}>{settingsSection==="setup" ? "▲" : "▼"}</span>
            </button>
            {settingsSection==="setup" && (
              <div style={{padding:"4px 16px 16px",background:"rgba(255,255,255,0.02)"}}>
                <div style={{display:"flex",flexDirection:"column",gap:16,paddingTop:10}}>
                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:6,letterSpacing:0.5}}>APP NAME</div>
                    <input value={appName} onChange={e => onAppNameChange(e.target.value || "Friday Football")} placeholder="Friday Football" style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:15,boxSizing:"border-box"}}/>
                  </div>

                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:8,letterSpacing:0.5}}>APP ICON</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:10}}>
                      {["⚽","🏟️","🥅","🏆","⭐","🔥","🎯","🎽","💪","🦁","🐐","👑","🌟","🎖️","⚡"].map(icon => (
                        <button
                          key={icon}
                          onClick={() => onAppIconChange(icon)}
                          style={{fontSize:22,width:40,height:40,borderRadius:10,border:"none",cursor:"pointer",background:appIcon===icon ? "rgba(255,215,0,0.2)" : "rgba(255,255,255,0.05)",outline:appIcon===icon ? "2px solid #ffd700" : "2px solid transparent"}}
                        >
                          {icon}
                        </button>
                      ))}
                      <label title="Upload your own icon" style={{cursor:"pointer",display:"flex",alignItems:"center",gap:6,padding:"0 10px",height:40,borderRadius:10,background:appIcon.startsWith("data:") ? "rgba(255,215,0,0.15)" : "linear-gradient(135deg,rgba(100,181,246,0.12),rgba(171,71,188,0.12))",border:appIcon.startsWith("data:") ? "1px solid rgba(255,215,0,0.4)" : "1px dashed rgba(100,181,246,0.5)",flexShrink:0}}>
                        {appIcon.startsWith("data:")
                          ? <img src={appIcon} style={{width:22,height:22,borderRadius:5,objectFit:"cover"}}/>
                          : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64b5f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>}
                        <span style={{fontSize:11,fontWeight:700,color:appIcon.startsWith("data:") ? "#ffd700" : "#64b5f6",whiteSpace:"nowrap"}}>{appIcon.startsWith("data:") ? "Custom ✓" : "Upload"}</span>
                        <input type="file" accept="image/*" style={{display:"none"}} onChange={e => {
                          const file = e.target.files[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = result => onAppIconChange(result.target.result);
                          reader.readAsDataURL(file);
                        }}/>
                      </label>
                    </div>
                    {appIcon.startsWith("data:") && (
                      <button onClick={() => onAppIconChange("⚽")} style={{fontSize:11,color:"#f44336",background:"none",border:"none",cursor:"pointer",padding:0}}>✕ Remove custom icon</button>
                    )}
                  </div>

                  <div>
                    <div style={{fontSize:11,color:"#666",fontWeight:700,marginBottom:8,letterSpacing:0.5}}>MATCH DAY</div>
                    <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:8}}>
                      {DAY_NAMES.map((name, index) => (
                        <button
                          key={index}
                          onClick={() => onToggleGameDay(index)}
                          style={{padding:"6px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,background:gameDays.includes(index) ? "rgba(255,215,0,0.18)" : "rgba(255,255,255,0.05)",color:gameDays.includes(index) ? "#ffd700" : "#555",outline:gameDays.includes(index) ? "1px solid rgba(255,215,0,0.4)" : "none"}}
                        >
                          {DAY_SHORT[index]}
                        </button>
                      ))}
                    </div>
                    {gameDays.length > 0 && (
                      <div style={{fontSize:11,color:"#666"}}>
                        Playing every {gameDays.map(day => DAY_NAMES[day]).join(" & ")}.
                        {missedGameDays.length > 0 && (
                          <span style={{color:"#ff9800",marginLeft:6,cursor:"pointer",textDecoration:"underline"}} onClick={onOpenMissedWeeks}>
                            {missedGameDays.filter(m => !m.dismissed).length} missed session{missedGameDays.filter(m => !m.dismissed).length!==1 ? "s" : ""} tracked
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <button onClick={onResetAll} style={{width:"100%",padding:"11px 0",background:"rgba(244,67,54,0.08)",border:"1px solid rgba(244,67,54,0.3)",borderRadius:10,color:"#f44336",fontWeight:800,cursor:"pointer",fontSize:14}}>
                    🗑️ CLEAR ALL DATA
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export { SettingsModal };

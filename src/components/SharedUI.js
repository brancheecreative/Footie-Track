// ─────────────────────────────────────────────────────────────────────
// components/SharedUI.js  —  Small reusable UI components
// ─────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { POS_META, TIER_COLORS, MATCH_KEYWORDS, PLAYER_KEYWORDS, KW_BANK, KW_CATS, GOAL_TYPES, ASSIST_TYPES, PURE_FLAIR_TYPES, ATTRIBUTE_GROUPS, SILHOUETTE } from '../constants';
import { POSITIONS, RARITY } from '../utils/helpers';
import { ATTRIBUTE_EDITOR_SECTIONS, getAttributeFillColor, getAttributeSummary, getPlayerAttributeMode } from '../utils/playerAttributes';

// ContribBar, PlaystyleBadge, PosBadge, Tooltip, AccoladesPanel
function ContribBar({ pct, label, tier, size="normal" }) {
  if (pct===null) return <span style={{color:"#555",fontSize:12}}>—</span>;
  const color = TIER_COLORS[tier]||"#666";
  const sm = size==="small";
  return (
    <div style={{display:"flex",flexDirection:"column",gap:sm?3:5}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:sm?11:12,color,fontWeight:700}}>{label}</span>
        <span style={{fontSize:sm?13:15,fontWeight:900,color,fontFamily:"'Bebas Neue',cursive"}}>{pct}%</span>
      </div>
      <div style={{height:sm?4:6,background:"rgba(255,255,255,0.08)",borderRadius:4,overflow:"hidden"}}>
        <div style={{height:"100%",width:`${Math.min(pct,100)}%`,background:`linear-gradient(90deg,${color}88,${color})`,borderRadius:4,transition:"width 0.4s"}}/>
      </div>
    </div>
  );
}

function PlaystyleBadge({ playstyle, size="normal" }) {
  const sm = size==="small";
  return (
    <div style={{
      display:"inline-flex",alignItems:"center",gap:6,
      background:`${playstyle.color}18`,
      border:`1px solid ${playstyle.color}44`,
      borderRadius:20,padding:sm?"4px 10px":"6px 14px"
    }}>
      <span style={{fontSize:sm?14:16}}>{playstyle.icon}</span>
      <span style={{fontSize:sm?11:13,fontWeight:700,color:playstyle.color}}>{playstyle.label}</span>
    </div>
  );
}

function FootballBootIcon({ muted=false }) {
  const bootColor = muted ? "#555" : "#05060a";
  const soleColor = muted ? "#3d3d46" : "#171924";
  const stripeColor = muted ? "#777" : "#f3f6ff";
  const laceColor = muted ? "#686872" : "#e6ebf7";
  const studColor = muted ? "#444" : "#f3f6ff";
  return (
    <svg viewBox="0 0 48 28" width="24" height="18" aria-hidden="true" focusable="false" style={{display:"inline-block",verticalAlign:"middle"}}>
      <path
        d="M4.8 13.7c5.2.4 9.6-.1 13.1-1.4 3.4-1.2 6.1-3.1 8.2-5.8.5-.7 1.5-.7 2-.1l2.5 3.1c1.2 1.5 2.9 2.5 4.8 2.9l6.5 1.4c3 .7 5.1 3.1 5.3 6.1.1 1-.7 1.8-1.7 1.8H12.1c-2.1 0-4-1.2-4.9-3.1L4.8 13.7Z"
        fill={bootColor}
      />
      <path
        d="M7.7 18.4h37.9c.8 0 1.4.6 1.5 1.4.1 1.1-.7 2-1.8 2H12.1c-2.1 0-4-1.2-4.9-3.1l-.1-.3h.6Z"
        fill={soleColor}
      />
      <path
        d="M14.4 13.8c4.4-.9 8.1-2.7 11-5.4l2 2.4c-2.6 2.5-6.4 4.2-11.5 5.3l-1.5-2.3Z"
        fill={stripeColor}
      />
      <path d="M19.9 11.5l2.3 3.1M23.1 10.1l2.3 3.2M26.2 8.3l2.4 3.1" stroke={laceColor} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 22.2l-1.2 2.4M20 22.2l-1.2 2.4M29 22.2l-1.2 2.4M38 22.2l-1.2 2.4" stroke={studColor} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

const CARD_THEMES = {
  bronze: {
    shell: "linear-gradient(180deg,#d2a96a 0%,#b6854f 42%,#9c6838 100%)",
    border: "rgba(255,239,210,0.42)",
    glow: "rgba(214,164,98,0.22)",
    accent: "#2f1b0d",
    nameplate: "rgba(245,224,190,0.56)",
  },
  silver: {
    shell: "linear-gradient(180deg,#e6edf4 0%,#c0cad4 42%,#9aa8b6 100%)",
    border: "rgba(255,255,255,0.48)",
    glow: "rgba(210,222,235,0.22)",
    accent: "#24303d",
    nameplate: "rgba(247,250,255,0.62)",
  },
  gold: {
    shell: "linear-gradient(180deg,#ffe88a 0%,#f4cd49 38%,#c99f1d 100%)",
    border: "rgba(255,247,189,0.55)",
    glow: "rgba(255,216,82,0.24)",
    accent: "#4a3200",
    nameplate: "rgba(255,243,181,0.62)",
  },
};

function getCardPositionLabel(position) {
  if (position === "defender") return "DEF";
  if (position === "playmaker") return "MID";
  return "ATT";
}

function KnownForChips({ attributes = [], compact=false }) {
  if (!attributes.length) return null;
  return (
    <div style={{ display:"flex", gap:compact?4:6, flexWrap:"wrap" }}>
      {attributes.map((attribute, index) => (
        <span key={`${attribute}-${index}`} style={{
          fontSize: compact ? 10 : 11,
          fontWeight: 800,
          padding: compact ? "3px 8px" : "4px 10px",
          borderRadius: 999,
          background: "rgba(255,255,255,0.08)",
          color: compact ? "#efe6c0" : "#f6efcf",
          border: "1px solid rgba(255,255,255,0.12)",
          letterSpacing: 0.3,
        }}>
          {attribute}
        </span>
      ))}
    </div>
  );
}

const BASIC_ATTRIBUTE_GROUPS = ATTRIBUTE_GROUPS.map((group) => ({
  ...group,
  attrs: [...group.attrs, ...group.attrs.map((attr) => `Elite ${attr}`)],
}));

const NEGATIVE_ATTRIBUTE_GROUPS = [
  {
    key: "physical_negative",
    label: "Physical Weaknesses",
    color: "#ef5350",
    attrs: ["Slow", "Weak", "Poor Stamina", "Poor Agility", "Poor Balance", "Poor Jumping"],
  },
  {
    key: "technical_negative",
    label: "Technical Weaknesses",
    color: "#ffb74d",
    attrs: ["Poor Finishing", "Poor Passing", "Poor Dribbling", "Poor Touch", "Poor Crossing", "Poor Long Passing"],
  },
  {
    key: "mental_negative",
    label: "Mental Weaknesses",
    color: "#42a5f5",
    attrs: ["Poor Decisions", "Poor Positioning", "Poor Vision", "Poor Composure"],
  },
  {
    key: "defensive_negative",
    label: "Defensive Weaknesses",
    color: "#66bb6a",
    attrs: ["Poor Defending", "Poor Tackling", "Poor Marking", "Bad in the Air"],
  },
];

function NegativeAttributeChips({ attributes = [], compact=false }) {
  if (!attributes.length) return null;
  return (
    <div style={{ display:"flex", gap:compact?4:6, flexWrap:"wrap" }}>
      {attributes.map((attribute, index) => (
        <span key={`${attribute}-${index}`} style={{
          fontSize: compact ? 10 : 11,
          fontWeight: 800,
          padding: compact ? "3px 8px" : "4px 10px",
          borderRadius: 999,
          background: "rgba(244,67,54,0.12)",
          color: compact ? "#ffb3ad" : "#ffc4bd",
          border: "1px solid rgba(244,67,54,0.24)",
          letterSpacing: 0.3,
        }}>
          {attribute}
        </span>
      ))}
    </div>
  );
}

function BasicAttributePanel({ attributes = [], negativeAttributes = [], compact=false }) {
  if (!attributes.length && !negativeAttributes.length) {
    return (
      <div style={{
        borderRadius: compact ? 12 : 14,
        padding: compact ? "10px 12px" : "12px 14px",
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{ fontSize: compact ? 11 : 12, color: "#666" }}>
          No manual attribute tags set.
        </div>
      </div>
    );
  }

  return (
    <div style={{
      borderRadius: compact ? 12 : 14,
      padding: compact ? "10px 12px" : "12px 14px",
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.08)",
      display: "grid",
      gap: compact ? 8 : 10,
    }}>
      {attributes.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: "#666", fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>KNOWN FOR</div>
          <KnownForChips attributes={attributes} compact={compact} />
        </div>
      )}
      {negativeAttributes.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: "#666", fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>WEAKNESSES</div>
          <NegativeAttributeChips attributes={negativeAttributes} compact={compact} />
        </div>
      )}
    </div>
  );
}

function getAvgRatingLabel(stats) {
  const wh = stats?.weekHistory || [];
  const total = wh.length;
  const tracked = wh.filter(w => !w.appearanceOnly).length;
  if (total === 0 || !stats?.avgRating) return "IMPACT RATING";
  if (tracked === 0) return "IMPACT RATING ~";
  if (tracked / total < 0.5) return "IMPACT RATING ~";
  return "IMPACT RATING";
}

function getRecentTooltipEntries(stats) {
  return [...(stats?.weekHistory || [])]
    .filter((entry) => entry?.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-5);
}

function getExpectedImpactValue(stats, attributeSummary) {
  if (attributeSummary?.overall) return attributeSummary.overall / 10;
  if (typeof stats?.avgRating === "number") return stats.avgRating;
  return 6;
}

function getFormStatus(recentAvg, expected) {
  if (recentAvg == null || expected == null) {
    return { label: "No Form Read", color: "#888", bg: "rgba(255,255,255,0.08)" };
  }

  if (expected <= 6) {
    if (recentAvg >= expected + 0.35) return { label: "On Form", color: "#7ed487", bg: "rgba(76,175,80,0.16)" };
    if (recentAvg <= expected - 1.0) return { label: "Poor Form", color: "#ff8a80", bg: "rgba(244,67,54,0.16)" };
    if (recentAvg <= expected - 0.35) return { label: "Under Performing", color: "#ffcc80", bg: "rgba(255,167,38,0.14)" };
    return { label: "Steady Form", color: "#bdbdbd", bg: "rgba(255,255,255,0.08)" };
  }

  if (recentAvg > expected) return { label: "On Form", color: "#7ed487", bg: "rgba(76,175,80,0.16)" };
  if (recentAvg < 6 || recentAvg <= expected - 1.0) return { label: "Poor Form", color: "#ff8a80", bg: "rgba(244,67,54,0.16)" };
  if (recentAvg <= expected - 0.5) return { label: "Under Performing", color: "#ffcc80", bg: "rgba(255,167,38,0.14)" };
  return { label: "Steady Form", color: "#bdbdbd", bg: "rgba(255,255,255,0.08)" };
}

function getRatingHeatColor(value) {
  if (value == null) return "#888";
  if (value >= 8.5) return "#4caf50";
  if (value >= 7.5) return "#8bc34a";
  if (value >= 6.5) return "#fbc02d";
  if (value >= 5.5) return "#ef6c00";
  return "#e53935";
}

function FootballLoadingState({ label = "Loading", sublabel = "Please wait...", overlay = false, compact = false }) {
  const shellStyle = overlay
    ? {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.82)',
        zIndex: 2100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }
    : {};

  return (
    <div style={shellStyle}>
      <style>{`
        @keyframes ff-loader-ball-roll {
          0% { transform: rotate(0deg) translateY(0); }
          25% { transform: rotate(90deg) translateY(-1px); }
          50% { transform: rotate(180deg) translateY(0); }
          75% { transform: rotate(270deg) translateY(-1px); }
          100% { transform: rotate(360deg) translateY(0); }
        }
        @keyframes ff-loader-track-pulse {
          0%, 100% { opacity: 0.45; transform: scaleX(0.92); }
          50% { opacity: 0.85; transform: scaleX(1); }
        }
      `}</style>
      <div style={{
        background: overlay ? 'linear-gradient(135deg,#0f0f1a,#141428)' : 'rgba(255,255,255,0.03)',
        border: overlay ? '1px solid rgba(255,215,0,0.2)' : '1px solid rgba(255,255,255,0.08)',
        borderRadius: overlay ? 18 : 14,
        padding: overlay ? '18px 22px' : compact ? '12px 14px' : '14px 16px',
        boxShadow: overlay ? '0 16px 48px rgba(0,0,0,0.7)' : 'none',
        textAlign: 'center',
        minWidth: overlay ? 240 : undefined,
      }}>
        <div style={{ display:'grid', justifyItems:'center', gap: compact ? 6 : 8 }}>
          <div style={{ position:'relative', width: compact ? 58 : 72, height: compact ? 26 : 32 }}>
            <div style={{
              position:'absolute',
              left:'50%',
              bottom:0,
              width: compact ? 42 : 52,
              height: 6,
              borderRadius:999,
              background:'linear-gradient(90deg, rgba(255,215,0,0.05), rgba(255,255,255,0.26), rgba(255,215,0,0.05))',
              transform:'translateX(-50%)',
              animation:'ff-loader-track-pulse 1.2s ease-in-out infinite',
            }}/>
            <div style={{
              position:'absolute',
              left:'50%',
              top:0,
              transform:'translateX(-50%)',
              fontSize: compact ? 20 : 24,
              lineHeight:1,
              filter:'drop-shadow(0 8px 14px rgba(0,0,0,0.25))',
              animation:'ff-loader-ball-roll 1s linear infinite',
              transformOrigin:'50% 52%',
            }}>
              ⚽
            </div>
          </div>
          <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize: overlay ? 22 : compact ? 17 : 18, color:'#ffd700', letterSpacing:2 }}>
            {String(label).toUpperCase()}
          </div>
          {sublabel ? (
            <div style={{ fontSize: compact ? 11 : 12, color:'#777', lineHeight:1.45 }}>
              {sublabel}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TooltipResultsStrip({ entries }) {
  if (!entries.length) {
    return <div style={{fontSize:11,color:"#666"}}>No recent match results yet.</div>;
  }

  return (
    <div style={{display:"grid",gridTemplateColumns:`repeat(${entries.length}, minmax(0,1fr))`,gap:6}}>
      {entries.map((entry, index) => {
        const result = entry.teamResult || "?";
        const bg = result === "Win" ? "rgba(76,175,80,0.18)" : result === "Loss" ? "rgba(244,67,54,0.18)" : "rgba(255,255,255,0.08)";
        const border = result === "Win" ? "rgba(76,175,80,0.42)" : result === "Loss" ? "rgba(244,67,54,0.42)" : "rgba(255,255,255,0.12)";
        const color = result === "Win" ? "#7ed487" : result === "Loss" ? "#ff8a80" : "#bbb";
        return (
          <div key={`${entry.date}-${index}`} style={{borderRadius:10,padding:"7px 4px",background:bg,border:`1px solid ${border}`,textAlign:"center"}}>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,lineHeight:1,color}}>
              {result === "Win" ? "W" : result === "Loss" ? "L" : "D"}
            </div>
            <div style={{fontSize:9,color:"#777",marginTop:2}}>
              {entry.teamGoals != null && entry.conceded != null ? `${entry.teamGoals}-${entry.conceded}` : "—"}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TooltipFormSparkline({ entries }) {
  const points = entries
    .map((entry, index) => ({ value: typeof entry.rating === "number" ? entry.rating : null, index }))
    .filter((point) => point.value != null);

  if (!entries.length) {
    return <div style={{fontSize:11,color:"#666"}}>No recent games yet.</div>;
  }
  if (!points.length) {
    return <div style={{fontSize:11,color:"#666"}}>No recent ratings to chart yet.</div>;
  }

  const width = 220;
  const height = 64;
  const padX = 10;
  const padY = 10;
  const min = 3;
  const max = 10;
  const stepX = entries.length > 1 ? (width - padX * 2) / (entries.length - 1) : 0;
  const xFor = (index) => padX + index * stepX;
  const yFor = (value) => padY + ((max - value) / (max - min)) * (height - padY * 2);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="64" style={{display:"block"}}>
        {[4, 6, 8].map((marker) => (
          <line
            key={marker}
            x1={padX}
            x2={width - padX}
            y1={yFor(marker)}
            y2={yFor(marker)}
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="4 4"
          />
        ))}
        {points.slice(0, -1).map((point, index) => {
          const next = points[index + 1];
          const segmentColor = getRatingHeatColor((point.value + next.value) / 2);
          return (
            <line
              key={`tooltip-seg-${point.index}-${next.index}`}
              x1={xFor(point.index)}
              y1={yFor(point.value)}
              x2={xFor(next.index)}
              y2={yFor(next.value)}
              stroke={segmentColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
        {points.map((point) => (
          <circle key={point.index} cx={xFor(point.index)} cy={yFor(point.value)} r="3.5" fill={getRatingHeatColor(point.value)} stroke="#121220" strokeWidth="2" />
        ))}
      </svg>
      <div style={{display:"grid",gridTemplateColumns:`repeat(${entries.length}, minmax(0,1fr))`,gap:6,marginTop:4}}>
        {entries.map((entry, index) => (
          <div key={`${entry.date}-tooltip-${index}`} style={{textAlign:"center",fontSize:9,color:typeof entry.rating === "number" ? getRatingHeatColor(entry.rating) : "#777",fontWeight:700}}>
            {typeof entry.rating === "number" ? entry.rating.toFixed(1) : "—"}
          </div>
        ))}
      </div>
    </div>
  );
}

function PosBadge({ pos, size="small" }) {
  const m = POS_META[pos]||POS_META.attacker;
  const sm = size==="small";
  return (
    <span style={{
      display:"inline-flex",alignItems:"center",gap:4,
      background:`${m.color}22`,border:`1px solid ${m.color}44`,
      borderRadius:12,padding:sm?"2px 8px":"4px 10px",
      fontSize:sm?10:12,color:m.color,fontWeight:700
    }}>{m.icon} {m.label}</span>
  );
}

// ── Tooltip ──
function Tooltip({ player, stats, style }) {
  const attributeMode = getPlayerAttributeMode(player || {});
  const attributeSummary = attributeMode === "advanced" ? getAttributeSummary(player || {}) : null;
  const recentEntries = getRecentTooltipEntries(stats);
  const recentRatings = recentEntries.map((entry) => entry.rating).filter((rating) => typeof rating === "number");
  const recentAvg = recentRatings.length ? recentRatings.reduce((sum, rating) => sum + rating, 0) / recentRatings.length : null;
  const expectedImpact = getExpectedImpactValue(stats, attributeSummary);
  const formStatus = getFormStatus(recentAvg, expectedImpact);
  return (
    <div style={{
      position:"fixed",zIndex:9999,pointerEvents:"none",
      background:"linear-gradient(135deg,#0f0f1a 80%,#1a1a2e)",
      border:"1px solid rgba(255,220,50,0.3)",borderRadius:12,
      padding:"14px 18px",minWidth:250,boxShadow:"0 8px 40px rgba(0,0,0,0.7)",...style
    }}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
        <PlayerAvatar player={player} size={36}/>
        <div>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:"#ffd700",letterSpacing:2}}>{player.name}</div>
          <div style={{fontSize:11,color:"#888"}}>Since {player.joinedYear}{stats.spanYears>0?" · "+stats.spanYears.toFixed(1)+"yr tracked":""}{stats.joinYearsAgo>0&&stats.joinYearsAgo-stats.spanYears>=2?" ("+stats.joinYearsAgo.toFixed(1)+"yr total)":""}</div>
              {stats.inactivity && (
                <div style={{fontSize:10,color:stats.inactivity.color,marginTop:2,fontWeight:700}}>
                  {stats.inactivity.icon} Last seen {Math.round(stats.monthsInactive)}mo ago
                </div>
              )}
        </div>
      </div>
      <div style={{marginBottom:8}}><PlaystyleBadge playstyle={stats.playstyle} size="small"/></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,marginBottom:10}}>
        <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"8px 10px"}}>
          <div style={{fontSize:10,color:"#666",fontWeight:700,letterSpacing:1}}>LAST 5 AVG</div>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,lineHeight:1,color:recentAvg != null ? getRatingHeatColor(recentAvg) : "#ffd700",marginTop:3}}>
            {recentAvg != null ? recentAvg.toFixed(1) : "—"}
          </div>
        </div>
        <div style={{background:formStatus.bg,border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"8px 10px"}}>
          <div style={{fontSize:10,color:"#666",fontWeight:700,letterSpacing:1}}>FORM STATUS</div>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,lineHeight:1,color:formStatus.color,marginTop:5}}>
            {formStatus.label}
          </div>
        </div>
      </div>
      <div style={{marginBottom:10}}>
        <div style={{fontSize:10,color:"#666",marginBottom:6,fontWeight:700,letterSpacing:1}}>LAST 5 RESULTS</div>
        <TooltipResultsStrip entries={recentEntries} />
      </div>
      <div style={{borderTop:"1px solid #222",paddingTop:8}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
          <div style={{fontSize:10,color:"#666",fontWeight:700,letterSpacing:1}}>RECENT FORM</div>
          <div style={{fontSize:10,color:"#888"}}>Expected {expectedImpact.toFixed(1)}</div>
        </div>
        <TooltipFormSparkline entries={recentEntries} />
      </div>
      {stats.avgContrib!==null && (
        <div style={{borderTop:"1px solid #222",paddingTop:8,marginTop:8}}>
          <div style={{fontSize:10,color:"#666",marginBottom:4}}>AVG CONTRIBUTION</div>
          <ContribBar pct={stats.avgContrib} label="" tier={stats.avgContrib>=70?"carried":stats.avgContrib>=50?"dominant":stats.avgContrib>=30?"key":stats.avgContrib>=15?"contributor":"low"} size="small"/>
        </div>
      )}
    </div>
  );
}


// ── Accolades Panel ──
function AccoladesPanel({ milestones, onClose, playerName }) {
  const byRarity = { obsidian:[], platinum:[], gold:[], silver:[], bronze:[] };
  milestones.forEach(m => { if(byRarity[m.rarity]) byRarity[m.rarity].push(m); });
  const rarityOrder = ["obsidian","platinum","gold","silver","bronze"];
  return (
    // Full-screen backdrop — click outside to close
    <div onClick={onClose}
      style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",
        zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()}
        style={{background:"linear-gradient(135deg,#0a0a18,#10102a)",
          borderRadius:20,border:"1px solid rgba(255,215,0,0.25)",
          padding:24,width:"100%",maxWidth:500,maxHeight:"80vh",
          overflowY:"auto",boxShadow:"0 24px 80px rgba(0,0,0,0.9)"}}>
        {/* Header */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
          <div>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#ffd700",letterSpacing:3}}>🏅 ACCOLADES</div>
            {playerName&&<div style={{fontSize:11,color:"#555",letterSpacing:1}}>{playerName.toUpperCase()}</div>}
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",
            borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:13,padding:"4px 12px",lineHeight:1.4}}>✕</button>
        </div>
      {milestones.length === 0 && (
        <div style={{color:"#555",fontSize:12,textAlign:"center",marginTop:30}}>No accolades yet — keep playing!</div>
      )}
      {rarityOrder.map(rarity => {
        const list = byRarity[rarity];
        if (!list.length) return null;
        const r = RARITY[rarity];
        return (
          <div key={rarity} style={{marginBottom:14}}>
            <div style={{fontSize:10,fontWeight:700,color:r.color,letterSpacing:2,marginBottom:6,
              textShadow:`0 0 8px ${r.glow}`}}>
              {r.label.toUpperCase()}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {list.map(m=>(
                <div key={m.id} style={{
                  display:"flex",alignItems:"center",gap:10,padding:"8px 10px",
                  background:`${r.color}10`,borderRadius:10,
                  border:`1px solid ${r.color}30`,
                  boxShadow:`0 0 10px ${r.glow}`
                }}>
                  <span style={{fontSize:20,flexShrink:0}}>{m.badge}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:12,color:r.color}}>{m.label}</div>
                    <div style={{fontSize:10,color:"#666",marginTop:1,lineHeight:1.4}}>{m.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

// ── Player Card ──
function PlayerCard({ player, stats, onClick, onEdit, weeks=[], playerAbsences={}, onShowAbsences }) {
  const [hover,setHover]           = useState(false);
  const [showAccolades,setShowAcc] = useState(false);
  const ct = stats.avgContrib;
  const tier = ct===null?null:ct>=70?"carried":ct>=50?"dominant":ct>=30?"key":ct>=15?"contributor":"low";
  const attributeMode = getPlayerAttributeMode(player || {});
  const attributeSummary = attributeMode === "advanced" ? getAttributeSummary(player || {}) : null;
  const unconfirmedAbsences = onShowAbsences
    ? weeks.filter(w=>!w.isSeason&&w.date&&!w.players?.some(p=>p.playerId===player.id)&&!playerAbsences[`${player.id}_${w.date}`])
    : [];
  const expandableSections = Boolean(
    (ct!==null && tier) ||
    (attributeMode !== "basic" && player.attributes && player.attributes.length > 0) ||
    (attributeMode !== "basic" && player.negativeAttributes && player.negativeAttributes.length > 0) ||
    stats.togetherList[0] ||
    (stats.milestones && stats.milestones.length > 0) ||
    unconfirmedAbsences.length
  );
  const showExpandedBody = hover && expandableSections;
  const collapsedCardHeight = attributeMode === "advanced" ? 402 : attributeMode === "basic" ? 350 : 332;
  const expandedCardWidth = attributeMode === "advanced" ? 332 : 300;
  const goalInvolvementsPerGame = Number.isFinite(Number(stats.gipg))
    ? Number(stats.gipg)
    : (Number(stats.games) || 0)
      ? ((Number(stats.goals) || 0) + (Number(stats.assists) || 0)) / Number(stats.games)
      : 0;
  const goalInvolvementsPerGameLabel = goalInvolvementsPerGame
    ? (Math.round(goalInvolvementsPerGame * 100) / 100).toFixed(goalInvolvementsPerGame >= 10 ? 1 : 2).replace(/\.?0+$/, "")
    : "0";

  return (
    <>
      <div style={{ position:"relative", minHeight: collapsedCardHeight, overflow:"visible", zIndex:hover?30:1 }}>
        <div
        onMouseEnter={()=>setHover(true)}
        onMouseLeave={()=>setHover(false)}
        onClick={()=>onClick(player)}
        style={{
          position:"absolute",
          top:0,
          left:hover?"50%":0,
          width:hover?`${expandedCardWidth}px`:"100%",
          maxWidth:hover?`min(${expandedCardWidth}px, calc(100vw - 32px))`:"100%",
          background:hover?"linear-gradient(135deg,#1a1a2e,#16213e)":"linear-gradient(135deg,#0f0f1a,#141428)",
          border:hover?"1px solid rgba(255,215,0,0.5)":"1px solid rgba(255,255,255,0.07)",
          borderRadius:16,padding:"18px 18px 16px",cursor:"pointer",
          transition:"transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease, background 0.22s ease, width 0.22s ease, left 0.22s ease",
          transform:hover?"translateX(-50%) translateY(-6px)":"none",
          boxShadow:hover?"0 26px 54px rgba(0,0,0,0.48)":"0 2px 12px rgba(0,0,0,0.4)",
          overflow:"hidden",
          zIndex:hover?40:1
        }}>
        {/* Top row */}
        <div style={{display:"none",alignItems:"center",gap:14,marginBottom:12}}>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#ffd700",letterSpacing:2}}>{player.name}</div>
              {false && onEdit && (
                <button onClick={e=>{e.stopPropagation();onEdit(player);}}
                  style={{background:"none",border:"none",cursor:"pointer",fontSize:13,color:"#555",padding:"2px 4px",lineHeight:1,borderRadius:4}}
                  title="Edit player">✏️</button>
              )}
            </div>
            {/* Experience badge only next to name */}
            {stats.games > 0 && (
              <span title={stats.experienceBadge.desc} style={{
                fontSize:10,padding:"2px 7px",borderRadius:10,fontWeight:700,cursor:"default",marginTop:2,display:"inline-block",
                background:`${stats.experienceBadge.color}18`,color:stats.experienceBadge.color,
                border:`1px solid ${stats.experienceBadge.color}44`
              }}>{stats.experienceBadge.badge} {stats.experienceBadge.label}</span>
            )}
            <div style={{display:"flex",gap:6,alignItems:"center",marginTop:3}}>
              <PosBadge pos={player.defaultPosition}/>
            </div>
          </div>
          <div style={{display:"none",textAlign:"right"}}>
            <div style={{fontSize:26,fontWeight:900,color:stats.avgRating?"#fff":"#444",fontFamily:"'Bebas Neue',cursive"}}>{stats.avgRating||"—"}</div>
            <div style={{fontSize:10,color:"#888"}}>
              {(()=>{
                const wh=stats.weekHistory||[];
                const tracked=wh.filter(w=>!w.appearanceOnly).length;
                const total=wh.length;
                if(total===0||!stats.avgRating) return "AVG RTG";
                if(tracked===0) return "AVG RTG ~";
                if(tracked/total<0.5) return "AVG RTG ~";
                return "AVG RTG";
              })()}
            </div>
            <div style={{marginTop:5,fontSize:20,fontWeight:700,color:"#f0e4b8",fontFamily:"'Bebas Neue',cursive",letterSpacing:1.2,lineHeight:1}}>{attributeSummary?.overall ?? "—"}</div>
            <div style={{fontSize:9,color:"#9a8f69",letterSpacing:1,fontWeight:700}}>PLAYER OVR</div>
          </div>
        </div>

        {stats.games > 0 && (
          <div style={{display:"flex",justifyContent:"flex-start",marginBottom:10}}>
            <span title={stats.experienceBadge.desc} style={{
              fontSize:10,padding:"3px 8px",borderRadius:10,fontWeight:700,cursor:"default",display:"inline-block",
              background:`${stats.experienceBadge.color}18`,color:stats.experienceBadge.color,
              border:`1px solid ${stats.experienceBadge.color}44`
            }}>{stats.experienceBadge.badge} {stats.experienceBadge.label}</span>
          </div>
        )}

        {attributeMode !== "advanced" && (
          <div style={{
            display:"flex",
            alignItems:"center",
            justifyContent:"space-between",
            gap:14,
            marginBottom:14,
            padding:"12px 14px",
            background:"rgba(255,255,255,0.04)",
            border:"1px solid rgba(255,255,255,0.08)",
            borderRadius:14,
          }}>
            <div style={{display:"flex",alignItems:"center",gap:12,minWidth:0}}>
              <PlayerAvatar player={player} size={54}/>
              <div style={{minWidth:0}}>
                <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:26,color:"#ffd700",letterSpacing:2,lineHeight:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                  {player.name}
                </div>
                <div style={{display:"flex",gap:6,alignItems:"center",marginTop:5,flexWrap:"wrap"}}>
                  <PosBadge pos={player.defaultPosition}/>
                </div>
              </div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontSize:28,fontWeight:900,color:stats.avgRating?"#fff":"#444",fontFamily:"'Bebas Neue',cursive",lineHeight:1}}>
                {stats.avgRating || "—"}
              </div>
              <div style={{fontSize:10,color:"#888",letterSpacing:1}}>
                {getAvgRatingLabel(stats)}
              </div>
            </div>
          </div>
        )}

        {attributeMode === "advanced" && attributeSummary && (
          <div style={{marginBottom:12}}>
            <FifaAttributeCard
              player={player}
              attributeSummary={attributeSummary}
              size={showExpandedBody ? "large" : "small"}
              expanded={showExpandedBody}
              avgRating={stats.avgRating}
              avgRatingLabel={getAvgRatingLabel(stats)}
            />
          </div>
        )}
        {attributeMode === "basic" && (
          <div style={{marginBottom:12}}>
            <BasicAttributePanel attributes={player.attributes || []} negativeAttributes={player.negativeAttributes || []} compact />
          </div>
        )}

        {!expandableSections && (
          <div style={{marginBottom:10}}><PlaystyleBadge playstyle={stats.playstyle}/></div>
        )}

        {/* Stats mini grid */}
        {(()=>{
          const wh = stats.weekHistory||[];
          const totalGames = stats.games||0;
          const appOnly = wh.filter(w=>w.appearanceOnly).length;
          const weeklyTracked = wh.filter(w=>!w.appearanceOnly).length;
          // Season imports WITH goals or assists count as tracked
          const seasonTracked = (stats.seasonHistory||[]).filter(s=>!s.untracked).reduce((n,s)=>n+s.games,0);
          const seasonUntracked = (stats.seasonHistory||[]).filter(s=>s.untracked).reduce((n,s)=>n+s.games,0);
          const trackedGames = weeklyTracked + seasonTracked;
          const hasAnyTracked = trackedGames > 0;
          const allAppsOnly = totalGames > 0 && !hasAnyTracked;
          const gDisplay = totalGames===0 ? 0 : allAppsOnly ? "—" : stats.goals;
          const aDisplay = totalGames===0 ? 0 : allAppsOnly ? "—" : stats.assists;
          const gColor = allAppsOnly ? "#444" : "#fff";
          const aColor = allAppsOnly ? "#444" : "#fff";
          return (
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:10}}>
              <div style={{textAlign:"center",background:"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px 4px"}}>
                <div style={{fontSize:16}}>⚽</div>
                <div style={{fontWeight:700,color:gColor,fontSize:16}}>{gDisplay}</div>
                <div style={{fontSize:10,color:"#666"}}>Goals</div>
              </div>
              <div style={{textAlign:"center",background:"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px 4px"}}>
                <div style={{height:18,display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <FootballBootIcon muted={allAppsOnly} />
                </div>
                <div style={{fontWeight:700,color:aColor,fontSize:16}}>{aDisplay}</div>
                <div style={{fontSize:10,color:"#666"}}>Assists</div>
              </div>
              <div title={trackedGames<totalGames&&totalGames>0?`${totalGames} appearances — only ${trackedGames} tracked with detail`:""}
                style={{textAlign:"center",background:"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px 4px",cursor:"default"}}>
                <div style={{fontSize:16}}>🎮</div>
                <div style={{fontWeight:900,color:"#fff",fontSize:18}}>{totalGames}</div>
                <div style={{fontSize:10,color:"#666",marginTop:1}}>Games</div>
                {trackedGames<totalGames&&totalGames>0 && (
                  <div style={{fontSize:9,color:"rgba(255,255,255,0.25)",marginTop:2}}>{trackedGames} tracked</div>
                )}
              </div>
            </div>
          );
        })()}

        <div style={{
          maxHeight: showExpandedBody ? 560 : 0,
          opacity: showExpandedBody ? 1 : 0,
          overflow:"hidden",
          transition:"max-height 0.3s ease, opacity 0.18s ease, margin-top 0.3s ease, padding-top 0.3s ease, border-top-color 0.3s ease",
          marginTop: showExpandedBody ? 6 : 0,
          paddingTop: showExpandedBody ? 8 : 0,
          borderTop: "1px solid",
          borderTopColor: showExpandedBody ? "rgba(255,255,255,0.08)" : "transparent",
        }}>
        <div style={{
          marginBottom:10,
          padding:"8px 10px",
          background:"rgba(255,255,255,0.035)",
          border:"1px solid rgba(255,255,255,0.06)",
          borderRadius:10,
          display:"flex",
          alignItems:"center",
          justifyContent:"space-between",
          gap:10,
        }}>
          <div>
            <div style={{fontSize:10,color:"#777",fontWeight:800,letterSpacing:1}}>GOAL INVOLVEMENTS</div>
            <div style={{fontSize:11,color:"#aaa",marginTop:2}}>Per game</div>
          </div>
          <div style={{fontWeight:900,fontSize:18,lineHeight:1,color:"#fff"}}>
            {goalInvolvementsPerGameLabel}
          </div>
        </div>

          <div style={{marginBottom:10}}><PlaystyleBadge playstyle={stats.playstyle}/></div>

        {/* Contribution bar */}
        {ct!==null && tier && (
          <div style={{marginBottom:8,padding:"8px 10px",background:"rgba(255,255,255,0.03)",borderRadius:10}}>
            <div style={{fontSize:10,color:"#555",marginBottom:4}}>AVG TEAM CONTRIBUTION</div>
            <ContribBar pct={ct} label={tier==="carried"?"Carried":tier==="dominant"?"Dominant":tier==="key"?"Key Role":tier==="contributor"?"Contributor":"Low Impact"} tier={tier} size="small"/>
          </div>
        )}

        {attributeMode !== "basic" && player.attributes && player.attributes.length > 0 && (
          <div style={{marginBottom:8}}>
            <div style={{fontSize:10,color:"#666",marginBottom:5,fontWeight:700,letterSpacing:1}}>KNOWN FOR</div>
            <KnownForChips attributes={player.attributes} compact />
          </div>
        )}
        {attributeMode !== "basic" && player.negativeAttributes && player.negativeAttributes.length > 0 && (
          <div style={{marginBottom:8}}>
            <div style={{fontSize:10,color:"#666",marginBottom:5,fontWeight:700,letterSpacing:1}}>WEAKNESSES</div>
            <NegativeAttributeChips attributes={player.negativeAttributes} compact />
          </div>
        )}
        {stats.togetherList[0] && (
          <div style={{fontSize:11,color:"#666",borderTop:"1px solid #1a1a2e",paddingTop:8,marginBottom:8}}>
            🤝 <span style={{color:"#4fc3f7"}}>{stats.togetherList[0].player.emoji} {stats.togetherList[0].player.name}</span> most often ({stats.togetherList[0].count}x)
          </div>
        )}
        {/* Accolades button */}
        {stats.milestones && stats.milestones.length > 0 && (
          <button
            onClick={e=>{e.stopPropagation();setShowAcc(true);}}
            style={{width:"100%",padding:"7px 0",background:"rgba(255,215,0,0.07)",
              border:"1px solid rgba(255,215,0,0.2)",borderRadius:10,cursor:"pointer",
              color:"#ffd700",fontSize:11,fontWeight:700,letterSpacing:1,
              display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            🏅 {stats.milestones.length} ACCOLADE{stats.milestones.length!==1?"S":""}
            {/* Rarity preview dots */}
            <span style={{display:"flex",gap:2,marginLeft:2}}>
              {["obsidian","platinum","gold","silver","bronze"].filter(r=>stats.milestones.some(m=>m.rarity===r)).map(r=>(
                <span key={r} style={{width:5,height:5,borderRadius:"50%",background:RARITY[r].color,display:"inline-block"}}/>
              ))}
            </span>
          </button>
        )}
        {/* Missing match days badge */}
        {onShowAbsences && (() => {
          const unconfirmed = unconfirmedAbsences;
          if (!unconfirmedAbsences.length) return null;
          return (
            <button onClick={e=>{e.stopPropagation();onShowAbsences(player);}} style={{
              width:"100%",marginTop:6,padding:"7px 0",
              background:"rgba(255,152,0,0.1)",border:"1px solid rgba(255,152,0,0.3)",
              borderRadius:10,cursor:"pointer",color:"#ff9800",fontSize:11,fontWeight:700,
              display:"flex",alignItems:"center",justifyContent:"center",gap:6,
            }}>
              📅 Missing from {unconfirmed.length} match day{unconfirmed.length!==1?"s":""}
            </button>
          );
        })()}
        </div>
        </div>
      </div>
      {showAccolades && <AccoladesPanel milestones={stats.milestones} playerName={player.name} onClose={()=>setShowAcc(false)}/>}
    </>
  );
}



// ─────────────────────────────────────────────
// LEADERBOARD SECTION (with year filter)
// ─────────────────────────────────────────────

// StatWithLip — goal/assist/error/notable/flair input with detail dropdown
function StatWithLip({ field, label, value, onChange, goalDetails, assistDetails, flairDetails,
  onGoalDetailChange, onAssistDetailChange, onFlairDetailChange, goalsCount, assistsCount,
  errorDetails, onErrorDetailChange, notableMistakeDetails, onNotableDetailChange }) {
  const [open, setOpen] = React.useState(false);
  const count = value || 0;

  // Derived flair from goals
  const goalFlairs = (goalDetails||[]).filter(g=>g&&GOAL_TYPES.find(t=>t.id===g.type)?.flair)
    .map(g=>({ type:g.type, fromGoal:true }));
  // Derived flair from assists
  const assistFlairs = (assistDetails||[]).filter(a=>a&&ASSIST_TYPES.find(t=>t.id===a.type)?.flair)
    .map(a=>({ type:a.type, fromAssist:true }));
  // Pure flairs = flairDetails that aren't from goals/assists
  const pureFlair = (flairDetails||[]).filter(f=>!f.fromGoal&&!f.fromAssist);
  // Total flair = goalFlairs + assistFlairs + pureFlair
  const totalFlair = goalFlairs.length + assistFlairs.length + pureFlair.length;

  const renderGoalLip = () => (
    <div style={{paddingTop:8}}>
      {Array.from({length:count}).map((_,i)=>{
        const detail = (goalDetails||[])[i] || {type:"normal"};
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            <span style={{fontSize:11,color:"#555",minWidth:44}}>Goal {i+1}</span>
            <div style={{display:"flex",flexWrap:"wrap",gap:4,flex:1}}>
              {GOAL_TYPES.map(t=>{
                const active = detail.type === t.id;
                return (
                  <button key={t.id} onClick={()=>onGoalDetailChange&&onGoalDetailChange(i,t.id)}
                    style={{padding:"3px 7px",borderRadius:7,border:"none",cursor:"pointer",fontSize:11,
                      display:"flex",alignItems:"center",gap:3,
                      background:active?"rgba(255,138,101,0.2)":"rgba(255,255,255,0.04)",
                      color:active?"#ff8a65":t.flair?"#ab47bc":"#555",
                      outline:active?"1px solid rgba(255,138,101,0.4)":t.flair?"1px solid rgba(171,71,188,0.2)":"1px solid rgba(255,255,255,0.06)",
                      fontWeight:active?700:400}}>
                    {t.icon}{t.flair&&<span style={{fontSize:8,color:"#ab47bc",marginLeft:1}}>✨</span>} {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderAssistLip = () => (
    <div style={{paddingTop:8}}>
      {Array.from({length:count}).map((_,i)=>{
        const detail = (assistDetails||[])[i] || {type:"normal"};
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            <span style={{fontSize:11,color:"#555",minWidth:52}}>Assist {i+1}</span>
            <div style={{display:"flex",flexWrap:"wrap",gap:4,flex:1}}>
              {ASSIST_TYPES.map(t=>{
                const active = detail.type === t.id;
                return (
                  <button key={t.id} onClick={()=>onAssistDetailChange&&onAssistDetailChange(i,t.id)}
                    style={{padding:"3px 7px",borderRadius:7,border:"none",cursor:"pointer",fontSize:11,
                      display:"flex",alignItems:"center",gap:3,
                      background:active?"rgba(100,181,246,0.2)":"rgba(255,255,255,0.04)",
                      color:active?"#64b5f6":t.flair?"#ab47bc":"#555",
                      outline:active?"1px solid rgba(100,181,246,0.4)":t.flair?"1px solid rgba(171,71,188,0.2)":"1px solid rgba(255,255,255,0.06)",
                      fontWeight:active?700:400}}>
                    {t.icon}{t.flair&&<span style={{fontSize:8,color:"#ab47bc",marginLeft:1}}>✨</span>} {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderFlairLip = () => {
    // Show derived flairs (read-only), then pure flair slots
    const derivedItems = [
      ...goalFlairs.map((f,i)=>({...f, key:`g${i}`, label:GOAL_TYPES.find(t=>t.id===f.type)?.label||f.type, icon:GOAL_TYPES.find(t=>t.id===f.type)?.icon||"✨", source:"goal"})),
      ...assistFlairs.map((f,i)=>({...f, key:`a${i}`, label:ASSIST_TYPES.find(t=>t.id===f.type)?.label||f.type, icon:ASSIST_TYPES.find(t=>t.id===f.type)?.icon||"✨", source:"assist"})),
    ];
    // Pure flair slots = total flair count - derived
    const pureSlots = Math.max(0, count - derivedItems.length);

    const togglePureFlair = (idx, typeId) => {
      const newPure = [...pureFlair];
      if (!newPure[idx]) newPure[idx] = {type:"generic"};
      newPure[idx] = {type:typeId};
      if (onFlairDetailChange) onFlairDetailChange([...goalFlairs,...assistFlairs,...newPure]);
    };

    return (
      <div style={{paddingTop:8}}>
        {derivedItems.map((f,i)=>(
          <div key={f.key} style={{display:"flex",alignItems:"center",gap:8,marginBottom:5,opacity:0.6}}>
            <span style={{fontSize:11,color:"#555",minWidth:48}}>Flair {i+1}</span>
            <span style={{fontSize:11,padding:"3px 8px",borderRadius:7,
              background:"rgba(171,71,188,0.1)",color:"#ab47bc",
              border:"1px solid rgba(171,71,188,0.2)"}}>
              {f.icon} {f.label}
              <span style={{fontSize:9,color:"#666",marginLeft:4}}>← from {f.source}</span>
            </span>
          </div>
        ))}
        {Array.from({length:pureSlots}).map((_,i)=>{
          const slot = pureFlair[i] || {type:"generic"};
          return (
            <div key={`p${i}`} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <span style={{fontSize:11,color:"#555",minWidth:48}}>Flair {derivedItems.length+i+1}</span>
              <div style={{display:"flex",flexWrap:"wrap",gap:4,flex:1}}>
                {PURE_FLAIR_TYPES.map(t=>{
                  const active = slot.type === t.id;
                  return (
                    <button key={t.id} onClick={()=>togglePureFlair(i,t.id)}
                      style={{padding:"3px 7px",borderRadius:7,border:"none",cursor:"pointer",fontSize:11,
                        display:"flex",alignItems:"center",gap:3,
                        background:active?"rgba(171,71,188,0.2)":"rgba(255,255,255,0.04)",
                        color:active?"#ce93d8":"#555",
                        outline:active?"1px solid rgba(171,71,188,0.4)":"1px solid rgba(255,255,255,0.06)",
                        fontWeight:active?700:400}}>
                      {t.icon} {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {count===0&&<div style={{fontSize:11,color:"#444",padding:"4px 0"}}>No flair recorded — increase flair count above to add details.</div>}
      </div>
    );
  };

  const NOTABLE_TYPES = [
    {val:"missed_og",   icon:"😬", label:"Nearly own goal"},
    {val:"bad_touch",   icon:"🦶", label:"Bad touch"},
    {val:"misplaced",   icon:"🎯", label:"Misplaced pass"},
    {val:"lost_it",     icon:"💨", label:"Lost the ball"},
    {val:"missed_sitter",icon:"😱",label:"Missed sitter"},
    {val:"poor_header", icon:"🤕", label:"Poor header"},
    {val:"positional",  icon:"📍", label:"Poor positioning"},
    {val:"slipped",     icon:"🧊", label:"Slipped/fell"},
  ];

  const renderNotableLip = () => (
    <div style={{paddingTop:8}}>
      {Array.from({length:count}).map((_,i)=>{
        const current = (notableMistakeDetails||[])[i] || "bad_touch";
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            <span style={{fontSize:11,color:"#555",minWidth:52}}>Mistake {i+1}</span>
            <div style={{display:"flex",flexWrap:"wrap",gap:4,flex:1}}>
              {NOTABLE_TYPES.map(({val,icon,label})=>{
                const active = current === val;
                return (
                  <button key={val} onClick={()=>onNotableDetailChange&&onNotableDetailChange(i,val)}
                    style={{padding:"3px 8px",borderRadius:7,border:"none",cursor:"pointer",fontSize:11,
                      display:"flex",alignItems:"center",gap:3,
                      background:active?"rgba(255,152,0,0.2)":"rgba(255,255,255,0.04)",
                      color:active?"#ff9800":"#555",
                      outline:active?"1px solid rgba(255,152,0,0.4)":"1px solid rgba(255,255,255,0.06)",
                      fontWeight:active?700:400}}>
                    {icon} {label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderErrorLip = () => (
    <div style={{paddingTop:8}}>
      {Array.from({length:count}).map((_,i)=>{
        const current = (errorDetails||[])[i] || "error";
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            <span style={{fontSize:11,color:"#555",minWidth:52}}>Error {i+1}</span>
            <div style={{display:"flex",flexWrap:"wrap",gap:4,flex:1}}>
              {[
                {val:"error", icon:"❌", label:"Error"},
                {val:"og",    icon:"🙈", label:"Own Goal"},
                {val:"pen",   icon:"🟡", label:"Penalty Given"},
              ].map(({val,icon,lbl:btnLbl,label:btnLabel})=>{
                const active = current === val;
                return (
                  <button key={val} onClick={()=>onErrorDetailChange&&onErrorDetailChange(i,val)}
                    style={{padding:"3px 8px",borderRadius:7,border:"none",cursor:"pointer",fontSize:11,
                      display:"flex",alignItems:"center",gap:3,
                      background:active?"rgba(255,87,34,0.22)":"rgba(255,255,255,0.04)",
                      color:active?"#ff5722":"#555",
                      outline:active?"1px solid rgba(255,87,34,0.45)":"1px solid rgba(255,255,255,0.06)",
                      fontWeight:active?700:400}}>
                    {icon} {val==="error"?"Error":val==="og"?"Own Goal":"Penalty Given"}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  const hasLip = field==="goals"?count>0 : field==="assists"?count>0 : field==="errors"?count>0 : field==="notable"?count>0 : true;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:0}}>
      {/* Spinner row */}
      <div style={{display:"flex",flexDirection:"column",gap:4}}>
        <label style={{fontSize:11,color:"#888"}}>{label}</label>
        <input type="number" min="0" value={count} onChange={e=>onChange(+e.target.value)}
          style={{width:54,background:"rgba(255,255,255,0.07)",border:"1px solid #333",
            borderRadius:open?"8px 8px 0 0":"8px",
            padding:"7px 8px",color:"#fff",fontSize:16,textAlign:"center",transition:"border-radius 0.15s"}}/>
      </div>
      {/* Lip toggle */}
      {hasLip && (
        <button onClick={()=>setOpen(o=>!o)} style={{
          width:54,padding:"3px 0",background:"rgba(255,255,255,0.04)",
          border:"1px solid #333",borderTop:"none",
          borderRadius:"0 0 8px 8px",cursor:"pointer",
          color:open?"#ffd700":"#444",fontSize:10,lineHeight:1,
          display:"flex",alignItems:"center",justifyContent:"center"
        }}>
          {open?"▲":"▼"}
        </button>
      )}
      {/* Expanded panel */}
      {open && count > 0 && (
        <div style={{
          background:"rgba(255,255,255,0.03)",border:"1px solid #333",borderTop:"none",
          borderRadius:"0 0 10px 10px",padding:"8px 10px",marginBottom:4,
          minWidth:300,maxWidth:460,zIndex:10,position:"relative"
        }}>
          {field==="goals"   && renderGoalLip()}
          {field==="assists" && renderAssistLip()}
          {field==="flair"   && renderFlairLip()}
          {field==="errors"  && renderErrorLip()}
          {field==="notable" && renderNotableLip()}
        </div>
      )}
    </div>
  );
}


// ─────────────────────────────────────────────
// MATCH DESCRIPTION KEYWORD SYSTEM
// ─────────────────────────────────────────────
// Each entry: { pattern (regex), signal (flag name), display (highlighted label) }
// Signals are used by matchReport to add contextual narrative lines
// ─────────────────────────────────────────────

// Keyword highlighting
function normaliseForPlayer(text) {
  return text
    .replace(/\b(I|me|my|myself)\b/g, "he")
    .replace(/\bI'm\b/gi, "he is")
    .replace(/\bI've\b/gi, "he has")
    .replace(/\bI'd\b/gi, "he would")
    .replace(/\bI was\b/gi, "he was")
    .replace(/\bI (got|scored|played|had|made|ran|worked|missed|hit|forced|created|should|didn't|did)\b/gi, "he $1");
}

function extractPlayerSignals(notes) {
  if (!notes) return {};
  const normalised = normaliseForPlayer(notes);
  const signals = {};
  PLAYER_KEYWORDS.forEach(kw => {
    if (kw.pattern.test(normalised)) signals[kw.signal] = true;
  });
  return signals;
}

// Highlight player keywords in notes text
function HighlightedNotes({ notes }) {
  if (!notes) return null;
  const normalised = normaliseForPlayer(notes);
  const matches = [];
  PLAYER_KEYWORDS.forEach(kw => {
    if (!kw.color) return; // skip non-highlight entries
    let m;
    const re = new RegExp(kw.pattern.source, kw.pattern.flags.includes("g") ? kw.pattern.flags : kw.pattern.flags + "g");
    // Match against normalised but display original text at same positions
    while ((m = re.exec(normalised)) !== null) {
      if (m.index < notes.length)
        matches.push({ start:m.index, end:Math.min(m.index+m[0].length, notes.length), color:kw.color });
    }
  });
  matches.sort((a,b)=>a.start-b.start);
  const filtered=[]; let last=0;
  matches.forEach(m=>{if(m.start>=last){filtered.push(m);last=m.end;}});
  const parts=[]; let pos=0;
  filtered.forEach((m,i)=>{
    if(m.start>pos) parts.push(<span key={`t${i}`}>{notes.slice(pos,m.start)}</span>);
    parts.push(<span key={`k${i}`} style={{color:m.color,fontWeight:700,background:`${m.color}18`,borderRadius:4,padding:"0 3px",borderBottom:`1px solid ${m.color}55`}}>{notes.slice(m.start,m.end)}</span>);
    pos=m.end;
  });
  if(pos<notes.length) parts.push(<span key="tail">{notes.slice(pos)}</span>);
  return <span>{parts}</span>;
}

// Extract signals from a description string
function extractSignals(desc) {
  if (!desc) return {};
  const signals = {};
  MATCH_KEYWORDS.forEach(kw => {
    if (kw.pattern.test(desc)) signals[kw.signal] = true;
  });
  return signals;
}

// Render description with highlighted keywords inline
function HighlightedDesc({ desc, style }) {
  if (!desc) return null;
  let remaining = desc;
  const parts = [];
  let idx = 0;

  // Find all keyword matches with positions
  const matches = [];
  MATCH_KEYWORDS.forEach(kw => {
    let m;
    const re = new RegExp(kw.pattern.source, kw.pattern.flags.includes("g") ? kw.pattern.flags : kw.pattern.flags + "g");
    while ((m = re.exec(desc)) !== null) {
      matches.push({ start: m.index, end: m.index + m[0].length, text: m[0], color: kw.color, signal: kw.signal });
    }
  });

  // Sort by position, remove overlaps
  matches.sort((a,b) => a.start - b.start);
  const filtered = [];
  let last = 0;
  matches.forEach(m => {
    if (m.start >= last) { filtered.push(m); last = m.end; }
  });

  let pos = 0;
  filtered.forEach((m, i) => {
    if (m.start > pos) parts.push(<span key={`t${i}`}>{desc.slice(pos, m.start)}</span>);
    parts.push(
      <span key={`k${i}`} style={{
        color: m.color, fontWeight: 700,
        background: `${m.color}18`,
        borderRadius: 4, padding: "0 3px",
        borderBottom: `1px solid ${m.color}55`
      }}>{m.text}</span>
    );
    pos = m.end;
  });
  if (pos < desc.length) parts.push(<span key="tail">{desc.slice(pos)}</span>);

  return <span style={style}>{parts}</span>;
}


// ─────────────────────────────────────────────
// BAD FOUL ENTRY — player reference with live name matching
// ─────────────────────────────────────────────
function BadFoulEntry({ fouls, onChange, allPlayers, sessionPlayers=[] }) {
  const addFoul = () => onChange([...fouls, { targetName:"", targetId:null }]);
  const removeFoul = (i) => onChange(fouls.filter((_,idx)=>idx!==i));
  const updateFoul = (i, name) => {
    const matched = allPlayers.find(p =>
      p.name.toLowerCase().startsWith(name.toLowerCase()) && name.length >= 2
    );
    const newFouls = fouls.map((f,idx)=>idx===i
      ? { targetName:name, targetId: matched?.id || null }
      : f
    );
    onChange(newFouls);
  };

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
        <div style={{fontSize:11,color:"#888"}}>⚠️ Bad Fouls{fouls.length>0?` (${fouls.length})`:""}</div>
        <button onClick={addFoul} style={{fontSize:11,padding:"2px 8px",background:"rgba(255,87,34,0.15)",
          border:"1px solid rgba(255,87,34,0.3)",borderRadius:6,color:"#ff5722",cursor:"pointer"}}>+ Add</button>
      </div>
      {fouls.map((foul,i)=>{
        const matched = foul.targetId ? allPlayers.find(p=>p.id===foul.targetId) : null;
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:6,marginBottom:5}}>
            <span style={{fontSize:11,color:"#555",minWidth:16}}>{i+1}.</span>
            <div style={{flex:1,position:"relative"}}>
              <input
                value={foul.targetName}
                onChange={e=>updateFoul(i,e.target.value)}
                placeholder="Player injured (optional)"
                style={{width:"100%",background:"rgba(255,255,255,0.05)",border:`1px solid ${matched?"rgba(255,87,34,0.5)":"#333"}`,
                  borderRadius:7,padding:"5px 9px",color:"#fff",fontSize:12,boxSizing:"border-box"}}/>
              {matched && (
                <div style={{position:"absolute",right:6,top:"50%",transform:"translateY(-50%)",
                  fontSize:10,color:"#ff5722",fontWeight:700,pointerEvents:"none"}}>
                  ✓ {matched.name}
                </div>
              )}
            </div>
            <button onClick={()=>removeFoul(i)} style={{background:"none",border:"none",cursor:"pointer",
              color:"#555",fontSize:14,padding:"2px 4px"}}>✕</button>
          </div>
        );
      })}
    </div>
  );
}


// ── Confirm Dialog ──
function ConfirmDialog({ title, message, danger, onConfirm, onCancel }) {
  return (
    <div onClick={onCancel} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:5000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#0f0f1a",border:`1px solid ${danger?"rgba(244,67,54,0.4)":"rgba(255,215,0,0.2)"}`,borderRadius:18,padding:28,maxWidth:380,width:"100%",boxShadow:"0 20px 60px rgba(0,0,0,0.8)"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:danger?"#f44336":"#ffd700",letterSpacing:2,marginBottom:10}}>{title}</div>
        <div style={{fontSize:14,color:"#aaa",marginBottom:24,lineHeight:1.6}}>{message}</div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={onCancel} style={{flex:1,padding:"11px 0",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,color:"#aaa",cursor:"pointer",fontSize:14,fontWeight:600}}>Cancel</button>
          <button onClick={onConfirm} style={{flex:2,padding:"11px 0",background:danger?"rgba(244,67,54,0.2)":"rgba(255,215,0,0.15)",border:`1px solid ${danger?"#f44336":"#ffd700"}`,borderRadius:10,color:danger?"#f44336":"#ffd700",cursor:"pointer",fontSize:14,fontWeight:700,fontFamily:"'Bebas Neue',cursive",letterSpacing:1}}>
            {danger?"DELETE":"CONFIRM"}
          </button>
        </div>
      </div>
    </div>
  );
}

// KeywordPickerModal
function KeywordPickerModal({ currentDesc, onApply, onClose }) {
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState("all"); // "all"|"positive"|"negative"|"recognised"
  const [cat, setCat] = React.useState("All");
  const [selected, setSelected] = React.useState(new Set());
  const existing = (currentDesc||"").toLowerCase();

  const visible = KW_BANK.filter(kw => {
    if (filter === "positive" && kw.val <= 0) return false;
    if (filter === "negative" && kw.val >= 0) return false;
    if (filter === "recognised" && kw.type !== "recognised") return false;
    if (cat !== "All" && kw.cat !== cat) return false;
    if (search && !kw.label.includes(search.toLowerCase())) return false;
    return true;
  });

  const toggle = kw => {
    if (kw.type === "recognised") return; // recognised words can't be added directly
    setSelected(prev => { const n=new Set(prev); n.has(kw.label)?n.delete(kw.label):n.add(kw.label); return n; });
  };

  const apply = () => {
    const toAdd = [...selected].filter(l => !existing.includes(l));
    if (!toAdd.length) { onClose(); return; }
    const sep = currentDesc && currentDesc.trim() ? ", " : "";
    onApply((currentDesc||"").trimEnd() + sep + toAdd.join(", "));
    onClose();
  };

  const polColor = kw => kw.type==="recognised" ? "#64b5f6" : kw.val > 0 ? "#4caf50" : "#f44336";

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.9)",zIndex:4000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"linear-gradient(135deg,#0f0f1a,#141428)",
        border:"1px solid rgba(255,215,0,0.2)",borderRadius:20,padding:0,
        maxWidth:580,width:"100%",maxHeight:"85vh",display:"flex",flexDirection:"column",
        boxShadow:"0 24px 80px rgba(0,0,0,0.95)",overflow:"hidden",
      }}>
        {/* Header */}
        <div style={{padding:"20px 20px 0",flexShrink:0}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <div>
              <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:"#ffd700",letterSpacing:2}}>🏷️ KEYWORD BROWSER</div>
              <div style={{fontSize:11,color:"#555",marginTop:2}}>Keywords = tags with rating value. Recognised words = understood in context (pair with good/poor etc).</div>
            </div>
            <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:8,color:"#aaa",cursor:"pointer",fontSize:13,padding:"4px 12px",flexShrink:0}}>✕</button>
          </div>
          {/* Search */}
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search keywords..."
            style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:9,padding:"8px 12px",color:"#fff",fontSize:13,boxSizing:"border-box",marginBottom:10,outline:"none"}}/>
          {/* Polarity filter */}
          <div style={{display:"flex",gap:6,marginBottom:8,flexWrap:"wrap"}}>
            {[["all","All","#888"],["positive","+ Positive","#4caf50"],["negative","− Negative","#f44336"],["recognised","◎ Recognised","#64b5f6"]].map(([k,l,c])=>(
              <button key={k} onClick={()=>setFilter(k)} style={{
                padding:"4px 12px",borderRadius:20,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                background:filter===k?`${c}22`:"rgba(255,255,255,0.05)",
                color:filter===k?c:"#555",outline:filter===k?`1px solid ${c}55`:"none",
              }}>{l}</button>
            ))}
          </div>
          {/* Category filter */}
          <div style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:8,marginBottom:4}}>
            {KW_CATS.map(c=>(
              <button key={c} onClick={()=>setCat(c)} style={{
                padding:"3px 10px",borderRadius:20,border:"none",cursor:"pointer",fontSize:10,fontWeight:600,flexShrink:0,
                background:cat===c?"rgba(255,215,0,0.12)":"rgba(255,255,255,0.04)",
                color:cat===c?"#ffd700":"#555",outline:cat===c?"1px solid rgba(255,215,0,0.3)":"none",
              }}>{c}</button>
            ))}
          </div>
        </div>

        {/* Keyword grid */}
        <div style={{overflowY:"auto",padding:"8px 20px 16px",flex:1}}>
          {visible.length === 0 && <div style={{color:"#444",fontSize:13,textAlign:"center",padding:30}}>No keywords match</div>}
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {visible.map(kw => {
              const alreadyIn = existing.includes(kw.label.toLowerCase());
              const isSel = selected.has(kw.label);
              const col = polColor(kw);
              const isRecognised = kw.type === "recognised";
              return (
                <div key={kw.label} style={{position:"relative"}}>
                  <button
                    onClick={()=>toggle(kw)}
                    title={isRecognised ? (kw.hint||"Recognised word — use with a qualifier like good/poor") : `${kw.val>0?"+":""}${kw.val} rating`}
                    style={{
                      padding:"5px 11px",borderRadius:20,border:"none",
                      cursor:isRecognised?"default":"pointer",fontSize:12,fontWeight:isSel?700:400,
                      background:alreadyIn?"rgba(255,255,255,0.03)":isSel?`${col}22`:`${col}0d`,
                      color:alreadyIn?"#333":isSel?col:`${col}cc`,
                      outline:alreadyIn?`1px solid rgba(255,255,255,0.05)`:isSel?`1px solid ${col}88`:`1px solid ${col}33`,
                      opacity:isRecognised?0.8:1,
                      fontStyle:isRecognised?"italic":"normal",
                    }}>
                    {alreadyIn?"✓ ":isSel&&!isRecognised?"✓ ":""}
                    {!isRecognised&&!alreadyIn&&(kw.val>0?"+":"")}
                    {kw.label}
                    {isRecognised&&<span style={{fontSize:9,color:"#64b5f633",marginLeft:4}}>◎</span>}
                  </button>
                </div>
              );
            })}
          </div>
          {filter!=="recognised" && <div style={{marginTop:14,padding:"10px 14px",background:"rgba(100,181,246,0.05)",border:"1px solid rgba(100,181,246,0.1)",borderRadius:10,fontSize:11,color:"#555",lineHeight:1.7}}>
            <strong style={{color:"#64b5f6"}}>◎ Recognised words</strong> are understood by the system when paired with a qualifier.<br/>
            e.g. <em style={{color:"#888"}}>"good passing"</em> → positive · <em style={{color:"#888"}}>"poor decisions"</em> → negative.<br/>
            Switch to <strong style={{color:"#64b5f6"}}>Recognised</strong> filter to see them all.
          </div>}
        </div>

        {/* Footer */}
        <div style={{padding:"12px 20px",borderTop:"1px solid rgba(255,255,255,0.06)",display:"flex",gap:10,flexShrink:0}}>
          <button onClick={onClose} style={{flex:1,padding:"10px 0",background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer",fontWeight:600}}>Cancel</button>
          <button onClick={apply} disabled={selected.size===0}
            style={{flex:2,padding:"10px 0",
              background:selected.size?"linear-gradient(135deg,#ffd700,#ffaa00)":"rgba(255,255,255,0.05)",
              border:"none",borderRadius:10,color:selected.size?"#000":"#444",
              fontWeight:800,cursor:selected.size?"pointer":"default",
              fontFamily:"'Bebas Neue',cursive",fontSize:16,letterSpacing:2,
            }}>
            {selected.size>0?`ADD ${selected.size} KEYWORD${selected.size!==1?"S":""}` : "SELECT KEYWORDS"}
          </button>
        </div>
      </div>
    </div>
  );
}


// PlayerAvatar, ColorPicker, AttributeSlots
function PlayerAvatar({ player, size=40, onUpload, style={} }) {
  const color  = player.color  || "#607d8b";
  const photo  = player.photo  || null;
  const radius = size / 2;
  const border = Math.max(2, Math.round(size * 0.07));

  const handleClick = (e) => {
    if (!onUpload) return;
    e.stopPropagation();
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = ev => {
      const file = ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = re => onUpload(re.target.result);
      reader.readAsDataURL(file);
    };
    input.click();
  };

  return (
    <div
      onClick={handleClick}
      title={onUpload ? "Click to upload photo" : player.name}
      style={{
        width: size, height: size, borderRadius: "50%",
        border: `${border}px solid ${color}`,
        background: `${color}33`,
        display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden", flexShrink: 0, cursor: onUpload ? "pointer" : "default",
        position: "relative", boxSizing: "border-box",
        ...style
      }}>
      {photo
        ? <img src={photo} alt={player.name} style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/>
        : (
          <svg viewBox="0 0 24 24" width={size * 0.7} height={size * 0.7} style={{opacity:0.7}}>
            <path d={SILHOUETTE} fill={color}/>
          </svg>
        )
      }
      {onUpload && (
        <div style={{
          position:"absolute",inset:0,background:"rgba(0,0,0,0)",borderRadius:"50%",
          display:"flex",alignItems:"center",justifyContent:"center",
          transition:"background 0.15s",fontSize:size*0.25,opacity:0
        }}
          onMouseEnter={e=>{e.currentTarget.style.background="rgba(0,0,0,0.5)";e.currentTarget.style.opacity=1;}}
          onMouseLeave={e=>{e.currentTarget.style.background="rgba(0,0,0,0)";e.currentTarget.style.opacity=0;}}>
          📷
        </div>
      )}
    </div>
  );
}

// Colour picker strip for player edit
function ColorPicker({ value, onChange }) {
  const [open, setOpen] = React.useState(false);
  // Extended palette — all swatches + free input
  const FULL_PALETTE = [
    // Reds / Pinks
    "#f44336","#e53935","#c62828","#ff1744","#e91e63","#c2185b","#ff4081","#f06292",
    // Purples
    "#9c27b0","#7b1fa2","#ea80fc","#673ab7","#512da8","#7c4dff","#9c5fff","#ce93d8",
    // Blues / Cyan
    "#3f51b5","#303f9f","#536dfe","#2196f3","#1976d2","#40c4ff","#03a9f4","#0288d1",
    "#00bcd4","#00838f","#80deea","#4fc3f7",
    // Greens / Teal
    "#009688","#00796b","#a7ffeb","#4caf50","#388e3c","#69f0ae","#8bc34a","#558b2f",
    "#cddc39","#f4ff81",
    // Yellows / Oranges / Reds
    "#ffd700","#ffeb3b","#f9a825","#ffc107","#ff8f00","#ff9800","#e65100","#ff5722",
    "#bf360c","#ff3d00",
    // Browns / Greys
    "#795548","#4e342e","#a1887f","#607d8b","#455a64","#90a4ae","#b0bec5","#cfd8dc",
    "#757575","#424242","#fff","#bdbdbd",
  ];

  return (
    <div style={{marginBottom:14}}>
      <div style={{color:"#888",fontSize:12,marginBottom:8}}>PLAYER COLOUR</div>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        {/* Current colour swatch + click to open */}
        <button onClick={()=>setOpen(o=>!o)} style={{
          width:34,height:34,borderRadius:"50%",border:"3px solid rgba(255,255,255,0.2)",
          cursor:"pointer",background:value,flexShrink:0,
          boxShadow:`0 0 12px ${value}88`,transition:"box-shadow 0.2s"
        }}/>
        {/* Hex input */}
        <input
          type="text"
          value={value}
          onChange={e=>{
            const v = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
          }}
          onBlur={e=>{
            // Normalise on blur — if invalid, revert
            if (!/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(value);
          }}
          style={{
            width:90,background:"rgba(255,255,255,0.07)",border:"1px solid #444",
            borderRadius:8,padding:"6px 10px",color:"#fff",fontSize:13,
            fontFamily:"monospace",letterSpacing:1
          }}
        />
        {/* Native colour picker as fallback */}
        <label style={{cursor:"pointer",fontSize:11,color:"#555",textDecoration:"underline"}}>
          🎨 Pick
          <input type="color" value={value} onChange={e=>onChange(e.target.value)}
            style={{opacity:0,position:"absolute",width:0,height:0}}/>
        </label>
      </div>
      {/* Swatches dropdown */}
      {open && (
        <div style={{marginTop:8,background:"rgba(20,20,40,0.98)",border:"1px solid #333",
          borderRadius:12,padding:"10px 12px",
          display:"flex",flexWrap:"wrap",gap:5,maxWidth:300}}>
          {FULL_PALETTE.map(c=>(
            <button key={c} onClick={()=>{onChange(c);setOpen(false);}} style={{
              width:22,height:22,borderRadius:"50%",border:"none",cursor:"pointer",
              background:c,
              outline:value===c?"3px solid #fff":"2px solid transparent",
              transition:"transform 0.1s, outline 0.1s",
            }}
              onMouseEnter={e=>e.currentTarget.style.transform="scale(1.25)"}
              onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
            />
          ))}
        </div>
      )}
    </div>
  );
}


// ── Attribute Slot Picker ──
function AttributeSlots({ attrs, setAttrs }) {
  const [openSlot, setOpenSlot] = useState(null); // which slot index is open (0,1,2)

  const getGroup = (attr) => ATTRIBUTE_GROUPS.find(g => g.attrs.includes(attr));

  const handleSelect = (slot, attr) => {
    const next = [...attrs];
    next[slot] = attr;
    // Remove duplicates in other slots
    const deduped = next.map((a, i) => i !== slot && a === attr ? null : a);
    setAttrs(deduped.filter(Boolean).concat(Array(3).fill(null)).slice(0, 3).filter(Boolean));
    setOpenSlot(null);
  };

  const handleClear = (slot) => {
    const next = attrs.filter((_, i) => i !== slot);
    setAttrs(next);
    setOpenSlot(null);
  };

  return (
    <div style={{marginBottom:14}}>
      <div style={{color:"#888",fontSize:12,marginBottom:8}}>
        ATTRIBUTES <span style={{color:"#555",fontSize:11,fontWeight:400}}>(3 slots — shapes playstyle label and description)</span>
      </div>
      <div style={{display:"flex",gap:8,marginBottom:openSlot!==null?0:0}}>
        {[0,1,2].map(slot => {
          const attr  = attrs[slot] || null;
          const group = attr ? getGroup(attr) : null;
          const isOpen = openSlot === slot;
          return (
            <div key={slot} style={{flex:1,position:"relative"}}>
              {/* Slot button */}
              <button
                onClick={() => setOpenSlot(isOpen ? null : slot)}
                style={{
                  width:"100%",padding:"10px 10px",borderRadius:10,border:"none",cursor:"pointer",
                  background: attr ? `${group?.color||"#888"}22` : "rgba(255,255,255,0.05)",
                  color: attr ? (group?.color||"#fff") : "#444",
                  outline: isOpen ? "2px solid rgba(255,215,0,0.5)" : attr ? `1px solid ${group?.color||"#888"}44` : "1px solid #2a2a3a",
                  fontSize:12, fontWeight:700, textAlign:"center",
                  display:"flex",alignItems:"center",justifyContent:"space-between",gap:4
                }}>
                <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1,textAlign:"left"}}>
                  {attr || <span style={{color:"#333"}}>+ Attribute</span>}
                </span>
                {attr && (
                  <span
                    onClick={e=>{e.stopPropagation();handleClear(slot);}}
                    style={{fontSize:10,color:"#555",flexShrink:0,padding:"0 2px",cursor:"pointer"}}
                  >✕</span>
                )}
              </button>

              {/* Dropdown */}
              {isOpen && (
                <>
                  <div onClick={()=>setOpenSlot(null)} style={{position:"fixed",inset:0,zIndex:299}}/>
                  <div style={{
                    position:"absolute",top:"calc(100% + 6px)",left:0,right:0,
                    background:"#0f0f1a",border:"1px solid rgba(255,255,255,0.12)",
                    borderRadius:12,zIndex:300,maxHeight:280,overflowY:"auto",
                    boxShadow:"0 8px 32px rgba(0,0,0,0.8)",minWidth:180
                  }}>
                    {ATTRIBUTE_GROUPS.map(group=>(
                      <div key={group.key}>
                        <div style={{fontSize:10,color:group.color,fontWeight:700,padding:"8px 12px 4px",letterSpacing:1,borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
                          {group.label}
                        </div>
                        {group.attrs.map(a => {
                          const inOtherSlot = attrs.some((x,i)=>x===a&&i!==slot);
                          return (
                            <button key={a} onClick={()=>!inOtherSlot&&handleSelect(slot,a)}
                              disabled={inOtherSlot}
                              style={{
                                display:"block",width:"100%",padding:"7px 14px",
                                background: a===attr?"rgba(255,215,0,0.1)":"none",
                                border:"none",color:inOtherSlot?"#2a2a3a":a===attr?"#ffd700":"#aaa",
                                cursor:inOtherSlot?"not-allowed":"pointer",fontSize:12,textAlign:"left",
                                fontWeight:a===attr?700:400
                              }}
                              onMouseEnter={e=>{if(!inOtherSlot&&a!==attr)e.currentTarget.style.background="rgba(255,255,255,0.06)";}}
                              onMouseLeave={e=>{e.currentTarget.style.background=a===attr?"rgba(255,215,0,0.1)":"none";}}>
                              {a}{inOtherSlot?" (taken)":""}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      {attrs.length > 0 && (
        <div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:6}}>
          {attrs.map(a=>{
            const g=getGroup(a);
            return <span key={a} style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:12,background:`${g?.color||"#888"}20`,color:g?.color||"#888",border:`1px solid ${g?.color||"#888"}40`}}>{a}</span>;
          })}
        </div>
      )}
    </div>
  );
}

function ManualAttributeSlots({
  attrs,
  setAttrs,
  groups = ATTRIBUTE_GROUPS,
  slotCount = 3,
  title = "ATTRIBUTES",
  helper = "(3 slots - shapes playstyle label and description)",
  emptyLabel = "+ Attribute",
}) {
  const [openSlot, setOpenSlot] = useState(null);
  const getGroup = (attr) => groups.find((group) => group.attrs.includes(attr));

  const handleSelect = (slot, attr) => {
    const next = Array.from({ length: slotCount }, (_, index) => attrs[index] || null);
    next[slot] = attr;
    const deduped = next.map((value, index) => (index !== slot && value === attr ? null : value));
    setAttrs(deduped.filter(Boolean));
    setOpenSlot(null);
  };

  const handleClear = (slot) => {
    setAttrs(attrs.filter((_, index) => index !== slot));
    setOpenSlot(null);
  };

  return (
    <div style={{marginBottom:14}}>
      <div style={{color:"#888",fontSize:12,marginBottom:8}}>
        {title} <span style={{color:"#555",fontSize:11,fontWeight:400}}>{helper}</span>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>
        {Array.from({ length: slotCount }).map((_, slot) => {
          const attr = attrs[slot] || null;
          const group = attr ? getGroup(attr) : null;
          const isOpen = openSlot === slot;
          return (
            <div key={slot} style={{position:"relative"}}>
              <button
                onClick={() => setOpenSlot(isOpen ? null : slot)}
                style={{
                  width:"100%",padding:"10px 10px",borderRadius:10,border:"none",cursor:"pointer",
                  background: attr ? `${group?.color||"#888"}22` : "rgba(255,255,255,0.05)",
                  color: attr ? (group?.color||"#fff") : "#444",
                  outline: isOpen ? "2px solid rgba(255,215,0,0.5)" : attr ? `1px solid ${group?.color||"#888"}44` : "1px solid #2a2a3a",
                  fontSize:12, fontWeight:700,
                  display:"flex",alignItems:"center",justifyContent:"space-between",gap:4
                }}>
                <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1,textAlign:"left"}}>
                  {attr || <span style={{color:"#333"}}>{emptyLabel}</span>}
                </span>
                {attr && (
                  <span
                    onClick={e=>{e.stopPropagation();handleClear(slot);}}
                    style={{fontSize:10,color:"#555",flexShrink:0,padding:"0 2px",cursor:"pointer"}}
                  >x</span>
                )}
              </button>

              {isOpen && (
                <>
                  <div onClick={()=>setOpenSlot(null)} style={{position:"fixed",inset:0,zIndex:299}}/>
                  <div style={{
                    position:"absolute",top:"calc(100% + 6px)",left:0,right:0,
                    background:"#0f0f1a",border:"1px solid rgba(255,255,255,0.12)",
                    borderRadius:12,zIndex:300,maxHeight:280,overflowY:"auto",
                    boxShadow:"0 8px 32px rgba(0,0,0,0.8)",minWidth:180
                  }}>
                    {groups.map(group=>(
                      <div key={group.key}>
                        <div style={{fontSize:10,color:group.color,fontWeight:700,padding:"8px 12px 4px",letterSpacing:1,borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
                          {group.label}
                        </div>
                        {group.attrs.map((option) => {
                          const inOtherSlot = attrs.some((value, index) => value === option && index !== slot);
                          return (
                            <button key={option} onClick={()=>!inOtherSlot&&handleSelect(slot,option)}
                              disabled={inOtherSlot}
                              style={{
                                display:"block",width:"100%",padding:"7px 14px",
                                background: option===attr?"rgba(255,215,0,0.1)":"none",
                                border:"none",color:inOtherSlot?"#2a2a3a":option===attr?"#ffd700":"#aaa",
                                cursor:inOtherSlot?"not-allowed":"pointer",fontSize:12,textAlign:"left",
                                fontWeight:option===attr?700:400
                              }}
                              onMouseEnter={e=>{if(!inOtherSlot&&option!==attr)e.currentTarget.style.background="rgba(255,255,255,0.06)";}}
                              onMouseLeave={e=>{e.currentTarget.style.background=option===attr?"rgba(255,215,0,0.1)":"none";}}>
                              {option}{inOtherSlot?" (taken)":""}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      {attrs.length > 0 && (
        <div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:6}}>
          {attrs.map((attr) => {
            const group = getGroup(attr);
            return <span key={attr} style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:12,background:`${group?.color||"#888"}20`,color:group?.color||"#888",border:`1px solid ${group?.color||"#888"}40`}}>{attr}</span>;
          })}
        </div>
      )}
    </div>
  );
}

function CardPortrait({ player, width=90, height=102, compact=false }) {
  const color = player?.color || "#607d8b";
  const photo = player?.photo || null;
  const radius = compact ? 8 : 10;
  return (
    <div style={{
      width,
      height,
      minWidth: width,
      minHeight: height,
      flexShrink: 0,
      aspectRatio: "1 / 1",
      borderRadius: radius,
      overflow: "hidden",
      background: "transparent",
      boxShadow: "0 10px 24px rgba(0,0,0,0.12)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}>
      {photo ? (
        <img src={photo} alt={player?.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: `${color}22` }}>
          <svg viewBox="0 0 24 24" width={compact ? 44 : 58} height={compact ? 44 : 58} style={{ opacity: 0.8 }}>
            <path d={SILHOUETTE} fill={color}/>
          </svg>
        </div>
      )}
    </div>
  );
}

function FifaAttributeCard({ player, attributeSummary, size="small", avgRating=null, avgRatingLabel="AVG RTG", expanded=false }) {
  const summary = attributeSummary || getAttributeSummary(player || {});
  if (!summary?.headlinePairs?.length) return null;
  const theme = CARD_THEMES[summary.tier] || CARD_THEMES.bronze;
  const compact = size === "small";
  const compactExpanded = compact && expanded;
  const hasAvgRating = avgRating != null;
  const cardWidth = compact ? "100%" : 296;
  const portraitWidth = compact ? (compactExpanded ? 96 : 60) : 108;
  const portraitHeight = compact ? (compactExpanded ? 96 : 60) : 124;
  const compactSideWidth = compactExpanded ? 52 : 34;
  const compactGap = compactExpanded ? 10 : 6;
  const overallSize = compact ? (compactExpanded ? 36 : 28) : 50;
  const positionSize = compact ? (compactExpanded ? 15 : 12) : 18;
  const statFont = compact ? (compactExpanded ? 11 : 10.8) : 15;
  const nameSize = compact ? (compactExpanded ? 18 : 13.6) : 21;
  const ratingValueSize = compact ? (compactExpanded ? 28 : 23) : 28;
  const ratingLabelSize = compact ? (compactExpanded ? 8.5 : 6.4) : 9;
  const ratingColor = avgRating >= 8.5 ? "#2e7d32" : avgRating >= 7.5 ? "#4caf50" : avgRating >= 6.5 ? "#f9a825" : avgRating >= 5.5 ? "#ef6c00" : "#c62828";
  const posMeta = POS_META[player?.defaultPosition] || POS_META.attacker;

  return (
    <div style={{
      width: cardWidth,
      maxWidth: "100%",
      position: "relative",
      borderRadius: compact ? 24 : 28,
        padding: compact ? (compactExpanded ? "14px 14px 16px" : "10px 10px 12px") : "18px 20px 22px",
      background: theme.shell,
      border: `1px solid ${theme.border}`,
      boxShadow: `0 14px 34px ${theme.glow}`,
      clipPath: compact
        ? "polygon(7% 0, 93% 0, 100% 5%, 100% 94%, 50% 100%, 0 94%, 0 5%)"
        : "polygon(8% 0, 92% 0, 100% 5%, 100% 94%, 50% 100%, 0 94%, 0 5%)",
      overflow: "hidden",
      color: theme.accent,
    }}>
      <div style={{ position:"absolute", inset:0, background:"linear-gradient(135deg, rgba(255,255,255,0.24), transparent 36%, rgba(255,255,255,0.08) 68%, transparent 100%)", pointerEvents:"none" }} />
      <div style={{ position:"absolute", inset:0, opacity:0.16, background:"radial-gradient(circle at 18% 18%, rgba(255,255,255,0.44) 0, transparent 30%), radial-gradient(circle at 82% 16%, rgba(255,255,255,0.22) 0, transparent 28%)", pointerEvents:"none" }} />
      <div style={{
        position:"absolute",
        inset: compact ? 6 : 8,
        borderRadius: compact ? 20 : 24,
        border: "1px solid rgba(255,255,255,0.18)",
        opacity: 0.65,
        pointerEvents:"none",
      }} />

      {compact ? (
        <div style={{ position:"relative" }}>
          <div style={{
            position:"relative",
            display:"grid",
            gridTemplateColumns: hasAvgRating
              ? `${compactSideWidth}px ${portraitWidth}px ${compactSideWidth}px`
              : `${compactSideWidth}px ${portraitWidth}px`,
            gap: compactGap,
            justifyContent:"center",
            alignItems:"start"
          }}>
            <div style={{ textAlign:"left", display:"flex", flexDirection:"column", alignItems:"flex-start", paddingTop: compactExpanded ? 8 : 4 }}>
              <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize: overallSize, lineHeight:0.9, color: theme.accent, letterSpacing:1 }}>{summary.overall}</div>
              <div style={{ fontSize: compactExpanded ? 6.8 : 5.5, fontWeight:800, letterSpacing:0.12, opacity:0.78, lineHeight:1.02, marginTop: compactExpanded ? 6 : 5 }}>
                <div>PLAYER</div>
                <div>QUALITY</div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-start", gap:2, marginTop: compactExpanded ? 10 : 7, minHeight: 16 }}>
                <span style={{ fontSize: positionSize, lineHeight:1 }}>{posMeta.icon}</span>
                <span style={{ fontFamily:"'Bebas Neue',cursive", fontSize: compactExpanded ? 13 : 11, lineHeight:1, color: theme.accent }}>{getCardPositionLabel(player?.defaultPosition)}</span>
              </div>
            </div>

            <div style={{ minWidth:0, display:"flex", justifyContent:"center", paddingTop: compactExpanded ? 4 : 2 }}>
              <CardPortrait player={player} width={portraitWidth} height={portraitHeight} compact={compact} />
            </div>

            {hasAvgRating ? (
              <div style={{ textAlign:"right", alignSelf:"start", paddingTop: compactExpanded ? 8 : 4 }}>
                <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize: ratingValueSize, lineHeight:0.9, color: ratingColor, letterSpacing:0.4 }}>
                  {avgRating}
                </div>
                <div style={{ fontSize: compactExpanded ? 7.8 : 6.3, fontWeight:800, letterSpacing:0.12, opacity:0.78, textAlign:"right", lineHeight:1.02, marginTop: compactExpanded ? 6 : 5 }}>
                  <div>MATCH</div>
                  <div>IMPACT</div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div style={{
          position:"relative",
          display:"grid",
          gridTemplateColumns: hasAvgRating ? "58px minmax(0,1fr) 60px" : "58px minmax(0,1fr)",
          gap: 10,
          alignItems:"start"
        }}>
          <div style={{ alignSelf:"start", textAlign:"center", display:"flex", flexDirection:"column", alignItems:"center" }}>
            <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize: overallSize, lineHeight:0.9, color: theme.accent, letterSpacing:1 }}>{summary.overall}</div>
            <div style={{ fontSize: ratingLabelSize, fontWeight:800, letterSpacing:0.32, opacity:0.76, lineHeight:1.02, marginTop:8 }}>
              <div>PLAYER</div>
              <div>QUALITY</div>
            </div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:4, marginTop:8, minHeight: 20 }}>
              <span style={{ fontSize: positionSize, lineHeight:1 }}>{posMeta.icon}</span>
              <span style={{ fontFamily:"'Bebas Neue',cursive", fontSize: 18, lineHeight:1, color: theme.accent }}>{getCardPositionLabel(player?.defaultPosition)}</span>
            </div>
          </div>

          <div style={{ minWidth:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:10, paddingTop:4 }}>
            <CardPortrait player={player} width={portraitWidth} height={portraitHeight} compact={compact} />
          </div>

          {hasAvgRating && (
          <div style={{ textAlign:"right", alignSelf:"start", paddingTop:8 }}>
            <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize: ratingValueSize, lineHeight:0.9, color: ratingColor, letterSpacing:0.5 }}>
              {avgRating}
            </div>
            <div style={{ fontSize: ratingLabelSize, fontWeight:800, letterSpacing:0.4, opacity:0.76, textAlign:"right", lineHeight:1.05, marginTop:4 }}>
              <div>MATCH</div>
              <div>IMPACT</div>
            </div>
          </div>
          )}
        </div>
      )}

      <div style={{
        position:"relative",
        marginTop: compact ? (compactExpanded ? 10 : 8) : 12,
        padding: compact ? (compactExpanded ? "16px 10px 12px" : "10px 8px 8px") : "42px 18px 14px",
      }}>
        <div style={{
          position:"absolute",
          left: compact ? -16 : -20,
          right: compact ? -16 : -20,
          top: compact ? (compactExpanded ? 6 : 0) : 16,
          bottom: compact ? -18 : -22,
          borderRadius: compact ? "16px 16px 28px 28px" : "18px 18px 32px 32px",
          background: compact
            ? "linear-gradient(180deg, rgba(255,250,225,0) 0%, rgba(255,248,216,0.20) 18%, rgba(255,245,205,0.42) 52%, rgba(255,240,190,0.62) 100%)"
            : "linear-gradient(180deg, rgba(255,250,225,0) 0%, rgba(255,248,216,0.22) 16%, rgba(255,245,205,0.44) 52%, rgba(255,240,190,0.64) 100%)",
          pointerEvents:"none",
        }} />
        <div style={{
          position:"relative",
          textAlign:"center",
          fontFamily:"'Bebas Neue',cursive",
          fontSize: nameSize,
          lineHeight:1,
          letterSpacing: compactExpanded ? 1.1 : 0.9,
          whiteSpace:"nowrap",
          overflow:"hidden",
          textOverflow:"ellipsis",
          marginBottom: compact ? (compactExpanded ? 10 : 6) : 10,
          padding: compact ? "0 6px" : "0 16px",
          fontWeight: compact ? 500 : 400,
        }}>
          {player?.name}
        </div>
        <div style={{
          position:"relative",
          display:"grid",
          gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
          gap: compact ? (compactExpanded ? 6 : 4) : 6,
          alignItems:"end",
        }}>
          {summary.headlinePairs.map((item) => (
            <div key={item.code} style={{ textAlign:"center" }}>
              <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize: compact ? (compactExpanded ? 10 : 9.2) : statFont + 3, letterSpacing: compact ? 0.28 : 0.6, lineHeight:1, opacity:0.92 }}>
                {item.code}
              </div>
              <div style={{ fontWeight:900, fontSize: compact ? (compactExpanded ? 10 : 9.6) : statFont + 2, lineHeight:1.05 }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AttributeEditor({ playerPreview, attributeRatings, setAttributeRatings, position="attacker" }) {
  const summary = getAttributeSummary({
    attributeRatings,
    defaultPosition: position,
    height: playerPreview?.height ?? null,
    build: playerPreview?.build || "",
  });
  const updateStat = (key, value) => {
    setAttributeRatings((current) => ({ ...(current || {}), [key]: Number(value) }));
  };

  return (
    <div style={{ marginBottom: 18 }}>
      <style>{`
        .ff-attr-range {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 12px;
          border-radius: 999px;
          cursor: pointer;
          outline: none;
          border: 1px solid rgba(255,255,255,0.12);
        }
        .ff-attr-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid rgba(15,15,26,0.7);
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        }
        .ff-attr-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid rgba(15,15,26,0.7);
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        }
      `}</style>
      <div style={{color:"#888",fontSize:12,marginBottom:8}}>
        PLAYER ATTRIBUTES <span style={{color:"#555",fontSize:11,fontWeight:400}}>(drag bars to set expected quality — match ratings stay separate)</span>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"minmax(0, 280px) 1fr", gap:16, alignItems:"start", marginBottom:14 }}>
        <FifaAttributeCard player={playerPreview} attributeSummary={summary} size="large" />
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <div style={{ borderRadius:14, padding:"12px 14px", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize:11, color:"#666", fontWeight:700, letterSpacing:1, marginBottom:8 }}>KNOWN FOR</div>
            {summary.knownFor.length > 0
              ? <KnownForChips attributes={summary.knownFor} />
              : <div style={{ fontSize:12, color:"#666" }}>No standout traits yet — push a stat past 80 to make it show up.</div>}
          </div>
        </div>
      </div>
      <div style={{ display:"grid", gap:12 }}>
        {ATTRIBUTE_EDITOR_SECTIONS.map((group) => {
          return (
            <div key={group.key} style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:16, padding:"14px 14px 12px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                <div>
                  <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:20, letterSpacing:2, color:"#fff" }}>{group.label}</div>
                  <div style={{ fontSize:11, color:"#666" }}>{group.stats.length} attributes</div>
                </div>
                <div style={{ fontSize:10, color:"#555", fontWeight:700, letterSpacing:1 }}>HIDDEN STATS</div>
              </div>
              <div style={{ display:"grid", gap:10 }}>
                {group.stats.map((stat) => {
                  const value = attributeRatings?.[stat.key] ?? 50;
                  const fillColor = getAttributeFillColor(value);
                  return (
                    <div key={stat.key}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                        <div style={{ fontSize:13, color:"#ddd", fontWeight:600 }}>{stat.label}</div>
                        <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:22, color:fillColor, lineHeight:1 }}>{value}</div>
                      </div>
                      <input
                        className="ff-attr-range"
                        type="range"
                        min="1"
                        max="99"
                        step="1"
                        value={value}
                        onChange={(event) => updateStat(stat.key, event.target.value)}
                        style={{ background: `linear-gradient(90deg, #ff4b4b 0%, ${fillColor} ${value}%, rgba(255,255,255,0.95) ${value}%, rgba(255,255,255,0.95) 100%)` }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlayerAttributeEditor({
  playerPreview,
  attributeMode = "advanced",
  setAttributeMode,
  attributeRatings,
  setAttributeRatings,
  attributes = [],
  setAttributes,
  negativeAttributes = [],
  setNegativeAttributes,
  position="attacker",
}) {
  const [isOpen, setIsOpen] = useState(attributeMode !== "none");
  const summary = attributeMode === "advanced"
    ? getAttributeSummary({
        attributeRatings,
        defaultPosition: position,
        height: playerPreview?.height ?? null,
        build: playerPreview?.build || "",
      })
    : null;

  const updateStat = (key, value) => {
    setAttributeRatings((current) => ({ ...(current || {}), [key]: Number(value) }));
  };

  return (
    <div style={{ marginBottom: 18 }}>
      <style>{`
        .ff-attr-range {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 12px;
          border-radius: 999px;
          cursor: pointer;
          outline: none;
          border: 1px solid rgba(255,255,255,0.12);
        }
        .ff-attr-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid rgba(15,15,26,0.7);
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        }
        .ff-attr-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #fff;
          border: 2px solid rgba(15,15,26,0.7);
          box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        }
      `}</style>
      <div style={{
        background:"rgba(255,255,255,0.03)",
        border:"1px solid rgba(255,255,255,0.08)",
        borderRadius:18,
        overflow:"hidden",
      }}>
        <div style={{
          display:"flex",
          justifyContent:"space-between",
          alignItems:"center",
          gap:12,
          padding:"12px 14px",
          borderBottom:isOpen ? "1px solid rgba(255,255,255,0.06)" : "none",
          flexWrap:"wrap",
        }}>
          <div>
            <div style={{color:"#ddd",fontSize:13,fontWeight:800,letterSpacing:1}}>PLAYER ATTRIBUTES</div>
            <div style={{color:"#666",fontSize:11}}>
              {attributeMode === "advanced"
                ? "Detailed ratings mode - drag bars to set expected quality."
                : attributeMode === "basic"
                  ? "Basic mode - pick simple positives and negatives."
                  : "Off - leave attributes blank with no OVR card."}
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            <div style={{display:"flex",gap:6,background:"rgba(255,255,255,0.04)",borderRadius:12,padding:4}}>
              {[
                ["advanced", "Ratings"],
                ["basic", "Basic"],
                ["none", "Off"],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => {
                    setAttributeMode(mode);
                    if (mode !== "none") setIsOpen(true);
                  }}
                  style={{
                    padding:"7px 12px",
                    borderRadius:10,
                    border:"none",
                    cursor:"pointer",
                    fontSize:12,
                    fontWeight:800,
                    background: attributeMode === mode ? "rgba(255,215,0,0.16)" : "transparent",
                    color: attributeMode === mode ? "#ffd700" : "#777",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setIsOpen((current) => !current)}
              style={{
                padding:"7px 12px",
                borderRadius:10,
                border:"1px solid rgba(255,255,255,0.12)",
                background:"rgba(255,255,255,0.04)",
                color:"#bbb",
                cursor:"pointer",
                fontSize:12,
                fontWeight:700,
              }}
            >
              {isOpen ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {isOpen && (
          <div style={{padding:"14px 14px 16px"}}>
            {attributeMode === "advanced" && summary && (
              <>
                <div style={{ display:"grid", gridTemplateColumns:"minmax(0, 280px) 1fr", gap:16, alignItems:"start", marginBottom:14 }}>
                  <FifaAttributeCard player={playerPreview} attributeSummary={summary} size="large" />
                  <div style={{ borderRadius:14, padding:"12px 14px", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", minHeight:96 }}>
                    <div style={{ fontSize:11, color:"#666", fontWeight:700, letterSpacing:1, marginBottom:8 }}>KNOWN FOR</div>
                    {summary.knownFor.length > 0
                      ? <KnownForChips attributes={summary.knownFor} />
                      : <div style={{ fontSize:12, color:"#666" }}>No standout traits yet - push a stat past 80 to make it show up.</div>}
                  </div>
                </div>
                <div style={{ display:"grid", gap:12 }}>
                  {ATTRIBUTE_EDITOR_SECTIONS.map((group) => (
                    <div key={group.key} style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:16, padding:"14px 14px 12px" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                        <div>
                          <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:20, letterSpacing:2, color:"#fff" }}>{group.label}</div>
                          <div style={{ fontSize:11, color:"#666" }}>{group.stats.length} attributes</div>
                        </div>
                        <div style={{ fontSize:10, color:"#555", fontWeight:700, letterSpacing:1 }}>HIDDEN STATS</div>
                      </div>
                      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,minmax(0,1fr))", gap:12 }}>
                        {group.stats.map((stat) => {
                          const value = attributeRatings?.[stat.key] ?? 50;
                          const fillColor = getAttributeFillColor(value);
                          return (
                            <div key={stat.key}>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6, gap:8 }}>
                                <div style={{ fontSize:13, color:"#ddd", fontWeight:600 }}>{stat.label}</div>
                                <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:22, color:fillColor, lineHeight:1 }}>{value}</div>
                              </div>
                              <input
                                className="ff-attr-range"
                                type="range"
                                min="1"
                                max="99"
                                step="1"
                                value={value}
                                onChange={(event) => updateStat(stat.key, event.target.value)}
                                style={{ background: `linear-gradient(90deg, #ff4b4b 0%, ${fillColor} ${value}%, rgba(255,255,255,0.95) ${value}%, rgba(255,255,255,0.95) 100%)` }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {attributeMode === "basic" && (
              <div style={{display:"grid",gridTemplateColumns:"minmax(0, 280px) 1fr",gap:16,alignItems:"start"}}>
                <BasicAttributePanel attributes={attributes} negativeAttributes={negativeAttributes} />
                <div style={{display:"grid",gap:12}}>
                  <ManualAttributeSlots
                    attrs={attributes}
                    setAttrs={setAttributes}
                    groups={BASIC_ATTRIBUTE_GROUPS}
                    slotCount={5}
                    title="KNOWN FOR"
                    helper="(pick up to 5 positive traits)"
                    emptyLabel="+ Positive trait"
                  />
                  <ManualAttributeSlots
                    attrs={negativeAttributes}
                    setAttrs={setNegativeAttributes}
                    groups={NEGATIVE_ATTRIBUTE_GROUPS}
                    slotCount={3}
                    title="WEAKNESSES"
                    helper="(pick up to 3 negative traits)"
                    emptyLabel="+ Weakness"
                  />
                </div>
              </div>
            )}

            {attributeMode === "none" && (
              <div style={{
                borderRadius:14,
                padding:"16px 18px",
                background:"rgba(255,255,255,0.04)",
                border:"1px solid rgba(255,255,255,0.08)",
                color:"#888",
                fontSize:13,
                lineHeight:1.6,
              }}>
                This player is using no attribute profile. Leave this off if you do not want a player OVR, face stats, or manual trait tags.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export {
  ContribBar, PlaystyleBadge, PosBadge, Tooltip,
  getExpectedImpactValue, getFormStatus, getRatingHeatColor,
  AccoladesPanel, ConfirmDialog,
  StatWithLip, HighlightedNotes, HighlightedDesc, KeywordPickerModal, BadFoulEntry, extractPlayerSignals,
  PlayerCard, PlayerAvatar, ColorPicker, AttributeSlots, FifaAttributeCard, KnownForChips, NegativeAttributeChips, BasicAttributePanel, FootballLoadingState, PlayerAttributeEditor as AttributeEditor,
};

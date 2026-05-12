// ─────────────────────────────────────────────────────────────────────
// components/PlayerCard.js  —  PlayerCard, LeaderboardSection, MiniLineChart
// ─────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { POS_META, TIER_COLORS } from '../constants';
import { POSITIONS } from '../utils/helpers';
import { getPlayerStats } from '../services/playerStats';
import { PlaystyleBadge, PlayerAvatar } from './SharedUI';

function LeaderboardSection({ players, weeks, onOpenPlayer }) {
  // Available years from all match data
  const availableYears = [...new Set([
    ...weeks.filter(w=>!w.isSeason&&w.date).map(w=>new Date(w.date).getFullYear()),
    ...weeks.filter(w=>w.isSeason&&w.seasonLabel).map(w=>parseInt(w.seasonLabel)).filter(Boolean)
  ])].sort((a,b)=>b-a);

  const [lbYear, setLbYear]           = useState("all");
  const [lbSort, setLbSort]           = useState("goals");
  const [showAllChart, setShowAllChart] = useState(false);

  // Filter weeks to selected year
  const filteredWeeks = lbYear === "all" ? weeks
    : weeks.filter(w => {
        if (w.isSeason) return w.seasonLabel === lbYear;
        return w.date && new Date(w.date).getFullYear() === +lbYear;
      });

  const rows = [...players].map(p => {
    const s = getPlayerStats(p.id, filteredWeeks, players);
    return { p, s };
  }).filter(x => x.s.games > 0);

  rows.sort((a,b) => {
    if (lbSort==="games")   return b.s.games    - a.s.games;
    if (lbSort==="goals")   return b.s.goals   - a.s.goals;
    if (lbSort==="assists") return b.s.assists  - a.s.assists;
    if (lbSort==="wins")    return (b.s.wins||0) - (a.s.wins||0);
    if (lbSort==="gipg")    return b.s.gipg     - a.s.gipg;
    if (lbSort==="rating")  return (b.s.avgRating||0)- (a.s.avgRating||0);
    if (lbSort==="contrib") return (b.s.avgContrib||0)-(a.s.avgContrib||0);
    return 0;
  });

  const sortCols = [
    ["games","Games"],["goals","Goals"],["assists","Asst"],["gipg","GIpG"],
    ["wins","Won"],["contrib","Contrib"],["rating","Rtg"]
  ];

  return (
    <div style={{marginTop:40}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
          <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#ffd700",letterSpacing:3}}>
            {lbYear==="all"?"ALL TIME":lbYear} LEADERBOARD
          </div>
          <button onClick={()=>setShowAllChart(true)} style={{
            padding:"6px 14px",borderRadius:10,border:"1px solid rgba(255,215,0,0.25)",
            background:"rgba(255,215,0,0.07)",color:"#ffd700",cursor:"pointer",fontSize:11,fontWeight:700
          }}>📊 Chart View</button>
        </div>
        {showAllChart && (
          <AllPlayersYearView
            initialYear={lbYear}
            players={players}
            weeks={weeks}
            onClose={()=>setShowAllChart(false)}
          />
        )}
        {/* Year filter */}
        <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:11,color:"#555",marginRight:4}}>YEAR</span>
          <button onClick={()=>setLbYear("all")} style={{
            padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
            background:lbYear==="all"?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.05)",
            color:lbYear==="all"?"#ffd700":"#555",
            outline:lbYear==="all"?"1px solid rgba(255,215,0,0.4)":"none"
          }}>All Time</button>
          {availableYears.map(y=>(
            <button key={y} onClick={()=>setLbYear(String(y))} style={{
              padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
              background:lbYear===String(y)?"rgba(100,181,246,0.15)":"rgba(255,255,255,0.05)",
              color:lbYear===String(y)?"#64b5f6":"#555",
              outline:lbYear===String(y)?"1px solid rgba(100,181,246,0.4)":"none"
            }}>{y}</button>
          ))}
        </div>
      </div>

      <div style={{background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:"36px 1fr 60px 65px 60px 65px 70px 75px 80px",padding:"12px 20px",borderBottom:"1px solid #1a1a2e"}}>
          <div style={{fontSize:10,color:"#555",fontWeight:700,letterSpacing:1}}>#</div>
          <div style={{fontSize:10,color:"#555",fontWeight:700,letterSpacing:1}}>Player</div>
          {sortCols.map(([k,l])=>(
              <button key={k} onClick={()=>setLbSort(k)} style={{
              background:"none",border:"none",cursor:"pointer",textAlign:"left",padding:0,
              fontSize:10,fontWeight:700,letterSpacing:1,
              color:lbSort===k?"#ffd700":"#555",
              textDecoration:lbSort===k?"underline":"none"
            }}>{l}{lbSort===k?" ▼":""}</button>
          ))}
        </div>
        {rows.length === 0 && (
          <div style={{color:"#555",textAlign:"center",padding:30,fontSize:13}}>No match data for {lbYear}.</div>
        )}
        {rows.map(({p,s},i)=>{
          const ct=s.avgContrib;
          const tier=ct===null?null:ct>=70?"carried":ct>=50?"dominant":ct>=30?"key":ct>=15?"contributor":"low";
          return (
            <div key={p.id} onClick={()=>onOpenPlayer&&onOpenPlayer(p)} style={{
              display:"grid",gridTemplateColumns:"36px 1fr 60px 65px 60px 65px 70px 75px 80px",
              padding:"12px 20px",borderBottom:"1px solid rgba(255,255,255,0.04)",
              cursor:onOpenPlayer?"pointer":"default",background:i===0?"rgba(255,215,0,0.05)":"transparent",
              transition:"background 0.15s",alignItems:"center"
            }}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.03)"}
              onMouseLeave={e=>e.currentTarget.style.background=i===0?"rgba(255,215,0,0.05)":"transparent"}>
              <div style={{color:i===0?"#ffd700":"#555",fontWeight:700}}>{i+1}</div>
              <div style={{display:"flex",flexDirection:"column",gap:4}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <PlayerAvatar player={p} size={28}/>
                  <span style={{fontWeight:600}}>{p.name}</span>
                </div>
                <PlaystyleBadge playstyle={s.playstyle} size="small"/>
              </div>
              <div style={{color:lbSort==="games"?"#ffd700":"#ccc"}}>{s.games}</div>
              <div style={{fontWeight:700,color:lbSort==="goals"?"#ffd700":"#fff"}}>{s.goals}</div>
              <div style={{color:lbSort==="assists"?"#ffd700":"#ccc"}}>{s.assists}</div>
              <div style={{color:lbSort==="gipg"?"#ffd700":"#aaa"}}>{s.gipg}</div>
              <div style={{color:lbSort==="wins"?"#ffd700":"#ccc"}}>{s.wins || 0}</div>
              <div style={{color:lbSort==="contrib"?"#ffd700":tier?TIER_COLORS[tier]:"#555",fontWeight:700}}>{ct!==null?`${ct}%`:"—"}</div>
              <div style={{color:s.avgRating?"#ffd700":"#444",fontWeight:700}}>{s.avgRating||"—"}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SVG LINE CHART
// ─────────────────────────────────────────────
function MiniLineChart({ series, width=480, height=140 }) {
  const [tooltip, setTooltip] = useState(null); // {x, y, label, value, date, color}
  if (!series || !series.length || !series[0].data.length) return null;
  const pad = { top:16, right:16, bottom:28, left:30 };
  const W = width - pad.left - pad.right;
  const H = height - pad.top - pad.bottom;
  const n = series[0].data.length;
  if (n < 2) return null;

  const allY = series.flatMap(s => s.data.map(d => d.y));
  const yMax = Math.max(...allY, 1);
  const yMin = 0;

  const xPos = i => (i / (n - 1)) * W;
  const yPos = v => H - ((v - yMin) / (yMax - yMin)) * H;
  const pathFor = data => data.map((d, i) =>
    `${i===0?"M":"L"} ${xPos(i).toFixed(1)} ${yPos(d.y).toFixed(1)}`
  ).join(" ");

  const step = Math.ceil(n / 8);
  const xLabels = series[0].data.filter((_, i) => i % step === 0 || i === n-1);

  return (
    <div style={{position:"relative"}}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{width:"100%",height:height,overflow:"visible"}}
        onMouseLeave={()=>setTooltip(null)}>
        <g transform={`translate(${pad.left},${pad.top})`}>
          {[0,0.25,0.5,0.75,1].map(t => {
            const y=yPos(yMin+t*(yMax-yMin));
            const val=Math.round(yMin+t*(yMax-yMin));
            return <g key={t}>
              <line x1={0} y1={y} x2={W} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth={1}/>
              <text x={-6} y={y+4} fill="#555" fontSize={9} textAnchor="end">{val}</text>
            </g>;
          })}
          {xLabels.map((d,i) => {
            const idx=series[0].data.indexOf(d);
            return <text key={i} x={xPos(idx)} y={H+16} fill="#555" fontSize={9} textAnchor="middle">{d.x}</text>;
          })}
          {series.map(s => (
            <g key={s.label}>
              <path d={pathFor(s.data)} fill="none" stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
              {s.data.map((d, i) => (
                <circle key={i} cx={xPos(i)} cy={yPos(d.y)} r={tooltip&&tooltip.label===s.label&&tooltip.date===d.x?5:3}
                  fill={s.color} opacity={0.85} style={{cursor:"pointer"}}
                  onMouseEnter={e=>{
                    const rect=e.currentTarget.closest("svg").getBoundingClientRect();
                    setTooltip({svgX:xPos(i)+pad.left, svgY:yPos(d.y)+pad.top, label:s.label, value:d.y, date:d.x, color:s.color});
                  }}/>
              ))}
            </g>
          ))}
        </g>
      </svg>
      {/* Tooltip overlay */}
      {tooltip && (
        <div style={{
          position:"absolute",
          left: `${(tooltip.svgX/width)*100}%`,
          top: tooltip.svgY - 8,
          transform:"translate(-50%,-100%)",
          background:"#0f0f1a",border:`1px solid ${tooltip.color}`,
          borderRadius:8,padding:"6px 10px",pointerEvents:"none",
          fontSize:12,whiteSpace:"nowrap",zIndex:10,
          boxShadow:"0 4px 16px rgba(0,0,0,0.8)"
        }}>
          <div style={{color:tooltip.color,fontWeight:700}}>{tooltip.label}</div>
          <div style={{color:"#fff"}}>{tooltip.date}: <span style={{fontWeight:700}}>{tooltip.value}</span></div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// YEAR DETAIL PANEL (drill-down)
// ─────────────────────────────────────────────
function YearDetail({ year, weekHistory, onClose }) {
  const [chartMode, setChartMode] = useState("both"); // goals | assists | both

  // Filter weekHistory to this year, exclude appearance-only for chart
  const entries = weekHistory
    .filter(e => e.date && new Date(e.date).getFullYear() === year)
    .sort((a,b) => new Date(a.date) - new Date(b.date));

  const tracked = entries.filter(e => !e.appearanceOnly);

  // Chart data
  const fmt = d => { const dt = new Date(d); return `${dt.getDate()}/${dt.getMonth()+1}`; };
  const goalsSeries  = { label:"Goals",   color:"#f44336", data: tracked.map(e=>({x:fmt(e.date), y:e.goals||0})) };
  const assistSeries = { label:"Assists", color:"#42a5f5", data: tracked.map(e=>({x:fmt(e.date), y:e.assists||0})) };

  const series = chartMode==="goals"   ? [goalsSeries]
               : chartMode==="assists" ? [assistSeries]
               : [goalsSeries, assistSeries];

  // Cumulative totals line
  let cumGoals=0, cumAssists=0;
  const cumulGoals   = tracked.map(e=>({x:fmt(e.date), y:(cumGoals+=e.goals||0)}));
  const cumulAssists = tracked.map(e=>({x:fmt(e.date), y:(cumAssists+=e.assists||0)}));
  const cumulSeries = chartMode==="goals"   ? [{label:"Cumulative Goals",   color:"#ff8a65", data:cumulGoals}]
                    : chartMode==="assists" ? [{label:"Cumulative Assists", color:"#90caf9", data:cumulAssists}]
                    : [{label:"Cumulative Goals",color:"#ff8a65",data:cumulGoals},{label:"Cumulative Assists",color:"#90caf9",data:cumulAssists}];

  return (
    <div style={{marginTop:12,background:"rgba(0,0,0,0.3)",borderRadius:12,padding:16,border:"1px solid rgba(100,181,246,0.2)"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:18,color:"#64b5f6",letterSpacing:2}}>
          {year} — SESSION BREAKDOWN
        </div>
        <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:7,color:"#888",cursor:"pointer",fontSize:12,padding:"3px 10px"}}>✕</button>
      </div>

      {tracked.length >= 2 && (
        <>
          {/* Chart toggle */}
          <div style={{display:"flex",gap:6,marginBottom:10}}>
            {[["goals","⚽ Goals","#f44336"],["assists","🎯 Assists","#42a5f5"],["both","Both","#ffd700"]].map(([m,l,c])=>(
              <button key={m} onClick={()=>setChartMode(m)} style={{
                padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                background:chartMode===m?`${c}22`:"rgba(255,255,255,0.05)",
                color:chartMode===m?c:"#555",
                outline:chartMode===m?`1px solid ${c}55`:"none"
              }}>{l}</button>
            ))}
          </div>

          {/* Per-game chart */}
          <div style={{marginBottom:6}}>
            <div style={{fontSize:10,color:"#555",marginBottom:4}}>PER MATCH</div>
            <MiniLineChart series={series}/>
          </div>

          {/* Cumulative chart */}
          <div style={{marginBottom:14}}>
            <div style={{fontSize:10,color:"#555",marginBottom:4}}>CUMULATIVE TOTAL</div>
            <MiniLineChart series={cumulSeries}/>
          </div>

          {/* Legend */}
          <div style={{display:"flex",gap:12,marginBottom:14}}>
            {series.map(s=>(
              <div key={s.label} style={{display:"flex",alignItems:"center",gap:5}}>
                <div style={{width:12,height:3,borderRadius:2,background:s.color}}/>
                <span style={{fontSize:10,color:"#888"}}>{s.label}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Session table */}
      <div style={{fontSize:10,color:"#555",marginBottom:6}}>SESSIONS ({entries.length})</div>
      <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:240,overflowY:"auto"}}>
        {entries.map((e,i)=>{
          const d = new Date(e.date);
          const dateStr = `${d.getDate()} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]}`;
          return (
            <div key={i} style={{
              display:"flex",alignItems:"center",gap:10,padding:"7px 10px",borderRadius:8,
              background: e.appearanceOnly ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.04)",
              opacity: e.appearanceOnly ? 0.5 : 1,
              fontSize:12
            }}>
              <span style={{color:"#555",width:50,flexShrink:0}}>{dateStr}</span>
              {e.appearanceOnly
                ? <span style={{color:"#555",fontStyle:"italic"}}>Appearance only</span>
                : <>
                    <span style={{color:"#f44336",fontWeight:700,width:24,textAlign:"center"}}>{e.goals||0}</span>
                    <span style={{color:"#666",fontSize:10}}>G</span>
                    <span style={{color:"#42a5f5",fontWeight:700,width:24,textAlign:"center"}}>{e.assists||0}</span>
                    <span style={{color:"#666",fontSize:10}}>A</span>
                    {e.rating!==null&&<span style={{marginLeft:"auto",color:"#ffd700",fontWeight:700,fontFamily:"'Bebas Neue',cursive",fontSize:14}}>{e.rating}</span>}
                    {e.teamResult&&<span style={{fontSize:10,color:e.teamResult==="Win"?"#4caf50":e.teamResult==="Loss"?"#f44336":"#888",fontWeight:700}}>{e.teamResult[0]}</span>}
                  </>
              }
            </div>
          );
        })}
      </div>
    </div>
  );
}


// ─────────────────────────────────────────────
// ALL PLAYERS YEAR VIEW OVERLAY
// ─────────────────────────────────────────────

function PlayerBarChart({ rows, metricVal, barMax, playerColor }) {
  const [barTip, setBarTip] = useState(null);
  const svgH = Math.max(160, rows.length * 44 + 20);
  return (
    <div style={{marginBottom:24,overflowX:"auto",position:"relative"}}>
      <svg viewBox={`0 0 800 ${svgH}`} style={{width:"100%",minWidth:400}}
        onMouseLeave={()=>setBarTip(null)}>
        {rows.map((x,i)=>{
          const val = metricVal(x);
          const barW = (val / barMax) * 560;
          const y = i * 44 + 10;
          const col = playerColor(x.p, i);
          const isHovered = barTip && barTip.name === x.p.name;
          return (
            <g key={x.p.id} onMouseEnter={()=>setBarTip({name:x.p.name,val,color:col,barY:y,barW})} style={{cursor:"pointer"}}>
              <text x={0} y={y+20} fill={isHovered?"#fff":"#aaa"} fontSize={13} fontWeight={isHovered?"700":"400"}>{x.p.name}</text>
              <rect x={200} y={y+6} width={Math.max(barW,2)} height={26} rx={4}
                fill={col} opacity={isHovered?1:0.7}/>
              <text x={200+Math.max(barW,2)+8} y={y+22} fill={isHovered?col:"#ccc"} fontSize={13} fontWeight="700">{val}</text>
            </g>
          );
        })}
      </svg>
      {barTip && (
        <div style={{
          position:"absolute",
          top: Math.max(0, barTip.barY - 8),
          left: Math.min(200 + barTip.barW + 20, 580),
          background:"#0f0f1a", border:`1px solid ${barTip.color}`,
          borderRadius:8, padding:"6px 12px", pointerEvents:"none",
          fontSize:12, whiteSpace:"nowrap", zIndex:10,
          boxShadow:"0 4px 16px rgba(0,0,0,0.8)"
        }}>
          <span style={{color:barTip.color,fontWeight:700}}>{barTip.name}</span>
          <span style={{color:"#fff",marginLeft:8,fontWeight:700}}>{barTip.val}</span>
        </div>
      )}
    </div>
  );
}

function AllPlayersYearView({ initialYear, players, weeks, onClose }) {
  const [metric, setMetric]   = useState("goals");
  const [chartType, setChartType] = useState("bar");

  // Available years — from match days + season imports
  const matchYears = [...new Set(weeks.filter(w=>!w.isSeason&&w.date).map(w=>new Date(w.date).getFullYear()))].sort((a,b)=>b-a);
  const seasonYears = [...new Set(weeks.filter(w=>w.isSeason&&w.seasonLabel).map(w=>parseInt(w.seasonLabel)).filter(Boolean))].sort((a,b)=>b-a);
  const availableYears = [...new Set([...matchYears,...seasonYears])].sort((a,b)=>b-a);

  const [selectedYear, setSelectedYear] = useState(initialYear || "all");

  // Use player's own colour, falling back to palette
  const PALETTE = ["#f44336","#42a5f5","#ffd700","#4caf50","#ab47bc","#ff9800","#26c6da","#ec407a","#66bb6a","#7986cb"];
  const playerColor = (p, i) => p.color || PALETTE[i % PALETTE.length];
  const fmt = d => { const dt=new Date(d); return `${dt.getDate()}/${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dt.getMonth()]}`; };

  // Compute per-player stats for selected year
  const playerYearStats = players.map(p => {
    const allStats = getPlayerStats(p.id, weeks, players);
    let yr, matchEntries;

    if (selectedYear === "all") {
      // All time — use full stats
      const totalGoals   = allStats.goals   || 0;
      const totalAssists = allStats.assists || 0;
      const totalGames   = allStats.games   || 0;
      yr = {
        year:"all", goals:totalGoals, assists:totalAssists, games:totalGames,
        avgRating:allStats.avgRating||0,
        gipg: totalGames ? Math.round(((totalGoals+totalAssists)/totalGames)*100)/100 : 0,
      };
      // Start with all tracked match days
      matchEntries = (allStats.weekHistory||[]).filter(e=>!e.appearanceOnly).sort((a,b)=>new Date(a.date)-new Date(b.date));
      // Add season imports as straight-line jumps (Jan 1 anchor → Dec 31 total)
      // Only add for years that have NO match day entries (avoid double-counting)
      const matchYears = new Set(matchEntries.map(e=>new Date(e.date).getFullYear()));
      (allStats.seasonHistory||[]).forEach(s => {
        if (!s.label || s.goals === null) return;
        const yr = parseInt(s.label);
        if (!yr) return;
        // If we already have match days for this year, season data is already blended in rating
        // but we still add the jump to show the import visually — offset slightly to avoid overlap
        const anchor = matchYears.has(yr)
          ? `${yr}-01-02` // slight offset if match days exist for this year
          : `${yr}-01-01`;
        matchEntries = [
          ...matchEntries,
          {date:anchor,  goals:0, assists:0, synthetic:true},
          {date:`${yr}-12-31`, goals:s.goals||0, assists:s.assists||0, synthetic:true, isFinal:true, seasonLabel:s.label},
        ];
      });
      matchEntries.sort((a,b)=>new Date(a.date)-new Date(b.date));
    } else {
      yr = allStats.yearlyBreakdown?.find(y=>y.year===+selectedYear);
      matchEntries = (allStats.weekHistory||[])
        .filter(e=>e.date&&new Date(e.date).getFullYear()===+selectedYear&&!e.appearanceOnly)
        .sort((a,b)=>new Date(a.date)-new Date(b.date));

      // Also add season import for this year as a synthetic "jump" entry
      const seasonEntry = allStats.seasonHistory?.find(s=>s.label===String(selectedYear));
      if (seasonEntry && seasonEntry.goals!==null) {
        // Represent as two points: Jan 1 and Dec 31 of the year
        const synth = [
          {date:`${selectedYear}-01-01`, goals:0, assists:0, synthetic:true},
          {date:`${selectedYear}-12-31`, goals:seasonEntry.goals||0, assists:seasonEntry.assists||0, synthetic:true, isFinal:true}
        ];
        // Merge with match entries by date
        matchEntries = [...matchEntries, ...synth].sort((a,b)=>new Date(a.date)-new Date(b.date));
      }
    }

    return { p, yr, matchEntries };
  }).filter(x => x.yr && x.yr.games > 0);

  const metricVal = x => metric==="goals"?(x.yr?.goals||0):metric==="assists"?(x.yr?.assists||0):metric==="gipg"?(x.yr?.gipg||0):(x.yr?.avgRating||0);
  const sorted = [...playerYearStats].sort((a,b)=>metricVal(b)-metricVal(a));
  const metricColor = metric==="goals"?"#f44336":metric==="assists"?"#42a5f5":metric==="gipg"?"#ffd700":"#4caf50";
  const barMax = Math.max(...sorted.map(metricVal), 1);

  // All unique dates for line chart
  const allDates = [...new Set(sorted.flatMap(x=>x.matchEntries.map(e=>e.date)))].sort();

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.92)",zIndex:2000,overflowY:"auto",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{maxWidth:900,margin:"0 auto",background:"linear-gradient(135deg,#0f0f1a,#141428)",border:"1px solid rgba(255,215,0,0.2)",borderRadius:20,padding:28}}>

        {/* Header */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
          <div>
            <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:28,color:"#ffd700",letterSpacing:3}}>
              {selectedYear==="all"?"ALL TIME":selectedYear} — ALL PLAYERS
            </div>
            <div style={{fontSize:12,color:"#555"}}>{sorted.length} players with data</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.07)",border:"1px solid #333",borderRadius:10,color:"#aaa",cursor:"pointer",fontSize:14,padding:"8px 16px",fontWeight:700}}>✕ Close</button>
        </div>

        {/* Year selector */}
        <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:11,color:"#555",marginRight:2}}>YEAR</span>
          <button onClick={()=>setSelectedYear("all")} style={{
            padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
            background:selectedYear==="all"?"rgba(255,215,0,0.15)":"rgba(255,255,255,0.05)",
            color:selectedYear==="all"?"#ffd700":"#555",
            outline:selectedYear==="all"?"1px solid rgba(255,215,0,0.4)":"none"
          }}>All Time</button>
          {availableYears.map(y=>(
            <button key={y} onClick={()=>setSelectedYear(String(y))} style={{
              padding:"5px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
              background:selectedYear===String(y)?"rgba(100,181,246,0.15)":"rgba(255,255,255,0.05)",
              color:selectedYear===String(y)?"#64b5f6":"#555",
              outline:selectedYear===String(y)?"1px solid rgba(100,181,246,0.4)":"none"
            }}>{y}</button>
          ))}
        </div>

        {/* Metric + chart type toggles */}
        <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap"}}>
          {[["goals","⚽ Goals","#f44336"],["assists","🎯 Assists","#42a5f5"],["gipg","🔥 GIpG","#ffd700"],["rating","⭐ Rating","#4caf50"]].map(([m,l,c])=>(
            <button key={m} onClick={()=>setMetric(m)} style={{
              padding:"7px 14px",borderRadius:10,border:"none",cursor:"pointer",fontSize:12,fontWeight:700,
              background:metric===m?`${c}22`:"rgba(255,255,255,0.05)",
              color:metric===m?c:"#555",outline:metric===m?`1px solid ${c}55`:"none"
            }}>{l}</button>
          ))}
          <div style={{marginLeft:"auto",display:"flex",gap:6}}>
            {[["bar","▐▐ Bar"],["line","↗ Line"]].map(([t,l])=>(
              <button key={t} onClick={()=>setChartType(t)} style={{
                padding:"7px 12px",borderRadius:10,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                background:chartType===t?"rgba(255,255,255,0.1)":"rgba(255,255,255,0.04)",
                color:chartType===t?"#fff":"#555",outline:chartType===t?"1px solid #444":"none"
              }}>{l}</button>
            ))}
          </div>
        </div>

        {/* BAR CHART */}
        {chartType==="bar" && <PlayerBarChart rows={sorted} metricVal={metricVal} barMax={barMax} playerColor={playerColor}/>}

        {/* LINE CHART */}
        {chartType==="line" && allDates.length>=2 && metric!=="rating" && (
          <div style={{marginBottom:20}}>
            <div style={{fontSize:11,color:"#555",marginBottom:8}}>
              Cumulative {metric==="goals"?"Goals":metric==="assists"?"Assists":"GIpG"} — {selectedYear==="all"?"All Time":selectedYear}
            </div>
            <MiniLineChart height={200} series={sorted.slice(0,8).map((x,i)=>{
              let cum=0;
              const data=allDates.map(d=>{
                const e=x.matchEntries.find(m=>m.date===d);
                if(e){
                  if(e.isFinal){
                    // Season import end point — ADD to cumulative total (not replace)
                    cum+=metric==="goals"?(e.goals||0):metric==="assists"?(e.assists||0):(e.goals||0)+(e.assists||0);
                  } else if(!e.synthetic){
                    // Regular match day — add incrementally
                    cum+=metric==="goals"?(e.goals||0):metric==="assists"?(e.assists||0):(e.goals||0)+(e.assists||0);
                  }
                  // synthetic anchor (Jan 1) adds nothing — just creates the line start point
                }
                return {x:fmt(d),y:Math.round(cum*10)/10};
              });
              return {label:x.p.name,color:playerColor(x.p,i),data};
            })}/>
            <div style={{display:"flex",flexWrap:"wrap",gap:10,marginTop:8}}>
              {sorted.slice(0,8).map((x,i)=>(
                <div key={x.p.id} style={{display:"flex",alignItems:"center",gap:5}}>
                  <div style={{width:14,height:3,borderRadius:2,background:playerColor(x.p,i)}}/>
                  <span style={{fontSize:11,color:"#888"}}>{x.p.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Player cards */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:10}}>
          {sorted.map((x,i)=>(
            <div key={x.p.id} style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"12px 14px"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{fontSize:20}}>{x.p.emoji}</span>
                  <span style={{fontWeight:700,fontSize:13}}>{x.p.name}</span>
                </div>
                <span style={{fontFamily:"'Bebas Neue',cursive",fontSize:20,color:i<3?"#ffd700":"#aaa"}}>{i+1}</span>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:5}}>
                {[["⚽",x.yr?.goals??0,"Goals"],["🎯",x.yr?.assists??0,"Assists"],["🎮",x.yr?.games??0,"Games"],["⭐",x.yr?.avgRating??"-","Rating"]].map(([ic,v,l])=>(
                  <div key={l} style={{background:"rgba(255,255,255,0.04)",borderRadius:8,padding:"6px",textAlign:"center"}}>
                    <div style={{fontSize:10,color:"#666"}}>{ic} {l}</div>
                    <div style={{fontWeight:700,color:metric===l.toLowerCase()&&metric!=="rating"?metricColor:"#fff",fontSize:14}}>{v}</div>
                  </div>
                ))}
              </div>
              {(x.yr?.gipg||0)>0&&<div style={{marginTop:5,fontSize:11,color:"#ffd700",textAlign:"center"}}>🔥 {x.yr.gipg} GIpG</div>}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// YEARS TAB
// ─────────────────────────────────────────────
function YearsTab({ yearlyBreakdown, weekHistory, player, weeks, allPlayers }) {
  const [openYear, setOpenYear]   = useState(null);
  const [yearView, setYearView]   = useState(null);

  return (
    <div>
      {yearlyBreakdown.length === 0 && (
        <div style={{color:"#555",textAlign:"center",padding:30}}>No data yet — add some sessions or import stats.</div>
      )}
      {/* All-players year view overlay */}
      {yearView !== null && weeks && allPlayers && (
        <AllPlayersYearView
          initialYear={yearView}
          players={allPlayers}
          weeks={weeks}
          onClose={()=>setYearView(null)}
        />
      )}
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {yearlyBreakdown.map(y => {
          const hasMatchData = weekHistory.some(e => e.date && new Date(e.date).getFullYear()===y.year);
          const isOpen = openYear === y.year;
          return (
            <div key={y.year}>
              <div
                onClick={()=>hasMatchData ? setOpenYear(isOpen ? null : y.year) : null}
                style={{
                  background:"rgba(100,181,246,0.06)",
                  border:`1px solid ${isOpen?"rgba(100,181,246,0.4)":"rgba(100,181,246,0.15)"}`,
                  borderRadius:12,padding:"14px 16px",
                  cursor:hasMatchData?"pointer":"default",
                  transition:"border-color 0.15s"
                }}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#64b5f6",letterSpacing:2}}>{y.year}</div>
                    {y.hasSeasonImport && <span style={{fontSize:10,background:"rgba(171,71,188,0.2)",color:"#ce93d8",padding:"2px 7px",borderRadius:8,fontWeight:700}}>+ season data</span>}
                    {y.appearances > 0 && <span style={{fontSize:10,background:"rgba(255,255,255,0.07)",color:"#666",padding:"2px 7px",borderRadius:8}}>{y.appearances} untracked</span>}
                    {hasMatchData && <span style={{fontSize:10,color:"#64b5f6",opacity:0.6}}>{isOpen?"▲":"▼"}</span>}
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <button onClick={e=>{e.stopPropagation();setYearView(y.year);}} style={{
                      padding:"5px 10px",borderRadius:8,border:"1px solid rgba(255,215,0,0.25)",
                      background:"rgba(255,215,0,0.07)",color:"#ffd700",cursor:"pointer",fontSize:10,fontWeight:700
                    }}>👥 All Players</button>
                    <div style={{textAlign:"right"}}>
                      {y.avgRating !== null
                        ? <><div style={{fontFamily:"'Bebas Neue',cursive",fontSize:22,color:"#fff"}}>{y.avgRating}</div><div style={{fontSize:9,color:"#555"}}>AVG RTG</div></>
                        : <div style={{fontSize:12,color:"#555"}}>No rating</div>}
                    </div>
                  </div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
                  {[["🎮 Games",y.games],["⚽ Goals",y.goals],["🎯 Assists",y.assists],["🔥 GIpG",y.gipg]].map(([k,v])=>(
                    <div key={k} style={{background:"rgba(255,255,255,0.04)",borderRadius:8,padding:"8px",textAlign:"center"}}>
                      <div style={{fontSize:11,color:"#888"}}>{k}</div>
                      <div style={{fontWeight:700,color:"#fff",fontSize:16}}>{v ?? "—"}</div>
                    </div>
                  ))}
                </div>
                {y.trackedGames > 0 && y.trackedGames < y.games && (
                  <div style={{fontSize:10,color:"#555",marginTop:6}}>{y.trackedGames} of {y.games} games fully tracked</div>
                )}
              </div>

              {/* Drill-down */}
              {isOpen && (
                <YearDetail
                  year={y.year}
                  weekHistory={weekHistory}
                  onClose={()=>setOpenYear(null)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}


export { LeaderboardSection, AllPlayersYearView, YearsTab, MiniLineChart };

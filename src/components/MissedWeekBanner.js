import React from 'react';
import { DAY_SHORT } from '../constants';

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
          {unlogged.slice(0,3).map(m => {
            const d = new Date(m.date);
            return `${DAY_SHORT[d.getDay()]} ${m.date}${m.nearHoliday ? ` (near ${m.nearHoliday})` : ""}`;
          }).join(" · ")}{unlogged.length>3 ? ` · +${unlogged.length-3} more` : ""}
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

export { MissedWeekBanner };

// ─────────────────────────────────────────────────────────────────────
// components/PlayerModals.js  —  Edit/Add player modals
// ─────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { POS_META, PLAYER_PALETTE } from '../constants';
import { POSITIONS } from '../utils/helpers';
import { ensureAttributeRatings, getPlayerAttributeMode } from '../utils/playerAttributes';
import { BUILD_OPTIONS, normalizeBuildLabel } from '../utils/physique';
import { PlayerAvatar, ColorPicker, AttributeEditor } from './SharedUI';

function EditPlayerModal({ player, onSave, onDelete, onClose }) {
  const initialAttributeMode = getPlayerAttributeMode(player);
  const [name, setName]   = useState(player.name);
  const [pos, setPos]     = useState(player.defaultPosition || "attacker");
  const [year, setYear]   = useState(player.joinedYear);
  const [attributeMode, setAttributeMode] = useState(initialAttributeMode);
  const [attributeRatings, setAttributeRatings] = useState(
    ensureAttributeRatings(player.attributeRatings, player.defaultPosition || "attacker", player.attributes || [])
  );
  const [attributes, setAttributes] = useState(initialAttributeMode === "basic" ? (player.attributes || []) : []);
  const [negativeAttributes, setNegativeAttributes] = useState(initialAttributeMode === "basic" ? (player.negativeAttributes || []) : []);
  const [color, setColor] = useState(player.color || "#607d8b");
  const [photo, setPhoto] = useState(player.photo || null);
  const [dob,   setDob]   = useState(player.dob   || "");
  const [height,setHeight]= useState(player.height || "");
  const [build, setBuild] = useState(normalizeBuildLabel(player.build || ""));

  const calcAge = dob => {
    if (!dob) return null;
    const b = new Date(dob), now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
    return age;
  };
  const age = calcAge(dob);

  const savePlayer = () => {
    if (!name.trim()) return;
    onSave({
      ...player,
      name:name.trim(),
      defaultPosition:pos,
      joinedYear:year,
      attributeMode,
      attributeRatings: attributeMode === "advanced" ? attributeRatings : player.attributeRatings || attributeRatings,
      attributes: attributeMode === "basic" ? attributes : [],
      negativeAttributes: attributeMode === "basic" ? negativeAttributes : [],
      color,
      photo,
      dob,
      height: height?+height:null,
      build: normalizeBuildLabel(build)
    });
    onClose();
  };

  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1001,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#0f0f1a",border:"1px solid rgba(255,215,0,0.25)",borderRadius:20,padding:32,width:"100%",maxWidth:980,maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#ffd700",letterSpacing:3,marginBottom:20}}>EDIT PLAYER</div>

        {/* Avatar preview + upload */}
        <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:20}}>
          <PlayerAvatar player={{...player,color,photo}} size={72}
            onUpload={dataUrl=>setPhoto(dataUrl)}/>
          <div style={{flex:1}}>
            <div style={{fontSize:11,color:"#666",marginBottom:6}}>Click the avatar to upload a photo. Choose a colour for your ring.</div>
            {photo && <button onClick={()=>setPhoto(null)} style={{fontSize:11,color:"#f44336",background:"none",border:"none",cursor:"pointer",padding:0}}>✕ Remove photo</button>}
          </div>
        </div>

        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Player name"
          style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#fff",fontSize:16,marginBottom:14,boxSizing:"border-box"}}/>

        {/* Colour picker */}
        <ColorPicker value={color} onChange={setColor}/>

        {/* Position */}
        <div style={{marginBottom:14}}>
          <div style={{color:"#888",fontSize:12,marginBottom:8}}>DEFAULT POSITION</div>
          <div style={{display:"flex",gap:8}}>
            {POSITIONS.map(p=>{const m=POS_META[p];return(
              <button key={p} onClick={()=>setPos(p)} style={{flex:1,padding:"10px 4px",borderRadius:10,border:"none",cursor:"pointer",
                background:pos===p?`${m.color}25`:"rgba(255,255,255,0.05)",color:pos===p?m.color:"#666",fontWeight:700,fontSize:13,
                outline:pos===p?`2px solid ${m.color}`:"none"}}>{m.icon} {m.label}</button>
            );})}
          </div>
        </div>

        {/* Year joined */}
        <input type="number" value={year} onChange={e=>setYear(+e.target.value)} placeholder="Year joined"
          style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#fff",fontSize:16,marginBottom:14,boxSizing:"border-box"}}/>

        {/* DOB + Height + Build row */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 80px 1fr",gap:10,marginBottom:14}}>
          <div>
            <label style={{color:"#888",fontSize:11,display:"block",marginBottom:5}}>DATE OF BIRTH{age!==null?<span style={{color:"#ffd700",marginLeft:6}}>{age} yrs</span>:null}</label>
            <input type="date" value={dob} onChange={e=>setDob(e.target.value)}
              style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 10px",color:"#fff",fontSize:13,boxSizing:"border-box"}}/>
          </div>
          <div>
            <label style={{color:"#888",fontSize:11,display:"block",marginBottom:5}}>HEIGHT (cm)</label>
            <input type="number" value={height} onChange={e=>setHeight(e.target.value)} placeholder="175"
              style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 8px",color:"#fff",fontSize:13,textAlign:"center",boxSizing:"border-box"}}/>
          </div>
          <div>
            <label style={{color:"#888",fontSize:11,display:"block",marginBottom:5}}>BUILD</label>
            <select value={build} onChange={e=>setBuild(e.target.value)}
              style={{width:"100%",background:"#1a1a2e",border:"1px solid #333",borderRadius:10,padding:"10px 8px",color:build?"#fff":"#555",fontSize:13}}>
              <option value="">—</option>
              {BUILD_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div style={{color:"#666",fontSize:11,marginTop:6}}>
              {BUILD_OPTIONS.find(option => option.value === build)?.desc || "Pick the body type that best fits how they move and hold up physically."}
            </div>
          </div>
        </div>

        <AttributeEditor
          playerPreview={{ ...player, name: name.trim() || player.name, color, photo, defaultPosition: pos, height: height ? +height : null, build: normalizeBuildLabel(build) }}
          attributeMode={attributeMode}
          setAttributeMode={setAttributeMode}
          attributeRatings={attributeRatings}
          setAttributeRatings={setAttributeRatings}
          attributes={attributes}
          setAttributes={setAttributes}
          negativeAttributes={negativeAttributes}
          setNegativeAttributes={setNegativeAttributes}
          position={pos}
        />

        <div style={{display:"flex",gap:10,marginBottom:10}}>
          <button onClick={onClose} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
          <button onClick={savePlayer}
            style={{flex:2,padding:12,background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
            SAVE CHANGES
          </button>
        </div>
        {onDelete && (
          <button onClick={onDelete}
            style={{width:"100%",padding:"10px 0",background:"rgba(244,67,54,0.1)",border:"1px solid rgba(244,67,54,0.3)",borderRadius:10,color:"#f44336",cursor:"pointer",fontSize:13,fontWeight:700}}>
            🗑️ Delete Player
          </button>
        )}
      </div>
    </div>
  );
}

// ── Add Player Modal ──
function AddPlayerModal({ onAdd, onClose }) {
  const [name,setName]   = useState("");
  const [color,setColor] = useState(()=>PLAYER_PALETTE[Math.floor(Math.random()*PLAYER_PALETTE.length)]);
  const [year,setYear]   = useState(new Date().getFullYear());
  const [dob,  setDob]   = useState("");
  const [height,setHeight]=useState("");
  const [build, setBuild] = useState("");
  const [pos,setPos]     = useState("attacker");
  const [attributeMode, setAttributeMode] = useState("advanced");
  const [attributeRatings,setAttributeRatings] = useState(ensureAttributeRatings(null, "attacker", []));
  const [attributes, setAttributes] = useState([]);
  const [negativeAttributes, setNegativeAttributes] = useState([]);
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#0f0f1a",border:"1px solid rgba(255,215,0,0.25)",borderRadius:20,padding:32,width:"100%",maxWidth:980,maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{fontFamily:"'Bebas Neue',cursive",fontSize:24,color:"#ffd700",letterSpacing:3,marginBottom:20}}>ADD PLAYER</div>
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Player name"
          style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#fff",fontSize:16,marginBottom:14,boxSizing:"border-box"}}/>
        <div style={{marginBottom:14}}>
          <div style={{color:"#888",fontSize:12,marginBottom:8}}>DEFAULT POSITION</div>
          <div style={{display:"flex",gap:8}}>
            {POSITIONS.map(p=>{
              const m=POS_META[p];
              return (
                <button key={p} onClick={()=>setPos(p)} style={{
                  flex:1,padding:"10px 4px",borderRadius:10,border:"none",cursor:"pointer",
                  background:pos===p?`${m.color}25`:"rgba(255,255,255,0.05)",
                  color:pos===p?m.color:"#666",fontWeight:700,fontSize:13,
                  outline:pos===p?`2px solid ${m.color}`:"none"
                }}>{m.icon} {m.label}</button>
              );
            })}
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:16}}>
          <PlayerAvatar player={{name:name||"?",color,photo:null}} size={64}/>
          <div style={{flex:1,fontSize:11,color:"#666"}}>You can add a photo after creating the player.</div>
        </div>
        <ColorPicker value={color} onChange={setColor}/>
        <input type="number" value={year} onChange={e=>setYear(+e.target.value)} placeholder="Year joined"
          style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"12px 14px",color:"#fff",fontSize:16,marginBottom:14,boxSizing:"border-box"}}/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 80px 1fr",gap:10,marginBottom:14}}>
          <div>
            <label style={{color:"#888",fontSize:11,display:"block",marginBottom:5}}>DATE OF BIRTH</label>
            <input type="date" value={dob} onChange={e=>setDob(e.target.value)}
              style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 10px",color:"#fff",fontSize:13,boxSizing:"border-box"}}/>
          </div>
          <div>
            <label style={{color:"#888",fontSize:11,display:"block",marginBottom:5}}>HEIGHT (cm)</label>
            <input type="number" value={height} onChange={e=>setHeight(e.target.value)} placeholder="175"
              style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid #333",borderRadius:10,padding:"10px 8px",color:"#fff",fontSize:13,textAlign:"center",boxSizing:"border-box"}}/>
          </div>
          <div>
            <label style={{color:"#888",fontSize:11,display:"block",marginBottom:5}}>BUILD</label>
            <select value={build} onChange={e=>setBuild(e.target.value)}
              style={{width:"100%",background:"#1a1a2e",border:"1px solid #333",borderRadius:10,padding:"10px 8px",color:build?"#fff":"#555",fontSize:13}}>
              <option value="">—</option>
              {BUILD_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div style={{color:"#666",fontSize:11,marginTop:6}}>
              {BUILD_OPTIONS.find(option => option.value === build)?.desc || "Pick the body type that best fits how they move and hold up physically."}
            </div>
          </div>
        </div>
        <AttributeEditor
          playerPreview={{ name:name.trim()||"New Player", color, photo:null, defaultPosition:pos, height: height ? +height : null, build: normalizeBuildLabel(build) }}
          attributeMode={attributeMode}
          setAttributeMode={setAttributeMode}
          attributeRatings={attributeRatings}
          setAttributeRatings={setAttributeRatings}
          attributes={attributes}
          setAttributes={setAttributes}
          negativeAttributes={negativeAttributes}
          setNegativeAttributes={setNegativeAttributes}
          position={pos}
        />
        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} style={{flex:1,padding:12,background:"none",border:"1px solid #333",borderRadius:10,color:"#888",cursor:"pointer"}}>Cancel</button>
          <button onClick={()=>{if(name.trim()){onAdd({name:name.trim(),color,joinedYear:year,defaultPosition:pos,attributeMode,attributeRatings,attributes: attributeMode==="basic"?attributes:[],negativeAttributes: attributeMode==="basic"?negativeAttributes:[],dob,height:height?+height:null,build: normalizeBuildLabel(build),photo:null});onClose();}}}
            style={{flex:2,padding:12,background:"linear-gradient(135deg,#ffd700,#ffaa00)",border:"none",borderRadius:10,color:"#000",fontWeight:800,cursor:"pointer",fontFamily:"'Bebas Neue',cursive",fontSize:18,letterSpacing:2}}>
            ADD TO SQUAD
          </button>
        </div>
      </div>
    </div>
  );
}


export { EditPlayerModal, AddPlayerModal };

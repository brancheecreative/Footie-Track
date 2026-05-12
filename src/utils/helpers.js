// ─────────────────────────────────────────────────────────────────────
// utils/helpers.js  —  Pure utility & calculation functions
// ─────────────────────────────────────────────────────────────────────
import React from 'react';
import { calcAge, ageTier } from '../constants';
import { getExpectedGameDays, getMissedGameDays, getNextGameDay } from './gameDays';
import { getHeightBand, HEIGHT_LABELS, getPhysiqueDesc, getPhysiqueMatchLine } from './physique';
import { getCommentaryText } from './commentary';

const TEAM_RESULTS  = ["Win","Draw","Loss"];
const TEAM_SIDES    = ["More","Equal","Less"];
const POSITIONS     = ["attacker","playmaker","defender"];
const EMOJIS        = ["🔵","🔴","🟡","🟢","🟣","🟠","⚪","🟤"];

// ── Player Attributes ──
const ATTRIBUTE_GROUPS = [
  { key:"physical",  label:"🏃 Physical",   color:"#ef5350",
    attrs:["Pace","Acceleration","Strength","Stamina","Agility","Balance","Jumping"] },
  { key:"technical", label:"⚽ Technical",  color:"#ffca28",
    attrs:["Finishing","Dribbling","First Touch","Long Shot","Heading","Free Kick","Penalties"] },
  { key:"mental",    label:"🧠 Mental",     color:"#42a5f5",
    attrs:["Vision","Composure","Decision Making","Leadership","Work Rate","Aggression","Positioning"] },
  { key:"defensive", label:"🛡 Defensive",  color:"#66bb6a",
    attrs:["Tackling","Interceptions","Aerial Duels","Marking","Clearances","Shot Blocking"] },
  { key:"creative",  label:"🎯 Creative",   color:"#ab47bc",
    attrs:["Through Ball","Short Pass","Long Pass","Crossing","Set Pieces","Off the Ball","Hold-Up Play"] },
];

// Apply age prefix to a playstyle label
// Strips redundant words — e.g. if label already contains "Genius", don't add "Smart"
function applyAgeTierToPlaystyle(playstyle, age) {
  const tier = ageTier(age);
  if (!tier) return playstyle;
  const prefix = tier.prefix; // e.g. "Young", "Prime", "Experienced"
  const baseLabel = playstyle.label;

  // Don't double-up if prefix word already appears in label
  if (baseLabel.toLowerCase().includes(prefix.toLowerCase())) {
    return { ...playstyle, agePrefix: prefix, ageTier: tier };
  }

  // Strip the age prefix if the base label already has a strong enough identity word
  // that makes the age prefix redundant or contradictory
  const redundantWith = {
    "Young":       ["Veteran","Seasoned","Old","Experienced","Prime","Ancient","Immortal"],
    "Prime":       ["Veteran","Old","Ancient","Immortal","Seasoned"],
    "Experienced": ["Young","Newcomer","Raw","Developing","Settling"],
    "Veteran":     ["Young","Newcomer","Raw","Developing"],
    "Old Timer":   ["Young","Newcomer","Raw","Developing","Prodigy"],
  };
  const conflicts = redundantWith[prefix] || [];
  if (conflicts.some(word => baseLabel.includes(word))) {
    return { ...playstyle, agePrefix: prefix, ageTier: tier };
  }

  return {
    ...playstyle,
    label: `${prefix} ${baseLabel}`,
    agePrefix: prefix,
    ageTier: tier,
  };
}

// Apply age modifier to experience badge label
function applyAgeTierToBadge(badge, age) {
  const tier = ageTier(age);
  if (!tier) return badge;
  const label = badge.label;
  let newLabel = label;

  const maps = {
    prodigy:    { "Newcomer":"Future Star","Coming Through":"Rising Prodigy","Regular":"Teenage Regular",
                  "Established":"Established Prodigy","Stalwart":"Child Prodigy","Pillar":"Teenage Pillar","Icon":"Prodigy Icon" },
    youngster:  { "Newcomer":"Young Newcomer","Coming Through":"Young Gun","Regular":"Young Regular",
                  "Established":"Promising Regular","Stalwart":"Young Stalwart","Pillar":"Young Pillar","Icon":"Young Icon",
                  "The Ghost":"Young Ghost","The Myth":"Young Myth","Long-Serving":"Young Long-Serving" },
    prime:      { "Newcomer":"Late Starter","Regular":"In Their Prime","Established":"Prime Years",
                  "Stalwart":"Prime Stalwart","Pillar":"Prime Pillar","Icon":"Prime Icon" },
    experienced:{ "Newcomer":"Never Too Late","Coming Through":"Late Bloomer","Regular":"Experienced Regular",
                  "Established":"Experienced Veteran","Stalwart":"Experienced Stalwart",
                  "Pillar":"Experienced Pillar","Icon":"Experienced Icon" },
    veteran:    { "Newcomer":"The Late Entry","Coming Through":"Old Dog, New Tricks",
                  "Regular":"Veteran Regular","Established":"Veteran Presence",
                  "Stalwart":"Veteran Stalwart","Pillar":"Veteran Pillar","Icon":"Veteran Icon" },
    oldtimer:   { "Newcomer":"Never Too Old","Coming Through":"Late Developer",
                  "Regular":"Still at It","Established":"Old Timer Established",
                  "Stalwart":"Old-Timer Stalwart","Pillar":"Old-Timer Pillar","Icon":"Old-Timer Icon" },
    living:     { "Newcomer":"It's Never Too Late","Regular":"Still Going Strong",
                  "Established":"Living Legend Present","Stalwart":"Living Stalwart",
                  "Pillar":"Living Legend Pillar","Icon":"Living Legend" },
    miraculous: { "Regular":"Medically Unexplained","Established":"Against All Odds",
                  "Stalwart":"Miraculous Stalwart","Pillar":"Miraculous Pillar","Icon":"Miraculous Icon" },
    ancient:    { "Regular":"Practically Prehistoric","Established":"Ancient Established",
                  "Stalwart":"Ancient Stalwart","Pillar":"Ancient Pillar",
                  "Icon":"Fossil on the Pitch" },
    immortal:   { "Regular":"Immortal Regular","Established":"Beyond Science",
                  "Stalwart":"Immortal Stalwart","Pillar":"Immortal Pillar",
                  "Icon":"Certified Immortal" },
    deity:      { "Regular":"Deity Regular","Established":"Acts of God","Stalwart":"Deity Stalwart",
                  "Pillar":"Deity Pillar","Icon":"Football God" },
  };

  const m = maps[tier.id];
  newLabel = (m && m[label]) || `${tier.prefix} ${label}`;

  return { ...badge, label:newLabel, color:tier.color, ageTier:tier };
}

// spanObj = { tracked, withJoin } from calcSpanYears
// spanObj = { tracked, withJoin, joinYearsAgo }
function experienceBadge(games, spanObj) {
  const g  = games;
  const s  = (spanObj && spanObj.tracked)      || 0;   // first data → last data
  const sj = (spanObj && spanObj.withJoin)     || s;   // extended back to joinedYear
  const jya= (spanObj && spanObj.joinYearsAgo) || 0;   // years since joinedYear to today
  const spanStr = s >= 0.5 ? ` across ${s.toFixed(1)} years` : "";

  // ── Join-year anchor: when joinedYear alone tells a clear story ──
  // If joined 15+ years ago, they're an Icon regardless of tracked data
  // If joined 10+ years ago, Pillar at minimum
  // If joined 5+ years ago, Stalwart at minimum
  // These fire regardless of game count — the history is real even if untracked
  if (jya >= 15)
    return { id:"icon",        badge:"👑", label:"Icon",            color:"#ffd700",
      desc:`Playing since ${Math.round(jya)} years ago. An irreplaceable part of this group's history — the tracked data only tells part of the story.` };
  if (jya >= 10)
    return { id:"pillar",      badge:"🏛️", label:"Pillar",          color:"#ab47bc",
      desc:`Been here for ${Math.round(jya)} years. The foundation of this group — long before most of this data existed.` };
  if (jya >= 5 && g < 50)
    return { id:"stalwart",    badge:"🧭", label:"Stalwart",        color:"#64b5f6",
      desc:`Playing for ${jya.toFixed(1)} years — ${g} games tracked. The numbers don't reflect the full history.` };

  // ── Time-combo variants — use TRACKED span only ──
  if (g < 10 && s >= 5)
    return { id:"ghost",       badge:"👻", label:"The Ghost",       color:"#b0bec5",
      desc:`${g} games tracked over ${s.toFixed(1)} years of data. A name that comes up but rarely a presence.` };
  if (g < 10 && s >= 3)
    return { id:"myth",        badge:"🌫️", label:"The Myth",        color:"#90a4ae",
      desc:`${g} games across ${s.toFixed(1)} years of tracking. Been in the data forever, rarely actually there.` };
  if (g >= 10 && g < 30 && s >= 4)
    return { id:"perennial",   badge:"🌱", label:"Perennial",       color:"#a5d6a7",
      desc:`${g} games over ${s.toFixed(1)} years. Always comes back — never quite commits.` };
  if (g >= 30 && g < 50 && s >= 4)
    return { id:"evergreen",   badge:"🏔️", label:"Evergreen",       color:"#80cbc4",
      desc:`${g} games over ${s.toFixed(1)} years. Slow and steady — part of the fabric longer than most.` };
  if (g >= 50 && g < 200 && s >= 5)
    return { id:"stalwart",    badge:"🧭", label:"Stalwart",        color:"#64b5f6",
      desc:`${g} games over ${s.toFixed(1)} years of tracking. Has seen players come and go.` };
  if (g >= 200 && g < 500 && s >= 5)
    return { id:"pillar",      badge:"🏛️", label:"Pillar",          color:"#ab47bc",
      desc:`${g} games over ${s.toFixed(1)} years. The foundation this group is built on.` };
  if (g >= 500 && s >= 5)
    return { id:"icon",        badge:"👑", label:"Icon",            color:"#ffd700",
      desc:`${g} games over ${s.toFixed(1)} years. Defines what this group is. Irreplaceable.` };
  if (g >= 500 && s < 5)
    return { id:"phenomenon",  badge:"⚡", label:"Phenomenon",      color:"#ffca28",
      desc:`${g} games in just ${s.toFixed(1)} years of tracking. Packed a career's worth in.` };

  // ── Baseline — games primary, joinBump can push one tier up ──
  const joinBump = sj - s >= 2; // join date adds 2+ years before first tracked data

  if (g >= 500)
    return { id:"legend",      badge:"⭐", label:"Legend",          color:"#ffd700",
      desc:`${g} games${spanStr}. The highest level of commitment.` };
  if (g >= 200)
    return { id:"longserving", badge:"🟣", label:"Long-Serving",    color:"#ce93d8",
      desc:`${g} games${spanStr}. A serious investment in this group.` };
  if (g >= 50) {
    if (joinBump) return { id:"longserving", badge:"🟣", label:"Long-Serving", color:"#ce93d8",
      desc:`${g} games — and playing since ${jya.toFixed(1)} years ago. A long-term presence.` };
    return { id:"established", badge:"🔵", label:"Established",     color:"#64b5f6",
      desc:`${g} games${spanStr}. A core part of the group.` };
  }
  if (g >= 30) {
    if (joinBump) return { id:"established", badge:"🔵", label:"Established",  color:"#64b5f6",
      desc:`${g} games — but around since ${jya.toFixed(1)} years ago. More seasoned than the count suggests.` };
    return { id:"regular",     badge:"🟢", label:"Regular",         color:"#81c784",
      desc:`${g} games${spanStr}. A familiar and dependable face.` };
  }
  if (g >= 10) {
    if (joinBump) return { id:"regular",     badge:"🟢", label:"Regular",      color:"#81c784",
      desc:`${g} games — but been part of the group for ${jya.toFixed(1)} years. More experienced than it looks.` };
    return { id:"finding",     badge:"📈", label:"Coming Through",  color:"#80cbc4",
      desc:`${g} games in — finding their feet.` };
  }
  return         { id:"newcomer",  badge:"🐣", label:"Newcomer",      color:"#90a4ae",
      desc:"Just getting started. The journey begins." };
}

// Inactivity — months since player's last appearance vs last recorded session
function inactivityTag(monthsOut) {
  if (monthsOut < 1)   return null; // still active
  if (monthsOut < 3)   return { id:"drifting",    label:"Drifting",     icon:"👀", color:"#ffb74d", months: monthsOut };
  if (monthsOut < 6)   return { id:"fading",      label:"On the Fade",  icon:"🌊", color:"#ff7043", months: monthsOut };
  if (monthsOut < 12)  return { id:"gonedark",    label:"Gone Dark",    icon:"🌫️", color:"#90a4ae", months: monthsOut };
  if (monthsOut < 24)  return { id:"gonemissing", label:"Gone Missing", icon:"👻", color:"#78909c", months: monthsOut };
  return               { id:"lostOne",    label:"The Lost One", icon:"💀", color:"#546e7a", months: monthsOut };
}

// Combine experience badge with inactivity — applies to anyone with 2+ games
function applyInactivity(badge, inactivity, games) {
  if (!inactivity || !games || games < 2) return badge;
  return {
    ...badge,
    label: `${badge.label} · ${inactivity.label}`,
    inactivity,
    color: inactivity.color,
  };
}

// Calculate span in years from a player's week/season history
// Returns { tracked, withJoin }
// tracked  = span between first and last DATA entry (what actually happened)
// withJoin = span from joinedYear (if earlier than first data) to last data
//            used only to bump the baseline badge, never for combo unlocks
function calcSpanYears(playerWeeks, playerId, joinedYear) {
  const dateDates = [];

  playerWeeks.forEach(w => {
    const p = w.players?.find(x => x.playerId === playerId);
    if (!p) return;
    if (w.isSeason) {
      const yr = parseInt(w.seasonLabel) || new Date().getFullYear();
      dateDates.push(new Date(`${yr}-01-01`));
      dateDates.push(new Date(`${yr}-12-31`));
    } else if (w.date) {
      dateDates.push(new Date(w.date));
    }
  });

  if (dateDates.length === 0) return { tracked: 0, withJoin: 0 };

  const now         = new Date();
  const firstData   = new Date(Math.min(...dateDates));
  const lastData    = new Date(Math.max(...dateDates));
  const effectiveLast = lastData > now ? now : lastData;

  const tracked = Math.max(0, (effectiveLast - firstData) / (1000 * 60 * 60 * 24 * 365.25));

  // withJoin: only extend backwards if joinedYear is before first data
  let withJoin = tracked;
  if (joinedYear) {
    const joinDate = new Date(`${joinedYear}-01-01`);
    if (joinDate < firstData) {
      withJoin = Math.max(0, (effectiveLast - joinDate) / (1000 * 60 * 60 * 24 * 365.25));
    }
  }

  // joinYearsAgo: years from joinedYear to today — regardless of any data
  const joinYearsAgo = joinedYear
    ? Math.max(0, (new Date() - new Date(`${joinedYear}-01-01`)) / (1000 * 60 * 60 * 24 * 365.25))
    : 0;

  return { tracked, withJoin, joinYearsAgo };
}

// ── PlayStation-style accolade achievements ──
// check(games, goals, assists, wins, errors, matchWins, flairs, blocks, avgRating)

// ── Accolades & milestones ──
const ACCOLADES = [
  // ── Goals ──
  { id:"first_blood",   badge:"🩸", label:"First Blood",         rarity:"bronze",  color:"#cd7f32",
    check:(g,gl)=>gl>=1,
    desc:"Scored your first goal. The journey begins." },
  { id:"hat_trick_hero",badge:"🎩", label:"Hat-Trick Hero",      rarity:"bronze",  color:"#cd7f32",
    check:(g,gl)=>gl>=3,
    desc:"Three goals in the books. A hat-trick's worth of quality." },
  { id:"on_fire",       badge:"🔥", label:"On Fire",             rarity:"silver",  color:"#b0b0b0",
    check:(g,gl)=>gl>=25,
    desc:"25 goals scored. Running hot and showing no signs of stopping." },
  { id:"centurion",     badge:"💯", label:"Goal-Scoring Centurion",rarity:"gold",  color:"#ffd700",
    check:(g,gl)=>gl>=100,
    desc:"100 goals. A century of moments that teammates and opponents won't forget." },
  { id:"unstoppable",   badge:"💣", label:"Unstoppable",         rarity:"platinum",color:"#e8f4f8",
    check:(g,gl)=>gl>=500,
    desc:"500 goals. A number that defies belief. Built different." },
  { id:"goat",          badge:"🐐", label:"The GOAT",            rarity:"platinum",color:"#ffd700",
    check:(g,gl)=>gl>=1000,
    desc:"1000 goals. The greatest of all time. Nothing more to say." },

  // ── Assists ──
  { id:"helping_hand",  badge:"🤝", label:"Helping Hand",        rarity:"bronze",  color:"#cd7f32",
    check:(g,gl,a)=>a>=1,
    desc:"First assist in the bag. Started making teammates look good." },
  { id:"dream_maker",   badge:"✨", label:"Dream Maker",         rarity:"silver",  color:"#b0b0b0",
    check:(g,gl,a)=>a>=50,
    desc:"50 assists. A player who builds as much as they score. Dreams are made on passes like these." },
  { id:"puppet_master", badge:"🎭", label:"Puppet Master",       rarity:"gold",    color:"#42a5f5",
    check:(g,gl,a)=>a>=100,
    desc:"100 assists. Controls the game from the shadows. Every goal has this player's fingerprints on it." },
  { id:"architect",     badge:"🏛️", label:"The Architect",       rarity:"platinum",color:"#ce93d8",
    check:(g,gl,a)=>a>=250,
    desc:"250 assists. Has built an entire era of goals for others. The blueprint of this group." },

  // ── Goals + Assists combined ──
  { id:"all_action",    badge:"⚡", label:"All Action",          rarity:"silver",  color:"#ffca28",
    check:(g,gl,a)=>gl+a>=50,
    desc:"50 combined goals and assists. Always involved, always dangerous." },
  { id:"double_threat", badge:"🎯", label:"Double Threat",       rarity:"gold",    color:"#ff9800",
    check:(g,gl,a)=>gl>=50&&a>=50,
    desc:"50 goals AND 50 assists. Equally deadly as a scorer and a creator." },
  { id:"complete_player",badge:"👑",label:"Complete Player",     rarity:"gold",    color:"#ffd700",
    check:(g,gl,a)=>gl>=100&&a>=100,
    desc:"100 goals and 100 assists. The full package. A player who has done it all." },
  { id:"hall_of_fame",  badge:"🏆", label:"Hall of Fame",        rarity:"platinum",color:"#ffd700",
    check:(g,gl,a)=>gl>=200&&a>=200,
    desc:"200 goals and 200 assists. A contribution so complete it belongs in a hall of fame." },

  // ── Games played ──
  { id:"first_cap",     badge:"🎽", label:"First Cap",           rarity:"bronze",  color:"#cd7f32",
    check:(g)=>g>=1,
    desc:"Played your first game. Welcome to the group." },
  { id:"ten_cap",       badge:"🎮", label:"Ten Games In",        rarity:"bronze",  color:"#cd7f32",
    check:(g)=>g>=10,
    desc:"10 games played. Starting to find your rhythm." },
  { id:"thirty_club",   badge:"📅", label:"Thirty Club",         rarity:"silver",  color:"#b0b0b0",
    check:(g)=>g>=30,
    desc:"30 games — officially a regular. The group wouldn't be the same without you." },
  { id:"fifty_club",    badge:"🔵", label:"Fifty Club",          rarity:"silver",  color:"#64b5f6",
    check:(g)=>g>=50,
    desc:"50 games. Established. A cornerstone of the group." },
  { id:"century_man",   badge:"🟣", label:"Century Man",         rarity:"gold",    color:"#ab47bc",
    check:(g)=>g>=100,
    desc:"100 games played. A veteran of this group — seen every formation, every storm." },
  { id:"iron_man",      badge:"🦾", label:"Iron Man",            rarity:"platinum",color:"#90caf9",
    check:(g)=>g>=250,
    desc:"250 games. You don't just turn up — you always turn up. Unbreakable commitment." },

  // ── Wins ──
  { id:"w",             badge:"✅", label:"Winner",              rarity:"bronze",  color:"#81c784",
    check:(g,gl,a,w)=>w>=1,
    desc:"First win. Feels good, doesn't it?" },
  { id:"serial_winner", badge:"🏅", label:"Serial Winner",       rarity:"silver",  color:"#81c784",
    check:(g,gl,a,w)=>w>=25,
    desc:"25 wins. This player comes out on the right side more often than not." },
  { id:"born_winner",   badge:"🥇", label:"Born Winner",         rarity:"gold",    color:"#ffd700",
    check:(g,gl,a,w)=>w>=75,
    desc:"75 wins. Winning is a habit. A player you want on your side, every time." },

  // ── Special / character ──
  { id:"clutch_gene",   badge:"⏱️", label:"Clutch Gene",         rarity:"gold",    color:"#f44336",
    check:(g,gl,a,w,e,mw)=>mw>=10,
    desc:"10 match-winning goals. Ice in the veins. When it matters most, this player delivers." },
  { id:"entertainer",   badge:"🌟", label:"The Entertainer",     rarity:"silver",  color:"#ff9800",
    check:(g,gl,a,w,e,mw,fl)=>fl>=15,
    desc:"15 flair moments. Doesn't just play the game — puts on a show. The crowd's favourite." },
  { id:"guardian",      badge:"🛡️", label:"The Guardian",        rarity:"gold",    color:"#42a5f5",
    check:(g,gl,a,w,e,mw,fl,bl)=>bl>=30,
    desc:"30 defensive blocks. Stands between the team and defeat, time and time again." },
  { id:"nearly_man",    badge:"😬", label:"Nearly Man",          rarity:"bronze",  color:"#ff7043",
    check:(g,gl,a,w,e)=>e>=20,
    desc:"20 errors leading to goals. Tries hard, gives a lot away. The road to improvement starts here." },
  { id:"high_achiever", badge:"📈", label:"High Achiever",       rarity:"platinum",color:"#ffd700",
    check:(g,gl,a,w,e,mw,fl,bl,rtg)=>rtg>=8.0&&g>=20,
    desc:"Averaged 8.0+ rating over 20+ games. Consistently elite — the standard others measure themselves against." },
  { id:"good_pro",      badge:"💼", label:"The Professional",    rarity:"gold",    color:"#90caf9",
    check:(g,gl,a,w,e,mw,fl,bl,rtg)=>rtg>=7.0&&g>=50,
    desc:"Averaged 7.0+ over 50+ games. Solid, reliable, professional. You know what you're getting." },
  // ── Single game records ──
  { id:"hat_trick_plus",     badge:"🎩⚽",  label:"Hat-Trick Plus",       rarity:"gold",     color:"#ffd700",
    check:(g,gl,a,w,e,mw,fl,bl,rtg,bsg)=>bsg>=4&&bsg<6,
    desc:"4 or 5 goals in a single game. More than a hat-trick — a performance people talk about for a while." },
  { id:"double_hat_trick",   badge:"🎩🎩", label:"Double Hat-Trick",      rarity:"gold",     color:"#ffd700",
    check:(g,gl,a,w,e,mw,fl,bl,rtg,bsg)=>bsg>=6&&bsg<9,
    desc:"6, 7, or 8 goals in a single game. Two hat-tricks worth. An extraordinary individual performance." },
  { id:"triple_hat_trick",   badge:"🎩🎩🎩",label:"Triple Hat-Trick",      rarity:"platinum", color:"#e8f4f8",
    check:(g,gl,a,w,e,mw,fl,bl,rtg,bsg)=>bsg>=9,
    desc:"9 goals in a single game. Three hat-tricks. This should not be possible. And yet." },
  // 1000 goals — Obsidian
  { id:"thousand_goals",     badge:"🖤",   label:"Obsidian Striker",      rarity:"obsidian", color:"#9c5fff",
    check:(g,gl)=>gl>=1000,
    desc:"1000 goals. Beyond platinum. Beyond legend. A number so outrageous it needed its own tier. The game belongs to this player." },
];


// ─────────────────────────────────────────────
// AGE-BASED ACCOLADES
// Checked separately since they need DOB + game dates
// ─────────────────────────────────────────────
// AGE-BASED ACCOLADES (checked by calcAgeAccolades below)
// ─────────────────────────────────────────────

function calcAgeAccolades(playerDob, firstGameDate, allWeekHistory, goals) {
  if (!playerDob) return [];
  const results = [];
  const currentAge = calcAge(playerDob);
  const b = new Date(playerDob);

  // ── Current age milestones (tiered — higher ones supersede lower) ──
  const ageMilestones = [
    { id:"age_70", badge:"🌟", label:"Football Deity",      rarity:"platinum",
      check:a=>a>=70, desc:"70 years old and still playing. At this point the laws of physics simply don't apply to this person. Medical journals are being written." },
    { id:"age_66", badge:"💫", label:"Beyond Explanation",  rarity:"platinum",
      check:a=>a>=66, desc:"66 and still going. There is no scientific framework that can account for this. Physicists are baffled." },
    { id:"age_64", badge:"🦕", label:"Fossil on the Pitch", rarity:"platinum",
      check:a=>a>=64, desc:"64 years old and still pulling on the boots. The dinosaurs went extinct. This player didn't." },
    { id:"age_60", badge:"💎", label:"Diamond Legs",        rarity:"platinum",
      check:a=>a>=60, desc:"60 and still playing. Should probably be studied by scientists. The knees alone deserve a research grant." },
    { id:"age_50", badge:"🎂", label:"The Half Century",    rarity:"gold",
      check:a=>a>=50, desc:"50 years old and still on the pitch. The body is a temple — or at least a very stubborn shed that refuses to be demolished." },
    { id:"age_46", badge:"🏅", label:"Old Timer",           rarity:"silver",
      check:a=>a>=46, desc:"Still going at 46+. Most people that age are watching from the sofa with a bad back and a cup of tea." },
  ];

  // Add only the highest matching milestone
  const topAge = ageMilestones.find(m => m.check(currentAge));
  if (topAge) results.push(topAge);

  // ── Age at first game ──
  if (firstGameDate) {
    const f = new Date(firstGameDate);
    let ageAtFirst = f.getFullYear() - b.getFullYear();
    if (f < new Date(f.getFullYear(), b.getMonth(), b.getDate())) ageAtFirst--;
    if (ageAtFirst < 18)
      results.push({ id:"youth_u18", badge:"⚡", label:"Prodigy", rarity:"gold",
        desc:`Only ${ageAtFirst} years old when they first played. Arrived before most had even thought about lacing up.` });
    else if (ageAtFirst < 20)
      results.push({ id:"youth_u20", badge:"🌱", label:"Young Gun", rarity:"silver",
        desc:`Just ${ageAtFirst} when they first stepped on the pitch. Started young and never looked back.` });
  }

  // ── Goals / scoring milestones with age context ──
  if (allWeekHistory && allWeekHistory.length > 0 && goals > 0) {
    // Find age at 100th goal
    let runningGoals = 0;
    let ageAt100 = null;
    for (const entry of [...allWeekHistory].sort((a,b)=>new Date(a.date)-new Date(b.date))) {
      if (entry.appearanceOnly || !entry.date) continue;
      runningGoals += entry.goals || 0;
      if (runningGoals >= 100 && ageAt100 === null) {
        const d = new Date(entry.date);
        let a = d.getFullYear() - b.getFullYear();
        if (d < new Date(d.getFullYear(), b.getMonth(), b.getDate())) a--;
        ageAt100 = a;
      }
    }
    if (ageAt100 !== null) {
      if (ageAt100 < 22)
        results.push({ id:"youngest_100", badge:"🚀", label:"Century at Youth", rarity:"platinum",
          desc:`Reached 100 goals at just ${ageAt100} years old. Frightening. The ceiling hasn't been found yet.` });
      else if (ageAt100 < 25)
        results.push({ id:"young_100", badge:"💥", label:"Young Centurion", rarity:"gold",
          desc:`Hit 100 goals at ${ageAt100}. A remarkable achievement at that age — the best years still ahead.` });
      else if (ageAt100 >= 40)
        results.push({ id:"old_100", badge:"🧓", label:"Veteran Centurion", rarity:"gold",
          desc:`100 goals — reached at ${ageAt100} years old. Proof that finishing doesn't have an age limit.` });
      else if (ageAt100 >= 50)
        results.push({ id:"ancient_100", badge:"🏺", label:"Ancient Centurion", rarity:"platinum",
          desc:`100 goals scored at ${ageAt100}. Genuinely inexplicable. A goal machine well past the sell-by date.` });
    }

    // Oldest goal — find last entry with a goal
    const lastGoalEntry = [...allWeekHistory]
      .filter(e=>!e.appearanceOnly&&(e.goals||0)>0&&e.date)
      .sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
    if (lastGoalEntry) {
      const d = new Date(lastGoalEntry.date);
      let ageAtLastGoal = d.getFullYear() - b.getFullYear();
      if (d < new Date(d.getFullYear(), b.getMonth(), b.getDate())) ageAtLastGoal--;
      if (ageAtLastGoal >= 50)
        results.push({ id:"ancient_goal", badge:"⚰️", label:"Death-Defying Scorer", rarity:"platinum",
          desc:`Scored a goal at ${ageAtLastGoal} years old. Science said no. The ball went in anyway.` });
      else if (ageAtLastGoal >= 45)
        results.push({ id:"old_goal", badge:"👴", label:"Golden Boot, Silver Hair", rarity:"gold",
          desc:`Still scoring goals at ${ageAtLastGoal}. At this point the knee braces are load-bearing.` });
      else if (ageAtLastGoal >= 40)
        results.push({ id:"vet_goal", badge:"🏅", label:"Never Say Never", rarity:"silver",
          desc:`Scored at ${ageAtLastGoal} years old. Forty and still finding the net. Respectable. Very respectable.` });
    }
  }

  return results;
}


// ─────────────────────────────────────────────
// STREAK ACCOLADES
// Checks weekHistory for consecutive high-rating games
// ─────────────────────────────────────────────
function calcStreakAccolades(weekHistory) {
  if (!weekHistory || weekHistory.length === 0) return [];

  const rated = [...weekHistory]
    .filter(e => !e.appearanceOnly && e.rating !== null)
    .sort((a,b) => new Date(a.date) - new Date(b.date));

  const withResults = [...weekHistory]
    .filter(e => e.teamResult)
    .sort((a,b) => new Date(a.date) - new Date(b.date));

  if (rated.length === 0 && withResults.length === 0) return [];

  // Consecutive streak — games in a row above threshold
  function longestStreak(threshold) {
    let best = 0, cur = 0;
    for (const e of rated) {
      if (e.rating >= threshold) { cur++; if (cur > best) best = cur; }
      else cur = 0;
    }
    return best;
  }

  // Total count — all games ever rated above threshold (not necessarily consecutive)
  function totalAbove(threshold) {
    return rated.filter(e => e.rating >= threshold).length;
  }

  const streak10 = longestStreak(10);
  const streak9  = longestStreak(9);
  const total9   = totalAbove(9);
  const total8   = totalAbove(8);
  const winStreak = getLongestWinStreakFromHistory(withResults);

  const results = [];

  // ── Consecutive streak accolades ──
  // 10.0 streak
  if (streak10 >= 10)
    results.push({ id:"streak_10_ten",     badge:"💎", label:"Flawless Run",           rarity:"platinum",
      desc:`Rated 10.0 for ${streak10} consecutive games. A streak of absolute perfection.` });

  // 9.0+ consecutive
  if (streak9 >= 20)
    results.push({ id:"streak_9_twenty",   badge:"🔥", label:"Untouchable",            rarity:"platinum",
      desc:`Rated 9.0+ for ${streak9} games in a row. An almost impossibly sustained level of performance.` });
  else if (streak9 >= 10)
    results.push({ id:"streak_9_ten",      badge:"⚡", label:"On Fire",                rarity:"gold",
      desc:`Rated 9.0+ for ${streak9} consecutive games. Sustained elite performance over a serious run.` });

  // ── Total count accolades (not consecutive) ──
  // 9.0+ total games
  if (total9 >= 50)
    results.push({ id:"total_9_fifty",     badge:"🌟", label:"Elite by Default",       rarity:"platinum",
      desc:`${total9} games rated 9.0 or above. Not a hot streak — just consistently elite.` });
  else if (total9 >= 20)
    results.push({ id:"total_9_twenty",    badge:"🔥", label:"Regularly Elite",        rarity:"gold",
      desc:`${total9} games rated 9.0 or above. Reaches the highest level more often than almost anyone.` });

  // 8.0+ total games
  if (total8 >= 100)
    results.push({ id:"total_8_hundred",   badge:"🏆", label:"The Standard",           rarity:"platinum",
      desc:`${total8} games rated 8.0 or above. Over 100 high-quality performances — the benchmark for this group.` });
  else if (total8 >= 50)
    results.push({ id:"total_8_fifty",     badge:"⭐", label:"Consistently Strong",    rarity:"gold",
      desc:`${total8} games rated 8.0 or above. Reliably excellent across a sustained body of work.` });
  else if (total8 >= 20)
    results.push({ id:"total_8_twenty",    badge:"📈", label:"Quality Player",         rarity:"silver",
      desc:`${total8} games rated 8.0 or above. Hits the high level regularly — a player you can rely on.` });

  if (winStreak >= 5)
    results.push({ id:"win_streak_five",   badge:"💈", label:"Haircut",                rarity:"bronze",
      desc:`Won 5 games in a row. Something changed, and the results have followed.` });
  if (winStreak >= 10)
    results.push({ id:"win_streak_ten",    badge:"🧹", label:"Clean Sweep",            rarity:"silver",
      desc:`Won 10 consecutive games. This run has gone from hot spell to something properly serious.` });
  if (winStreak >= 15)
    results.push({ id:"win_streak_fifteen",badge:"🚄", label:"Runaway Train",          rarity:"gold",
      desc:`Won 15 on the bounce. The momentum has become overwhelming and everyone else is chasing.` });
  if (winStreak >= 20)
    results.push({ id:"win_streak_twenty", badge:"👑", label:"Dynasty Run",            rarity:"platinum",
      desc:`Won 20 games in a row. A streak big enough to define an era on its own.` });

  return results;
}

function getLongestWinStreakFromHistory(weekHistory) {
  if (!weekHistory || weekHistory.length === 0) return 0;

  const sorted = [...weekHistory]
    .filter(e => e?.teamResult)
    .sort((a,b) => new Date(a.date) - new Date(b.date));

  let best = 0;
  let cur = 0;

  for (const e of sorted) {
    if (e.teamResult === "Win") {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }

  return best;
}

// Rarity config
const RARITY = {
  bronze:   { label:"Bronze",   color:"#cd7f32", glow:"rgba(205,127,50,0.3)" },
  silver:   { label:"Silver",   color:"#b0b0b0", glow:"rgba(176,176,176,0.3)" },
  gold:     { label:"Gold",     color:"#ffd700", glow:"rgba(255,215,0,0.3)" },
  platinum: { label:"Platinum", color:"#e8f4f8", glow:"rgba(232,244,248,0.4)" },
  obsidian: { label:"Obsidian", color:"#9c5fff", glow:"rgba(156,95,255,0.5)" },
};

function calcMilestones(games, goals, assists, wins, errors, matchWins, flairs, blocks, avgRating, bestSingleGame=0) {
  return ACCOLADES.filter(m => m.check(games, goals, assists, wins, errors, matchWins, flairs, blocks, avgRating, bestSingleGame));
}

// Attribute influence system
// Returns { labelMod, descSuffix } based on player attributes
// labelMod: { prefix?, suffix?, icon?, color? } — modifies the base label rather than replacing it
// A strong 3-attribute combo may replace the label, but always stays in the spirit of the base style
// descSuffix: always appended to the description

// ── Attribute influence ──
function attrInfluence(attrs, pos, gipg, rating, rb, goals, assists) {
  if (!attrs || attrs.length === 0) return { labelMod: null, descSuffix: "" };
  let labelMod = null;
  const has = (...keys) => keys.some(k => attrs.includes(k));
  const goalBias = goals > assists * 1.2;
  const assistBias = assists > goals * 1.2;

  // ─────────────────────────────────────────────
  // ATTRIBUTE FLAVOUR MAP
  // Each attribute has: word (modifier word), blend (what it blends into with others)
  // ─────────────────────────────────────────────
  // ─────────────────────────────────────────────
  // FLAVOUR MAP
  // Each attribute has:
  //   words: pool of synonyms ordered by preference — system picks the one that
  //          doesn't clash with words already in the base label
  //   context: hints about when each variant fits best
  //            "attack"→goal/striker labels, "defend"→defensive labels, "neutral"→any
  //   blends: specific combos with other attributes
  // ─────────────────────────────────────────────
  const FLAVOUR = {
    // Physical
    "Pace":        { words:[{w:"Electric",c:"attack"},{w:"Pacy",c:"neutral"},{w:"Rapid",c:"neutral"},{w:"Blistering",c:"attack"},{w:"Explosive",c:"neutral"}],
                     blends:{"Stamina":"Relentless","Work Rate":"Dynamic","Aggression":"Explosive","Strength":"Forceful","Acceleration":"Electric","Dribbling":"Electrifying"} },
    "Acceleration":{ words:[{w:"Explosive",c:"neutral"},{w:"Sharp",c:"neutral"},{w:"Lightning",c:"attack"},{w:"Sudden",c:"neutral"}],
                     blends:{"Pace":"Electric","Dribbling":"Mercurial","Finishing":"Sharp","Agility":"Elusive"} },
    "Strength":    { words:[{w:"Powerful",c:"neutral"},{w:"Physical",c:"defend"},{w:"Dominant",c:"defend"},{w:"Imposing",c:"neutral"},{w:"Bulldozing",c:"attack"}],
                     blends:{"Heading":"Commanding","Stamina":"Relentless","Aggression":"Bulldozing","Pace":"Forceful","Tackling":"Formidable"} },
    "Stamina":     { words:[{w:"Tireless",c:"neutral"},{w:"Relentless",c:"neutral"},{w:"Enduring",c:"defend"},{w:"Energetic",c:"attack"},{w:"Indefatigable",c:"neutral"}],
                     blends:{"Work Rate":"Relentless","Pace":"Energetic","Aggression":"Ferocious","Strength":"Dominant","Tackling":"Tenacious"} },
    "Agility":     { words:[{w:"Agile",c:"neutral"},{w:"Elusive",c:"attack"},{w:"Nimble",c:"neutral"},{w:"Slippery",c:"attack"},{w:"Quickfooted",c:"neutral"}],
                     blends:{"Dribbling":"Elusive","First Touch":"Slippery","Balance":"Graceful","Pace":"Mercurial"} },
    "Balance":     { words:[{w:"Unshakable",c:"defend"},{w:"Stable",c:"defend"},{w:"Poised",c:"attack"},{w:"Grounded",c:"neutral"},{w:"Balanced",c:"neutral"},{w:"Composed",c:"neutral"}],
                     blends:{"Agility":"Graceful","Dribbling":"Fluid","First Touch":"Elegant","Composure":"Unshakable"} },
    "Jumping":     { words:[{w:"Aerial",c:"neutral"},{w:"Towering",c:"defend"},{w:"Dominant",c:"defend"},{w:"Commanding",c:"defend"}],
                     blends:{"Heading":"Towering","Strength":"Imposing","Aggression":"Dominant"} },
    // Technical
    "Finishing":   { words:[{w:"Clinical",c:"attack"},{w:"Ruthless",c:"attack"},{w:"Deadly",c:"attack"},{w:"Sharp",c:"attack"},{w:"Ice-Cold",c:"attack"}],
                     blends:{"Composure":"Ice-Cold","Pace":"Sharp","Long Shot":"Deadly","First Touch":"Ruthless","Off the Ball":"Calculated"} },
    "Dribbling":   { words:[{w:"Skilful",c:"neutral"},{w:"Technical",c:"neutral"},{w:"Tricky",c:"attack"},{w:"Elusive",c:"attack"},{w:"Mercurial",c:"attack"}],
                     blends:{"Pace":"Electrifying","Agility":"Elusive","Vision":"Creative","First Touch":"Silky","Long Shot":"Maverick","Acceleration":"Mercurial"} },
    "First Touch": { words:[{w:"Silky",c:"neutral"},{w:"Smooth",c:"neutral"},{w:"Elegant",c:"neutral"},{w:"Controlled",c:"neutral"},{w:"Assured",c:"defend"}],
                     blends:{"Short Pass":"Smooth","Vision":"Elegant","Dribbling":"Fluid","Composure":"Controlled","Agility":"Slippery"} },
    "Long Shot":   { words:[{w:"Powerful",c:"neutral"},{w:"Long-Range",c:"attack"},{w:"Shooting",c:"attack"},{w:"Driving",c:"attack"},{w:"Thunderous",c:"attack"}],
                     blends:{"Vision":"Incisive","Finishing":"Deadly","Composure":"Measured","Work Rate":"Driving","Dribbling":"Maverick"} },
    "Heading":     { words:[{w:"Aerial",c:"neutral"},{w:"Dominant",c:"defend"},{w:"Towering",c:"defend"},{w:"Commanding",c:"defend"}],
                     blends:{"Strength":"Commanding","Jumping":"Towering","Aggression":"Combative","Aerial Duels":"Dominant"} },
    "Free Kick":   { words:[{w:"Dead-Ball",c:"attack"},{w:"Set-Piece",c:"neutral"},{w:"Dangerous",c:"attack"},{w:"Delivery",c:"neutral"}],
                     blends:{"Long Pass":"Delivery","Vision":"Creative","Crossing":"Dangerous"} },
    "Penalties":   { words:[{w:"Clinical",c:"attack"},{w:"Ice-Cold",c:"attack"},{w:"Composed",c:"neutral"}],
                     blends:{"Composure":"Ice-Cold","Finishing":"Ruthless"} },
    // Mental
    "Vision":      { words:[{w:"Creative",c:"attack"},{w:"Visionary",c:"neutral"},{w:"Inventive",c:"attack"},{w:"Perceptive",c:"neutral"},{w:"Incisive",c:"neutral"}],
                     blends:{"Through Ball":"Visionary","Short Pass":"Orchestrating","Composure":"Measured","Long Pass":"Expansive","Dribbling":"Inventive","Leadership":"Inspirational"} },
    "Composure":   { words:[{w:"Composed",c:"neutral"},{w:"Calm",c:"neutral"},{w:"Unflappable",c:"defend"},{w:"Ice-Cold",c:"attack"},{w:"Measured",c:"neutral"},{w:"Assured",c:"neutral"}],
                     blends:{"Finishing":"Ice-Cold","Vision":"Measured","Leadership":"Authoritative","Decision Making":"Calculated","Short Pass":"Smooth","Aggression":"Controlled","Balance":"Unshakable"} },
    "Decision Making":{ words:[{w:"Intelligent",c:"neutral"},{w:"Shrewd",c:"neutral"},{w:"Astute",c:"neutral"},{w:"Calculated",c:"neutral"},{w:"Clever",c:"neutral"}],
                     blends:{"Vision":"Astute","Composure":"Calculated","Leadership":"Authoritative","Positioning":"Shrewd","Off the Ball":"Clever"} },
    "Leadership":  { words:[{w:"Commanding",c:"defend"},{w:"Authoritative",c:"defend"},{w:"Inspirational",c:"attack"},{w:"Dominant",c:"neutral"},{w:"Driven",c:"neutral"}],
                     blends:{"Composure":"Authoritative","Decision Making":"Commanding","Aggression":"Dominant","Vision":"Inspirational","Stamina":"Driven"} },
    "Work Rate":   { words:[{w:"Hardworking",c:"neutral"},{w:"Relentless",c:"neutral"},{w:"Tireless",c:"neutral"},{w:"Pressing",c:"neutral"},{w:"Driven",c:"attack"}],
                     blends:{"Stamina":"Relentless","Pace":"Dynamic","Aggression":"Tenacious","Tackling":"Gritty"} },
    "Aggression":  { words:[{w:"Aggressive",c:"neutral"},{w:"Combative",c:"defend"},{w:"Ferocious",c:"neutral"},{w:"Tenacious",c:"defend"},{w:"Fierce",c:"attack"}],
                     blends:{"Stamina":"Ferocious","Work Rate":"Tenacious","Strength":"Bulldozing","Tackling":"Combative","Pace":"Explosive"} },
    "Positioning": { words:[{w:"Intelligent",c:"neutral"},{w:"Shrewd",c:"defend"},{w:"Positionally Aware",c:"defend"},{w:"Clever",c:"attack"},{w:"Smart",c:"neutral"}],
                     blends:{"Vision":"Perceptive","Decision Making":"Shrewd","Off the Ball":"Clever","Marking":"Disciplined"} },
    // Defensive
    "Tackling":    { words:[{w:"Combative",c:"defend"},{w:"Tenacious",c:"defend"},{w:"Gritty",c:"defend"},{w:"Uncompromising",c:"defend"},{w:"Physical",c:"defend"}],
                     blends:{"Interceptions":"Tenacious","Aggression":"Combative","Strength":"Formidable","Work Rate":"Gritty","Marking":"Disciplined"} },
    "Interceptions":{ words:[{w:"Tenacious",c:"defend"},{w:"Anticipatory",c:"defend"},{w:"Alert",c:"defend"},{w:"Vigilant",c:"defend"}],
                     blends:{"Tackling":"Uncompromising","Vision":"Anticipatory","Positioning":"Vigilant","Marking":"Disciplined"} },
    "Aerial Duels":{ words:[{w:"Dominant",c:"defend"},{w:"Aerial",c:"neutral"},{w:"Commanding",c:"defend"},{w:"Towering",c:"defend"}],
                     blends:{"Heading":"Aerial Dominant","Strength":"Commanding","Jumping":"Towering","Aggression":"Combative"} },
    "Marking":     { words:[{w:"Disciplined",c:"defend"},{w:"Vigilant",c:"defend"},{w:"Attentive",c:"defend"},{w:"Diligent",c:"defend"}],
                     blends:{"Positioning":"Intelligent","Tackling":"Uncompromising","Interceptions":"Vigilant"} },
    "Clearances":  { words:[{w:"Dependable",c:"defend"},{w:"Reliable",c:"defend"},{w:"Solid",c:"defend"},{w:"Safe",c:"defend"}],
                     blends:{"Strength":"Commanding","Heading":"Aerial","Positioning":"Assured"} },
    "Shot Blocking":{ words:[{w:"Resilient",c:"defend"},{w:"Resolute",c:"defend"},{w:"Solid",c:"defend"},{w:"Unyielding",c:"defend"}],
                     blends:{"Positioning":"Alert","Strength":"Formidable","Agility":"Elastic"} },
    // Creative/Passing
    "Through Ball":{ words:[{w:"Incisive",c:"attack"},{w:"Penetrating",c:"attack"},{w:"Cutting",c:"attack"},{w:"Visionary",c:"neutral"}],
                     blends:{"Vision":"Visionary","Long Pass":"Expansive","Short Pass":"Precise","Composure":"Calculated"} },
    "Short Pass":  { words:[{w:"Precise",c:"neutral"},{w:"Accurate",c:"neutral"},{w:"Neat",c:"neutral"},{w:"Smooth",c:"neutral"},{w:"Crisp",c:"neutral"}],
                     blends:{"Vision":"Orchestrating","First Touch":"Smooth","Composure":"Measured","Long Pass":"Complete","Through Ball":"Incisive"} },
    "Long Pass":   { words:[{w:"Expansive",c:"neutral"},{w:"Rangy",c:"neutral"},{w:"Sweeping",c:"attack"},{w:"Accurate",c:"neutral"},{w:"Visionary",c:"attack"}],
                     blends:{"Vision":"Visionary","Short Pass":"Complete","Crossing":"Delivery","Through Ball":"Penetrating"} },
    "Crossing":    { words:[{w:"Delivery",c:"attack"},{w:"Wide",c:"attack"},{w:"Dangerous",c:"attack"},{w:"Creative",c:"attack"}],
                     blends:{"Long Pass":"Delivery","Set Pieces":"Dead-Ball Specialist","Vision":"Creative","Free Kick":"Dangerous"} },
    "Set Pieces":  { words:[{w:"Dangerous",c:"attack"},{w:"Dead-Ball",c:"attack"},{w:"Delivery",c:"neutral"},{w:"Set-Piece",c:"neutral"}],
                     blends:{"Crossing":"Delivery","Free Kick":"Dead-Ball","Long Pass":"Rangy"} },
    "Off the Ball":{ words:[{w:"Intelligent",c:"attack"},{w:"Clever",c:"attack"},{w:"Well-Timed",c:"attack"},{w:"Crafty",c:"attack"},{w:"Calculated",c:"attack"}],
                     blends:{"Finishing":"Calculated","Positioning":"Shrewd","Vision":"Clever","Composure":"Measured","Pace":"Sharp"} },
    "Hold-Up Play":{ words:[{w:"Target",c:"attack"},{w:"Pivotal",c:"attack"},{w:"Imposing",c:"attack"},{w:"Anchor",c:"neutral"}],
                     blends:{"Strength":"Dominant","Heading":"Aerial","Stamina":"Enduring","Aggression":"Commanding"} },
  };

  // ─────────────────────────────────────────────
  // CONTEXT-AWARE WORD PICKER
  // Picks the best word from a pool given what's already in the base label
  // ─────────────────────────────────────────────
  // Words that sound wrong next to each other in a modifier phrase
  // Key = word, value = words it cannot appear next to (before OR after)
  const WORD_CONFLICTS = {
    "grounded":  ["aerial","towering","dominant","airborne","commanding","elevated"],
    "aerial":    ["grounded","stable","low","planted"],
    "towering":  ["grounded","low","planted","stable"],
    "explosive": ["measured","controlled","composed","calm","stable","grounded"],
    "composed":  ["explosive","ferocious","aggressive","chaotic","wild"],
    "calm":      ["explosive","ferocious","aggressive","chaotic"],
    "measured":  ["explosive","ferocious","wild","chaotic"],
    "unshakable":["explosive","ferocious","chaotic","aggressive"],
    "electric":  ["measured","controlled","composed","stable","grounded"],
    "ferocious": ["composed","calm","measured","elegant","silky","smooth"],
    "elegant":   ["ferocious","bulldozing","combative","aggressive","physical"],
    "silky":     ["ferocious","bulldozing","combative","aggressive","physical"],
    "brutal":    ["elegant","silky","composed","measured"],
    "relentless":["composed","measured","calm","elegant"],
    "sharp":     ["grounded","stable","balanced"],
    "penetrating":["grounded","stable","balanced"],
    "dominant":  ["elusive","slippery","agile","nimble"],
    "elusive":   ["dominant","commanding","powerful","imposing","bulldozing"],
    "slippery":  ["dominant","commanding","powerful","imposing","bulldozing"],
    "nimble":    ["dominant","powerful","bulldozing","imposing","commanding"],
    "powerful":  ["nimble","elusive","slippery","agile"],
    "bulldozing":["elegant","silky","elusive","nimble","agile","slippery"],
    "graceful":  ["bulldozing","combative","aggressive","ferocious","powerful"],
    "combative": ["elegant","graceful","silky","smooth","composed"],
    "clinical":  ["chaotic","wild","reckless","ferocious"],
    "incisive":  ["grounded","stable","slow","plodding"],
    "tireless":  ["elegant","graceful","silky"],
    "hardworking":["elegant","silky","graceful","creative"],
    "poised":    ["ferocious","explosive","bulldozing","combative","aggressive"],
  };

  // Given an assembled list of modifier words, filter out ones that conflict with others in the list
  // or with words already in the base label
  function resolveConflicts(words, baseLabel) {
    const allWords = [...words.map(w=>w.toLowerCase()), ...baseLabel.toLowerCase().split(" ")];
    return words.filter(w => {
      const wl = w.toLowerCase();
      const conflicts = WORD_CONFLICTS[wl] || [];
      // Discard this word if it conflicts with any other word in the assembled string
      return !conflicts.some(c => allWords.some(other => other !== wl && other.includes(c)));
    });
  }

  function pickWord(attr, baseLabel, pos) {
    const f = FLAVOUR[attr];
    if (!f) return null;
    const base = baseLabel.toLowerCase();
    const context = pos === "attacker" ? "attack" : pos === "defender" ? "defend" : "neutral";

    // Filter out words already in the label or in the DIRECT_SYNONYMS redundancy map
    const SAME_CONCEPTS = {
      "electric":["electric","lightning","rapid","blistering","pacy","explosive"],
      "explosive":["explosive","electric","blistering"],
      "powerful":["powerful","power","dominant","forceful","bulldozing","imposing"],
      "tireless":["tireless","relentless","enduring","indefatigable"],
      "relentless":["relentless","tireless","enduring"],
      "agile":["agile","nimble","elusive","slippery"],
      "clinical":["clinical","lethal","deadly","sharp","ice-cold","ruthless"],
      "ice-cold":["ice-cold","clinical","composed","cold"],
      "skilful":["skilful","technical","dribbling","tricky"],
      "silky":["silky","smooth","fluid","elegant"],
      "creative":["creative","visionary","inventive","creative"],
      "visionary":["visionary","creative","vision"],
      "composed":["composed","composure","calm","measured","unflappable","assured","ice-cold"],
      "intelligent":["intelligent","smart","clever","shrewd","astute"],
      "smart":["smart","intelligent","clever","shrewd","genius","mastermind"],
      "commanding":["commanding","dominant","authoritative","imposing"],
      "aerial":["aerial","heading","towering","dominant"],
      "dominant":["dominant","commanding","powerful","imposing"],
      "tenacious":["tenacious","combative","gritty","ferocious"],
      "combative":["combative","tenacious","gritty","aggressive"],
      "disciplined":["disciplined","vigilant","diligent","attentive"],
      "incisive":["incisive","penetrating","cutting","sharp"],
      "precise":["precise","accurate","crisp","neat"],
    };

    // Score each candidate: prefer context match, penalise if concept already in label
    const scored = (f.words || [{w:f.word,c:"neutral"}]).map(({w,c}) => {
      const wl = w.toLowerCase();
      const concepts = SAME_CONCEPTS[wl] || [wl];
      const alreadyInLabel = concepts.some(s => base.includes(s));
      if (alreadyInLabel) return null; // disqualify
      const contextScore = c === context ? 2 : c === "neutral" ? 1 : 0;
      return { w, score: contextScore };
    }).filter(Boolean);

    if (scored.length === 0) return null; // all options clash — skip this attribute
    scored.sort((a,b) => b.score - a.score);
    return scored[0].w;
  }

  // ─────────────────────────────────────────────
  // GET BLEND MODIFIER WORD
  // Given 2 attributes, look up their blend or fall back to context-aware picks
  // ─────────────────────────────────────────────
  function getBlendWord(a1, a2, baseLabel, pos) {
    const f1 = FLAVOUR[a1], f2 = FLAVOUR[a2];
    if (!f1 || !f2) return null;
    const base = (baseLabel||"").toLowerCase();

    // Check hardcoded blends first
    const blend = (f1.blends && f1.blends[a2]) || (f2.blends && f2.blends[a1]);
    if (blend) {
      // Make sure blend word doesn't clash with base label
      const blendWords = blend.toLowerCase().replace(/-/g," ").split(" ");
      const clashes = blendWords.every(bw => base.includes(bw));
      if (!clashes) return blend;
    }

    // Fall back: pick best word from each attribute, combine
    const w1 = pickWord(a1, baseLabel, pos);
    const w2 = pickWord(a2, baseLabel, pos);
    if (w1 && w2) {
      // Check the two words don't conflict with each other
      const resolved = resolveConflicts([w1, w2], baseLabel);
      if (resolved.length === 2) return `${w1} ${w2}`;
      if (resolved.length === 1) return resolved[0];
      // Both conflicted — try picking from third option in each pool
      return w1; // fall back to first attribute's word
    }
    if (w1) return w1;
    if (w2) return w2;
    return null;
  }

  // ─────────────────────────────────────────────
  // HARDCODED PRIORITY COMBOS
  // These override the dynamic system for iconic combinations
  // ─────────────────────────────────────────────
  const descParts = [];
  if (has("Composure"))       descParts.push("composure under pressure");
  if (has("Pace","Acceleration")) descParts.push("blistering pace");
  if (has("Vision"))          descParts.push("exceptional vision");
  if (has("Aggression"))      descParts.push("aggressive pressing");
  if (has("Long Shot"))       descParts.push("long-range threat");
  if (has("Dribbling"))       descParts.push("technical dribbling");
  if (has("Stamina","Work Rate")) descParts.push("tireless work rate");
  if (has("Tackling","Interceptions")) descParts.push("defensive tenacity");
  const descSuffix = descParts.length ? ` Defined by ${descParts.join(", ")}.` : "";

  // ── DEFENDER hardcoded combos ──
  if (pos === "defender") {
    if (has("Pace","Acceleration") && gipg >= 0.6)
      labelMod = { strength:"replace", label:"Pacy Defender", icon:"🏃", color:"#42a5f5",
        desc:`Pace that gets defenders out of trouble and into good positions. ${gipg.toFixed(2)} GIPG shows comfort going forward.` };
    if (has("Tackling","Interceptions") && has("Heading","Aerial Duels","Strength") && gipg <= 0.5 && rating >= 6.5)
      labelMod = { strength:"replace", label:"Defensive Rock", icon:"🛡️", color:"#42a5f5",
        desc:`Aerial duels, tackles, interceptions — a complete defensive package. Rated ${rating} doing the unglamorous work.` };
    if (has("Heading","Aerial Duels") && has("Jumping","Strength") && rating >= 6.0)
      labelMod = { strength:"replace", label:"Aerial Enforcer", icon:"💪", color:"#5c8fd6",
        desc:`Dominates aerially — headers, clearances, aerial duels. A nightmare for attackers in the box.` };
    if (has("Aggression") && (has("Work Rate") || has("Stamina")) && gipg >= 0.8 && rating < 6.0)
      labelMod = { strength:"replace", label:"Wild Unfocused Defender", icon:"💢", color:"#ff5722",
        desc:`Aggression and energy without the discipline — rated ${rating}, and giving away as much as they contribute.` };
    if (has("Aggression") && (has("Work Rate") || has("Stamina")) && gipg >= 0.6 && rating < 6.5)
      labelMod = { strength:"replace", label:"Reckless Workhorse", icon:"💢", color:"#ff5722",
        desc:`Throws everything at it — but control is an issue. Rated ${rating} with a tendency to overcook it.` };
    if (has("Work Rate") && has("Stamina") && !has("Aggression") && rating >= 6.0)
      labelMod = { strength:"replace", label:"Tireless Defender", icon:"🏃", color:"#66bb6a",
        desc:`Covers every blade of grass — work rate and stamina make this player the engine of the backline.` };
    if (has("Aggression") && !has("Work Rate") && !has("Stamina"))
      labelMod = { strength:"suffix", label:"Combative Defender", icon:"😤", color:"#ff7043",
        desc:`Doesn't shy from a challenge.` };
  }

  // ── ATTACKER hardcoded combos ──
  if (pos === "attacker") {
    if (has("Pace","Acceleration") && has("Finishing") && rating >= 7.0)
      labelMod = { strength:"replace", label:"Pure Predator", icon:"🔫", color:"#f44336",
        desc:`Pace to get in behind, finishing to put it away — a nightmare combination for any defence. Rated ${rating} consistently.` };
    if (has("Pace","Acceleration") && has("Dribbling") && !has("Finishing"))
      labelMod = { strength:"replace", label:"Speedster", icon:"💨", color:"#80deea",
        desc:`Pace and dribbling that defenders simply can't handle. Beats players for fun and creates chaos in wide areas.` };
    if (has("Finishing") && has("Heading","Aerial Duels") && has("Strength"))
      labelMod = { strength:"replace", label:"Penalty Box Threat", icon:"🎯", color:"#ff7043",
        desc:`Finishing, heading, and strength — a complete box threat. Dangerous from crosses, dangerous with their feet.` };
    if (has("Pace","Acceleration") && has("Work Rate","Stamina") && has("Aggression") && gipg >= 1.2)
      labelMod = { strength:"replace", label:"Battering Ram", icon:"🔨", color:"#ff5722",
        desc:`Relentless pace, aggression, and work rate — wears defenders down. ${gipg.toFixed(2)} GIPG from pure relentless pressure.` };
    if (has("Vision") && has("Through Ball") && has("Off the Ball"))
      labelMod = { strength:"replace", label:"False Nine", icon:"🎭", color:"#ce93d8",
        desc:`Drops deep, links play, sets teammates through — not a traditional striker but arguably more dangerous.` };
    if (has("Dribbling") && has("Long Shot") && !has("Finishing"))
      labelMod = { strength:"replace", label:"Maverick", icon:"🌀", color:"#ab47bc",
        desc:`Dribbles into space, tries the unexpected — unpredictable and exciting. Defenders genuinely don't know what's coming.` };
    if (has("First Touch","Agility") && has("Dribbling") && has("Agility","Balance"))
      labelMod = { strength:"replace", label:"Slippery Forward", icon:"🐍", color:"#ce93d8",
        desc:`Impossible to pin down — first touch, dribbling, and agility combined make this player a nightmare to defend.` };
    if (has("Work Rate","Stamina") && has("Aggression") && gipg < 0.8)
      labelMod = { strength:"replace", label:"Press Monster", icon:"⚡", color:"#ffca28",
        desc:`Relentless pressing, aggressive closing down — doesn't score much but the team loves the defensive work up front.` };
    if (has("Hold-Up Play","Strength") && has("Heading","Aerial Duels"))
      labelMod = { strength:"replace", label:"Classic Target Man", icon:"🎯", color:"#ef9a9a",
        desc:`Old-fashioned target man — holds the ball up, wins headers, brings teammates into play. A platform for everything.` };
  }

  // ── PLAYMAKER hardcoded combos ──
  if (pos === "playmaker") {
    if (has("Vision") && has("Through Ball") && has("Long Pass") && gipg >= 1.3)
      labelMod = { strength:"replace", label:"Puppet Master", icon:"🎭", color:"#9c27b0",
        desc:`Long balls, through balls, vision — manipulates the game from deep. Every goal has this player's fingerprints on it.` };
    if (has("Vision") && has("Short Pass") && has("Composure") && rating >= 6.5)
      labelMod = { strength:"replace", label:"Tempo Controller", icon:"🎼", color:"#7986cb",
        desc:`Dictates the speed of the game through vision, passing, and composure. The metronome the team plays to.` };
    if (has("Finishing") && (has("Long Shot") || has("Work Rate")) && has("Stamina") && gipg >= 1.8)
      labelMod = { strength:"replace", label:"Box-to-Box Threat", icon:"🌀", color:"#26c6da",
        desc:`Gets forward, shoots from range, and still gets back. ${gipg.toFixed(2)} GIPG from both ends of the pitch.` };
    if (has("Aggression") && has("Tackling","Interceptions") && has("Work Rate") && gipg < 1.3)
      labelMod = { strength:"replace", label:"The Destroyer", icon:"💥", color:"#ff5722",
        desc:`Breaks up play, wins the ball, makes life uncomfortable. Not here to score — here to disrupt and protect.` };
    if (has("Dribbling","Agility") && has("Vision") && gipg >= 1.3)
      labelMod = { strength:"replace", label:"Creative Dribbler", icon:"🎨", color:"#ba68c8",
        desc:`Carries the ball, finds the pass — dribbling and vision combined make this player almost impossible to stop in midfield.` };
    if (has("Leadership") && (has("Composure") || has("Decision Making")) && rating >= 7.0)
      labelMod = { strength:"replace", label:"Midfield General", icon:"🎖️", color:"#7986cb",
        desc:`Commands the midfield — leadership, composure, and game-reading set this player apart. Rated ${rating}.` };
    if ((has("Crossing") || has("Set Pieces")) && has("Long Pass") && gipg >= 1.0)
      labelMod = { strength:"replace", label:"Delivery Specialist", icon:"🎯", color:"#42a5f5",
        desc:`Long ball, crossing, delivery — builds danger from range and wide areas with consistent precision.` };
    if (has("Pace","Acceleration") && has("Stamina") && has("Work Rate") && gipg >= 1.0)
      labelMod = { strength:"replace", label:"The Engine", icon:"⚙️", color:"#80cbc4",
        desc:`Covers more ground than anyone — pace, stamina, and work rate. The team runs on this player's legs.` };
    if (has("First Touch") && has("Short Pass") && has("Vision") && rating >= 6.5)
      labelMod = { strength:"replace", label:"Silky Midfielder", icon:"🌊", color:"#ce93d8",
        desc:`Smooth first touch, quick passing, excellent vision — makes the game look effortless.` };
    if (has("Heading","Aerial Duels") && has("Strength") && gipg >= 0.8)
      labelMod = { strength:"replace", label:"Physical Midfielder", icon:"💪", color:"#ef9a9a",
        desc:`Dominates physically in midfield — wins headers, holds off challenges.` };
    if (has("Long Pass") && (has("Short Pass") || has("Crossing")) && gipg >= 1.0)
      labelMod = { strength:"replace", label:"Orchestrator", icon:"🎼", color:"#9c27b0",
        desc:`Controls the game through range of passing and delivery. Every attack built from this player's feet.` };
  }

  // ─────────────────────────────────────────────
  // DYNAMIC BLEND SYSTEM
  // Falls through here if no hardcoded combo fired
  // ─────────────────────────────────────────────

  // ─────────────────────────────────────────────
  // ATTRIBUTE GROUP MAP
  // ─────────────────────────────────────────────
  const ATTR_GROUP = {
    // Physical
    "Pace":"P","Acceleration":"P","Strength":"P","Stamina":"P",
    "Agility":"P","Balance":"P","Jumping":"P",
    // Technical
    "Finishing":"T","Dribbling":"T","First Touch":"T","Long Shot":"T",
    "Heading":"T","Free Kick":"T","Penalties":"T",
    // Mental
    "Vision":"M","Composure":"M","Decision Making":"M","Leadership":"M",
    "Work Rate":"M","Aggression":"M","Positioning":"M",
    // Defensive
    "Tackling":"D","Interceptions":"D","Aerial Duels":"D","Marking":"D",
    "Clearances":"D","Shot Blocking":"D",
    // Creative
    "Through Ball":"C","Short Pass":"C","Long Pass":"C","Crossing":"C",
    "Set Pieces":"C","Off the Ball":"C","Hold-Up Play":"C",
  };

  // Rate band helper
  // elite=8.5+, great=7.5+, good=6.5+, avg=5.5+, poor=<5.5
  const rb3 = rating >= 8.5 ? "elite" : rating >= 7.0 ? "great" : rating >= 6.0 ? "avg" : "poor";

  // ─────────────────────────────────────────────
  // SYNTHESIS TABLE
  // Key format: "GROUPS-POS-RATING-BIAS"
  // GROUPS: sorted group letters e.g. "MDD" not "DMD"
  // POS: A=attacker, P=playmaker, D=defender, X=any
  // RATING: E=elite(8.5+), G=great(7+), V=avg(6+), L=poor
  // BIAS: G=goal-bias, A=assist-bias, B=balanced, L=low output
  //
  // Word pools — conflict checker picks best fit against base label
  // ─────────────────────────────────────────────
  const SYNTH = {

    // ── PPP — Pure Physical ──
    "PPP-A-E": ["Explosive","Dynamic","Athletic","Dominant","Physical"],
    "PPP-A-G": ["Athletic","Dynamic","Powerful","Energetic"],
    "PPP-A-V": ["Physical","Energetic","Battling","Direct"],
    "PPP-A-L": ["Physical","Workmanlike","Direct","Battling"],
    "PPP-P-E": ["Dynamic","Athletic","Explosive","Powerful"],
    "PPP-P-G": ["Athletic","Energetic","Dynamic","Robust"],
    "PPP-P-V": ["Physical","Robust","Battling","Workmanlike"],
    "PPP-P-L": ["Workmanlike","Physical","Gritty","Battling"],
    "PPP-D-E": ["Dominant","Athletic","Powerful","Imposing"],
    "PPP-D-G": ["Powerful","Physical","Robust","Dominant"],
    "PPP-D-V": ["Physical","Solid","Robust","Dependable"],
    "PPP-D-L": ["Workmanlike","Solid","Physical","Gritty"],

    // ── TTT — Pure Technical ──
    "TTT-A-E": ["Technically Gifted","Exceptional","Brilliant","Complete"],
    "TTT-A-G": ["Technical","Skilful","Polished","Fluent"],
    "TTT-A-V": ["Capable","Technical","Decent","Competent"],
    "TTT-A-L": ["Wasteful","Raw","Unpolished","Unfulfilled"],
    "TTT-P-E": ["Technically Gifted","Brilliant","Polished","Exceptional"],
    "TTT-P-G": ["Technical","Skilful","Fluent","Gifted"],
    "TTT-P-V": ["Capable","Decent","Technical","Competent"],
    "TTT-P-L": ["Raw","Unpolished","Untapped","Wasteful"],
    "TTT-D-E": ["Technical","Composed","Ball-Playing","Gifted"],
    "TTT-D-G": ["Technical","Composed","Polished","Ball-Playing"],
    "TTT-D-V": ["Capable","Decent","Technical","Composed"],
    "TTT-D-L": ["Raw","Unpolished","Inconsistent","Wasteful"],

    // ── MMM — Pure Mental ──
    "MMM-A-E": ["Cerebral","Astute","Brilliant","Genius"],
    "MMM-A-G": ["Intelligent","Clever","Thoughtful","Calculated"],
    "MMM-A-V": ["Disciplined","Organised","Considered","Steady"],
    "MMM-A-L": ["Overthinking","Timid","Hesitant","Reserved"],
    "MMM-P-E": ["Cerebral","Astute","Visionary","Brilliant"],
    "MMM-P-G": ["Intelligent","Thoughtful","Calculated","Clever"],
    "MMM-P-V": ["Disciplined","Considered","Organised","Measured"],
    "MMM-P-L": ["Overthinking","Reserved","Passive","Hesitant"],
    "MMM-D-E": ["Cerebral","Organised","Astute","Intelligent"],
    "MMM-D-G": ["Intelligent","Disciplined","Organised","Calculated"],
    "MMM-D-V": ["Disciplined","Organised","Steady","Composed"],
    "MMM-D-L": ["Cautious","Passive","Timid","Withdrawn"],

    // ── DDD — Pure Defensive ──
    "DDD-X-E": ["Uncompromising","Tenacious","Resolute","Formidable"],
    "DDD-X-G": ["Tenacious","Determined","Combative","Gritty"],
    "DDD-X-V": ["Solid","Dependable","Honest","Gritty"],
    "DDD-X-L": ["Workmanlike","Safe","Cautious","Passive"],

    // ── CCC — Pure Creative ──
    "CCC-A-E": ["Visionary","Creative","Inventive","Brilliant"],
    "CCC-A-G": ["Creative","Inventive","Imaginative","Crafty"],
    "CCC-A-V": ["Creative","Decent","Capable","Inconsistent"],
    "CCC-A-L": ["Wasteful","Creative","Inconsistent","Unfulfilled"],
    "CCC-P-E": ["Visionary","Creative","Brilliant","Orchestrating"],
    "CCC-P-G": ["Creative","Inventive","Playmaking","Imaginative"],
    "CCC-P-V": ["Creative","Capable","Decent","Inconsistent"],
    "CCC-P-L": ["Wasteful","Creative","Passive","Inconsistent"],
    "CCC-D-E": ["Ball-Playing","Creative","Inventive","Technical"],
    "CCC-D-G": ["Ball-Playing","Creative","Capable","Technical"],
    "CCC-D-V": ["Ball-Playing","Capable","Decent","Inconsistent"],
    "CCC-D-L": ["Cautious","Safe","Passive","Ball-Playing"],

    // ── PPT — Physical + Technical ──
    "PPT-A-E": ["Explosive","Dynamic","Dominant","Powerful"],
    "PPT-A-G": ["Athletic","Capable","Dynamic","Energetic"],
    "PPT-A-V": ["Capable","Direct","Physical","Decent"],
    "PPT-A-L": ["Raw","Direct","Physical","Unrefined"],
    "PPT-P-E": ["Dynamic","Athletic","Explosive","Powerful"],
    "PPT-P-G": ["Athletic","Dynamic","Capable","Robust"],
    "PPT-P-V": ["Physical","Capable","Direct","Workmanlike"],
    "PPT-P-L": ["Raw","Unrefined","Direct","Workmanlike"],
    "PPT-D-E": ["Dominant","Powerful","Athletic","Imposing"],
    "PPT-D-G": ["Powerful","Solid","Athletic","Capable"],
    "PPT-D-V": ["Physical","Solid","Direct","Dependable"],
    "PPT-D-L": ["Workmanlike","Physical","Raw","Dependable"],

    // ── PPM — Physical + Mental ──
    "PPM-A-E": ["Complete","Driven","Dynamic","Intelligent"],
    "PPM-A-G": ["Driven","Athletic","Smart","Energetic"],
    "PPM-A-V": ["Hardworking","Energetic","Decent","Direct"],
    "PPM-A-L": ["Hardworking","Direct","Battling","Inconsistent"],
    "PPM-P-E": ["Complete","Dynamic","Intelligent","Driven"],
    "PPM-P-G": ["Driven","Athletic","Energetic","Smart"],
    "PPM-P-V": ["Hardworking","Decent","Energetic","Direct"],
    "PPM-P-L": ["Hardworking","Battling","Inconsistent","Direct"],
    "PPM-D-E": ["Complete","Dominant","Intelligent","Driven"],
    "PPM-D-G": ["Dominant","Intelligent","Driven","Athletic"],
    "PPM-D-V": ["Hardworking","Solid","Decent","Dependable"],
    "PPM-D-L": ["Workmanlike","Physical","Honest","Gritty"],

    // ── PPD — Physical + Defensive ──
    "PPD-X-E": ["Dominant","Ferocious","Relentless","Formidable"],
    "PPD-X-G": ["Combative","Tenacious","Athletic","Powerful"],
    "PPD-X-V": ["Combative","Physical","Honest","Gritty"],
    "PPD-X-L": ["Battling","Physical","Workmanlike","Honest"],

    // ── PPC — Physical + Creative ──
    "PPC-A-E": ["Dynamic","Explosive","Creative","Brilliant"],
    "PPC-A-G": ["Dynamic","Athletic","Creative","Inventive"],
    "PPC-A-V": ["Direct","Creative","Capable","Inconsistent"],
    "PPC-A-L": ["Direct","Raw","Creative","Wasteful"],
    "PPC-P-E": ["Dynamic","Creative","Explosive","Inventive"],
    "PPC-P-G": ["Dynamic","Athletic","Creative","Capable"],
    "PPC-P-V": ["Direct","Capable","Creative","Decent"],
    "PPC-P-L": ["Direct","Wasteful","Raw","Inconsistent"],
    "PPC-D-E": ["Dynamic","Athletic","Ball-Playing","Capable"],
    "PPC-D-G": ["Athletic","Ball-Playing","Capable","Dynamic"],
    "PPC-D-V": ["Capable","Ball-Playing","Direct","Decent"],
    "PPC-D-L": ["Safe","Ball-Playing","Workmanlike","Cautious"],

    // ── TTM — Technical + Mental ──
    "TTM-A-E": ["Brilliant","Complete","Exceptional","Gifted"],
    "TTM-A-G": ["Polished","Gifted","Capable","Intelligent"],
    "TTM-A-V": ["Capable","Decent","Competent","Inconsistent"],
    "TTM-A-L": ["Wasteful","Inconsistent","Unfulfilled","Raw"],
    "TTM-P-E": ["Brilliant","Complete","Exceptional","Gifted"],
    "TTM-P-G": ["Polished","Gifted","Intelligent","Capable"],
    "TTM-P-V": ["Capable","Competent","Decent","Inconsistent"],
    "TTM-P-L": ["Wasteful","Raw","Unfulfilled","Inconsistent"],
    "TTM-D-E": ["Complete","Technical","Intelligent","Gifted"],
    "TTM-D-G": ["Technical","Intelligent","Polished","Capable"],
    "TTM-D-V": ["Decent","Capable","Competent","Inconsistent"],
    "TTM-D-L": ["Raw","Inconsistent","Wasteful","Passive"],

    // ── TTD — Technical + Defensive ──
    "TTD-X-E": ["Complete","Technically Sound","Formidable","Exceptional"],
    "TTD-X-G": ["Capable","Well-Rounded","Solid","Technical"],
    "TTD-X-V": ["Decent","Capable","Solid","Inconsistent"],
    "TTD-X-L": ["Raw","Inconsistent","Workmanlike","Wasteful"],

    // ── TTC — Technical + Creative ──
    "TTC-A-E": ["Brilliant","Gifted","Creative","Exceptional"],
    "TTC-A-G": ["Creative","Skilful","Inventive","Gifted"],
    "TTC-A-V": ["Creative","Capable","Decent","Inconsistent"],
    "TTC-A-L": ["Wasteful","Creative","Inconsistent","Unfulfilled"],
    "TTC-P-E": ["Brilliant","Creative","Gifted","Exceptional"],
    "TTC-P-G": ["Creative","Inventive","Gifted","Polished"],
    "TTC-P-V": ["Creative","Capable","Decent","Inconsistent"],
    "TTC-P-L": ["Wasteful","Creative","Inconsistent","Passive"],
    "TTC-D-E": ["Complete","Ball-Playing","Creative","Gifted"],
    "TTC-D-G": ["Ball-Playing","Creative","Technical","Capable"],
    "TTC-D-V": ["Ball-Playing","Decent","Capable","Inconsistent"],
    "TTC-D-L": ["Ball-Playing","Safe","Passive","Cautious"],

    // ── MMD — Mental + Defensive ──
    "MMD-A-E": ["Astute","Cerebral","Calculated","Complete"],
    "MMD-A-G": ["Intelligent","Calculated","Clever","Disciplined"],
    "MMD-A-V": ["Disciplined","Organised","Decent","Considered"],
    "MMD-A-L": ["Reserved","Passive","Cautious","Hesitant"],
    "MMD-P-E": ["Cerebral","Astute","Calculated","Intelligent"],
    "MMD-P-G": ["Intelligent","Calculated","Disciplined","Organised"],
    "MMD-P-V": ["Disciplined","Organised","Steady","Considered"],
    "MMD-P-L": ["Reserved","Passive","Cautious","Hesitant"],
    "MMD-D-E": ["Cerebral","Organised","Astute","Calculated"],
    "MMD-D-G": ["Organised","Intelligent","Disciplined","Calculated"],
    "MMD-D-V": ["Disciplined","Organised","Steady","Dependable"],
    "MMD-D-L": ["Cautious","Passive","Safe","Timid"],

    // ── MMC — Mental + Creative ──
    "MMC-A-E": ["Visionary","Cerebral","Brilliant","Inventive"],
    "MMC-A-G": ["Intelligent","Creative","Inventive","Clever"],
    "MMC-A-V": ["Creative","Decent","Capable","Inconsistent"],
    "MMC-A-L": ["Overthinking","Passive","Hesitant","Reserved"],
    "MMC-P-E": ["Visionary","Cerebral","Brilliant","Creative"],
    "MMC-P-G": ["Creative","Inventive","Intelligent","Clever"],
    "MMC-P-V": ["Creative","Decent","Capable","Consistent"],
    "MMC-P-L": ["Overthinking","Passive","Creative","Reserved"],
    "MMC-D-E": ["Cerebral","Ball-Playing","Creative","Intelligent"],
    "MMC-D-G": ["Intelligent","Ball-Playing","Creative","Capable"],
    "MMC-D-V": ["Ball-Playing","Capable","Decent","Inconsistent"],
    "MMC-D-L": ["Safe","Ball-Playing","Passive","Cautious"],

    // ── MDD — Mental + Defensive (double) ──
    "MDD-X-E": ["Astute","Formidable","Commanding","Resolute"],
    "MDD-X-G": ["Disciplined","Organised","Tenacious","Calculated"],
    "MDD-X-V": ["Disciplined","Organised","Steady","Dependable"],
    "MDD-X-L": ["Cautious","Safe","Passive","Timid"],

    // ── MDC — Mental + Defensive + Creative ──
    "MDC-A-E": ["Complete","Intelligent","Astute","Cerebral"],
    "MDC-A-G": ["Well-Rounded","Intelligent","Capable","Versatile"],
    "MDC-A-V": ["Capable","Decent","Inconsistent","Versatile"],
    "MDC-A-L": ["Passive","Reserved","Cautious","Inconsistent"],
    "MDC-P-E": ["Complete","Intelligent","Cerebral","Versatile"],
    "MDC-P-G": ["Well-Rounded","Intelligent","Capable","Organised"],
    "MDC-P-V": ["Decent","Capable","Organised","Inconsistent"],
    "MDC-P-L": ["Passive","Reserved","Cautious","Safe"],
    "MDC-D-E": ["Complete","Cerebral","Organised","Astute"],
    "MDC-D-G": ["Organised","Intelligent","Ball-Playing","Capable"],
    "MDC-D-V": ["Organised","Dependable","Decent","Capable"],
    "MDC-D-L": ["Safe","Cautious","Passive","Reserved"],

    // ── MCC — Mental + Creative (double) ──
    "MCC-A-E": ["Visionary","Brilliant","Creative","Inventive"],
    "MCC-A-G": ["Creative","Inventive","Intelligent","Imaginative"],
    "MCC-A-V": ["Creative","Capable","Decent","Inconsistent"],
    "MCC-A-L": ["Wasteful","Creative","Passive","Overthinking"],
    "MCC-P-E": ["Visionary","Brilliant","Creative","Orchestrating"],
    "MCC-P-G": ["Creative","Inventive","Intelligent","Playmaking"],
    "MCC-P-V": ["Creative","Capable","Decent","Inconsistent"],
    "MCC-P-L": ["Wasteful","Passive","Creative","Overthinking"],
    "MCC-D-E": ["Ball-Playing","Creative","Intelligent","Cerebral"],
    "MCC-D-G": ["Ball-Playing","Creative","Capable","Inventive"],
    "MCC-D-V": ["Ball-Playing","Decent","Capable","Inconsistent"],
    "MCC-D-L": ["Ball-Playing","Safe","Passive","Cautious"],

    // ── DDC — Defensive + Creative ──
    "DDC-X-E": ["Complete","Well-Rounded","Formidable","Versatile"],
    "DDC-X-G": ["Well-Rounded","Capable","Versatile","Solid"],
    "DDC-X-V": ["Capable","Decent","Consistent","Versatile"],
    "DDC-X-L": ["Safe","Cautious","Passive","Workmanlike"],

    // ── DCC — Defensive + Creative (double) ──
    "DCC-X-E": ["Complete","Well-Rounded","Inventive","Versatile"],
    "DCC-X-G": ["Well-Rounded","Capable","Creative","Solid"],
    "DCC-X-V": ["Capable","Decent","Creative","Inconsistent"],
    "DCC-X-L": ["Safe","Ball-Playing","Passive","Cautious"],

    // ── PMD — Physical + Mental + Defensive ──
    "PMD-X-E": ["Complete","Dominant","Formidable","Imposing"],
    "PMD-X-G": ["Well-Rounded","Athletic","Disciplined","Driven"],
    "PMD-X-V": ["Hardworking","Honest","Dependable","Gritty"],
    "PMD-X-L": ["Workmanlike","Physical","Battling","Honest"],

    // ── PMC — Physical + Mental + Creative ──
    "PMC-A-E": ["Complete","Dynamic","Brilliant","Explosive"],
    "PMC-A-G": ["Dynamic","Athletic","Creative","Inventive"],
    "PMC-A-V": ["Capable","Direct","Creative","Decent"],
    "PMC-A-L": ["Direct","Inconsistent","Raw","Wasteful"],
    "PMC-P-E": ["Complete","Dynamic","Creative","Brilliant"],
    "PMC-P-G": ["Dynamic","Creative","Athletic","Capable"],
    "PMC-P-V": ["Capable","Decent","Direct","Inconsistent"],
    "PMC-P-L": ["Inconsistent","Direct","Raw","Wasteful"],
    "PMC-D-E": ["Complete","Athletic","Ball-Playing","Dynamic"],
    "PMC-D-G": ["Athletic","Ball-Playing","Capable","Dynamic"],
    "PMC-D-V": ["Capable","Ball-Playing","Decent","Direct"],
    "PMC-D-L": ["Safe","Workmanlike","Ball-Playing","Direct"],

    // ── PDC — Physical + Defensive + Creative ──
    "PDC-X-E": ["Complete","Dynamic","Dominant","Formidable"],
    "PDC-X-G": ["Well-Rounded","Athletic","Capable","Solid"],
    "PDC-X-V": ["Decent","Capable","Physical","Inconsistent"],
    "PDC-X-L": ["Workmanlike","Physical","Direct","Battling"],

    // ── TMD — Technical + Mental + Defensive ──
    "TMD-X-E": ["Complete","Exceptional","Astute","Formidable"],
    "TMD-X-G": ["Well-Rounded","Technical","Intelligent","Capable"],
    "TMD-X-V": ["Capable","Decent","Organised","Competent"],
    "TMD-X-L": ["Inconsistent","Raw","Passive","Wasteful"],

    // ── TMC — Technical + Mental + Creative ──
    "TMC-A-E": ["Brilliant","Complete","Exceptional","Gifted"],
    "TMC-A-G": ["Gifted","Intelligent","Creative","Capable"],
    "TMC-A-V": ["Capable","Creative","Decent","Inconsistent"],
    "TMC-A-L": ["Wasteful","Inconsistent","Unfulfilled","Raw"],
    "TMC-P-E": ["Brilliant","Complete","Exceptional","Gifted"],
    "TMC-P-G": ["Creative","Gifted","Intelligent","Inventive"],
    "TMC-P-V": ["Capable","Creative","Decent","Inconsistent"],
    "TMC-P-L": ["Wasteful","Creative","Passive","Inconsistent"],
    "TMC-D-E": ["Complete","Technical","Ball-Playing","Gifted"],
    "TMC-D-G": ["Technical","Ball-Playing","Capable","Intelligent"],
    "TMC-D-V": ["Ball-Playing","Decent","Capable","Inconsistent"],
    "TMC-D-L": ["Safe","Ball-Playing","Passive","Workmanlike"],

    // ── TDC — Technical + Defensive + Creative ──
    "TDC-X-E": ["Complete","Well-Rounded","Exceptional","Versatile"],
    "TDC-X-G": ["Well-Rounded","Capable","Technical","Versatile"],
    "TDC-X-V": ["Decent","Capable","Versatile","Inconsistent"],
    "TDC-X-L": ["Safe","Workmanlike","Inconsistent","Raw"],

    // ── PTD — Physical + Technical + Defensive ──
    "PTD-X-E": ["Dominant","Complete","Formidable","Powerful"],
    "PTD-X-G": ["Capable","Powerful","Solid","Athletic"],
    "PTD-X-V": ["Physical","Decent","Solid","Capable"],
    "PTD-X-L": ["Raw","Physical","Direct","Workmanlike"],

    // ── PTC — Physical + Technical + Creative ──
    "PTC-A-E": ["Explosive","Brilliant","Dynamic","Complete"],
    "PTC-A-G": ["Dynamic","Athletic","Creative","Capable"],
    "PTC-A-V": ["Direct","Capable","Creative","Decent"],
    "PTC-A-L": ["Raw","Direct","Creative","Inconsistent"],
    "PTC-P-E": ["Dynamic","Creative","Explosive","Complete"],
    "PTC-P-G": ["Dynamic","Athletic","Creative","Capable"],
    "PTC-P-V": ["Capable","Direct","Creative","Decent"],
    "PTC-P-L": ["Raw","Inconsistent","Direct","Wasteful"],
    "PTC-D-E": ["Dynamic","Complete","Ball-Playing","Athletic"],
    "PTC-D-G": ["Athletic","Ball-Playing","Capable","Dynamic"],
    "PTC-D-V": ["Ball-Playing","Decent","Direct","Capable"],
    "PTC-D-L": ["Safe","Direct","Ball-Playing","Workmanlike"],

  };

  // ─────────────────────────────────────────────
  // SYNTHESIS LOOKUP
  // Given 3 attributes, find the right word pool and pick best fit
  // ─────────────────────────────────────────────
  function synthesiseModifier(attrList, baseLabel, pos, rating) {
    if (attrList.length < 3) return null;

    // Get group letters for the 3 attributes
    const groups = attrList.slice(0,3).map(a => ATTR_GROUP[a] || "M");
    const groupSig = groups.slice().sort().join(""); // sorted e.g. "DMM"

    const posKey = pos === "attacker" ? "A" : pos === "defender" ? "D" : "P";
    const rtgKey = rating >= 8.5 ? "E" : rating >= 7.0 ? "G" : rating >= 6.0 ? "V" : "L";

    // Try specific position first, fall back to X (any position)
    const keys = [
      `${groupSig}-${posKey}-${rtgKey}`,
      `${groupSig}-X-${rtgKey}`,
      `${groupSig}-${posKey}-V`, // rating fallback
      `${groupSig}-X-V`,
    ];

    let pool = null;
    for (const k of keys) {
      if (SYNTH[k]) { pool = SYNTH[k]; break; }
    }

    if (!pool || pool.length === 0) return null;

    // Pick first word from pool that doesn't conflict with base label
    const base = baseLabel.toLowerCase();
    const WORD_SYNONYMS_SIMPLE = {
      "brilliant":["brilliant","genius","exceptional","outstanding"],
      "complete":["complete","total"],
      "dynamic":["dynamic","explosive","electric"],
      "powerful":["powerful","power","dominant"],
      "intelligent":["intelligent","smart","clever","genius"],
      "creative":["creative","vision","visionary"],
      "composed":["composed","composure","calm"],
      "disciplined":["disciplined","organised","systematic"],
      "tenacious":["tenacious","combative","gritty"],
    };

    for (const word of pool) {
      const wl = word.toLowerCase().replace(/-/g," ");
      const synonyms = WORD_SYNONYMS_SIMPLE[wl] || [wl];
      const clashesWithBase = synonyms.some(s => base.includes(s));
      if (!clashesWithBase) {
        // Also check conflict with surrounding words in final phrase
        const testPhrase = [word, ...base.split(" ")];
        const conflicts = WORD_CONFLICTS[wl] || [];
        const hasConflict = conflicts.some(c => testPhrase.some(w => w !== wl && w.includes(c)));
        if (!hasConflict) return word;
      }
    }

    return pool[0]; // absolute fallback — first in pool
  }


  // Dynamic modifier generator — called with actual base label inside applyAttr
  function getDynamicModifier(baseLabel) {
    if (!attrs || attrs.length === 0) return null;
    const playerAttrs = attrs.filter(a => ATTR_GROUP[a] || FLAVOUR[a]);
    if (playerAttrs.length === 0) return null;

    // ── 3 attributes — use synthesis table ──
    if (playerAttrs.length >= 3) {
      const w = synthesiseModifier(playerAttrs, baseLabel, pos, rating);
      if (w) return { strength:"modify", label:w, icon:null, color:null,
        desc:`${w.toLowerCase()} sums up what this player brings.` };
      // Fall through to 2-attr blend if synthesis fails
    }

    // ── 2 attributes — blend into one word/phrase ──
    if (playerAttrs.length >= 2) {
      const ranked = playerAttrs.slice(0, 2);
      let blendWord = getBlendWord(ranked[0], ranked[1], baseLabel, pos);
      if (blendWord) {
        const parts = blendWord.split(" ");
        const filtered = resolveConflicts(parts, baseLabel);
        if (filtered.length > 0) {
          blendWord = filtered.join(" ");
          return { strength:"modify", label:blendWord, icon:null, color:null,
            desc:`${blendWord.toLowerCase()} combination is the defining characteristic.` };
        }
      }
    }

    // ── 1 attribute — single flavour word ──
    const w = pickWord(playerAttrs[0], baseLabel, pos);
    if (w) return { strength:"modify", label:w, icon:null, color:null,
      desc:`${w.toLowerCase()} quality defines this player's approach.` };
    return null;
  }

  // If no hardcoded combo fired, mark for dynamic resolution in applyAttr
  if (!labelMod && attrs.length > 0) {
    labelMod = { strength:"dynamic" }; // resolved in applyAttr with actual base label
  }

  return { labelMod, descSuffix, getDynamicModifier };
}



// ── Rating & playstyle calculation ──
function calcRating(p, conceded) {
  const goals   = p.goals   || 0;
  const assists = p.assists || 0;
  const pos     = p.position || "attacker";
  const gipg    = goals + assists; // per-game since this is one week entry

  const flags = weekDataFlags(p, conceded);

  // ── Minimal-data path ──
  // When NO team context (no score, no result, no team) AND no assessment has been set,
  // the only meaningful signal is goals + assists. We switch to a GIPG-anchored formula
  // so the rating reflects output honestly without penalising missing context.
  // Scale: 0 GIPG → 5.0, 1 → 6.2, 2 → 7.4, 3 → 8.3, 4 → 9.0, 5+ → ~9.5
  const isMinimalData = !flags.hasTeamGoals && !flags.hasConceded &&
                        !flags.hasResult    && !flags.hasAssessment;

  if (isMinimalData) {
    const r = 5.0 + (goals * 0.6) + (assists * 0.4) + Math.log1p(gipg) * 0.4;
    return Math.min(10, Math.max(1, Math.round(r * 10) / 10));
  }

  // Presence flags — only apply bonuses/penalties for data that was actually recorded.
  // If a field is absent we simply skip it — players are never penalised for missing context.
  const { bonus: contribBonus, pct: contribPct } = getContrib(goals, assists, p.teamGoals);
  const { boost: defBonus } = flags.hasConceded ? defBoost(conceded) : { boost: 0 };

  let r = 5.0;

  // ── Core: goals & assists — always present, weighted by position ──
  const atkMult = pos === "attacker" ? 0.25 : pos === "playmaker" ? 0.16 : 0.12;
  const astMult = pos === "attacker" ? 0.14 : pos === "playmaker" ? 0.26 : 0.12;
  r += goals   * atkMult;
  r += assists * astMult;

  // ── Detail stats — only apply when recorded (non-zero means it was tracked) ──
  if (p.errLeadToGoal) r -= p.errLeadToGoal * 0.8;
  if (p.defBlock)      r += p.defBlock      * 0.3;
  if (p.matchWinGoal)  r += p.matchWinGoal  * 0.5;
  if (p.flairMoment)   r += p.flairMoment   * 0.3;

  // ── Team result — only applies if result was recorded ──
  if (flags.hasResult) {
    if (p.teamResult === "Win")  r += 0.5;
    if (p.teamResult === "Loss") r -= 0.3;
  }

  // ── Team size advantage — only if side was recorded ──
  if (flags.hasTeamSide) {
    if (p.teamSide === "Less") r += 0.2;
    if (p.teamSide === "More") r -= 0.1;
  }

  // ── Assessment — always present but "Average" is the neutral default (no effect) ──
  const aMap = { "Below Average":-1.5, "Average":0, "Good":0.5, "Top Performance":1.2, "Best on team":1.2, "Player of game":2.0 };
  r += aMap[p.assessment] || 0;

  // ── Contribution % — only applies if team goals were recorded ──
  if (flags.hasTeamGoals) {
    if (pos === "defender") {
      r += contribBonus * 0.4;
    } else if (pos === "attacker") {
      r += contribBonus;
      // Extra attacker bonus for carrying the attack
      if (contribPct !== null) {
        if      (contribPct >= 70) r += 0.6;
        else if (contribPct >= 50) r += 0.35;
        else if (contribPct >= 30) r += 0.15;
      }
    } else {
      r += contribBonus; // playmaker
    }
  }

  // ── Defensive bonus — only applies if goals conceded were recorded ──
  if (flags.hasConceded) {
    if      (pos === "defender")  r += defBonus * 1.0;
    else if (pos === "playmaker") r += defBonus * 0.55;
    else                          r += defBonus * 0.08;
  }

  return Math.min(10, Math.max(1, Math.round(r * 10) / 10));
}

// ─────────────────────────────────────────────
// PLAYSTYLE ENGINE
// ─────────────────────────────────────────────

function gameTier(games, spanYears) {
  const span = spanYears || 0;
  // Veteran: 35+ games OR 2+ years with 15+ games
  if (games >= 35 || (span >= 2 && games >= 15)) return "veteran";
  // Established: 20+ games OR 1+ year with 8+ games
  if (games >= 20 || (span >= 1 && games >= 8))  return "established";
  if (games >= 8)  return "developing";
  return "emerging";
}

// Rating bands — used throughout for label/desc decisions
// < 5.5   poor
// 5.5–5.9 below average
// 6.0–6.4 average
// 6.5–6.9 decent
// 7.0–7.4 solid
// 7.5–7.9 good
// 8.0–8.9 excellent
// 9.0+    elite
function ratingBand(r) {
  if (r >= 9.0) return "elite";
  if (r >= 8.0) return "excellent";
  if (r >= 7.5) return "good";
  if (r >= 7.0) return "solid";
  if (r >= 6.5) return "decent";
  if (r >= 6.0) return "average";
  if (r >= 5.5) return "below_avg";
  return "poor";
}

function buildDesc(base, S) {
  const { gipg, rating, epg, rb } = S;
  let d = base;
  // Error suffix
  if (epg >= 0.5)       d += " A serious error problem — costing the team regularly.";
  else if (epg >= 0.35) d += " Error-prone — costly mistakes undermine the good work.";
  else if (epg >= 0.2)  d += " Occasional lapses can undo otherwise solid performances.";
  // Rating suffix — only add if not already implied by the label context
  if (rb === "elite")       d += " An elite performer — among the very best.";
  else if (rb === "excellent") d += " Consistently excellent across the board.";
  else if (rb === "good")   d += ` Rated ${rating} — performances back up the numbers.`;
  else if (rb === "poor")   d += ` Rated just ${rating} — struggling to make a meaningful impact.`;
  else if (rb === "below_avg" && gipg >= 1.5) d += ` Rated ${rating} — the stats look better than the actual performances suggest.`;
  return d;
}

function calcPlaystyleEnriched(stats, positionCounts) {
  const {
    games, goals, assists, avgContrib, avgRating, weeklyGames,
    defaultPosition, attributes, errorsPerGame,
    matchWins, flairs, blocks
  } = stats;

  if (games < 2) return { label:"New Player", icon:"⭐", color:"#888", desc:"Not enough games yet to judge." };

  const gpg        = goals  / games;
  const apg        = assists / games;
  const gipg       = gpg + apg;
  const goalBias   = gpg > apg * 1.2;  // noticeably more goals than assists
  const assistBias = apg > gpg * 1.2;  // noticeably more assists than goals
  const balanced   = !goalBias && !assistBias;
  const tier       = gameTier(games, stats.spanYears || 0);
  const rating     = avgRating || 0;
  const rb         = ratingBand(rating);
  const epg        = errorsPerGame || 0;
  const mwpg       = (matchWins || 0) / games;
  const fpg        = (flairs    || 0) / games;
  const bpg        = (blocks    || 0) / games;
  const contrib    = avgContrib || 0;

  // Composite flags
  const highErr    = epg >= 0.35;
  const someErr    = epg >= 0.18;
  const eliteRtg   = rb === "elite" || rb === "excellent";
  const goodRtg    = rb === "good"  || rb === "solid";
  const avgRtg     = rb === "decent" || rb === "average";
  const poorRtg    = rb === "below_avg" || rb === "poor";

  const S = { gpg, apg, gipg, rating, rb, epg, tier, goalBias, assistBias, balanced, mwpg, fpg, bpg, contrib, highErr, someErr };

  // Blend weekly position data with defaultPosition.
  // defaultPosition gets a weight equal to ~20% of weekly games (min 2) so it has
  // real influence on players with few games but doesn't override heavy weekly data.
  const weeklyTotal = (positionCounts.attacker||0)+(positionCounts.playmaker||0)+(positionCounts.defender||0);
  const defaultWeight = Math.max(2, Math.round(weeklyTotal * 0.2));
  const blendedCounts = {
    attacker:  (positionCounts.attacker||0)  + (defaultPosition==="attacker"  ? defaultWeight : 0),
    playmaker: (positionCounts.playmaker||0) + (defaultPosition==="playmaker" ? defaultWeight : 0),
    defender:  (positionCounts.defender||0)  + (defaultPosition==="defender"  ? defaultWeight : 0),
  };
  const total  = blendedCounts.attacker + blendedCounts.playmaker + blendedCounts.defender;
  const defPct = total ? blendedCounts.defender/total  : 0;
  const atkPct = total ? blendedCounts.attacker/total  : 0;
  const mkrPct = total ? blendedCounts.playmaker/total : 0;
  const pos = defPct >= 0.5 ? "defender"
            : mkrPct >= 0.45 ? "playmaker"
            : "attacker";

  // Attribute influence is applied AFTER the base label is determined (see applyAttrMod below)
  const _attrResult = attrInfluence(attributes || [], pos, gipg, rating, rb, goals, assists);

  // Applies attribute modifier to a base playstyle result
  // suffix  → only appends to description, label/icon unchanged
  // modify  → prepends a word to the label ("Explosive Complete Attacking Threat")
  // replace → uses the attr label fully (only for tight 3-attr combos)
  const applyAttr = (base) => {
    const { labelMod, descSuffix, getDynamicModifier } = _attrResult;
    const withDesc = descSuffix ? { ...base, desc: base.desc + descSuffix } : base;
    if (!labelMod) return withDesc;
    // Dynamic modifier — resolve now with actual base label
    if (labelMod.strength === "dynamic") {
      const dynMod = _attrResult.getDynamicModifier ? _attrResult.getDynamicModifier(base.label) : null;
      if (!dynMod) return withDesc;
      // Recursively apply as modify
      const modifier = dynMod.label;
      const modWords = modifier.toLowerCase().replace(/-/g," ").split(" ");
      const WORD_SYNONYMS = {
        "smart":["smart","intelligent","genius","mastermind","visionary"],
        "intelligent":["intelligent","smart","genius","mastermind","visionary"],
        "creative":["creative","creativity","creator","maestro","architect"],
        "powerful":["powerful","power","force","unstoppable","dominant"],
        "composed":["composed","composure","ice-cold","measured","calm"],
        "relentless":["relentless","tireless","engine"],
        "aggressive":["aggressive","aggression","destroyer","reckless"],
        "dominant":["dominant","dominance","commanding","rock","powerful"],
        "clinical":["clinical","ice-cold","lethal","deadly"],
        "tireless":["tireless","relentless"],
        "skilful":["skilful","skill","technical","silky"],
        "pacy":["pacy","pacey","speedster","electric","rapid"],
        "aerial":["aerial","heading","towering"],
        "precise":["precise","accuracy","controlled","crisp"],
        "combative":["combative","destroyer","aggressive","tenacious"],
        "hardworking":["hardworking","engine","workhorse","tireless"],
        "electric":["electric","pacy","rapid","blistering","explosive"],
        "explosive":["explosive","electric","blistering","ferocious"],
        "incisive":["incisive","penetrating","cutting","sharp"],
        "visionary":["visionary","creative","vision","inventive"],
        "ice-cold":["ice-cold","clinical","composed","cold"],
        "commanding":["commanding","dominant","authoritative","imposing"],
        "tenacious":["tenacious","combative","gritty","ferocious"],
      };
      const baseWords = base.label.toLowerCase();
      const cleanedWords = modWords.filter(mw => {
        const synonyms = WORD_SYNONYMS[mw] || [mw];
        return !synonyms.some(s => baseWords.includes(s));
      });
      if (cleanedWords.length === 0) return withDesc;
      const cleanedMod = cleanedWords.map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
      return { ...withDesc, label:`${cleanedMod} ${base.label}` };
    }
    if (labelMod.strength === "replace") {
      return { ...base, label: labelMod.label, icon: labelMod.icon || base.icon,
        color: labelMod.color || base.color, desc: (labelMod.desc || base.desc) + descSuffix };
    }
    if (labelMod.strength === "modify") {
      // Use the full labelMod.label as a prefix modifier word/phrase
      // Strip words from the base label that are semantically redundant with the modifier
      const modifier = labelMod.label; // e.g. "Ice-Cold", "Composed Creative", "Relentless"
      const modWords = modifier.toLowerCase().replace(/-/g," ").split(" ");
      // Remove base label words that overlap with modifier concept
      // e.g. modifier "Smart" + base "Inconsistent Genius" → don't add Smart if Genius implies it
      // Only strip if the modifier word itself (or a direct synonym) already appears in the base label
      // Keep it tight — only skip if there's a genuine clash, not a loose category overlap
      // Synonyms — if any of these words appear in the base label, this modifier word is redundant
      const WORD_SYNONYMS = {
        "smart":       ["smart","intelligent","genius","mastermind","visionary"],
        "intelligent": ["intelligent","smart","genius","mastermind","visionary"],
        "creative":    ["creative","creativity","creator","maestro","architect"],
        "powerful":    ["powerful","power","force","unstoppable"],
        "composed":    ["composed","composure","ice-cold"],
        "relentless":  ["relentless","tireless","engine"],
        "aggressive":  ["aggressive","aggression","destroyer","reckless"],
        "dominant":    ["dominant","dominance","commanding","rock"],
        "clinical":    ["clinical","ice-cold","lethal"],
        "tireless":    ["tireless","relentless"],
        "skilful":     ["skilful","skill","technical","silky"],
        "pacy":        ["pacy","pacey","speedster","electric"],
        "aerial":      ["aerial","heading"],
        "precise":     ["precise","precision","controlled"],
        "combative":   ["combative","destroyer","aggressive"],
        "hardworking": ["hardworking","engine","workhorse"],
      };
      const baseWords = base.label.toLowerCase();
      // Filter OUT individual words that are redundant — keep the rest
      const cleanedWords = modWords.filter(mw => {
        const synonyms = WORD_SYNONYMS[mw] || [mw];
        return !synonyms.some(s => baseWords.includes(s));
      });
      // If nothing left to add, skip the modifier entirely
      if (cleanedWords.length === 0) return { ...withDesc, icon: labelMod.icon || base.icon, color: labelMod.color || base.color };
      const cleanedModifier = cleanedWords.map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
      return { ...withDesc, label: `${cleanedModifier} ${base.label}`,
        icon: labelMod.icon || base.icon,
        color: labelMod.color || base.color };
    }
    // "suffix" — description only, no label change
    return { ...withDesc, desc: withDesc.desc + (labelMod.desc ? ` ${labelMod.desc}` : "") };
  };

  // ─── ATTACKER (30) ───
  if (pos === "attacker") {

    // ── Veteran volume checks — goals + assists matrix ──
    // Check combined output FIRST so high-assists players aren't caught by goals-only checks
    const totalInvolvement = goals + assists;
    const highGoals   = goals >= 100;
    const highAssists = assists >= 75;
    const bothElite   = goals >= 150 && assists >= 100; // exceptional on both ends

    if (tier === "veteran") {

      // ── Both goals AND assists are exceptional ──
      if (bothElite && eliteRtg)
        return applyAttr({ label:"Attacking Force of Nature",  icon:"💥", color:"#ffd700",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — an extraordinary contribution at both ends. One of the most complete attacking players this group has seen. Rated ${rating} to match.`, S) });
      if (bothElite && goodRtg)
        return applyAttr({ label:"Complete Attacking Threat",  icon:"👑", color:"#ffd700",
          desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — dangerous as a scorer AND a creator. A complete forward who delivers consistently.`, S) });
      if (bothElite && avgRtg)
        return applyAttr({ label:"Brilliant but Inconsistent", icon:"⚡", color:"#ffca28",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — the numbers are staggering, but a ${rating} rating says the full performances don't always match the output. Genius in flashes.`, S) });
      if (bothElite && poorRtg)
        return applyAttr({ label:"Wasted Talent",              icon:"😤", color:"#ff7043",
          desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — elite output that should produce elite performances. Rated only ${rating} — the quality is there but squandered too often.`, S) });

      // ── High goals + decent assists (goal-heavy complete forward) ──
      if (goals >= 150 && assists >= 50 && eliteRtg)
        return applyAttr({ label:"Unstoppable Attacker",       icon:"💣", color:"#e53935",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — relentless. Goals, assists, big moments. Rated ${rating} — the complete package up front.`, S) });
      if (goals >= 150 && assists >= 50 && goodRtg)
        return applyAttr({ label:"Prolific Forward",           icon:"🔥", color:"#ff5722",
          desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — goals flow and so do the assists. A complete attacking presence over a long career.`, S) });
      if (goals >= 150 && assists >= 50 && avgRtg)
        return applyAttr({ label:"Serial Scorer",              icon:"🎯", color:"#ffca28",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — the numbers don't lie, but a ${rating} rating says performances are inconsistent. Hot streaks, quiet periods.`, S) });

      // ── Goals-only high scorer ──
      if (goals >= 150 && eliteRtg)
        return applyAttr({ label:"Elite Striker",              icon:"🎯", color:"#f44336",
          desc: buildDesc(`${goals} goals in ${games} games — a clinical, elite scorer. Not just the numbers but the rating of ${rating} says the performances back it up.`, S) });
      if (goals >= 150 && goodRtg)
        return applyAttr({ label:"Proven Goalscorer",          icon:"⚽", color:"#ff7043",
          desc: buildDesc(`${goals} goals in ${games} games — a scoring record built over a long career. The definition of a reliable, dangerous forward.`, S) });
      if (goals >= 150 && avgRtg)
        return applyAttr({ label:"Streaky Striker",            icon:"🎢", color:"#ffb74d",
          desc: buildDesc(`${goals} goals across ${games} games — prolific but inconsistent. Rated ${rating} — the goals are there but the full performances often aren't.`, S) });

      // ── High assists + decent goals (creator-forward) ──
      if (assists >= 100 && goals >= 50 && eliteRtg)
        return applyAttr({ label:"Creative Powerhouse",        icon:"🧠", color:"#ce93d8",
          desc: buildDesc(`${assists} assists and ${goals} goals in ${games} games — makes teammates as dangerous as themselves. A forward who creates and scores in equal measure. Rated ${rating}.`, S) });
      if (assists >= 100 && goals >= 50 && goodRtg)
        return applyAttr({ label:"The Architect Forward",      icon:"🎨", color:"#ab47bc",
          desc: buildDesc(`${assists} assists and ${goals} goals across ${games} games — builds attacks as much as finishes them. A different kind of forward.`, S) });
      if (assists >= 100 && avgRtg)
        return applyAttr({ label:"Unsung Creator",             icon:"🎯", color:"#9575cd",
          desc: buildDesc(`${assists} assists in ${games} games from an attacking position — sets up teammates consistently. Rated ${rating} — the creativity is real but performances are variable.`, S) });

      // ── Moderate combined volume ──
      if (totalInvolvement >= 150 && eliteRtg)
        return applyAttr({ label:"Proven Attacking Force",     icon:"👑", color:"#ffd700",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — proven at the highest level consistently. Rated ${rating} — the numbers and the performances match.`, S) });
      if (totalInvolvement >= 150 && goodRtg)
        return applyAttr({ label:"Reliable Veteran Forward",   icon:"⚔️", color:"#ef9a9a",
          desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — a long, productive career. Consistently delivers without always grabbing headlines.`, S) });
      if (totalInvolvement >= 150 && avgRtg)
        return applyAttr({ label:"Hot and Cold",               icon:"🎢", color:"#ffb74d",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — outstanding volume but rated ${rating}. The performances don't always match the output.`, S) });
      if (totalInvolvement >= 150 && poorRtg)
        return applyAttr({ label:"Wasteful Veteran",           icon:"😤", color:"#78909c",
          desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games but rated only ${rating} — the output is there but the overall play lets them down too often.`, S) });
      if (totalInvolvement >= 100 && goodRtg)
        return applyAttr({ label:"Steady Veteran",             icon:"⚔️", color:"#a5d6a7",
          desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — a dependable forward. Doesn't always dazzle but consistently delivers over a long career.`, S) });
      if (totalInvolvement >= 100 && avgRtg)
        return applyAttr({ label:"Inconsistent Veteran",       icon:"⚠️", color:"#ffb74d",
          desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games. Solid numbers but rated ${rating} — the quality is there, the consistency isn't.`, S) });
    }

    if (gipg >= 4.8 && goodRtg)
      return applyAttr({ label:"All-Time Forward",        icon:"🔥", color:"#ffd700",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — a player the whole group talks about. Defines what this position looks like.`, S) });
    if (gipg >= 4.8 && eliteRtg)
      return applyAttr({ label:"Unstoppable Force",        icon:"💣", color:"#e53935",
        desc: buildDesc(`${gpg.toFixed(1)} goals and ${apg.toFixed(1)} assists per game — a force of nature. Rated ${rating} to match.`, S) });
    if (gipg >= 4.8)
      return applyAttr({ label:"Prolific Attacker",        icon:"💣", color:"#f44336",
        desc: buildDesc(`${gpg.toFixed(1)} goals and ${apg.toFixed(1)} assists per game — extraordinary output from this position.${tier==="emerging"?" Early days but already eye-catching.":""}`, S) });

    // Clutch / flair
    if (gipg >= 3.8 && mwpg >= 0.3)
      return applyAttr({ label:"Clutch Striker",           icon:"🎯", color:"#f44336",
        desc: buildDesc(`${goals} goals in ${games} games — including ${matchWins||0} match-winners. Shows up when it matters most.`, S) });
    if (gipg >= 3.8 && fpg >= 0.3)
      return applyAttr({ label:"Showboat",                 icon:"🌟", color:"#ff9800",
        desc: buildDesc(`${goals} goals and ${assists} assists with ${flairs||0} flair moments — entertaining as well as effective.`, S) });

    // Elite output
    if (gipg >= 3.2 && goalBias && eliteRtg)
      return applyAttr({ label:"Lethal Striker",           icon:"🎯", color:"#ff5722",
        desc: buildDesc(`${goals} goals in ${games} games at a ${rating} rating — a clinical finisher who barely misses.`, S) });
    if (gipg >= 3.2 && goalBias && goodRtg)
      return applyAttr({ label:"Sharp Finisher",           icon:"⚡", color:"#ff7043",
        desc: buildDesc(`${goals} goals in ${games} games — in the right place at the right time, consistently.`, S) });
    if (gipg >= 3.2 && goalBias && avgRtg)
      return applyAttr({ label:"Streaky Striker",          icon:"🎢", color:"#ffb74d",
        desc: buildDesc(`${goals} goals but rated only ${rating} — the numbers are there but performances are inconsistent. Hot and cold.`, S) });
    if (gipg >= 3.2 && assistBias)
      return applyAttr({ label:"Creative Forward",         icon:"🎨", color:"#ce93d8",
        desc: buildDesc(`${assists} assists from the striker position in ${games} games — drops deep to create as much as score.`, S) });
    if (gipg >= 3.2)
      return applyAttr({ label:"Complete Forward",         icon:"👑", color:"#ffd700",
        desc: buildDesc(`${goals} goals and ${assists} assists — a balanced threat from every angle.`, S) });

    // High output
    if (gipg >= 2.2 && mwpg >= 0.25 && goodRtg)
      return applyAttr({ label:"Big Game Player",          icon:"⭐", color:"#ff7043",
        desc: buildDesc(`${matchWins||0} match-winning goals in ${games} games — this player rises to the occasion. Cannot be ignored.`, S) });
    if (gipg >= 2.2 && goalBias && eliteRtg)
      return applyAttr({ label:"Poacher",                  icon:"🔫", color:"#f44336",
        desc: buildDesc(`${gpg.toFixed(2)} goals per game at a ${rating} rating — a penalty-box predator. Doesn't need many touches to find the net.`, S) });
    if (gipg >= 2.2 && goalBias && poorRtg)
      return applyAttr({ label:"Wasteful Striker",         icon:"😤", color:"#ef5350",
        desc: buildDesc(`${goals} goals but rated ${rating} — scores enough but wastes plenty too. Inconsistent decision-making lets the performance down.`, S) });
    if (gipg >= 2.2 && goalBias)
      return applyAttr({ label:"Dynamic Striker",          icon:"⚡", color:"#ffca28",
        desc: buildDesc(`${gpg.toFixed(2)} goals per game — a direct, effective attacker who keeps the scoreboard ticking.`, S) });
    if (gipg >= 2.2 && fpg >= 0.25)
      return applyAttr({ label:"Flair Forward",            icon:"🔮", color:"#ab47bc",
        desc: buildDesc(`${goals} goals and ${assists} assists with ${flairs||0} flair moments — plays with style and substance.`, S) });
    if (gipg >= 2.2 && assistBias)
      return applyAttr({ label:"Target Man",               icon:"💪", color:"#ef9a9a",
        desc: buildDesc(`More assists (${assists}) than goals (${goals}) as an attacker — holds the ball up and brings others into play.`, S) });
    if (gipg >= 2.2 && highErr)
      return applyAttr({ label:"Inconsistent Threat",      icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists hint at real quality — but ${Math.round(epg*games)} errors and a ${rating} rating show a lack of discipline.`, S) });
    if (gipg >= 2.2)
      return applyAttr({ label:"Reliable Attacker",        icon:"⚔️", color:"#ef9a9a",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG across ${games} games — a dependable attacking presence.`, S) });

    // Mid output
    if (gipg >= 1.6 && assistBias)
      return applyAttr({ label:"Deep-Lying Forward",       icon:"🕹️", color:"#ce93d8",
        desc: buildDesc(`${assists} assists vs ${goals} goals — drops deep to create. More playmaker than striker in practice.`, S) });
    if (gipg >= 1.6 && eliteRtg)
      return applyAttr({ label:"Consistent Finisher",      icon:"⚔️", color:"#ff8a65",
        desc: buildDesc(`${gpg.toFixed(2)} goals per game across ${games} games at a ${rating} rating — quiet, clinical, reliable.`, S) });
    if (gipg >= 1.6 && goodRtg)
      return applyAttr({ label:"Reliable Striker",         icon:"⚔️", color:"#ef9a9a",
        desc: buildDesc(`${gpg.toFixed(2)} goals per game, rated ${rating} — not always the headline act but consistently delivers.`, S) });
    if (gipg >= 1.6 && avgRtg && someErr)
      return applyAttr({ label:"Frustrating Talent",       icon:"😤", color:"#ef5350",
        desc: buildDesc(`Enough talent for ${gipg.toFixed(2)} GIPG but ${Math.round(epg*games)} errors and a ${rating} rating say someone who gives as much away as they create.`, S) });
    if (gipg >= 1.6 && avgRtg)
      return applyAttr({ label:"Steady Attacker",          icon:"⚔️", color:"#ef9a9a",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG and rated ${rating} — does the job without standing out. Average output for the position.`, S) });
    if (gipg >= 1.6 && poorRtg)
      return applyAttr({ label:"Misfiring Forward",        icon:"📉", color:"#78909c",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games but rated only ${rating} — wasteful with chances. Not hitting the level expected.`, S) });
    if (gipg >= 1.6 && tier === "veteran")
      return applyAttr({ label:"Seasoned Forward",         icon:"🧓", color:"#a5d6a7",
        desc: buildDesc(`${games} games of experience — still delivering ${gipg.toFixed(2)} GIPG. Knows every trick in the book.`, S) });

    // Low-mid output
    if (gipg >= 0.9 && mwpg >= 0.2)
      return applyAttr({ label:"Impact Player",            icon:"⚡", color:"#80deea",
        desc: buildDesc(`${matchWins||0} match-winning goals in ${games} games — doesn't dominate but delivers in the big moments.`, S) });
    if (gipg >= 0.9 && eliteRtg)
      return applyAttr({ label:"Quiet Threat",             icon:"🤫", color:"#90caf9",
        desc: buildDesc(`Only ${gipg.toFixed(2)} GIPG but rated ${rating} — does the unglamorous work. More effective than the stats suggest.`, S) });
    if (gipg >= 0.9 && goodRtg)
      return applyAttr({ label:"Efficient Finisher",       icon:"🎯", color:"#ffb74d",
        desc: buildDesc(`${gpg.toFixed(2)} goals per game at a ${rating} rating — not prolific but makes chances count. Quality over quantity.`, S) });
    if (gipg >= 0.9 && avgRtg)
      return applyAttr({ label:"Developing Striker",       icon:"📈", color:"#81c784",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — building a foundation. Rated ${rating} — average but progressing.`, S) });
    if (gipg >= 0.9 && poorRtg)
      return applyAttr({ label:"Out of Sorts",             icon:"😶", color:"#546e7a",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG but rated only ${rating} — not converting the chances or moments they get. Needs to improve the output quality.`, S) });

    // Low output
    if (gipg >= 0.4 && eliteRtg)
      return applyAttr({ label:"Workrate Attacker",        icon:"🏃", color:"#80cbc4",
        desc: buildDesc(`Minimal stats but rated ${rating} — contributes through pressing, movement, and creating space. Doing the work others don't see.`, S) });
    if (gipg >= 0.4 && avgRtg)
      return applyAttr({ label:"Peripheral Attacker",      icon:"📉", color:"#78909c",
        desc: buildDesc(`Only ${gipg.toFixed(2)} GIPG across ${games} games, rated ${rating} — not making the impact expected from the position.`, S) });
    if (gipg >= 0.4 && poorRtg)
      return applyAttr({ label:"Struggling Forward",       icon:"😶", color:"#546e7a",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG and rated just ${rating} — very little going right at the moment.`, S) });
    if (tier === "emerging")
      return applyAttr({ label:"Raw Prospect",             icon:"🌱", color:"#a5d6a7",
        desc: buildDesc(`Only ${games} games and ${gipg.toFixed(2)} GIPG — raw but there are signs. Needs time.`, S) });
    return applyAttr({ label:"Out of Form",              icon:"😶", color:"#546e7a",
        desc: buildDesc(`Very little output across ${games} games. Something isn't clicking up front.`, S) });
  }

  // ─── PLAYMAKER (30) ───
  if (pos === "playmaker") {

    // ── Veteran volume checks — raw totals tell a story that per-game rates miss ──
    // Someone with 99 games and 133 goals isn't "average" regardless of rating
    const totalInvolvement = goals + assists;
    if (tier === "veteran" && totalInvolvement >= 200 && games >= 250 && eliteRtg)
      return applyAttr({ label:"All-Time Midfielder",         icon:"🔥", color:"#ffd700",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — a generational number for a midfielder. Dominates every game they play.`, S) });
    if (tier === "veteran" && totalInvolvement >= 200 && eliteRtg)
      return applyAttr({ label:"Elite Playmaker",            icon:"🏆", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — an extraordinary record for a midfielder.`, S) });
    if (tier === "veteran" && totalInvolvement >= 200 && goodRtg)
      return applyAttr({ label:"Proven Match-Winner",         icon:"👑", color:"#ff9800",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — a track record that speaks for itself. Consistently impacts every session.`, S) });
    if (tier === "veteran" && totalInvolvement >= 200 && avgRtg)
      return applyAttr({ label:"Inconsistent Genius",         icon:"⚡", color:"#ffca28",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — the numbers are extraordinary, but a ${rating} rating says the quality isn't always consistent. Flashes of genuine brilliance, but not for a full game every time.`, S) });
    if (tier === "veteran" && totalInvolvement >= 200 && poorRtg)
      return applyAttr({ label:"Frustrating Veteran",         icon:"😤", color:"#ff7043",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — the output is there but rated only ${rating}. Makes big moments but costs the team in others.`, S) });

    if (tier === "veteran" && totalInvolvement >= 150 && eliteRtg)
      return applyAttr({ label:"Elite Playmaker",             icon:"🎩", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — relentless output over a long career from midfield. Rated ${rating} to match.`, S) });
    if (tier === "veteran" && totalInvolvement >= 150 && goodRtg)
      return applyAttr({ label:"Established Playmaker",       icon:"🎩", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — a proven, reliable presence in midfield over a long period.`, S) });
    if (tier === "veteran" && totalInvolvement >= 150 && avgRtg)
      return applyAttr({ label:"Spark Plug",                  icon:"⚡", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games — clearly has the ability, but rated ${rating} suggests the performances don't always match the numbers. Bursts of quality, gaps in between.`, S) });
    if (tier === "veteran" && totalInvolvement >= 150 && poorRtg)
      return applyAttr({ label:"Unreliable Contributor",      icon:"⚠️", color:"#ff7043",
        desc: buildDesc(`The ${goals} goals and ${assists} assists look good on paper but ${games} games at a ${rating} rating tells a story of someone who scores without always performing.`, S) });

    // Established (20-34 games) volume checks
    if (tier === "established" && totalInvolvement >= 80 && goodRtg)
      return applyAttr({ label:"Prolific Midfielder",         icon:"💫", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists in just ${games} games — an outstanding return for this stage. Looks like a real force.`, S) });
    if (tier === "established" && totalInvolvement >= 80 && avgRtg)
      return applyAttr({ label:"Streaky Playmaker",           icon:"🎢", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — impressive numbers but rated ${rating} means the full-game performances don't always back it up.`, S) });

    // High-GIPG veteran tier
    if (gipg >= 3.8 && tier === "veteran" && goodRtg)
      return applyAttr({ label:"Midfield Maestro",          icon:"🎩", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists across ${games} games from the centre — a dominant presence in midfield over a long career.`, S) });
    if (gipg >= 3.8 && assistBias && eliteRtg)
      return applyAttr({ label:"Assist King",              icon:"🎩", color:"#ce93d8",
        desc: buildDesc(`${assists} assists in ${games} games from midfield at a ${rating} rating — a master creator. Teammates thrive because of this player.`, S) });
    if (gipg >= 3.8 && eliteRtg)
      return applyAttr({ label:"Elite Playmaker",          icon:"🎩", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games from midfield. Rated ${rating} — dictates the entire game.`, S) });
    if (gipg >= 3.8 && poorRtg)
      return applyAttr({ label:"Chaotic Maestro",          icon:"🌪️", color:"#ff7043",
        desc: buildDesc(`Extraordinary output (${gipg.toFixed(2)} GIPG) but rated only ${rating} — wild and effective in bursts but not consistently good. A maverick.`, S) });
    if (gipg >= 3.8)
      return applyAttr({ label:"Prolific Midfielder",      icon:"💫", color:"#ba68c8",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games from midfield — extraordinary numbers for this role.`, S) });

    // High output
    if (gipg >= 2.2 && mwpg >= 0.25)
      return applyAttr({ label:"Clutch Midfielder",        icon:"💥", color:"#ef5350",
        desc: buildDesc(`${matchWins||0} match-winners from midfield in ${games} games. Arrives late and delivers. Impossible to ignore.`, S) });
    if (gipg >= 2.2 && goalBias && eliteRtg)
      return applyAttr({ label:"Attacking Playmaker",      icon:"💫", color:"#ef5350",
        desc: buildDesc(`${gpg.toFixed(2)} goals per game from midfield — rated ${rating} and plays like a second striker. Exceptional for the role.`, S) });
    if (gipg >= 2.2 && goalBias && poorRtg)
      return applyAttr({ label:"Showman Midfielder",       icon:"🌟", color:"#ff9800",
        desc: buildDesc(`${goals} goals from midfield but rated only ${rating} — flashy and direct but inconsistent. More about the moment than the game.`, S) });
    if (gipg >= 2.2 && goalBias)
      return applyAttr({ label:"Goal-Getting Playmaker",   icon:"🎯", color:"#ef5350",
        desc: buildDesc(`${goals} goals from midfield in ${games} games. Gets forward more than most — a box-to-box presence with a striker's instinct.`, S) });
    if (gipg >= 2.2 && assistBias && eliteRtg)
      return applyAttr({ label:"Creative Maestro",         icon:"🧠", color:"#9c27b0",
        desc: buildDesc(`${assists} assists in ${games} games, rated ${rating} — a creator with a capital C. Everything flows through them.`, S) });
    if (gipg >= 2.2 && assistBias)
      return applyAttr({ label:"Vision Merchant",          icon:"👁️", color:"#ce93d8",
        desc: buildDesc(`${assists} assists in ${games} games — sees passes others don't. Pure creator who makes the game look simple.`, S) });
    if (gipg >= 2.2 && fpg >= 0.2)
      return applyAttr({ label:"Maverick Midfielder",      icon:"🔮", color:"#ab47bc",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG plus ${flairs||0} flair moments — unpredictable, creative, always entertaining.`, S) });
    if (gipg >= 2.2 && highErr && avgRtg)
      return applyAttr({ label:"High Risk, High Reward",   icon:"🎲", color:"#ff7043",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG but ${Math.round(epg*games)} errors in ${games} games — gambles constantly. Brilliant one moment, costly the next.`, S) });
    if (gipg >= 2.2)
      return applyAttr({ label:"Box-to-Box",               icon:"🌀", color:"#26c6da",
        desc: buildDesc(`${gpg.toFixed(2)} GpG and ${apg.toFixed(2)} ApG — contributes at both ends constantly. Never stops running.`, S) });

    // Mid output
    if (gipg >= 1.3 && goalBias && mwpg >= 0.15)
      return applyAttr({ label:"Late Runner",              icon:"🏃", color:"#ef5350",
        desc: buildDesc(`${matchWins||0} match-winners from midfield — reads the game and arrives at exactly the right moment.`, S) });
    if (gipg >= 1.3 && eliteRtg)
      return applyAttr({ label:"Complete Midfielder",      icon:"🕹️", color:"#ab47bc",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG and rated ${rating} — everything you want from this role. Scores, creates, works hard.`, S) });
    if (gipg >= 1.3 && goodRtg)
      return applyAttr({ label:"Deep-Lying Playmaker",     icon:"🕹️", color:"#ab47bc",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG and rated ${rating} — reads the game well, gets involved consistently, rarely wasted.`, S) });
    if (gipg >= 1.3 && avgRtg && someErr)
      return applyAttr({ label:"Erratic Midfielder",       icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG but rated ${rating} with ${Math.round(epg*games)} errors — moments of quality undermined by lapses. Brilliant and frustrating.`, S) });
    if (gipg >= 1.3 && avgRtg)
      return applyAttr({ label:"Steady Playmaker",         icon:"🎪", color:"#9575cd",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG and rated ${rating} — average output for the position. Gets involved without ever dominating.`, S) });
    if (gipg >= 1.3 && poorRtg && highErr)
      return applyAttr({ label:"Chaotic Midfielder",       icon:"🌪️", color:"#ff7043",
        desc: buildDesc(`${Math.round(epg*games)} errors in ${games} games with a ${rating} rating — a disruptive presence for the wrong reasons. Consistently inconsistent.`, S) });
    if (gipg >= 1.3 && poorRtg)
      return applyAttr({ label:"Below Par Playmaker",      icon:"📉", color:"#78909c",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG but rated only ${rating} — not converting involvement into quality performances. Needs to raise the level.`, S) });

    // Low-mid output
    if (gipg >= 0.6 && eliteRtg)
      return applyAttr({ label:"Engine Room",              icon:"⚙️", color:"#7986cb",
        desc: buildDesc(`Rated ${rating} despite modest stats — the unseen engine that keeps the team organised and pressing. Influence far beyond GIPG.`, S) });
    if (gipg >= 0.6 && goodRtg && tier === "veteran")
      return applyAttr({ label:"Veteran Metronome",        icon:"🧓", color:"#b0bec5",
        desc: buildDesc(`${games} games of experience — sets the tempo, reads the game, rated ${rating}. The heartbeat of the midfield.`, S) });
    if (gipg >= 0.6 && goodRtg)
      return applyAttr({ label:"Controlled Midfielder",    icon:"🧩", color:"#7986cb",
        desc: buildDesc(`Rated ${rating} — composed, intelligent, rarely wastes the ball. Influence goes beyond the scoresheet.`, S) });
    if (gipg >= 0.6 && avgRtg && bpg >= 0.2)
      return applyAttr({ label:"Pressing Midfielder",      icon:"🏃", color:"#66bb6a",
        desc: buildDesc(`${blocks||0} blocks in ${games} games with a ${rating} rating — wins the ball and disrupts constantly. Defensive contributor.`, S) });
    // 1.0–1.3 GIPG with average rating — decent output, inconsistent performances
    if (gipg >= 1.0 && avgRtg && someErr)
      return applyAttr({ label:"Inconsistent Contributor", icon:"🎲", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — the numbers show involvement but the ${rating} rating and ${Math.round(epg*games)} errors tell a different story. Quality in flashes, not consistently.`, S) });
    if (gipg >= 1.0 && avgRtg)
      return applyAttr({ label:"Raw Impactful Midfielder",  icon:"⚡", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games — gets involved and creates moments, but the ${rating} rating shows the overall performances are still raw. The impact is real, the consistency isn't there yet.`, S) });
    if (gipg >= 0.6 && avgRtg)
      return applyAttr({ label:"Reliable Midfielder",      icon:"🎯", color:"#7986cb",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games. Rated ${rating} — ticks along, does the job, rarely spectacular.`, S) });
    if (gipg >= 0.6 && poorRtg && highErr)
      return applyAttr({ label:"Liability in Midfield",    icon:"🚨", color:"#f44336",
        desc: buildDesc(`Rated ${rating} with ${Math.round(epg*games)} errors in ${games} games — giving possession away and not contributing enough offensively.`, S) });
    if (gipg >= 0.6 && poorRtg)
      return applyAttr({ label:"Underperforming",          icon:"😬", color:"#546e7a",
        desc: buildDesc(`Rated only ${rating} across ${games} games in midfield. Not making the expected contribution — needs to step up.`, S) });

    // Low output
    if (bpg >= 0.25 && goodRtg)
      return applyAttr({ label:"Defensive Playmaker",      icon:"🔮", color:"#7e57c2",
        desc: buildDesc(`Low stat output but rated ${rating} — ${blocks||0} blocks show the defensive work rate. Contributes through stopping rather than creating.`, S) });
    if (gipg >= 0.3 && tier === "veteran")
      return applyAttr({ label:"Winding Down",             icon:"📉", color:"#78909c",
        desc: buildDesc(`${games} games of experience but output has dropped to ${gipg.toFixed(2)} GIPG. The knowledge is there, the legs less so.`, S) });
    if (tier === "emerging")
      return applyAttr({ label:"Settling In",              icon:"👟", color:"#80cbc4",
        desc: buildDesc(`Only ${games} games — still finding the rhythm and role. Too early to define the style.`, S) });
    return applyAttr({ label:"Holding Midfielder",       icon:"🧩", color:"#78909c",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games. Sits deep, keeps it simple, rated ${rating}.`, S) });
  }

  // ─── DEFENDER (36) ───
  if (pos === "defender") {

    // Legendary
    if (gipg >= 2.8 && tier === "veteran" && goodRtg)
      return applyAttr({ label:"All-Time Sweeper",         icon:"🔥", color:"#ffd700",
        desc: buildDesc(`${games} games from the back with ${gipg.toFixed(2)} GIPG and a ${rating} rating. Defies the role and the years.`, S) });

    // High-GIPG attackers who defend
    if (gipg >= 2.2 && highErr && poorRtg)
      return applyAttr({ label:"Defensive Liability",      icon:"🚨", color:"#f44336",
        desc: buildDesc(`Gets forward (${gipg.toFixed(2)} GIPG) but ${Math.round(epg*games)} errors in ${games} games and rated only ${rating}. More of a problem than an asset at the back.`, S) });
    if (gipg >= 2.2 && highErr)
      return applyAttr({ label:"Reckless Maverick",        icon:"😤", color:"#ff5722",
        desc: buildDesc(`${goals} goals and ${assists} assists — loves to get forward — but ${Math.round(epg*games)} errors in ${games} games. High risk, high reward.`, S) });
    if (gipg >= 2.2 && mwpg >= 0.2)
      return applyAttr({ label:"Set Piece Weapon",         icon:"💥", color:"#ff7043",
        desc: buildDesc(`${goals} goals from defence including ${matchWins||0} match-winners — a genuine set piece threat. Changes games from the back.`, S) });
    if (gipg >= 2.2 && eliteRtg)
      return applyAttr({ label:"Attacking Defender",       icon:"🦁", color:"#ff9800",
        desc: buildDesc(`${goals} goals and ${assists} assists from the backline at a ${rating} rating — dominates both ends. A complete modern defender.`, S) });
    if (gipg >= 2.2 && avgRtg)
      return applyAttr({ label:"Marauding but Inconsistent",icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG from defence sounds impressive but rated only ${rating} — the forward runs aren't always worth the defensive risk.`, S) });
    if (gipg >= 2.2)
      return applyAttr({ label:"Marauding Defender",       icon:"🦁", color:"#ff9800",
        desc: buildDesc(`Pushes forward constantly — ${gipg.toFixed(2)} GIPG from defence. Exciting going forward — question marks at the back.`, S) });

    // Goal-scoring defenders
    if (gipg >= 1.3 && goalBias && highErr && poorRtg)
      return applyAttr({ label:"Liability at the Back",    icon:"🚨", color:"#f44336",
        desc: buildDesc(`${goals} goals but ${Math.round(epg*games)} errors and rated ${rating} — scores occasionally but the defensive failures are too costly.`, S) });
    if (gipg >= 1.3 && goalBias && highErr)
      return applyAttr({ label:"Erratic Goal-Getter",      icon:"💥", color:"#ff7043",
        desc: buildDesc(`${goals} goals from defence — dangerous going forward — but ${Math.round(epg*games)} errors mean the defensive focus slips too often.`, S) });
    if (gipg >= 1.3 && goalBias && mwpg >= 0.15)
      return applyAttr({ label:"Deadline Defender",        icon:"⏱️", color:"#ff7043",
        desc: buildDesc(`${matchWins||0} match-winners from the backline — this defender shows up when the game is on the line.`, S) });
    if (gipg >= 1.3 && goalBias && eliteRtg)
      return applyAttr({ label:"Complete Defender",        icon:"💥", color:"#ff7043",
        desc: buildDesc(`${goals} goals from the backline and rated ${rating} — contributes at both ends without compromising the defensive job.`, S) });
    if (gipg >= 1.3 && goalBias && goodRtg)
      return applyAttr({ label:"Goal-Scoring Defender",    icon:"💥", color:"#ff7043",
        desc: buildDesc(`${goals} goals from the backline — a genuine threat at set pieces and forward runs. Rated ${rating} — the defensive side holds up too.`, S) });
    if (gipg >= 1.3 && goalBias && poorRtg)
      return applyAttr({ label:"Attack-Minded Liability",  icon:"⚠️", color:"#ff7043",
        desc: buildDesc(`${goals} goals up front but rated only ${rating} — gets forward too much and isn't cutting it defensively. Loses focus of the primary role.`, S) });
    if (gipg >= 1.3 && goalBias)
      return applyAttr({ label:"Goal-Scoring Defender",    icon:"💥", color:"#ff7043",
        desc: buildDesc(`${goals} goals from the backline across ${games} games — a genuine forward threat in addition to defensive duties.`, S) });

    // Ball-playing / Libero
    if (gipg >= 1.3 && assistBias && eliteRtg)
      return applyAttr({ label:"Ball-Playing Defender",    icon:"🎯", color:"#ab47bc",
        desc: buildDesc(`${assists} assists from defence — picks passes others don't see. Rated ${rating} — a genuinely modern ball-playing defender.`, S) });
    if (gipg >= 1.3 && highErr && avgRtg)
      return applyAttr({ label:"Attack-Minded but Erratic",icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG but ${Math.round(epg*games)} errors across ${games} games. Exciting but unreliable. Rated ${rating} — average at both ends.`, S) });
    if (gipg >= 1.3 && eliteRtg)
      return applyAttr({ label:"Libero",                   icon:"🎯", color:"#ab47bc",
        desc: buildDesc(`Breaks the lines, gets forward, and still defends well — rated ${rating}. A modern complete defender.`, S) });
    if (gipg >= 1.3 && avgRtg)
      return applyAttr({ label:"Adventurous Defender",     icon:"🎯", color:"#ab47bc",
        desc: buildDesc(`Gets forward regularly (${gipg.toFixed(2)} GIPG) but rated ${rating} — the attacking numbers aren't quite backed up by the overall level.`, S) });
    if (gipg >= 1.3 && poorRtg)
      return applyAttr({ label:"Lost in Attack",           icon:"😬", color:"#78909c",
        desc: buildDesc(`${gipg.toFixed(2)} GIPG from defence but rated only ${rating} — too focused on getting forward at the expense of the defensive job.`, S) });
    if (gipg >= 1.3)
      return applyAttr({ label:"Adventurous Defender",     icon:"🎯", color:"#ab47bc",
        desc: buildDesc(`Gets forward regularly — ${assists} assists and ${goals} goals in ${games} games from defence.`, S) });

    // Mid-range GIPG defenders (0.8+) — getting forward noticeably but not dominating
    if (gipg >= 0.8 && eliteRtg && bpg >= 0.3)
      return applyAttr({ label:"Defensive Enforcer",       icon:"🛡️", color:"#42a5f5",
        desc: buildDesc(`${blocks||0} blocks in ${games} games and rated ${rating} — shuts attacks down before they develop and still contributes going forward (${gipg.toFixed(2)} GIPG).`, S) });
    if (gipg >= 0.8 && eliteRtg)
      return applyAttr({ label:"Commanding Defender",      icon:"🧱", color:"#42a5f5",
        desc: buildDesc(`Rated ${rating} with ${goals} goals and ${assists} assists in ${games} games — organises the defence and still contributes going forward.`, S) });
    if (gipg >= 0.8 && goodRtg && tier === "veteran")
      return applyAttr({ label:"Battle-Hardened Veteran",  icon:"🧓", color:"#b0bec5",
        desc: buildDesc(`${games} games at the back, still rated ${rating} with ${gipg.toFixed(2)} GIPG. Experience and forward contribution — still a real threat.`, S) });
    if (gipg >= 0.8 && goodRtg)
      return applyAttr({ label:"Solid Defender",           icon:"🧱", color:"#5c8fd6",
        desc: buildDesc(`Rated ${rating} — does the defensive job consistently and chipping in with ${goals} goals and ${assists} assists from ${games} games.`, S) });
    if (gipg >= 0.8 && avgRtg && highErr)
      return applyAttr({ label:"Inconsistent Defender",    icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games but rated ${rating} with ${Math.round(epg*games)} errors — the attacking numbers are there but defensive quality is letting them down.`, S) });
    if (gipg >= 0.8 && avgRtg)
      return applyAttr({ label:"Erratic Contributor",      icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games at the back — solid forward contribution — but rated only ${rating}. Gets involved going forward at the cost of defensive focus.`, S) });
    if (gipg >= 0.8 && poorRtg && highErr)
      return applyAttr({ label:"Attack-Minded Liability",  icon:"🚨", color:"#f44336",
        desc: buildDesc(`${goals} goals and ${assists} assists going forward but rated ${rating} with ${Math.round(epg*games)} errors — the attacking ambition is hurting the defensive work. Too many mistakes.`, S) });
    if (gipg >= 0.8 && poorRtg)
      return applyAttr({ label:"Unfocused Defender",       icon:"⚠️", color:"#ff7043",
        desc: buildDesc(`${goals} goals and ${assists} assists in ${games} games but rated only ${rating} — contributes going forward but loses focus defensively. The overall performance doesn't match the attacking numbers.`, S) });

    // Low-contribution defenders (under 0.8 GIPG)
    if (gipg >= 0.4 && eliteRtg && bpg >= 0.3)
      return applyAttr({ label:"Defensive Enforcer",       icon:"🛡️", color:"#42a5f5",
        desc: buildDesc(`${blocks||0} blocks in ${games} games and rated ${rating} — shuts attacks down before they develop. Immense at the back.`, S) });
    if (gipg >= 0.4 && eliteRtg)
      return applyAttr({ label:"Commanding Defender",      icon:"🧱", color:"#42a5f5",
        desc: buildDesc(`Rated ${rating} with ${goals} goals and ${assists} assists — organises the defence, reads the game, and contributes occasionally.`, S) });
    if (gipg >= 0.4 && goodRtg && tier === "veteran")
      return applyAttr({ label:"Battle-Hardened Veteran",  icon:"🧓", color:"#b0bec5",
        desc: buildDesc(`${games} games at the back, still rated ${rating}. Experience is their greatest weapon.`, S) });
    if (gipg >= 0.4 && goodRtg)
      return applyAttr({ label:"Solid Defender",           icon:"🧱", color:"#5c8fd6",
        desc: buildDesc(`Rated ${rating} across ${games} games — does the defensive job consistently.`, S) });
    if (gipg >= 0.4 && avgRtg && highErr)
      return applyAttr({ label:"Inconsistent Defender",    icon:"⚠️", color:"#ffb74d",
        desc: buildDesc(`Rated ${rating} with ${Math.round(epg*games)} errors across ${games} games — has moments but too often undoes the good work.`, S) });
    if (gipg >= 0.4 && avgRtg)
      return applyAttr({ label:"Steady Defender",          icon:"🧱", color:"#5c8fd6",
        desc: buildDesc(`Rated ${rating} across ${games} games — average output. Does the job without standing out.`, S) });
    if (gipg >= 0.4 && poorRtg && highErr)
      return applyAttr({ label:"Struggling Defender",      icon:"📉", color:"#546e7a",
        desc: buildDesc(`Rated only ${rating} with ${Math.round(epg*games)} errors across ${games} games. Neither end of the pitch is going well.`, S) });
    if (gipg >= 0.4 && poorRtg)
      return applyAttr({ label:"Below Par Defender",       icon:"📉", color:"#78909c",
        desc: buildDesc(`Rated ${rating} across ${games} games — not meeting the defensive standards required. Needs to find consistency.`, S) });

    // Pure defensive — low or no GIPG
    if (bpg >= 0.4 && eliteRtg)
      return applyAttr({ label:"Defensive Wall",           icon:"🧱", color:"#42a5f5",
        desc: buildDesc(`${blocks||0} blocks in ${games} games, rated ${rating} — an immovable object. The team's last line before the goalkeeper.`, S) });
    if (highErr && poorRtg)
      return applyAttr({ label:"Liability at the Back",    icon:"🚨", color:"#f44336",
        desc: buildDesc(`${Math.round(epg*games)} errors in ${games} games and rated only ${rating} — giving away far too much. A serious defensive liability.`, S) });
    if (eliteRtg && tier === "veteran")
      return applyAttr({ label:"Defensive Rock",           icon:"🛡️", color:"#42a5f5",
        desc: buildDesc(`${games} games of experience and still rated ${rating} — a cornerstone of the defence. Calm, organised, unbeatable.`, S) });
    if (eliteRtg)
      return applyAttr({ label:"Defensive Rock",           icon:"🛡️", color:"#42a5f5",
        desc: buildDesc(`Rated ${rating} despite minimal stats — pure defensive excellence. Shuts attackers down and keeps things tight.`, S) });
    if (goodRtg)
      return applyAttr({ label:"Disciplined Defender",     icon:"🛡️", color:"#64b5f6",
        desc: buildDesc(`Stays in position, makes the right decisions. Rated ${rating} across ${games} games — dependably solid.`, S) });
    if (avgRtg && someErr)
      return applyAttr({ label:"Average Defender",         icon:"🧱", color:"#78909c",
        desc: buildDesc(`Rated ${rating} with the occasional error — does enough but no more. Reliable enough to play, not dominant enough to stand out.`, S) });
    if (avgRtg)
      return applyAttr({ label:"Dependable Defender",      icon:"🛡️", color:"#64b5f6",
        desc: buildDesc(`Rated ${rating} across ${games} games — an average defensive record. Does the basics right, nothing more.`, S) });
    if (poorRtg && highErr)
      return applyAttr({ label:"Struggling Defender",      icon:"📉", color:"#546e7a",
        desc: buildDesc(`${Math.round(epg*games)} errors in ${games} games, rated only ${rating}. Consistently below the standard required at the back.`, S) });
    if (tier === "emerging")
      return applyAttr({ label:"Learning the Role",        icon:"🌱", color:"#81c784",
        desc: buildDesc(`Only ${games} games at the back. Still building the defensive instincts — early days.`, S) });
    if (poorRtg)
      return applyAttr({ label:"Work in Progress",         icon:"📈", color:"#78909c",
        desc: buildDesc(`${games} games at the back with a ${rating} rating — not yet consistently making their mark. More needed.`, S) });
    return applyAttr({ label:"Finding Their Feet",       icon:"👟", color:"#80cbc4",
        desc: buildDesc(`Struggling to make a consistent impact over ${games} games. Still learning what the position demands.`, S) });
  }

  // ─── MIXED / UTILITY (6) ───
  if (gipg >= 3.0 && eliteRtg)
    return applyAttr({ label:"Swiss Army Knife",  icon:"🔧", color:"#4fc3f7",
      desc: buildDesc(`${gipg.toFixed(2)} GIPG across ${games} games in multiple positions, rated ${rating} — elite versatility. Invaluable anywhere on the pitch.`, S) });
  if (gipg >= 3.0)
    return applyAttr({ label:"Utility Player",    icon:"🔧", color:"#80cbc4",
      desc: buildDesc(`Plays everywhere and contributes everywhere — ${gipg.toFixed(2)} GIPG across ${games} games in multiple roles.`, S) });
  if (gipg >= 1.5 && goodRtg)
    return applyAttr({ label:"Versatile Threat",  icon:"🌟", color:"#fff176",
      desc: buildDesc(`Adapts to any role and still delivers — ${goals} goals and ${assists} assists across ${games} games at a ${rating} rating.`, S) });
  if (gipg >= 1.5)
    return applyAttr({ label:"All-Rounder",       icon:"🌟", color:"#fff176",
      desc: buildDesc(`Versatile and consistent — ${goals} goals and ${assists} assists across ${games} games in different positions.`, S) });
  if (tier === "emerging")
    return applyAttr({ label:"Finding A Role",    icon:"🔍", color:"#80cbc4",
      desc: buildDesc(`${games} games across different positions — still finding where they fit best.`, S) });
  return applyAttr({ label:"Developing",      icon:"📈", color:"#aaa",
      desc: buildDesc(`Still finding their best position and style across ${games} games. Rated ${rating}.`, S) });
}


function calcPlaystyle(stats, positionCounts) {
  return calcPlaystyleEnriched(stats, positionCounts);
}

// ─────────────────────────────────────────────
// STATS ENGINE
// ─────────────────────────────────────────────
const SEASON_WEIGHT = 0.4; // season entries blend at 0.4× weight — tracked match days count 2.5× more

// Season-only rating — GIPG is the primary driver since that's all we have.
// Goals count more than assists (1.0 vs 0.7 per unit of GIPG).
// GIPG ≈5 → ~9.5, GIPG ≈3 → ~8.3, GIPG ≈2 → ~7.4, GIPG ≈1 → ~6.2, GIPG ≈0.3 → ~5.3

// ─────────────────────────────────────────────
// APPEARANCE-ONLY RATING ENGINE
// ─────────────────────────────────────────────

const APP_ASSESSMENT_BASE = {
  "Player of game": 8.5,
  "Best on team":   7.5,
  "Top Performance":7.0,
  "Good":           6.5,
  "Average":        6.0,
  "Below Average":  5.0,
  "Poor":           4.0,
};

// Result shifts base for mid-tier only — top/bottom stay anchored
const APP_RESULT_MOD = { Win:+0.25, Loss:-0.25, Draw:0 };
const APP_RESULT_LOCKED = ["Player of game","Best on team","Poor"];

// Keyword list — val is inherent direction, neutral=true means needs qualifier
const APP_KEYWORDS = [
  // Strongly positive
  { words:["player of the match","man of the match","motm","stood out a mile"],         val:+0.5 },
  { words:["brilliant","exceptional","outstanding","incredible","magnificent"],           val:+0.4 },
  { words:["dominant","controlled","ran the show","dictated"],                           val:+0.35 },
  { words:["clinical","lethal","razor sharp","on fire"],                                 val:+0.3 },
  { words:["strong","powerful","commanding","imperious"],                                val:+0.25 },
  { words:["great game","top game","excellent game","fantastic"],                        val:+0.25 },
  { words:["important blocks","important block","crucial block","goal saving"],          val:+0.25 },
  { words:["worked hard","grafted","put himself about","got stuck in","battled"],        val:+0.2 },
  { words:["leader","vocal","organised","marshalled","commanded"],                       val:+0.2 },
  { words:["solid","reliable","composed","tidy","reading the game","covered well"],      val:+0.15 },
  { words:["decent","did well","good contribution","done well"],                         val:+0.1 },
  { words:["intercepted","interceptions","clearances","cleared","blocks"],               val:+0.1 },
  { words:["back heel goal","post and in","roof of the net","beautiful touch","threaded pass","neat ball through"], val:+0.2 },
  { words:["dangerous cross","good cross","good diagonal pass","ball across goal","good positioning","good interceptions"], val:+0.15 },
  { words:["solid save","forced into a good save","ran all the way back","made it difficult for the opposition"], val:+0.15 },
  // Strongly negative
  { words:["disaster","nightmare","embarrassing","terrible","dreadful"],                 val:-0.5 },
  { words:["howler","blunder","gave the game away","cost us","complete liability"],      val:-0.45 },
  { words:["many mistakes","constant errors","always losing it","non-stop errors"],      val:-0.4 },
  { words:["gave it away","giving it away","wasteful in possession","sloppy in possession"], val:-0.3 },
  { words:["anonymous","invisible","disappeared","did nothing","no impact"],             val:-0.3 },
  { words:["ran ragged","torn apart","bullied","couldn't cope","overwhelmed"],           val:-0.3 },
  { words:["poor","sloppy","wasteful","careless","reckless","lazy"],                     val:-0.2 },
  { words:["shaky","panicked","lost his man","caught out","out of position"],            val:-0.2 },
  { words:["struggled","couldn't get into it","not great","off the pace"],               val:-0.15 },
  { words:["gave ball away","ball to nobody","long ball","misplaced passes"],            val:-0.15 },
  { words:["not enough","quiet game","not involved","limited impact"],                   val:-0.1 },
  { words:["refused to pass","poor pass out from the back","did not track his man","dangerous open space"], val:-0.25 },
  { words:["final ball is never good","final ball was never good","wasted opportunity","straight at the keeper","easy catch"], val:-0.15 },
  // More positive keywords
  { words:["put in effort","put the work in","carried the team","made important saves","got better as the game went on","found his feet"], val:+0.2 },
  { words:["beautiful touch","great save","kept the team in it","blameless","played through pain"], val:+0.25 },
  { words:["few decent touches","got better","improved as the game went on"], val:+0.1 },
  // More negative keywords
  { words:["didn't do much","didn't stand out","not a big influence","anonymous for most","few bad choices","rusty","forcing it"], val:-0.15 },
  { words:["lots of misplaced passes","shooting was mostly poor","couldn't find the target","ran at a lot","took a blow"], val:-0.2 },
  { words:["missed the net","should have done better","should have put that away","poor pass out from his net"], val:-0.2 },
  { words:["tiredness caught up","lack of sleep","struggling with fitness","legs gone","gassed"], val:-0.1 },
  { words:["the mistake cost the game","cost the team chances"], val:-0.35 },
  // Context-dependent — neutral without qualifier
  { words:["passes","passing","in possession","on the ball"],   val:0, neutral:true },
  { words:["shots","shooting","finishing"],                     val:0, neutral:true },
  { words:["touches","involved"],                              val:0, neutral:true },
  { words:["defending","defensive","defence"],                 val:0, neutral:true },
  { words:["running","movement"],                              val:0, neutral:true },
];

const APP_MULTIPLIERS = {
  "many":0.4,"very":0.3,"so":0.25,"extremely":0.5,"absolutely":0.5,
  "constantly":0.4,"kept":0.3,"always":0.4,"really":0.25,"too":0.2,
  "incredibly":0.4,"just":0.1,"quite":0.15,
};
const APP_NEGATIONS = ["not","didn't","never","no","barely","hardly","wasn't","without","dont","doesnt"];
const APP_POS_Q = ["good","great","excellent","decent","nice","clean","accurate","crisp","positive","effective","consistent","brilliant","lovely"];
const APP_NEG_Q = ["bad","poor","sloppy","wasteful","awful","terrible","inaccurate","ineffective","losing","misplaced","dreadful","awful"];

function parseAppKeywordMod(text) {
  if (!text || !text.trim()) return 0;
  const lower = text.toLowerCase().replace(/['']/g,"'").replace(/[^a-z0-9\s'-]/g," ");
  const tokens = lower.split(/\s+/).filter(Boolean);
  let totalMod = 0;

  APP_KEYWORDS.forEach(function(kw) {
    kw.words.forEach(function(phrase) {
      var idx = lower.indexOf(phrase);
      if (idx === -1) return;

      // Find approximate token index before phrase
      var beforeText = lower.slice(0, idx);
      var prevTokens = beforeText.trim().split(/\s+/).filter(Boolean);
      var tokenIdx = prevTokens.length;

      var effectiveVal = kw.val;
      var multiplier = 1;
      var negated = false;

      // Look back up to 3 tokens
      for (var back = 1; back <= 3; back++) {
        var prev = prevTokens[tokenIdx - back];
        if (!prev) break;
        if (APP_NEGATIONS.indexOf(prev) !== -1) { negated = true; break; }
        if (APP_MULTIPLIERS[prev] !== undefined) { multiplier = 1 + APP_MULTIPLIERS[prev]; }
        if (kw.neutral && effectiveVal === 0) {
          if (APP_POS_Q.indexOf(prev) !== -1) { effectiveVal = +0.15; }
          if (APP_NEG_Q.indexOf(prev) !== -1) { effectiveVal = -0.15; }
        }
      }

      if (kw.neutral && effectiveVal === 0) return;
      var contribution = effectiveVal * multiplier;
      if (negated) contribution = -contribution;
      totalMod += contribution;
    });
  });

  return Math.max(-1.2, Math.min(1.2, totalMod));
}

function calcAppearanceRating(entry) {
  if (!entry.team || !entry.assessment) return null;
  const base = APP_ASSESSMENT_BASE[entry.assessment];
  if (base === undefined) return null;

  const result     = entry.teamResult || null;
  const scored     = entry.teamGoals != null ? entry.teamGoals : null;
  const conceded   = entry.conceded   != null ? entry.conceded   : null;
  const gd         = (scored != null && conceded != null) ? scored - conceded : null;
  const pos        = entry.position   || "attacker";
  const isDefender = pos === "defender";
  const isAttacker = pos === "attacker" || pos === "playmaker";
  const locked     = APP_RESULT_LOCKED.includes(entry.assessment);

  // ── Base result adjustment ──
  const resultMod = (result && !locked) ? (APP_RESULT_MOD[result] || 0) : 0;

  // ── Position-aware score modifiers ──
  let scoreMod = 0;

  if (result === "Win" && gd !== null) {
    if (isDefender) {
      if (conceded === 0)       scoreMod += 0.35; // clean sheet
      else if (gd >= 3)         scoreMod += 0.2;  // dominant win, kept solid
      else if (gd >= 1)         scoreMod += 0.1;  // decent win
      if (conceded >= 3)        scoreMod -= 0.15; // conceded a lot even in a win
    }
    if (isAttacker) {
      if (scored >= 5)          scoreMod += 0.25; // high scoring — in on the action
      else if (scored >= 4)     scoreMod += 0.15;
      else if (scored >= 3)     scoreMod += 0.1;
      else if (scored === 1)    scoreMod -= 0.1;  // scrappy 1-0, attackers didn't fire
    }
  }

  if (result === "Draw" && gd !== null) {
    if (isDefender && conceded === 0) scoreMod += 0.2; // clean sheet draw still a good defensive day
    if (isAttacker && scored === 0)   scoreMod -= 0.1; // goalless draw, attackers weren't at it
  }

  if (result === "Loss" && gd !== null) {
    if (isDefender) {
      if (conceded >= 4)        scoreMod -= 0.25; // shipped a lot
      else if (conceded >= 3)   scoreMod -= 0.15;
    }
    if (isAttacker && scored === 0)   scoreMod -= 0.1; // blank in a loss
  }

  // ── Keyword modifier ──
  const text = [entry.notes||"", entry.matchDesc||"", getCommentaryText(entry.commentary)].join(" ");
  const kwMod = parseAppKeywordMod(text);

  const raw = base + resultMod + scoreMod + kwMod;
  return Math.round(Math.max(1, Math.min(10, raw)) * 10) / 10;
}

function calcSeasonRating(gpg, apg) {
  const goalInvolvement = gpg + apg;                // total GIPG
  const goalBias        = gpg * 0.6 + apg * 0.4;   // goals weighted slightly more
  // Soft log curve so very high GIPG tapers toward 10 rather than shooting past it
  const r = 5.0 + goalBias * 1.1 + Math.log1p(goalInvolvement) * 0.6;
  return Math.min(10, Math.max(1, Math.round(r * 10) / 10));
}


// Generate all expected game day dates from first entry to today
// Find dates with no recorded week
// Get next expected game day date after the last entry
// ─────────────────────────────────────────────
// MISSED WEEK BANNER
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// MISSED WEEKS MODAL — log reasons for missed game days
// ─────────────────────────────────────────────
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

export {
  // Data / enums defined in helpers.js
  POSITIONS, EMOJIS, ATTRIBUTE_GROUPS, RARITY, ACCOLADES,
  TEAM_RESULTS,
  // Physique helpers
  getHeightBand, HEIGHT_LABELS, getPhysiqueDesc, getPhysiqueMatchLine,
  // Age helpers
  applyAgeTierToPlaystyle, applyAgeTierToBadge,
  // Experience / career helpers
  experienceBadge, inactivityTag, applyInactivity, calcSpanYears,
  // Accolade/milestone calculators
  calcAgeAccolades, calcStreakAccolades, calcMilestones, getLongestWinStreakFromHistory,
  // Attribute influence
  attrInfluence,
  // Playstyle calculators
  buildDesc, calcPlaystyle, calcPlaystyleEnriched,
  // Rating helpers
  SEASON_WEIGHT, calcSeasonRating, calcAppearanceRating,
  // Game day helpers
  getMissedGameDays, getExpectedGameDays, getNextGameDay,
};

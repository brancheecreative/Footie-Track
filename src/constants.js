// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// constants.js  â€”  All static lookup tables, enums, and config values
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
import { formatDateKey, parseDateKey } from './utils/date.js';
import { MATCH_KEYWORDS, PLAYER_KEYWORDS, KW_BANK, KW_CATS, parseRatingKeywordMod, PHRASE_CHAINS } from './keywords.js';
import { pickStable } from './utils/stableText.js';

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// DATA
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const initialPlayers = [];

// historicalWeeks â€” each player entry now has: team, teamGoals (their team's goals), position override
// goals conceded = derived from the opposing team's goals
const historicalWeeks = [];

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// CONSTANTS
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const PLAYER_PALETTE = [
  "#f44336","#e91e63","#9c27b0","#673ab7",
  "#3f51b5","#2196f3","#03a9f4","#00bcd4",
  "#009688","#4caf50","#8bc34a","#cddc39",
  "#ffc107","#ff9800","#ff5722","#795548",
  "#607d8b","#90a4ae","#ffd700","#ce93d8",
];

// "Top Performance" gives same +1.2 boost as "Best on team" but is NOT an exclusive award
const ASSESSMENTS   = ["Below Average","Average","Good","Top Performance","Best on team","Player of game"];
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// PHYSIQUE HELPERS
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function getHeightBand(h) {
  const cm = parseInt(h);
  if (!cm) return null;
  if (cm <= 166) return "very_short";
  if (cm <= 172) return "short";
  if (cm <= 179) return "average";
  if (cm <= 186) return "tall";
  return "very_tall";
}

const HEIGHT_LABELS = {
  very_short: "very short",
  short:      "on the shorter side",
  average:    "average height",
  tall:       "tall",
  very_tall:  "very tall",
};

// Returns a natural-language physical description â€” informed by height/build/age
// but never quoting them directly. Output reads like a scout's observation.
function getPhysiqueDesc(height, build, age, pos, keywords) {
  const band = height ? getHeightBand(height) : null;
  const kw = (keywords||"").toLowerCase();
  const isAggressive = /physical|strong|battl|aggressive|tough|hard|muscl|power|bully|put himself|imposing/.test(kw);
  const isSkillful   = /skill|dribbl|flair|outside of the boot|tricky|technical|tidy|composed/.test(kw);
  const isPresser    = /press|work rate|worked hard|grafted|ran|covering ground|tireless/.test(kw);
  const isPhysical   = isAggressive || /contact|hold|shield|aerial|challenge/.test(kw);
  let pickCount = 0;
  const rng = arr => pickStable(arr, "constants-physique", height, build, age, pos, keywords, pickCount++);

  // Nothing interesting if both are absent or both are "average"
  const boringCombo = (!build || build === "Average") && (!band || band === "average");
  if (boringCombo && !age) return null;

  let desc = null;

  // â”€â”€ Extra Heavy â”€â”€
  if (build === "Extra Heavy") {
    if (band === "very_tall" || band === "tall") {
      desc = isAggressive
        ? rng(["An imposing presence â€” difficult to move and difficult to get around, which they use to full effect.",
               "The kind of player opponents have to account for just by being on the pitch â€” genuinely hard to handle."])
        : rng(["Physically dominant â€” takes up space, wins headers, and makes life uncomfortable for whoever is near them.",
               "Hard to shift and hard to ignore â€” a physically commanding figure in any session."]);
    } else if (band === "very_short" || band === "short") {
      desc = rng(["Compact and powerful â€” deceptively hard to knock off the ball despite the lack of height.",
                  "Low centre of gravity and a powerful frame â€” tricky to dispossess when they've got it."]);
    } else {
      desc = isAggressive
        ? rng(["Uses their size intelligently â€” not just presence, but putting it to work.",
               "Physically imposes themselves when it matters â€” hard to move, hard to ignore."])
        : rng(["A powerful presence on the pitch â€” not someone you want to be on the wrong side of.",
               "Brings serious physical weight to the game â€” opponents know they've been in a battle."]);
    }
    if (age && age >= 40) {
      desc += rng([" Still using that physicality effectively well into the later years â€” experience has only made it more deliberate.",
                   " Hasn't lost that physical edge with age â€” if anything, more composed about how they deploy it."]);
    } else if (age && age <= 23) {
      desc += " Already carrying that kind of presence at a young age â€” the physical development hasn't finished yet.";
    }
  }

  // â”€â”€ Heavy â”€â”€
  else if (build === "Heavy") {
    if (band === "very_tall" || band === "tall") {
      desc = isPhysical
        ? rng(["Hard to move and hard to get past â€” a physically dominant player who makes the most of their presence.",
               "Uses their stature well â€” aerial, physical, and difficult to dispossess."])
        : rng(["A big presence that opponents have to deal with â€” doesn't always need to do much to be effective.",
               "Physically robust â€” the kind of player who wins second balls and makes their presence felt."]);
    } else if (band === "very_short" || band === "short") {
      desc = rng(["Powerful in a compact frame â€” hard to shake off the ball and difficult to bully.",
                  "What they lack in height they more than make up for in physicality â€” not easy to push around."]);
    } else {
      desc = isPhysical
        ? rng(["Uses their physicality well â€” gets in amongst it and makes life difficult.",
               "Hard to shift when they get hold of the ball â€” the strength is a real weapon."])
        : rng(["A sturdy presence â€” hard to knock out of their stride and reliable under pressure.",
               "Solid and difficult to move â€” brings a physical foundation to whatever they do."]);
    }
    if (age && age >= 38)
      desc += rng([" Still as hard to shift as ever â€” the physical presence hasn't gone anywhere.",
                   " Age hasn't diminished the strength â€” still a tough opponent to deal with."]);
  }

  // â”€â”€ Lean â”€â”€
  else if (build === "Lean") {
    if (band === "very_tall") {
      desc = isPresser
        ? rng(["Covers an enormous amount of ground â€” the long stride and relentless engine make them a constant presence all over the pitch.",
               "Gets around the pitch easily â€” the combination of frame and engine means they're rarely out of the game."])
        : rng(["Rangy and difficult to pin down â€” uses the frame to get away from pressure and keep moving.",
               "Long-limbed and mobile â€” can change direction quickly and is hard to track over a game."]);
    } else if (band === "very_short" || band === "short") {
      desc = isSkillful
        ? rng(["Hard to get near the ball when they're on it â€” quick, nimble, and technically tidy.",
               "Difficult to dispossess â€” combines the agility with the technical ability to make it count."])
        : rng(["Small and mobile â€” hard to pin down, always moving, always available.",
               "Gets around opponents rather than through them â€” the quickness more than compensates."]);
    } else {
      desc = isSkillful
        ? rng(["Light on their feet and comfortable with the ball â€” the kind of frame that suits a technical style.",
               "Mobile and technically capable â€” covers the ground without ever looking like they're working hard."])
        : isPresser
          ? rng(["The engine is there to go with the frame â€” covers ground easily and keeps going.",
                 "Mobile and tireless â€” the kind of player who makes a team hard to play against."])
          : rng(["Quick across the ground â€” doesn't get held up easily and keeps the game moving.",
                 "Light and mobile â€” hard to track, hard to catch, always a threat to get in behind."]);
    }
    if (age && age >= 40)
      desc += " Still carrying that mobility well into their later years â€” the legs haven't gone.";
    else if (age && age <= 22)
      desc += " Plenty of development still ahead â€” the raw athleticism is clearly there.";
  }

  // â”€â”€ Average build, non-average height â”€â”€
  else if (!build || build === "Average") {
    if (band === "very_tall") {
      desc = rng(["Gets up well and uses the height advantage when it matters â€” aerial presence that has to be accounted for.",
                  "The height is a natural weapon â€” especially in the air, they're difficult to deal with."]);
    } else if (band === "very_short") {
      desc = isSkillful
        ? rng(["Compact and tricky â€” hard to get to grips with in tight spaces.",
               "Gets into spaces others can't and combines that with the technical ability to do something with it."])
        : rng(["Doesn't rely on size â€” uses positioning and movement to compensate.",
               "Hard to track and always finding pockets â€” works with what they've got."]);
    } else if (band === "tall") {
      desc = pos === "defender"
        ? rng(["Good in the air at the back â€” useful when defending set pieces and crosses.",
               "Offers an aerial presence that makes the defensive line harder to beat."])
        : rng(["Height gives an aerial option that teams have to deal with.",
               "Can be a real threat when the ball is in the air."]);
    } else {
      return null; // average height + average build = nothing worth saying
    }
  }

  // â”€â”€ Age-specific standalone lines if no build/height yielded anything â”€â”€
  if (!desc) {
    if (age && age >= 45 && isAggressive)
      desc = "Still getting in amongst it at their age â€” the physicality hasn't faded, just become more efficient.";
    else if (age && age >= 40 && isPresser)
      desc = "The engine is still there â€” remarkable that the press and the work rate haven't dropped off at this stage.";
    else
      return null;
  }

  return desc;
}

const TEAM_RESULTS  = ["Win","Draw","Loss"];
const TEAM_SIDES    = ["More","Equal","Less"];
const POSITIONS     = ["attacker","playmaker","defender"];
const EMOJIS        = ["🔵","🔴","🟡","🟢","🟣","🟠","⚪","🟤"];
const SILHOUETTE = "M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z";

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

const ALL_ATTRIBUTES = ATTRIBUTE_GROUPS.flatMap(g => g.attrs);

// â”€â”€ Milestones â”€â”€
// â”€â”€ Experience tiers (shown next to name) â”€â”€
// Experience badge â€” games are the baseline, time combos unlock special variants
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// AGE TIER SYSTEM
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function calcAge(dob) {
  if (!dob) return null;
  const b = new Date(dob), now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
  return age;
}

function ageTier(age) {
  if (age === null) return null;
  if (age < 18)  return { id:"prodigy",    prefix:"Prodigy",          icon:"⚡", color:"#ff9800" };
  if (age < 22)  return { id:"youngster",  prefix:"Young",            icon:"🌱", color:"#81c784" };
  if (age < 26)  return null; // no modifier 22-25
  if (age < 36)  return { id:"prime",      prefix:"Prime",            icon:"🔥", color:"#42a5f5" };
  if (age < 46)  return { id:"experienced",prefix:"Experienced",      icon:"🎖️", color:"#ab47bc" };
  if (age < 51)  return { id:"veteran",    prefix:"Veteran",          icon:"🏅", color:"#ff7043" };
  if (age < 60)  return { id:"oldtimer",   prefix:"Old Timer",        icon:"🎂", color:"#ffd700" };
  if (age < 64)  return { id:"living",     prefix:"Living Legend",    icon:"🏛️", color:"#ce93d8" };
  if (age < 66)  return { id:"miraculous", prefix:"Miraculous",       icon:"✨", color:"#4fc3f7" };
  if (age < 70)  return { id:"ancient",    prefix:"Ancient",          icon:"🦕", color:"#80cbc4" };
  if (age < 75)  return { id:"immortal",   prefix:"Immortal",         icon:"💀", color:"#ef9a9a" };
  return               { id:"deity",       prefix:"Deity-Level",      icon:"🌟", color:"#ffd700" };
}

// Apply age prefix to a playstyle label
// Strips redundant words â€” e.g. if label already contains "Genius", don't add "Smart"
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
  const s  = (spanObj && spanObj.tracked)      || 0;   // first data â†’ last data
  const sj = (spanObj && spanObj.withJoin)     || s;   // extended back to joinedYear
  const jya= (spanObj && spanObj.joinYearsAgo) || 0;   // years since joinedYear to today
  const spanStr = s >= 0.5 ? ` across ${s.toFixed(1)} years` : "";

  // â”€â”€ Join-year anchor: when joinedYear alone tells a clear story â”€â”€
  // If joined 15+ years ago, they're an Icon regardless of tracked data
  // If joined 10+ years ago, Pillar at minimum
  // If joined 5+ years ago, Stalwart at minimum
  // These fire regardless of game count â€” the history is real even if untracked
  if (jya >= 15)
    return { id:"icon",        badge:"👑", label:"Icon",            color:"#ffd700",
      desc:`Playing since ${Math.round(jya)} years ago. An irreplaceable part of this group's history â€” the tracked data only tells part of the story.` };
  if (jya >= 10)
    return { id:"pillar",      badge:"🏛️", label:"Pillar",          color:"#ab47bc",
      desc:`Been here for ${Math.round(jya)} years. The foundation of this group â€” long before most of this data existed.` };
  if (jya >= 5 && g < 50)
    return { id:"stalwart",    badge:"🧱", label:"Stalwart",        color:"#64b5f6",
      desc:`Playing for ${jya.toFixed(1)} years â€” ${g} games tracked. The numbers don't reflect the full history.` };

  // â”€â”€ Time-combo variants â€” use TRACKED span only â”€â”€
  if (g < 10 && s >= 5)
    return { id:"ghost",       badge:"👻", label:"The Ghost",       color:"#b0bec5",
      desc:`${g} games tracked over ${s.toFixed(1)} years of data. A name that comes up but rarely a presence.` };
  if (g < 10 && s >= 3)
    return { id:"myth",        badge:"🌫️", label:"The Myth",        color:"#90a4ae",
      desc:`${g} games across ${s.toFixed(1)} years of tracking. Been in the data forever, rarely actually there.` };
  if (g >= 10 && g < 30 && s >= 4)
    return { id:"perennial",   badge:"🌱", label:"Perennial",       color:"#a5d6a7",
      desc:`${g} games over ${s.toFixed(1)} years. Always comes back â€” never quite commits.` };
  if (g >= 30 && g < 50 && s >= 4)
    return { id:"evergreen",   badge:"🏔️", label:"Evergreen",       color:"#80cbc4",
      desc:`${g} games over ${s.toFixed(1)} years. Slow and steady â€” part of the fabric longer than most.` };
  if (g >= 50 && g < 200 && s >= 5)
    return { id:"stalwart",    badge:"🧱", label:"Stalwart",        color:"#64b5f6",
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

  // â”€â”€ Baseline â€” games primary, joinBump can push one tier up â”€â”€
  const joinBump = sj - s >= 2; // join date adds 2+ years before first tracked data

  if (g >= 500)
    return { id:"legend",      badge:"⭐", label:"Legend",          color:"#ffd700",
      desc:`${g} games${spanStr}. The highest level of commitment.` };
  if (g >= 200)
    return { id:"longserving", badge:"🟣", label:"Long-Serving",    color:"#ce93d8",
      desc:`${g} games${spanStr}. A serious investment in this group.` };
  if (g >= 50) {
    if (joinBump) return { id:"longserving", badge:"🟣", label:"Long-Serving", color:"#ce93d8",
      desc:`${g} games â€” and playing since ${jya.toFixed(1)} years ago. A long-term presence.` };
    return { id:"established", badge:"🔵", label:"Established",     color:"#64b5f6",
      desc:`${g} games${spanStr}. A core part of the group.` };
  }
  if (g >= 30) {
    if (joinBump) return { id:"established", badge:"🔵", label:"Established",  color:"#64b5f6",
      desc:`${g} games â€” but around since ${jya.toFixed(1)} years ago. More seasoned than the count suggests.` };
    return { id:"regular",     badge:"🟢", label:"Regular",         color:"#81c784",
      desc:`${g} games${spanStr}. A familiar and dependable face.` };
  }
  if (g >= 10) {
    if (joinBump) return { id:"regular",     badge:"🟢", label:"Regular",      color:"#81c784",
      desc:`${g} games â€” but been part of the group for ${jya.toFixed(1)} years. More experienced than it looks.` };
    return { id:"finding",     badge:"📈", label:"Coming Through",  color:"#80cbc4",
      desc:`${g} games in â€” finding their feet.` };
  }
  return         { id:"newcomer",  badge:"🐣", label:"Newcomer",      color:"#90a4ae",
      desc:"Just getting started. The journey begins." };
}

// Inactivity â€” months since player's last appearance vs last recorded session
function inactivityTag(monthsOut) {
  if (monthsOut < 1)   return null; // still active
  if (monthsOut < 3)   return { id:"drifting",    label:"Drifting",     icon:"👀", color:"#ffb74d", months: monthsOut };
  if (monthsOut < 6)   return { id:"fading",      label:"On the Fade",  icon:"🌊", color:"#ff7043", months: monthsOut };
  if (monthsOut < 12)  return { id:"gonedark",    label:"Gone Dark",    icon:"🌫️", color:"#90a4ae", months: monthsOut };
  if (monthsOut < 24)  return { id:"gonemissing", label:"Gone Missing", icon:"👻", color:"#78909c", months: monthsOut };
  return               { id:"lostOne",    label:"The Lost One", icon:"💀", color:"#546e7a", months: monthsOut };
}

// Combine experience badge with inactivity â€” applies to anyone with 2+ games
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

  // joinYearsAgo: years from joinedYear to today â€” regardless of any data
  const joinYearsAgo = joinedYear
    ? Math.max(0, (new Date() - new Date(`${joinedYear}-01-01`)) / (1000 * 60 * 60 * 24 * 365.25))
    : 0;

  return { tracked, withJoin, joinYearsAgo };
}

// â”€â”€ PlayStation-style accolade achievements â”€â”€
// check(games, goals, assists, wins, errors, matchWins, flairs, blocks, avgRating)
const POS_META = {
  attacker:  { label:"Attacker",  icon:"⚔️",  color:"#f44336" },
  playmaker: { label:"Playmaker", icon:"🎩",  color:"#ab47bc" },
  defender:  { label:"Defender",  icon:"🛡️",  color:"#42a5f5" },
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// DERIVE GOALS CONCEDED for a player entry in a week
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function getGoalsConceded(playerEntry, allEntriesInWeek) {
  if (!playerEntry.team) return null;
  const opponentTeam = playerEntry.team === "red" ? "blue" : "red";
  // find an opponent entry with a teamGoals value
  const opp = allEntriesInWeek.find(e => e.team === opponentTeam && e.teamGoals > 0);
  return opp ? opp.teamGoals : null;
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// DEFENSIVE BOOST
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function defBoost(conceded) {
  if (conceded === null) return { boost: 0, label: null };
  if (conceded === 0)    return { boost: 1.5, label: "Clean Sheet 🧤" };
  if (conceded === 1)    return { boost: 1.0, label: "1 Conceded" };
  if (conceded === 2)    return { boost: 0.7, label: "2 Conceded" };
  if (conceded <= 4)     return { boost: 0.3, label: `${conceded} Conceded` };
  return { boost: 0, label: `${conceded} Conceded` };
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// CONTRIBUTION %
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function getContrib(goals, assists, teamGoals) {
  if (!teamGoals || teamGoals <= 0) return { pct: null, label:"—", bonus:0, tier:null };
  const inv = (goals||0) + (assists||0);
  const pct = Math.round((inv / teamGoals) * 100);
  let bonus=0, label="", tier="";
  if      (pct>=70) { bonus=1.0; label="Carried";     tier="carried"     }
  else if (pct>=50) { bonus=0.6; label="Dominant";    tier="dominant"    }
  else if (pct>=30) { bonus=0.3; label="Key Role";    tier="key"         }
  else if (pct>=15) { bonus=0.1; label="Contributor"; tier="contributor" }
  else              { bonus=0;   label="Low Impact";  tier="low"         }
  return { pct, label, bonus, tier };
}

const TIER_COLORS = { carried:"#ffd700", dominant:"#ff9800", key:"#4fc3f7", contributor:"#81c784", low:"#666" };

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// RATING CALC
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Detect what data is actually present for a week entry
function weekDataFlags(p, conceded) {
  const hasTeamGoals  = p.teamGoals  > 0;
  const hasConceded   = conceded !== null && conceded !== undefined;
  const hasResult     = p.teamResult === "Win" || p.teamResult === "Loss" || p.teamResult === "Draw";
  const hasTeamSide   = p.teamSide   === "Less" || p.teamSide === "More";
  const hasAssessment = p.assessment && p.assessment !== "Average";
  // "Average" is the default â€” only counts as real data if something else was set
  return { hasTeamGoals, hasConceded, hasResult, hasTeamSide, hasAssessment };
}

function calcRating(p, conceded) {
  const goals   = p.goals   || 0;
  const assists = p.assists || 0;
  const pos     = p.position || "attacker";
  const gipg    = goals + assists;
  const ratingText = [p.notes || "", p.matchDesc || "", p.commentaryText || ""].filter(Boolean).join(" ").trim();

  const flags = weekDataFlags(p, conceded);
  const shorthanded = p.teamSide === "Less";
  const extraPlayerAdvantage = p.teamSide === "More";

  const isMinimalData = !flags.hasTeamGoals && !flags.hasConceded &&
                        !flags.hasResult    && !flags.hasAssessment;

  if (isMinimalData) {
    const r = 5.0 + (goals * 0.6) + (assists * 0.4) + Math.log1p(gipg) * 0.4;
    return Math.min(10, Math.max(1, Math.round(r * 10) / 10));
  }

  const { bonus: contribBonus, pct: contribPct } = getContrib(goals, assists, p.teamGoals);
  const { boost: defBonus } = flags.hasConceded ? defBoost(conceded) : { boost: 0 };

  let r = 5.0;

  const atkMult = pos === "attacker" ? 0.25 : pos === "playmaker" ? 0.16 : 0.12;
  const astMult = pos === "attacker" ? 0.14 : pos === "playmaker" ? 0.26 : 0.12;
  r += goals   * atkMult;
  r += assists * astMult;

  const errorPenaltyMult = shorthanded ? 0.6 : extraPlayerAdvantage ? 1.1 : 1;
  if (p.errLeadToGoal) r -= p.errLeadToGoal * 0.8 * errorPenaltyMult;
  if (p.defBlock)      r += p.defBlock      * 0.3;
  if (p.matchWinGoal)  r += p.matchWinGoal  * 0.5;
  if (p.flairMoment)   r += p.flairMoment   * 0.3;

  if (flags.hasResult) {
    if (p.teamResult === "Win")  r += 0.5;
    if (p.teamResult === "Loss") r -= shorthanded ? 0.15 : 0.3;
  }

  if (flags.hasTeamSide) {
    if (p.teamSide === "Less") r += 0.2;
    if (p.teamSide === "More") r -= 0.1;
  }

  const aMap = { "Below Average":-1.5, "Average":0, "Good":0.5, "Top Performance":1.2, "Best on team":1.2, "Player of game":2.0 };
  r += aMap[p.assessment] || 0;

  if (flags.hasTeamGoals) {
    if (pos === "defender") {
      r += contribBonus * 0.4;
    } else if (pos === "attacker") {
      r += contribBonus;
      if (contribPct !== null) {
        if      (contribPct >= 70) r += 0.6;
        else if (contribPct >= 50) r += 0.35;
        else if (contribPct >= 30) r += 0.15;
      }
    } else {
      r += contribBonus;
    }
  }

  if (flags.hasConceded) {
    if      (pos === "defender")  r += defBonus * 1.0;
    else if (pos === "playmaker") r += defBonus * 0.55;
    else                          r += defBonus * 0.08;

    if (shorthanded && conceded >= 5) {
      const overloadRelief = pos === "defender" ? 0.25 : pos === "playmaker" ? 0.15 : 0.05;
      r += conceded >= 8 ? overloadRelief + 0.1 : overloadRelief;
    }
  }

  r += parseRatingKeywordMod(ratingText);

  return Math.min(10, Math.max(1, Math.round(r * 10) / 10));
}

// â”€â”€ Rating / stat types â”€â”€
const GOAL_TYPES = [
  { id:"normal",        label:"Normal Goal",      icon:"⚽", flair:false },
  { id:"pen",           label:"Penalty",          icon:"🎯", flair:false },
  { id:"freekick",      label:"Free Kick",        icon:"🎯", flair:false },
  { id:"header",        label:"Header",           icon:"🤕", flair:false },
  { id:"tap_in",        label:"Tap In",           icon:"👆", flair:false },
  { id:"volley",        label:"Volley",           icon:"💥", flair:true  },
  { id:"chip",          label:"Chip",             icon:"🌀", flair:true  },
  { id:"longrange",     label:"Long Range",       icon:"🚀", flair:true  },
  { id:"backheel",      label:"Backheel",         icon:"👟", flair:true  },
  { id:"dribble_goal",  label:"Dribble Goal",     icon:"💨", flair:true  },
  { id:"megs_goal",     label:"Megs Goal",        icon:"🦵", flair:true  },
  { id:"rabona",        label:"Rabona",           icon:"✂️", flair:true  },
  { id:"overhead",      label:"Overhead Kick",    icon:"🤸", flair:true  },
  { id:"direct_corner", label:"Direct Corner",    icon:"📐", flair:true  },
  { id:"own_half",      label:"From Own Half",    icon:"🏃", flair:true  },
];

const ASSIST_TYPES = [
  { id:"normal",        label:"Normal Assist",    icon:"🎯", flair:false },
  { id:"top_assist",    label:"Top Assist",       icon:"🎩", flair:true  },
  { id:"through_ball",  label:"Through Ball",     icon:"🔑", flair:false },
  { id:"cross",         label:"Cross",            icon:"📦", flair:false },
  { id:"cutback",       label:"Cutback",          icon:"↩️", flair:false },
  { id:"layoff",        label:"Layoff",           icon:"🤝", flair:false },
  { id:"freekick",      label:"Free Kick Assist", icon:"🎯", flair:false },
  { id:"corner",        label:"Corner",           icon:"📐", flair:false },
  { id:"flick",         label:"Flick",            icon:"🪄", flair:true  },
  { id:"backheel",      label:"Back Heel",        icon:"👟", flair:true  },
  { id:"skill",         label:"Skill Assist",     icon:"🎭", flair:true  },
  { id:"no_look",       label:"No-Look Pass",     icon:"👀", flair:true  },
];

// All pure flair moves (not tied to a goal/assist)
const PURE_FLAIR_TYPES = [
  { id:"generic",       label:"Generic Flair",    icon:"✨" },
  { id:"skill",         label:"Skill Move",       icon:"🎭" },
  { id:"megs",          label:"Megs",             icon:"🦵" },
  { id:"dribble",       label:"Dribble Run",      icon:"💨" },
  { id:"no_look",       label:"No Look Pass",     icon:"👀" },
  { id:"flick",         label:"Flick/Flick On",   icon:"🪄" },
];

// For display in session history â€” merge both lists
const GOAL_TAGS  = GOAL_TYPES;
const FLAIR_TAGS = [...GOAL_TYPES.filter(t=>t.flair), ...PURE_FLAIR_TYPES];


// Match & player keyword banks now live in src/keywords.js so they can be edited in one place.

// â”€â”€ Game day / calendar â”€â”€
const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DAY_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

// UK Bank holidays (fixed + approximate moveable feasts 2020-2030)
const UK_BANK_HOLIDAYS = new Set([
  // Fixed
  "01-01","12-25","12-26",
  // Approximate moveable - Easter & May bank holidays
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
  // Returns holiday name if within 3 days of a bank holiday
  const d = parseDateKey(dateStr);
  if (!d) return null;
  for (let offset = -3; offset <= 3; offset++) {
    const check = new Date(d);
    check.setDate(check.getDate() + offset);
    const mmdd = `${String(check.getMonth()+1).padStart(2,"0")}-${String(check.getDate()).padStart(2,"0")}`;
    const full = formatDateKey(check);
    if (UK_BANK_HOLIDAYS.has(mmdd) || UK_BANK_HOLIDAYS.has(full)) {
      // Identify which holiday
      if (mmdd==="12-25"||mmdd==="12-26") return "Christmas";
      if (mmdd==="01-01") return "New Year";
      if (full.endsWith("-05-08")&&full.startsWith("2020")) return "VE Day";
      if (full.endsWith("-06-02")||full.endsWith("-06-03")) return "Jubilee";
      if (full.endsWith("-09-19")&&full.startsWith("2022")) return "State Funeral";
      const m = check.getMonth()+1;
      if (m===3||m===4) return "Easter";
      if (m===5) return "May Bank Holiday";
      if (m===8) return "Summer Bank Holiday";
      return "Bank Holiday";
    }
  }
  return null;
}

// Generate all expected game day dates from first entry to today
function getExpectedGameDays(gameDays, weeks) {
  if (!gameDays || gameDays.length === 0) return [];

  // Find earliest date in data
  const allDates = weeks
    .filter(w => !w.isSeason && w.date)
    .map(w => w.date)
    .sort();
  if (allDates.length === 0) return [];

  const startDate = parseDateKey(allDates[0]);
  if (!startDate) return [];
  // Go back to start of that week
  startDate.setDate(startDate.getDate() - startDate.getDay());

  const today = new Date();
  today.setHours(12,0,0,0);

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

// Find dates with no recorded week
function getMissedGameDays(gameDays, weeks, missedWeekReasons) {
  const expected = getExpectedGameDays(gameDays, weeks);
  if (!expected.length) return [];

  // Build set of recorded dates (allow Â±2 days tolerance)
  const recordedDates = new Set(
    weeks.filter(w=>!w.isSeason&&w.date).map(w=>w.date)
  );

  return expected.filter(d => {
    // Check if any recorded week is within 2 days
    const dt = parseDateKey(d);
    if (!dt) return false;
    for (let offset = -2; offset <= 2; offset++) {
      const check = new Date(dt);
      check.setDate(check.getDate() + offset);
      if (recordedDates.has(formatDateKey(check))) return false;
    }
    return true;
  }).map(d => ({
    date: d,
    reason: missedWeekReasons[d]?.reason || null,
    note: missedWeekReasons[d]?.note || "",
    dismissed: missedWeekReasons[d]?.dismissed || false,
    nearHoliday: isNearBankHoliday(d),
    autoReason: isNearBankHoliday(d) ? "holiday" : null,
  }));
}

// Get next expected game day date after the last entry
function getNextGameDay(gameDays, weeks) {
  if (!gameDays || gameDays.length === 0) return null;
  const recorded = weeks.filter(w=>!w.isSeason&&w.date).map(w=>w.date).sort();
  const lastDate = recorded.length > 0 ? parseDateKey(recorded[recorded.length-1]) : new Date();
  if (!lastDate) return null;
  lastDate.setHours(12,0,0,0);
  const cursor = new Date(lastDate);
  cursor.setDate(cursor.getDate() + 1);
  // Find next game day
  for (let i = 0; i < 14; i++) {
    if (gameDays.includes(cursor.getDay())) {
      return formatDateKey(cursor);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return null;
}


export {
  // Data
  initialPlayers, historicalWeeks,
  PLAYER_PALETTE,
  // Enums & lookup tables
  ASSESSMENTS, TEAM_RESULTS, TEAM_SIDES, POSITIONS, EMOJIS, SILHOUETTE,
  ATTRIBUTE_GROUPS, ALL_ATTRIBUTES,
  POS_META, TIER_COLORS,
  GOAL_TYPES, ASSIST_TYPES, PURE_FLAIR_TYPES, GOAL_TAGS, FLAIR_TAGS,
  MATCH_KEYWORDS, PLAYER_KEYWORDS, KW_BANK, KW_CATS, PHRASE_CHAINS,
  DAY_NAMES, DAY_SHORT, UK_BANK_HOLIDAYS,
  // Utility functions (authoritative in constants.js)
  getHeightBand, HEIGHT_LABELS, getPhysiqueDesc,
  calcAge, ageTier,
  getGoalsConceded, defBoost, getContrib, weekDataFlags, calcRating,
  getMissedGameDays, getExpectedGameDays, getNextGameDay,
  isNearBankHoliday,
};

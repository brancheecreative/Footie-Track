const ATTRIBUTE_EDIT_GROUPS = [
  {
    key: "pace",
    label: "PACE",
    code: "PAC",
    stats: [
      { key: "acceleration", label: "Acceleration" },
      { key: "sprintSpeed", label: "Sprint Speed" },
    ],
  },
  {
    key: "shooting",
    label: "SHOOTING",
    code: "SHO",
    stats: [
      { key: "positioning", label: "Positioning" },
      { key: "finishing", label: "Finishing" },
      { key: "shotPower", label: "Shot Power" },
      { key: "longShots", label: "Long Shots" },
      { key: "volleys", label: "Volleys" },
      { key: "penalties", label: "Penalties" },
    ],
  },
  {
    key: "passing",
    label: "PASSING",
    code: "PAS",
    stats: [
      { key: "vision", label: "Vision" },
      { key: "crossing", label: "Crossing" },
      { key: "freeKickAccuracy", label: "FK Accuracy" },
      { key: "shortPassing", label: "Short Passing" },
      { key: "longPassing", label: "Long Passing" },
      { key: "curve", label: "Curve" },
    ],
  },
  {
    key: "dribbling",
    label: "DRIBBLING",
    code: "DRI",
    stats: [
      { key: "agility", label: "Agility" },
      { key: "balance", label: "Balance" },
      { key: "reactions", label: "Reactions" },
      { key: "ballControl", label: "Ball Control" },
      { key: "dribbling", label: "Dribbling" },
      { key: "composure", label: "Composure" },
    ],
  },
  {
    key: "defending",
    label: "DEFENDING",
    code: "DEF",
    stats: [
      { key: "interceptions", label: "Interceptions" },
      { key: "headingAccuracy", label: "Heading Accuracy" },
      { key: "defensiveAwareness", label: "Def. Awareness" },
      { key: "standingTackle", label: "Standing Tackle" },
      { key: "slidingTackle", label: "Sliding Tackle" },
    ],
  },
  {
    key: "physical",
    label: "PHYSICAL",
    code: "PHY",
    stats: [
      { key: "jumping", label: "Jumping" },
      { key: "stamina", label: "Stamina" },
      { key: "strength", label: "Strength" },
      { key: "aggression", label: "Aggression" },
    ],
  },
];

const ATTRIBUTE_HEADLINE_ORDER = ATTRIBUTE_EDIT_GROUPS.map((group) => ({
  key: group.key,
  code: group.code,
  label: group.label,
}));

const ATTRIBUTE_EDITOR_SECTIONS = [
  {
    key: "movement",
    label: "MOVEMENT",
    stats: [
      { key: "acceleration", label: "Acceleration" },
      { key: "sprintSpeed", label: "Sprint Speed" },
      { key: "agility", label: "Agility" },
      { key: "reactions", label: "Reactions" },
      { key: "balance", label: "Balance" },
    ],
  },
  {
    key: "attack",
    label: "ATTACK",
    stats: [
      { key: "crossing", label: "Crossing" },
      { key: "finishing", label: "Finishing" },
      { key: "headingAccuracy", label: "Heading Accuracy" },
      { key: "shortPassing", label: "Short Passing" },
      { key: "volleys", label: "Volleys" },
    ],
  },
  {
    key: "skill",
    label: "SKILL",
    stats: [
      { key: "dribbling", label: "Dribbling" },
      { key: "curve", label: "Curve" },
      { key: "freeKickAccuracy", label: "Free Kick Accuracy" },
      { key: "longPassing", label: "Long Passing" },
      { key: "ballControl", label: "Ball Control" },
    ],
  },
  {
    key: "power",
    label: "POWER",
    stats: [
      { key: "shotPower", label: "Shot Power" },
      { key: "jumping", label: "Jumping" },
      { key: "stamina", label: "Stamina" },
      { key: "strength", label: "Strength" },
      { key: "longShots", label: "Long Shots" },
    ],
  },
  {
    key: "mentality",
    label: "MENTALITY",
    stats: [
      { key: "aggression", label: "Aggression" },
      { key: "interceptions", label: "Interceptions" },
      { key: "positioning", label: "Positioning" },
      { key: "vision", label: "Vision" },
      { key: "penalties", label: "Penalties" },
      { key: "composure", label: "Composure" },
    ],
  },
  {
    key: "defending",
    label: "DEFENDING",
    stats: [
      { key: "defensiveAwareness", label: "Defensive Awareness" },
      { key: "standingTackle", label: "Standing Tackle" },
      { key: "slidingTackle", label: "Sliding Tackle" },
    ],
  },
];

const BUILD_FOR_OVERALL = {
  "": "",
  Average: "Normal",
  Lean: "Lean",
  Athletic: "Athletic",
  Normal: "Normal",
  "Well Built": "Well Built",
  Heavy: "Heavy",
  "Extra Heavy": "Very Heavy",
  "Very Heavy": "Very Heavy",
  Muscular: "Well Built",
};

const DEFAULT_ATTRIBUTE_PROFILES = {
  attacker: {
    acceleration: 74,
    sprintSpeed: 72,
    positioning: 76,
    finishing: 74,
    shotPower: 72,
    longShots: 68,
    volleys: 66,
    penalties: 68,
    vision: 66,
    crossing: 62,
    freeKickAccuracy: 60,
    shortPassing: 68,
    longPassing: 60,
    curve: 65,
    agility: 75,
    balance: 72,
    reactions: 73,
    ballControl: 74,
    dribbling: 76,
    composure: 71,
    interceptions: 38,
    headingAccuracy: 58,
    defensiveAwareness: 34,
    standingTackle: 33,
    slidingTackle: 28,
    jumping: 68,
    stamina: 72,
    strength: 66,
    aggression: 60,
  },
  playmaker: {
    acceleration: 68,
    sprintSpeed: 66,
    positioning: 69,
    finishing: 64,
    shotPower: 67,
    longShots: 70,
    volleys: 62,
    penalties: 64,
    vision: 80,
    crossing: 76,
    freeKickAccuracy: 70,
    shortPassing: 80,
    longPassing: 77,
    curve: 74,
    agility: 74,
    balance: 74,
    reactions: 73,
    ballControl: 79,
    dribbling: 76,
    composure: 76,
    interceptions: 52,
    headingAccuracy: 48,
    defensiveAwareness: 50,
    standingTackle: 49,
    slidingTackle: 44,
    jumping: 60,
    stamina: 76,
    strength: 62,
    aggression: 62,
  },
  defender: {
    acceleration: 60,
    sprintSpeed: 64,
    positioning: 50,
    finishing: 42,
    shotPower: 52,
    longShots: 44,
    volleys: 40,
    penalties: 42,
    vision: 58,
    crossing: 50,
    freeKickAccuracy: 42,
    shortPassing: 62,
    longPassing: 60,
    curve: 46,
    agility: 58,
    balance: 60,
    reactions: 68,
    ballControl: 60,
    dribbling: 54,
    composure: 68,
    interceptions: 76,
    headingAccuracy: 72,
    defensiveAwareness: 78,
    standingTackle: 76,
    slidingTackle: 74,
    jumping: 72,
    stamina: 72,
    strength: 76,
    aggression: 74,
  },
};

const LEGACY_ATTRIBUTE_BOOSTS = {
  Pace: { acceleration: 8, sprintSpeed: 8 },
  Acceleration: { acceleration: 12 },
  Strength: { strength: 12 },
  Stamina: { stamina: 12 },
  Agility: { agility: 12 },
  Balance: { balance: 12 },
  Jumping: { jumping: 12 },
  Finishing: { finishing: 12, positioning: 6 },
  Dribbling: { dribbling: 12, ballControl: 8 },
  "First Touch": { ballControl: 12, reactions: 6 },
  "Long Shot": { longShots: 12, shotPower: 6 },
  Heading: { headingAccuracy: 12, jumping: 6 },
  "Free Kick": { freeKickAccuracy: 12, curve: 6 },
  Penalties: { penalties: 12 },
  Vision: { vision: 12 },
  Composure: { composure: 12 },
  "Decision Making": { reactions: 8, composure: 8, vision: 4 },
  Leadership: { aggression: 8, composure: 8, shortPassing: 4 },
  "Work Rate": { stamina: 10, aggression: 8 },
  Aggression: { aggression: 12 },
  Positioning: { positioning: 12, reactions: 6 },
  Tackling: { standingTackle: 10, slidingTackle: 10 },
  Interceptions: { interceptions: 12 },
  "Aerial Duels": { headingAccuracy: 8, jumping: 8, strength: 6 },
  Marking: { defensiveAwareness: 12 },
  Clearances: { defensiveAwareness: 8, strength: 6, headingAccuracy: 6 },
  "Shot Blocking": { standingTackle: 8, defensiveAwareness: 8, reactions: 6 },
  "Through Ball": { vision: 8, longPassing: 8, shortPassing: 6 },
  "Short Pass": { shortPassing: 12 },
  "Long Pass": { longPassing: 12 },
  Crossing: { crossing: 12 },
  "Set Pieces": { freeKickAccuracy: 8, crossing: 6, curve: 8 },
  "Off the Ball": { positioning: 8, reactions: 8, sprintSpeed: 4 },
  "Hold-Up Play": { strength: 8, ballControl: 8, balance: 6 },
};

const LEGACY_ATTRIBUTE_SCORE_FACTORIES = {
  Pace: (d, h) => h.pace,
  Acceleration: (d) => d.acceleration,
  Strength: (d) => d.strength,
  Stamina: (d) => d.stamina,
  Agility: (d) => d.agility,
  Balance: (d) => d.balance,
  Jumping: (d) => d.jumping,
  Finishing: (d) => average([d.finishing, d.positioning]),
  Dribbling: (d, h) => average([d.dribbling, d.ballControl, h.dribbling]),
  "First Touch": (d) => average([d.ballControl, d.reactions]),
  "Long Shot": (d) => average([d.longShots, d.shotPower]),
  Heading: (d) => average([d.headingAccuracy, d.jumping]),
  "Free Kick": (d) => average([d.freeKickAccuracy, d.curve]),
  Penalties: (d) => d.penalties,
  Vision: (d) => d.vision,
  Composure: (d) => d.composure,
  "Decision Making": (d) => average([d.reactions, d.composure, d.vision]),
  Leadership: (d) => average([d.aggression, d.composure, d.shortPassing]),
  "Work Rate": (d) => average([d.stamina, d.aggression, d.reactions]),
  Aggression: (d) => d.aggression,
  Positioning: (d) => average([d.positioning, d.reactions]),
  Tackling: (d) => average([d.standingTackle, d.slidingTackle]),
  Interceptions: (d) => d.interceptions,
  "Aerial Duels": (d) => average([d.headingAccuracy, d.jumping, d.strength]),
  Marking: (d) => d.defensiveAwareness,
  Clearances: (d) => average([d.defensiveAwareness, d.headingAccuracy, d.strength]),
  "Shot Blocking": (d) => average([d.standingTackle, d.defensiveAwareness, d.reactions]),
  "Through Ball": (d) => average([d.vision, d.longPassing, d.shortPassing]),
  "Short Pass": (d) => d.shortPassing,
  "Long Pass": (d) => d.longPassing,
  Crossing: (d) => d.crossing,
  "Set Pieces": (d) => average([d.freeKickAccuracy, d.curve, d.crossing]),
  "Off the Ball": (d) => average([d.positioning, d.reactions, d.acceleration]),
  "Hold-Up Play": (d) => average([d.strength, d.ballControl, d.balance]),
};

const POSITION_ATTRIBUTE_WEIGHTS = {
  attacker: {
    finishing: 0.17,
    positioning: 0.13,
    reactions: 0.11,
    acceleration: 0.10,
    sprintSpeed: 0.09,
    agility: 0.08,
    dribbling: 0.08,
    ballControl: 0.07,
    shotPower: 0.06,
    composure: 0.05,
    crossing: 0.02,
    shortPassing: 0.02,
    longShots: 0.01,
    headingAccuracy: 0.01,
  },
  playmaker: {
    acceleration: 0.03,
    sprintSpeed: 0.02,
    agility: 0.03,
    reactions: 0.04,
    balance: 0.02,
    crossing: 0.03,
    finishing: 0.02,
    headingAccuracy: 0.01,
    shortPassing: 0.11,
    volleys: 0.01,
    dribbling: 0.04,
    curve: 0.03,
    freeKickAccuracy: 0.02,
    longPassing: 0.10,
    ballControl: 0.07,
    shotPower: 0.02,
    jumping: 0.01,
    stamina: 0.05,
    strength: 0.02,
    longShots: 0.02,
    aggression: 0.02,
    interceptions: 0.03,
    positioning: 0.03,
    vision: 0.10,
    penalties: 0.01,
    composure: 0.04,
    defensiveAwareness: 0.03,
    standingTackle: 0.025,
    slidingTackle: 0.015,
  },
  defender: {
    acceleration: 0.02,
    sprintSpeed: 0.03,
    agility: 0.01,
    reactions: 0.03,
    balance: 0.02,
    crossing: 0.01,
    finishing: 0.005,
    headingAccuracy: 0.06,
    shortPassing: 0.03,
    volleys: 0.005,
    dribbling: 0.01,
    curve: 0.005,
    freeKickAccuracy: 0.005,
    longPassing: 0.03,
    ballControl: 0.02,
    shotPower: 0.01,
    jumping: 0.05,
    stamina: 0.07,
    strength: 0.09,
    longShots: 0.005,
    aggression: 0.07,
    interceptions: 0.09,
    positioning: 0.005,
    vision: 0.015,
    penalties: 0.005,
    composure: 0.035,
    defensiveAwareness: 0.12,
    standingTackle: 0.09,
    slidingTackle: 0.075,
  },
};

function average(values) {
  const valid = values.filter((value) => Number.isFinite(value));
  if (!valid.length) return 0;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function weightedAverage(entries) {
  const valid = entries.filter(([value, weight]) => Number.isFinite(value) && Number.isFinite(weight) && weight > 0);
  if (!valid.length) return 0;
  const totalWeight = valid.reduce((sum, [, weight]) => sum + weight, 0);
  if (!totalWeight) return 0;
  return valid.reduce((sum, [value, weight]) => sum + value * weight, 0) / totalWeight;
}

function roundStat(value) {
  return Math.max(1, Math.min(99, Math.round(value)));
}

function getEliteAdjustedAttributeValue(value) {
  const raw = clampAttributeValue(value);
  let adjusted = raw;
  if (raw >= 85) adjusted += (Math.min(raw, 89) - 84) * 0.15;
  if (raw >= 90) adjusted += (Math.min(raw, 94) - 89) * 0.35;
  if (raw >= 95) adjusted += (Math.min(raw, 99) - 94) * 0.6;
  return adjusted;
}

function getHeightBandForOverall(height) {
  const cm = parseInt(height, 10);
  if (!cm) return null;
  if (cm <= 166) return "very_short";
  if (cm <= 172) return "short";
  if (cm <= 179) return "average";
  if (cm <= 186) return "tall";
  return "very_tall";
}

function normaliseBuildForOverall(build = "") {
  return BUILD_FOR_OVERALL[build] || build || "";
}

function clampAttributeValue(value, fallback = 50) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(99, Math.round(parsed)));
}

function getEmptyAttributeRatings() {
  return ATTRIBUTE_EDIT_GROUPS.reduce((next, group) => {
    group.stats.forEach((stat) => {
      next[stat.key] = 50;
    });
    return next;
  }, {});
}

function getDefaultAttributeRatings(position = "attacker") {
  return {
    ...getEmptyAttributeRatings(),
    ...(DEFAULT_ATTRIBUTE_PROFILES[position] || DEFAULT_ATTRIBUTE_PROFILES.attacker),
  };
}

function buildAttributeRatingsFromLegacy(position = "attacker", legacyAttributes = []) {
  const ratings = getDefaultAttributeRatings(position);
  legacyAttributes.forEach((attribute) => {
    const boosts = LEGACY_ATTRIBUTE_BOOSTS[attribute];
    if (!boosts) return;
    Object.entries(boosts).forEach(([key, bonus]) => {
      ratings[key] = clampAttributeValue((ratings[key] || 50) + bonus, ratings[key] || 50);
    });
  });
  return ratings;
}

function ensureAttributeRatings(attributeRatings, position = "attacker", legacyAttributes = []) {
  const base = getDefaultAttributeRatings(position);
  const migrated = attributeRatings && typeof attributeRatings === "object"
    ? { ...base, ...attributeRatings }
    : buildAttributeRatingsFromLegacy(position, legacyAttributes);

  return Object.keys(base).reduce((next, key) => {
    next[key] = clampAttributeValue(migrated[key], base[key]);
    return next;
  }, {});
}

function getHeadlineAttributeStats(attributeRatings) {
  const ratings = ensureAttributeRatings(attributeRatings);
  return {
    pace: roundStat(weightedAverage([
      [ratings.acceleration, 0.46],
      [ratings.sprintSpeed, 0.42],
      [ratings.agility, 0.08],
      [ratings.reactions, 0.04],
    ])),
    shooting: roundStat(weightedAverage([
      [ratings.finishing, 0.32],
      [ratings.shotPower, 0.22],
      [ratings.positioning, 0.18],
      [ratings.longShots, 0.11],
      [ratings.volleys, 0.08],
      [ratings.penalties, 0.04],
      [ratings.freeKickAccuracy, 0.03],
      [ratings.curve, 0.02],
    ])),
    passing: roundStat(weightedAverage([
      [ratings.shortPassing, 0.30],
      [ratings.longPassing, 0.26],
      [ratings.vision, 0.22],
      [ratings.crossing, 0.09],
      [ratings.curve, 0.07],
      [ratings.freeKickAccuracy, 0.06],
    ])),
    dribbling: roundStat(weightedAverage([
      [ratings.dribbling, 0.30],
      [ratings.ballControl, 0.26],
      [ratings.agility, 0.18],
      [ratings.reactions, 0.12],
      [ratings.balance, 0.08],
      [ratings.composure, 0.06],
    ])),
    defending: roundStat(weightedAverage([
      [ratings.defensiveAwareness, 0.30],
      [ratings.interceptions, 0.24],
      [ratings.standingTackle, 0.22],
      [ratings.slidingTackle, 0.16],
      [ratings.headingAccuracy, 0.08],
    ])),
    physical: roundStat(weightedAverage([
      [ratings.strength, 0.34],
      [ratings.stamina, 0.28],
      [ratings.jumping, 0.20],
      [ratings.aggression, 0.18],
    ])),
  };
}

function getAttributeOverall(attributeRatings, position = "attacker") {
  const ratings = ensureAttributeRatings(attributeRatings, position);
  const weights = POSITION_ATTRIBUTE_WEIGHTS[position] || POSITION_ATTRIBUTE_WEIGHTS.attacker;
  const weighted = Object.entries(weights).reduce((sum, [key, weight]) => {
    return sum + getEliteAdjustedAttributeValue(ratings[key] || 0) * weight;
  }, 0);
  return roundStat(weighted);
}

function getAttributeContextAdjustments({ attributeRatings, height = null, build = "", position = "attacker" } = {}) {
  const ratings = ensureAttributeRatings(attributeRatings, position);
  const band = getHeightBandForOverall(height);
  const body = normaliseBuildForOverall(build);
  const adjustments = [];

  const headingScore = average([ratings.headingAccuracy, ratings.jumping]);
  const strengthScore = ratings.strength;

  if ((body === "Heavy" || body === "Well Built" || body === "Very Heavy") && strengthScore <= 55) {
    adjustments.push({ rule: "heavy_or_well_built_plus_weak", label: "heavier / well built + weak", effect: -1 });
  }

  if ((body === "Lean" || body === "Athletic") && strengthScore >= 76) {
    adjustments.push({ rule: "lean_or_athletic_plus_strong", label: "lean / athletic + strong", effect: 1 });
  }

  if ((band === "tall" || band === "very_tall") && headingScore <= 58) {
    adjustments.push({ rule: "tall_plus_bad_heading", label: "taller + bad heading", effect: -1 });
  }

  if ((band === "short" || band === "very_short") && headingScore >= 80) {
    adjustments.push({ rule: "short_plus_good_heading", label: "shorter + good heading", effect: 1 });
  }
  if ((band === "short" || band === "very_short") && strengthScore >= 78) {
    adjustments.push({ rule: "short_plus_strong", label: "shorter + strong", effect: 1 });
  }

  const total = Math.max(-2, Math.min(2, adjustments.reduce((sum, item) => sum + item.effect, 0)));
  return { total, adjustments };
}

function getLegacyAttributeScores(attributeRatings) {
  const ratings = ensureAttributeRatings(attributeRatings);
  const headlines = getHeadlineAttributeStats(ratings);
  return Object.entries(LEGACY_ATTRIBUTE_SCORE_FACTORIES).reduce((next, [label, calc]) => {
    next[label] = roundStat(calc(ratings, headlines));
    return next;
  }, {});
}

function getPlaymakerSubtype(attributeRatings) {
  const ratings = ensureAttributeRatings(attributeRatings, "playmaker");
  const playmakingCore = weightedAverage([
    [ratings.shortPassing, 0.26],
    [ratings.longPassing, 0.22],
    [ratings.vision, 0.22],
    [ratings.ballControl, 0.14],
    [ratings.composure, 0.10],
    [ratings.reactions, 0.06],
  ]);
  if (playmakingCore < 75) return null;

  const attackingImpact = weightedAverage([
    [ratings.finishing, 0.20],
    [ratings.positioning, 0.18],
    [ratings.shotPower, 0.16],
    [ratings.longShots, 0.12],
    [ratings.acceleration, 0.12],
    [ratings.sprintSpeed, 0.10],
    [ratings.dribbling, 0.12],
  ]);
  const defensiveImpact = weightedAverage([
    [ratings.interceptions, 0.25],
    [ratings.defensiveAwareness, 0.22],
    [ratings.standingTackle, 0.18],
    [ratings.slidingTackle, 0.10],
    [ratings.stamina, 0.15],
    [ratings.aggression, 0.10],
  ]);

  if (attackingImpact >= 80 && defensiveImpact >= 76) return "Box-to-Box";
  if (attackingImpact - defensiveImpact >= 8) return "Attacking Playmaker";
  if (defensiveImpact - attackingImpact >= 8) return "Defensive Playmaker";
  return "Balanced Playmaker";
}

function getKnownForAttributes(attributeRatings, limit = 6, position = "attacker") {
  const scores = getLegacyAttributeScores(attributeRatings);
  const labels = Object.entries(scores)
    .filter(([, score]) => score >= 80)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label, score]) => score >= 90 ? `Elite ${label}` : label);
  const subtype = position === "playmaker" ? getPlaymakerSubtype(attributeRatings) : null;
  if (!subtype) return labels;
  return [subtype, ...labels.filter((label) => label !== subtype)].slice(0, limit);
}

function getCardTier(overall) {
  if (overall >= 75) return "gold";
  if (overall >= 65) return "silver";
  return "bronze";
}

function getHeadlineCodeValuePairs(headlines) {
  return [
    { code: "PAC", value: headlines.pace },
    { code: "SHO", value: headlines.shooting },
    { code: "PAS", value: headlines.passing },
    { code: "DRI", value: headlines.dribbling },
    { code: "DEF", value: headlines.defending },
    { code: "PHY", value: headlines.physical },
  ];
}

function getPlayerAttributeMode(player = {}) {
  if (player?.attributeMode === "advanced" || player?.attributeMode === "basic" || player?.attributeMode === "none") {
    return player.attributeMode;
  }
  if (player?.attributeRatings && typeof player.attributeRatings === "object") return "advanced";
  if ((player?.attributes && player.attributes.length) || (player?.negativeAttributes && player.negativeAttributes.length)) return "basic";
  return "none";
}

function getAttributeSummary({ attributeRatings, defaultPosition = "attacker", attributes = [], height = null, build = "" } = {}) {
  const ratings = ensureAttributeRatings(attributeRatings, defaultPosition, attributes);
  const headlines = getHeadlineAttributeStats(ratings);
  const baseOverall = getAttributeOverall(ratings, defaultPosition);
  const context = getAttributeContextAdjustments({ attributeRatings: ratings, height, build, position: defaultPosition });
  const overall = roundStat(baseOverall + context.total);
  const knownFor = getKnownForAttributes(ratings, 6, defaultPosition);

  return {
    ratings,
    headlines,
    headlinePairs: getHeadlineCodeValuePairs(headlines),
    baseOverall,
    overall,
    tier: getCardTier(overall),
    knownFor,
    contextAdjustments: context.adjustments,
    contextAdjustmentTotal: context.total,
  };
}

function normalisePlayerRecord(player) {
  const attributeMode = getPlayerAttributeMode(player);
  if (attributeMode === "basic") {
    return {
      ...player,
      attributeMode,
      attributeRatings: player?.attributeRatings || null,
      attributeOverall: null,
      headlineStats: null,
      attributeCardTier: null,
      attributes: Array.isArray(player?.attributes) ? player.attributes : [],
      negativeAttributes: Array.isArray(player?.negativeAttributes) ? player.negativeAttributes : [],
    };
  }
  if (attributeMode === "none") {
    return {
      ...player,
      attributeMode,
      attributeRatings: player?.attributeRatings || null,
      attributeOverall: null,
      headlineStats: null,
      attributeCardTier: null,
      attributes: [],
      negativeAttributes: [],
    };
  }

  const summary = getAttributeSummary({
    attributeRatings: player?.attributeRatings,
    defaultPosition: player?.defaultPosition || "attacker",
    attributes: player?.attributes || [],
    height: player?.height ?? null,
    build: player?.build || "",
  });

  return {
    ...player,
    attributeMode,
    attributeRatings: summary.ratings,
    attributeOverall: summary.overall,
    headlineStats: summary.headlines,
    attributeCardTier: summary.tier,
    attributes: summary.knownFor,
    negativeAttributes: [],
  };
}

function normalisePlayers(players = []) {
  return players.map((player) => normalisePlayerRecord(player));
}

function getAttributeFillColor(value) {
  const clamped = clampAttributeValue(value);
  const hue = Math.round((clamped / 100) * 120);
  return `hsl(${hue} 82% 50%)`;
}

export {
  ATTRIBUTE_EDIT_GROUPS,
  ATTRIBUTE_EDITOR_SECTIONS,
  ATTRIBUTE_HEADLINE_ORDER,
  clampAttributeValue,
  ensureAttributeRatings,
  getHeadlineAttributeStats,
  getAttributeOverall,
  getKnownForAttributes,
  getCardTier,
  getPlayerAttributeMode,
  getAttributeSummary,
  normalisePlayerRecord,
  normalisePlayers,
  getAttributeFillColor,
};

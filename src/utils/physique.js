import { pickStable } from './stableText';
import { ensureAttributeRatings, getHeadlineAttributeStats } from './playerAttributes';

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
  short: "on the shorter side",
  average: "average height",
  tall: "tall",
  very_tall: "very tall",
};

const BUILD_OPTIONS = [
  { value: "Lean", label: "Lean", desc: "Thin / skinny." },
  { value: "Athletic", label: "Athletic", desc: "Slim frame with some muscle." },
  { value: "Normal", label: "Normal", desc: "Neither skinny, muscular, nor heavy." },
  { value: "Well Built", label: "Well Built", desc: "Clearly muscular and strong." },
  { value: "Heavy", label: "Heavy", desc: "Carries weight and uses size, not fat." },
  { value: "Very Heavy", label: "Very Heavy", desc: "Fat / clearly overweight." },
];

const BUILD_NORMALISATION = {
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

function normalizeBuildLabel(build = "") {
  return BUILD_NORMALISATION[build] || build || "";
}

function getPhysicalProfile({ height, build, age, pos = "attacker", keywords = "", attributeRatings = null } = {}) {
  const normalizedBuild = normalizeBuildLabel(build);
  const band = height ? getHeightBand(height) : null;
  const text = (keywords || "").toLowerCase();
  const ratings = attributeRatings ? ensureAttributeRatings(attributeRatings, pos, []) : null;
  const headlines = ratings ? getHeadlineAttributeStats(ratings) : null;

  const pace = headlines?.pace ?? null;
  const physical = headlines?.physical ?? null;
  const strength = ratings?.strength ?? null;
  const stamina = ratings?.stamina ?? null;
  const agility = ratings?.agility ?? null;

  const young = age != null && age <= 23;
  const older = age != null && age >= 35;
  const veteran = age != null && age >= 41;

  const notes = {
    aggressive: /physical|strong|battl|aggressive|tough|hard|muscl|power|bully|put himself|imposing|duel|weight well|used (his|her|their|my) weight|threw (his|her|their|my) weight around|pinned (him|her|them|me)|rolled defenders?/.test(text),
    skillful: /skill|dribbl|flair|outside of the boot|tricky|technical|tidy|composed|close control/.test(text),
    presser: /press|work rate|worked hard|grafted|ran|covering ground|tireless|engine/.test(text),
    slowing: /slow|sluggish|heavy legs|old legs|age caught up|faded|ran out of steam|tired|gassed|legs have gone|looked leggy|looked heavy/.test(text),
    rapid: /quick|rapid|sharp|burst|pace|burned past|got in behind|still quick|still rapid|still has pace|still has wheels|rolled back the years|surprisingly quick/.test(text),
    frail: /frail|lightweight|weak in the duel|muscled off|bullied|got shoved off|eased off the ball/.test(text),
  };

  return {
    build: normalizedBuild,
    band,
    ratings,
    headlines,
    pace,
    physical,
    strength,
    stamina,
    agility,
    young,
    older,
    veteran,
    notes,
    flags: {
      leanFrail:
        normalizedBuild === "Lean" &&
        older &&
        ((strength != null && strength <= 58) || notes.frail),
      athleticMobile:
        normalizedBuild === "Athletic" &&
        ((pace != null && pace >= 70) || (stamina != null && stamina >= 72) || notes.presser),
      wellBuiltStrong:
        normalizedBuild === "Well Built" &&
        ((strength != null && strength >= 76) || (physical != null && physical >= 74)),
      heavyAdvantage:
        (normalizedBuild === "Heavy" || normalizedBuild === "Very Heavy") &&
        young &&
        (pace != null && pace >= 70) &&
        (strength != null && strength >= 72),
      heavyBurden:
        (normalizedBuild === "Heavy" || normalizedBuild === "Very Heavy") &&
        older &&
        ((pace != null && pace <= 63) || notes.slowing),
      olderStillRapid:
        older &&
        (pace != null && pace >= 70),
      veryHeavy:
        normalizedBuild === "Very Heavy",
    },
  };
}

function getPhysiqueDesc(height, build, age, pos, keywords, attributeRatings = null) {
  const profile = getPhysicalProfile({ height, build, age, pos, keywords, attributeRatings });
  const { band, build: normalizedBuild, young, older, veteran, pace, strength, notes, flags } = profile;
  let pickCount = 0;
  const rng = (arr) => pickStable(arr, "physique", height, normalizedBuild, age, pos, keywords, pace, strength, pickCount++);

  if (!normalizedBuild && !band && age == null) return null;

  if (flags.leanFrail) {
    return rng([
      "Lean and on the frailer side physically - older legs and limited strength can leave them vulnerable in duels if the game gets rough.",
      "A lean frame at this age can make the physical side look a touch fragile - not someone who wants the game to become a wrestling match.",
    ]);
  }
  if (flags.heavyAdvantage) {
    return rng([
      "Carries the weight well - strong enough to pin people and still quick enough to make it an advantage rather than a burden.",
      "Uses the extra size brilliantly - there is real weight behind the game, but enough speed to stop it ever looking clumsy.",
    ]);
  }
  if (flags.heavyBurden) {
    return rng([
      "Carries useful weight, but age and reduced pace can make the frame harder to manage over the course of a game.",
      "There is still substance there, but older legs and extra weight can make the mobility side of the game a tougher ask now.",
    ]);
  }
  if (flags.olderStillRapid) {
    return rng([
      "Still has surprisingly good pace for the age - the legs are holding up far better than you would expect.",
      "For someone of that age, the speed is genuinely impressive - still gets around the pitch with more zip than most.",
    ]);
  }

  if (normalizedBuild === "Lean") {
    if (notes.skillful || (pace != null && pace >= 72)) {
      return rng([
        "Lean and light on the feet - the frame suits a mobile, technical game.",
        "A skinny build but quick across the ground - difficult to catch cleanly when the touches are sharp.",
      ]);
    }
    return rng([
      "Lean in build - more about movement and timing than winning people over with raw force.",
      "A skinny frame that lends itself to mobility rather than shoulder-to-shoulder battles.",
    ]);
  }

  if (normalizedBuild === "Athletic") {
    return rng([
      "Athletic in the truest sense - slim but with enough muscle to move well and cope physically.",
      "An athletic frame that balances mobility with enough strength to hold up in the contact.",
    ]);
  }

  if (normalizedBuild === "Normal") {
    if (band === "very_tall" || band === "tall") {
      return rng([
        "A fairly normal build, but the height still gives them something to work with in the air.",
        "Nothing extreme about the frame, though the height does naturally make them more awkward to play against.",
      ]);
    }
    return null;
  }

  if (normalizedBuild === "Well Built") {
    return rng([
      "Well built and clearly muscular - the strength side of the game is a genuine asset.",
      "A muscular frame that gives them real presence without sacrificing too much mobility.",
    ]);
  }

  if (normalizedBuild === "Heavy") {
    if (young && (pace != null && pace >= 68)) {
      return rng([
        "Heavy set but not cumbersome - there is useful size there and enough mobility to make it work.",
        "Carries some weight, though in a positive way - sturdy rather than sluggish.",
      ]);
    }
    return rng([
      "A heavier frame that gives them something to lean on physically - more robust than agile.",
      "Carries a bit of weight, but not in a bad way - there is substance there to use in contact.",
    ]);
  }

  if (normalizedBuild === "Very Heavy") {
    if (veteran) {
      return rng([
        "Very heavy now, and with the years on top of that the body can clearly become part of the challenge.",
        "A very heavy frame that takes managing, especially at this age when the recovery and mobility side gets tougher.",
      ]);
    }
    return rng([
      "A very heavy frame that can be useful in contact, though it does put pressure on the mobility side of the game.",
      "Clearly carrying too much weight - there is size to use, but it can also hold back the sharper parts of the game.",
    ]);
  }

  if (older && pace != null && pace >= 70) {
    return "Still moving very well for the age - the pace is a real credit to them.";
  }

  return null;
}

function getPhysiqueMatchLine({ height, build, ageAtGame, pos, attributeRatings, notes = "", gameIndex = 0, goals = 0, assists = 0 } = {}) {
  const profile = getPhysicalProfile({ height, build, age: ageAtGame, pos, keywords: notes, attributeRatings });
  const { build: normalizedBuild, flags, notes: noteFlags } = profile;
  const gi = (goals || 0) + (assists || 0);

  if (!normalizedBuild && !profile.band) return null;
  if (gameIndex % 4 !== 0 && gameIndex % 7 !== 0 && gi === 0 && !noteFlags.slowing && !noteFlags.rapid) return null;

  if (flags.leanFrail)
    return "The lean frame looked a bit frail in the physical moments - exactly the sort of game where age and limited strength can catch up with a player.";
  if (flags.heavyAdvantage && (gi > 0 || noteFlags.aggressive || noteFlags.rapid))
    return "Used the weight brilliantly - strong enough to bounce people and still quick enough to make the frame work in their favour.";
  if (flags.heavyBurden)
    return "The extra weight looked more of a burden than a weapon tonight - older legs and reduced mobility made the frame harder to carry.";
  if (flags.olderStillRapid && (noteFlags.rapid || gi > 0))
    return `For ${ageAtGame}, the pace on show was genuinely impressive - the legs are still giving them something others that age usually lose.`;
  if (normalizedBuild === "Well Built" && noteFlags.aggressive)
    return "The well-built frame helped in the duels - there was real strength behind the performance.";
  if (normalizedBuild === "Athletic" && noteFlags.presser)
    return "The athletic frame suited the game well - covered ground easily and still had enough about them in the contact.";
  if (normalizedBuild === "Very Heavy" && noteFlags.slowing)
    return "The very heavy frame looked hard to manage tonight - mobility and recovery were clearly being tested.";
  return null;
}

export {
  BUILD_OPTIONS,
  getHeightBand,
  HEIGHT_LABELS,
  normalizeBuildLabel,
  getPhysicalProfile,
  getPhysiqueDesc,
  getPhysiqueMatchLine,
};

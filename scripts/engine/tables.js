// Tides of Battle - rule tables (DESIGN.md). Plain data, no Foundry code.

/** HP brackets: [soldiers in bracket, militia per 1 HP]. First 20 at 1/2, 21-100 at 1/4, 101-500 at 1/6, 501+ at 1/10. */
export const HP_BRACKETS = [[20, 2], [80, 4], [400, 6], [Infinity, 10]];

/** Morale brackets: [points in bracket, points per 1 Morale]. First 5 at 1, 6-15 at 1/4, 16-65 at 1/25, 66+ at 1/200. */
export const MORALE_BRACKETS = [[5, 1], [10, 4], [50, 25], [Infinity, 200]];

/** Troop tiers: militia equivalents (for HP) and troops per Morale point. */
export const TROOPS = {
  untrained: { equivalents: 1, perMoralePoint: 5 },
  trained: { equivalents: 2, perMoralePoint: 3 },
  specialist: { equivalents: 4, perMoralePoint: 2 }
};

/** Specialist kinds. A kind's bonus counts once, however many there are. */
export const SPECIALISTS = {
  cavalry: { label: "Cavalry", hpRoll: 2, moraleRoll: 0, pursuit: false },
  mages: { label: "Mages", hpRoll: 1, moraleRoll: 1, weather: true },
  archers: { label: "Archers", hpRoll: 1, moraleRoll: 0, weather: true },
  engineers: { label: "Siege engineers", hpRoll: 1, moraleRoll: 0 },
  healers: { label: "Healers / priests", hpRoll: 0, moraleRoll: 0, healOnce: 1 }
};

/** Starting Morale: what they fight for, and their condition. */
export const SITUATION = {
  homes: { label: "Defending their homes and families", morale: 2, group: "cause" },
  sacred: { label: "A sacred cause or sworn oath", morale: 1, group: "cause" },
  paid: { label: "Paid mercenaries / raiders after plunder", morale: 0, group: "cause" },
  conscripts: { label: "Pressed conscripts, slaves, unwilling levies", morale: -1, group: "cause" },
  unpaid: { label: "Mercenaries whose pay is late", morale: -2, group: "cause" },
  supplied: { label: "Well supplied", morale: 0, group: "supply" },
  shortRations: { label: "Short rations", morale: -1, group: "supply" },
  starving: { label: "Starving", morale: -2, group: "supply" },
  exhausted: { label: "Exhausted (forced march, no sleep)", morale: -1, group: "condition" },
  recentVictory: { label: "A recent victory", morale: 1, group: "condition" },
  recentDefeat: { label: "A recent defeat", morale: -1, group: "condition" }
};

/** Preparation before the battle. No limit on the total. Stone walls replace the palisade. */
export const PREPARATION = {
  builtPalisade: { label: "Built a palisade / ditch", morale: 1 },
  builtStoneWalls: { label: "Built stone walls", morale: 2, replaces: "builtPalisade" },
  stockpiled: { label: "Stockpiled food and water", morale: 1 },
  drilled: { label: "Drilled the militia", morale: 1 },
  scouted: { label: "Scouted the enemy", morale: 1 },
  evacuated: { label: "Evacuated the civilians", morale: 1 },
  rites: { label: "Rites or blessings before battle", morale: 1 }
  // A rousing speech is entered separately as 0, 1 or 2 (army.speech).
};

/** Defences: defender only. Stone walls replace the palisade. */
export const DEFENCES = {
  palisade: { label: "Palisade / ditch", hpRoll: 2, moraleRoll: 0, wall: true },
  stoneWalls: { label: "Stone walls", hpRoll: 4, moraleRoll: 0, wall: true, replaces: "palisade" },
  gatehouse: { label: "Gatehouse / towers", hpRoll: 1, moraleRoll: 1 },
  keep: { label: "Keep or fortified refuge", hpRoll: 0, moraleRoll: 2 },
  temple: { label: "Temple / shrine", hpRoll: 0, moraleRoll: 1 }
};

/** Optional army traits. */
export const TRAITS = {
  mindless: { label: "Mindless (no Morale; undead rules)" },
  terrifying: { label: "Terrifying (+2 to its Morale rolls)", moraleRoll: 2 },
  disciplined: { label: "Disciplined (+1 to Morale rolls)", moraleRoll: 1 },
  fanatical: { label: "Fanatical (ignores the half-HP double Morale loss)" },
  skittish: { label: "Skittish (first lost Morale contest costs 2)" }
};

/** Outnumbering bonus on the HP contest, by head count ratio. */
export const OUTNUMBERING = [[10, 4], [5, 3], [3, 2], [2, 1]];

export const MIN_STARTING_MORALE = 3;
export const BONUS_GAP_CAP = 8;
export const DETACHMENT_DC = 14;
export const STANDARD_BONUS = 1;

/** What players see of the enemy (draft thresholds, PLAN.md section 4). Fraction left -> word. */
export const DESCRIPTORS = {
  morale: [[0.75, "Steady"], [0.5, "Shaken"], [0.25, "Wavering"], [0, "Breaking"]],
  hp: [[0.75, "Strong"], [0.5, "Bloodied"], [0.25, "Battered"], [0, "Crumbling"]],
  undeadMorale: "Relentless"
};

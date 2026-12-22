// Tides of Battle - building an army: HP, Morale, and roll bonuses. Plain JavaScript, no Foundry code.
import {
  HP_BRACKETS, MORALE_BRACKETS, TROOPS, SPECIALISTS, SITUATION, PREPARATION, DEFENCES, TRAITS,
  OUTNUMBERING, MIN_STARTING_MORALE, STANDARD_BONUS, DESCRIPTORS
} from "./tables.js";

/** Apply brackets to an amount; returns the unrounded total. */
export function bracketTotal(amount, brackets) {
  let total = 0, left = Math.max(0, amount);
  for (const [width, rate] of brackets) {
    const take = Math.min(left, width);
    total += take / rate;
    left -= take;
    if (left <= 0) break;
  }
  return total;
}

const n = v => Math.max(0, Math.floor(Number(v) || 0));
const specialistCount = troops => (troops.specialists ?? []).reduce((s, sp) => s + n(sp.count), 0);

/** Soldiers by head. */
export function headCount(troops = {}) {
  return n(troops.untrained) + n(troops.trained) + specialistCount(troops);
}

/** Militia equivalents: untrained 1, trained 2, each specialist 4. */
export function militiaEquivalents(troops = {}) {
  return n(troops.untrained) * TROOPS.untrained.equivalents
    + n(troops.trained) * TROOPS.trained.equivalents
    + specialistCount(troops) * TROOPS.specialist.equivalents;
}

/** Two sets of troops added together (specialists matched by kind). */
export function mergeTroops(a = {}, b = {}) {
  const spec = new Map();
  for (const s of [...(a.specialists ?? []), ...(b.specialists ?? [])]) spec.set(s.kind, (spec.get(s.kind) ?? 0) + n(s.count));
  return {
    untrained: n(a.untrained) + n(b.untrained),
    trained: n(a.trained) + n(b.trained),
    specialists: [...spec].filter(([, count]) => count > 0).map(([kind, count]) => ({ kind, count }))
  };
}

/** Army HP from the HP brackets (rounded down). */
export function armyHP(troops) {
  return Math.floor(bracketTotal(militiaEquivalents(troops), HP_BRACKETS));
}

/** Morale points: untrained 1 per 5, trained 1 per 3, specialists 1 per 2. */
export function moralePoints(troops = {}) {
  return n(troops.untrained) / TROOPS.untrained.perMoralePoint
    + n(troops.trained) / TROOPS.trained.perMoralePoint
    + specialistCount(troops) / TROOPS.specialist.perMoralePoint;
}

/** Morale from troops alone (Morale brackets, rounded down). */
export function troopMorale(troops) {
  return Math.floor(bracketTotal(moralePoints(troops), MORALE_BRACKETS));
}

export const isMindless = army => army.kind === "undead" || (army.traits ?? []).includes("mindless");

/** Starting Morale with a breakdown. Undead / mindless armies have none (null). */
export function startingMorale(army) {
  if (isMindless(army)) return { total: null, parts: [] };
  const parts = [{ label: "Troops", value: troopMorale(army.troops) }];
  for (const id of army.situation ?? []) {
    const s = SITUATION[id];
    if (s && s.morale) parts.push({ label: s.label, value: s.morale });
  }
  const prep = new Set(army.preparation ?? []);
  for (const id of prep) {
    const p = PREPARATION[id];
    if (!p) continue;
    if (id === "builtPalisade" && prep.has("builtStoneWalls")) continue; // replaced
    parts.push({ label: p.label, value: p.morale });
  }
  const speech = Math.min(2, n(army.speech));
  if (speech) parts.push({ label: "A rousing speech", value: speech });
  let total = parts.reduce((s, p) => s + p.value, 0);
  if (total < MIN_STARTING_MORALE) {
    parts.push({ label: `Minimum ${MIN_STARTING_MORALE}`, value: MIN_STARTING_MORALE - total });
    total = MIN_STARTING_MORALE;
  }
  return { total, parts };
}

/** Defences that count (stone walls replace a palisade). Defender only. */
export function activeDefences(army) {
  if (!army.isDefender) return [];
  const set = new Set(army.defences ?? []);
  if (set.has("stoneWalls")) set.delete("palisade");
  for (const id of army.lostDefences ?? []) set.delete(id);
  for (const id of army.suppressedDefences ?? []) set.delete(id);
  return [...set].filter(id => DEFENCES[id]);
}

export const hasWalls = army => (army.defences ?? []).some(id => DEFENCES[id]?.wall) && army.isDefender;

/** Outnumbering bonus for `army` against `other`, by head count. */
export function outnumberingBonus(army, other) {
  const a = headCount(army.troops), b = headCount(other.troops);
  if (!b) return a ? OUTNUMBERING[0][1] : 0;
  const ratio = a / b;
  for (const [atLeast, bonus] of OUTNUMBERING) if (ratio >= atLeast) return bonus;
  return 0;
}

/** Trained militia bonus: +1 if at least a third of the army's militia equivalents, +2 if at least two thirds. */
export function trainedBonus(troops) {
  const eq = militiaEquivalents(troops);
  if (!eq) return 0;
  const share = (n(troops.trained) * TROOPS.trained.equivalents) / eq;
  return share >= 2 / 3 ? 2 : share >= 1 / 3 ? 1 : 0;
}

function specialistKinds(army) {
  const kinds = new Set();
  for (const sp of army.troops?.specialists ?? []) if (n(sp.count) > 0 && SPECIALISTS[sp.kind]) kinds.add(sp.kind);
  return [...kinds];
}

/** HP-contest bonus for `army` against `other`, with a breakdown. `mods` are temporary modifiers from encounters. */
export function hpRollBonus(army, other, { weather = false } = {}) {
  const parts = [];
  const tb = trainedBonus(army.troops);
  if (tb) parts.push({ label: "Trained militia", value: tb });
  for (const kind of specialistKinds(army)) {
    const sp = SPECIALISTS[kind];
    if (weather && sp.weather) continue;
    if (sp.hpRoll) parts.push({ label: sp.label, value: sp.hpRoll });
  }
  for (const id of activeDefences(army)) if (DEFENCES[id].hpRoll) parts.push({ label: DEFENCES[id].label, value: DEFENCES[id].hpRoll });
  const ob = outnumberingBonus(army, other);
  if (ob) parts.push({ label: "Outnumbering", value: ob });
  for (const m of army.mods ?? []) if (m.hpRoll) parts.push({ label: m.label, value: m.hpRoll });
  return { total: parts.reduce((s, p) => s + p.value, 0), parts };
}

/** Morale-contest bonus for `army`, with a breakdown. */
export function moraleRollBonus(army, { weather = false } = {}) {
  const parts = [];
  const c = army.commander;
  if (c && c.status === "active" && Number(c.cha)) parts.push({ label: `Commander (${c.name || "commander"})`, value: Number(c.cha) });
  for (const id of activeDefences(army)) if (DEFENCES[id].moraleRoll) parts.push({ label: DEFENCES[id].label, value: DEFENCES[id].moraleRoll });
  for (const kind of specialistKinds(army)) {
    const sp = SPECIALISTS[kind];
    if (weather && sp.weather) continue;
    if (sp.moraleRoll) parts.push({ label: sp.label, value: sp.moraleRoll });
  }
  if (army.standard) parts.push({ label: "Standard flying", value: STANDARD_BONUS });
  for (const id of army.traits ?? []) if (TRAITS[id]?.moraleRoll) parts.push({ label: TRAITS[id].label.split(" (")[0], value: TRAITS[id].moraleRoll });
  for (const m of army.mods ?? []) if (m.moraleRoll) parts.push({ label: m.label, value: m.moraleRoll });
  return { total: parts.reduce((s, p) => s + p.value, 0), parts };
}

/**
 * Turn a GM's army description into a ready-to-fight army record.
 * Input: { name, kind: "living"|"undead", isDefender, troops: {untrained, trained, specialists:[{kind,count}]},
 *          situation:[], preparation:[], speech, defences:[], traits:[], commander:{name, cha}, officers:[{name, bonus, isCommander}],
 *          necromancers }
 */
export function buildArmy(input) {
  const army = structuredClone(input);
  army.kind = army.kind === "undead" ? "undead" : "living";
  army.troops = { untrained: n(army.troops?.untrained), trained: n(army.troops?.trained), specialists: (army.troops?.specialists ?? []).map(s => ({ kind: s.kind, count: n(s.count) })) };
  army.hp0 = army.hp = armyHP(army.troops);
  const m = startingMorale(army);
  army.morale0 = army.morale = m.total;
  army.moraleParts = m.parts;
  army.standard = army.standard !== false && !isMindless(army);
  army.commander = army.commander ? { name: army.commander.name ?? "", cha: Number(army.commander.cha) || 0, status: "active" } : null;
  army.officers = (army.officers ?? []).map((o, i) => ({ id: o.id ?? `officer${i + 1}`, name: o.name ?? `Officer ${i + 1}`, bonus: Math.max(1, Math.min(5, Number(o.bonus) || 1)), isCommander: !!o.isCommander, status: "ready" }));
  const necro = n(army.necromancers);
  army.necromancers = army.kind === "undead" ? { start: necro, alive: necro } : null;
  army.lostMoraleContests = 0;
  army.hpLostSinceRising = 0;
  army.lostDefences = [];
  army.suppressedDefences = [];
  army.mods = [];
  army.healUsed = false;
  return army;
}

/** Word players see for a side (the GM sees numbers). */
export function describe(army) {
  const pick = (frac, table) => { for (const [atLeast, word] of table) if (frac > atLeast) return word; return table[table.length - 1][1]; };
  const hp = pick(army.hp0 ? army.hp / army.hp0 : 0, DESCRIPTORS.hp);
  const morale = army.morale == null ? DESCRIPTORS.undeadMorale : pick(army.morale0 ? army.morale / army.morale0 : 0, DESCRIPTORS.morale);
  return { hp, morale };
}

/** Rough soldiers lost: HP lost x militia equivalents per HP, converted back to heads. */
export function casualties(army) {
  const lost = Math.max(0, army.hp0 - Math.max(0, army.hp));
  if (!army.hp0) return 0;
  const heads = headCount(army.troops), eq = militiaEquivalents(army.troops);
  return Math.round(lost * (eq / army.hp0) * (heads / (eq || 1)));
}

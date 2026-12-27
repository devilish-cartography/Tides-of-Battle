// Tides of Battle - the battle itself: Clash, encounters, travel, detachments, undead, end of round.
// Plain JavaScript, no Foundry code. Every function changes the battle object it is given and writes to battle.ledger.
// Dice are never rolled here: the caller passes the d20 results (Foundry Rolls in the module, random numbers in tests).
import { buildArmy, hpRollBonus, moraleRollBonus, isMindless, hasWalls, activeDefences, mergeTroops, armyHP, troopMorale } from "./army.js";
import { KIND_WEIGHTS, defOf, poolDefs, effectTarget, hasEffects, EFFECT_KEYS } from "./encounters.js";
import { BONUS_GAP_CAP, DETACHMENT_DC } from "./tables.js";

export const SIDES = ["us", "them"];
const other = side => (side === "us" ? "them" : "us");

/** Start a battle. `us` is the party's army, `them` the enemy. Either may be the defender (isDefender). */
export function createBattle({ name = "Battle", us, them, weights, pool = null, customDefs = null } = {}) {
  const b = {
    version: 1,
    name,
    round: 1,
    ended: null,
    sides: { us: buildArmy({ name: "Our army", ...us }), them: buildArmy({ name: "The enemy", ...them }) },
    encounters: [],
    parties: [{ id: "party", name: "The party", target: null, travel: 0 }],
    lull: false,
    weatherUntil: 0,
    siegeEngine: true,
    siegeEngineDownUntil: 0,
    noRiseForever: false,
    noRiseUntil: 0,
    weights: { ...KIND_WEIGHTS, ...(weights ?? {}) },
    nextUid: 1,
    // The encounter set: ids it draws from (null = every built-in), and copies of its custom encounters.
    pool: Array.isArray(pool) ? [...pool] : null,
    customDefs: customDefs ? JSON.parse(JSON.stringify(customDefs)) : {},
    ledger: []
  };
  log(b, `Battle begins: ${b.sides.us.name} (HP ${b.sides.us.hp}, Morale ${fmtM(b.sides.us.morale)}) against ${b.sides.them.name} (HP ${b.sides.them.hp}, Morale ${fmtM(b.sides.them.morale)}).`);
  return b;
}

const fmtM = m => (m == null ? "none" : m);

export function log(b, text, data) {
  b.ledger.push({ round: b.round, text, ...(data ? { data } : {}) });
}

/**
 * News for the chat card: what happened, in a form the module can word safely for players.
 * Collected only while b.news is an array (the caller sets b.news = [] before a change and takes it after).
 */
export function news(b, item) {
  if (Array.isArray(b.news)) b.news.push(item);
}

// ---------------------------------------------------------------- HP and Morale changes

/** Change HP (negative = loss). Living HP lost by "us" is remembered for The Fallen Rise. */
export function changeHP(b, side, amount, why) {
  const a = b.sides[side];
  if (!amount) return 0;
  const before = a.hp;
  a.hp = Math.max(0, a.hp + amount);
  if (amount > 0 && a.hp > a.hp0) a.hp0 = a.hp; // reinforcements raise the pool
  const delta = a.hp - before;
  if (delta < 0 && side === "us" && !isMindless(a)) a.hpLostSinceRising += -delta;
  log(b, `${a.name} ${delta >= 0 ? "+" : ""}${delta} HP (${why}) -> ${a.hp}`);
  checkEnd(b);
  return delta;
}

/** Change Morale. Gains never go above starting Morale. Armies with no Morale ignore this. */
export function changeMorale(b, side, amount, why) {
  const a = b.sides[side];
  if (a.morale == null || !amount) return 0;
  const before = a.morale;
  a.morale = Math.max(0, Math.min(a.morale0, a.morale + amount));
  const delta = a.morale - before;
  log(b, `${a.name} ${delta >= 0 ? "+" : ""}${delta} Morale (${why}${delta !== amount ? `, capped` : ""}) -> ${a.morale}`);
  checkEnd(b);
  return delta;
}

/** Sets b.ended when a side is destroyed (HP 0) or breaks (Morale 0). */
export function checkEnd(b) {
  if (b.ended) return b.ended;
  const out = {};
  for (const s of SIDES) {
    const a = b.sides[s];
    if (a.hp <= 0) out[s] = "destroyed";
    else if (a.morale != null && a.morale <= 0) out[s] = "broke";
  }
  if (out.us && out.them) b.ended = { winner: null, how: `both sides ${out.us === out.them ? out.us : "fell"}` };
  else if (out.them) b.ended = { winner: "us", how: `${b.sides.them.name} ${out.them}` };
  else if (out.us) b.ended = { winner: "them", how: `${b.sides.us.name} ${out.us}` };
  if (b.ended) log(b, `The battle is over: ${b.ended.how}.`);
  return b.ended;
}

// ---------------------------------------------------------------- the Clash

/** Bonuses for both sides this round, after the +8 gap cap. */
export function clashBonuses(b) {
  const weather = b.round <= b.weatherUntil;
  const { us, them } = b.sides;
  const hp = { us: hpRollBonus(us, them, { weather }), them: hpRollBonus(them, us, { weather }) };
  const morale = { us: moraleRollBonus(us, { weather }), them: moraleRollBonus(them, { weather }) };
  for (const pair of [hp, morale]) {
    const gap = pair.us.total - pair.them.total;
    pair.us.counted = pair.us.total; pair.them.counted = pair.them.total;
    if (gap > BONUS_GAP_CAP) pair.us.counted = pair.them.total + BONUS_GAP_CAP;
    if (-gap > BONUS_GAP_CAP) pair.them.counted = pair.us.total + BONUS_GAP_CAP;
  }
  return { hp, morale };
}

/** HP lost by `side` when it loses the HP contest. Undead: 2 while a necromancer lives, 3 after. */
export function hpLossFor(army) {
  if (army.kind !== "undead") return 1;
  return army.necromancers && army.necromancers.alive > 0 ? 2 : 3;
}

/** Morale lost by `side` when it loses the Morale contest. */
export function moraleLossFor(army) {
  const traits = army.traits ?? [];
  let loss = 1;
  if (army.hp <= army.hp0 / 2 && !traits.includes("fanatical")) loss = 2;
  if (traits.includes("skittish") && army.lostMoraleContests === 0) loss = Math.max(loss, 2);
  return loss;
}

/**
 * Resolve one Clash. rolls = { hp: {us, them}, morale: {us, them} } - the natural d20 results.
 * Returns a summary for the chat card. Does nothing (skipped) during a lull or after the battle has ended.
 */
export function clash(b, rolls) {
  if (b.ended) return { skipped: "ended" };
  if (b.lull) {
    b.lull = false;
    log(b, "A lull in the fighting: no Clash this round.");
    return { skipped: "lull" };
  }
  const bonus = clashBonuses(b);
  const result = { round: b.round, hp: {}, morale: {} };
  for (const [kind, key] of [["hp", "hp"], ["morale", "morale"]]) {
    const u = rolls[key].us + bonus[key].us.counted, t = rolls[key].them + bonus[key].them.counted;
    result[kind] = { rolls: { ...rolls[key] }, bonus: { us: bonus[key].us, them: bonus[key].them }, totals: { us: u, them: t }, loser: u > t ? "them" : t > u ? "us" : null };
  }
  log(b, `HP contest: ${b.sides.us.name} ${rolls.hp.us}+${bonus.hp.us.counted}=${result.hp.totals.us} vs ${b.sides.them.name} ${rolls.hp.them}+${bonus.hp.them.counted}=${result.hp.totals.them}` + (result.hp.loser ? "" : " - tie, nobody loses"));
  if (result.hp.loser) {
    const loser = b.sides[result.hp.loser];
    result.hp.loss = hpLossFor(loser);
    changeHP(b, result.hp.loser, -result.hp.loss, "lost the HP contest");
  }
  // Temporary one-contest HP bonuses (e.g. Rally the troops) are used up.
  for (const s of SIDES) b.sides[s].mods = b.sides[s].mods.filter(m => !m.once);
  log(b, `Morale contest: ${b.sides.us.name} ${rolls.morale.us}+${bonus.morale.us.counted}=${result.morale.totals.us} vs ${b.sides.them.name} ${rolls.morale.them}+${bonus.morale.them.counted}=${result.morale.totals.them}` + (result.morale.loser ? "" : " - tie, nobody loses"));
  if (result.morale.loser && !b.ended) {
    const loser = b.sides[result.morale.loser];
    if (loser.morale == null) {
      log(b, `${loser.name} cannot lose Morale.`);
    } else {
      result.morale.loss = moraleLossFor(loser);
      loser.lostMoraleContests++;
      changeMorale(b, result.morale.loser, -result.morale.loss, "lost the Morale contest");
    }
  }
  return result;
}

// ---------------------------------------------------------------- encounters

const activeStatuses = new Set(["open", "engaged", "paused"]);
export const activeEncounters = b => b.encounters.filter(e => activeStatuses.has(e.status));

/** Can this encounter come up in this battle right now? */
export function isEligible(b, def) {
  const { us, them } = b.sides;
  if (def.tag === "living" && them.kind === "undead") return false;
  if (def.tag === "undead" && them.kind !== "undead") return false;
  if (def.tag === "siege" && !hasWalls(us) && !hasWalls(them)) return false;
  if (activeEncounters(b).some(e => e.id === def.id)) return false;
  switch (def.id) {
    case "T2": case "T3": return b.siegeEngine && b.round > b.siegeEngineDownUntil && hasWalls(us);
    case "T7": return us.standard;
    case "T8": return us.commander?.status === "active";
    case "O1": return them.commander?.status === "active";
    case "O2": return b.siegeEngine;
    case "U1": case "U5": return !!them.necromancers?.alive && !b.noRiseForever;
    case "U2": return !!them.necromancers?.alive;
    case "U6": return !b.noRiseForever;
    case "W4": return us.morale != null && them.morale != null;
  }
  return true;
}

/**
 * Draw this round's encounter. kindRoll and pickRoll are numbers in [0, 1).
 * Kind first (Threat / Opportunity / Twist by weight), then an eligible encounter of that kind.
 */
export function drawEncounter(b, kindRoll, pickRoll, opts = {}) {
  if (b.ended) return null;
  const order = ["T", "O", "W"];
  const total = order.reduce((s, k) => s + (b.weights[k] ?? 0), 0) || 1;
  let acc = 0, kind = "W";
  for (const k of order) { acc += (b.weights[k] ?? 0) / total; if (kindRoll < acc) { kind = k; break; } }
  const pool = k => poolDefs(b).filter(d => d.kind === k && isEligible(b, d));
  let list = pool(kind);
  if (!list.length) list = order.flatMap(pool);
  if (!list.length) return null;
  const weightOf = d => d.weight ?? 1;
  const sum = list.reduce((s, d) => s + weightOf(d), 0);
  let x = pickRoll * sum, def = list[list.length - 1];
  for (const d of list) { x -= weightOf(d); if (x < 0) { def = d; break; } }
  return addEncounter(b, def.id, opts);
}

/** Put a specific encounter into play (also used when the GM picks one). opts.target for W5: "us" | "them". */
export function addEncounter(b, id, opts = {}) {
  const def = defOf(b, id);
  if (!def) throw new Error(`Unknown encounter ${id}`);
  const e = { uid: `e${b.nextUid++}`, id, name: def.name, kind: def.kind, drawnRound: b.round, status: "open" };
  b.encounters.push(e);
  log(b, `Encounter: ${def.name}.`);
  const { us, them } = b.sides;
  if (def.timer) e.fireRound = b.round + def.timer;
  if (def.ticks) e.ticks = def.ticks;
  if (def.custom) { startCustom(b, e, def); return e; }
  switch (id) {
    case "T2": {
      e.suppressed = activeDefences(us).includes("gatehouse") ? ["gatehouse"] : activeDefences(us).filter(d => d === "palisade" || d === "stoneWalls");
      us.suppressedDefences.push(...e.suppressed);
      break;
    }
    case "T5": case "T6": them.mods.push({ key: e.uid, label: def.name, hpRoll: 2 }); break;
    case "O6": e.reinforcementHP = opts.reinforcementHP ?? def.reinforcementHP; break;
    case "W1": b.lull = true; e.status = "resolved"; break;
    case "W2": b.weatherUntil = b.round + 2; e.status = "resolved"; log(b, "Archers' and mages' bonuses are lost for the next 2 rounds."); break;
    case "W3": e.status = "resolved"; log(b, "The enemy offers terms. The GM plays it out."); break;
    case "W4": {
      e.status = "resolved";
      if (us.morale === them.morale) log(b, "Both sides hold equally firm: no deserters.");
      else changeMorale(b, us.morale < them.morale ? "us" : "them", -1, "deserters");
      break;
    }
    case "W5": e.target = opts.target === "them" ? "them" : "us"; log(b, `It falls on ${b.sides[e.target].name}.`); break;
  }
  return e;
}

/** The party (or one group of a split party) sets out for an encounter. shortcut: true if a shortcut check/ability succeeded. */
export function engage(b, partyId, uid, { shortcut = false } = {}) {
  const party = b.parties.find(p => p.id === partyId);
  const e = b.encounters.find(x => x.uid === uid);
  if (!party || !e) throw new Error("Unknown party or encounter");
  if (!activeStatuses.has(e.status) || e.status === "paused") throw new Error(`${e.name} can't be engaged now (${e.status})`);
  const def = defOf(b, e.id);
  if (!def.challenge) throw new Error(`${e.name} is not something the party can engage`);
  if (party.target) {
    const old = b.encounters.find(x => x.uid === party.target);
    if (old && old.status === "engaged") old.status = "open";
    log(b, `${party.name} changes course (time spent is lost).`);
  }
  party.target = uid;
  party.travel = Math.max(0, (def.distance ?? 0) - (shortcut ? 1 : 0));
  e.status = "engaged";
  e.engagedBy = partyId;
  log(b, `${party.name} sets out for "${e.name}"${shortcut ? " (shortcut)" : ""}: ${party.travel ? `arrives in ${party.travel} round${party.travel > 1 ? "s" : ""}` : "there now"}.`);
  return party;
}

/** Split the party: add another group that can engage its own encounter. */
/** A split-off group rejoins the party (not the party itself, and only while it isn't busy). */
export function removePartyGroup(b, partyId) {
  if (partyId === "party") throw new Error("The party itself can't rejoin anyone");
  const i = b.parties.findIndex(p => p.id === partyId);
  if (i < 0) throw new Error("Unknown group");
  const p = b.parties[i];
  if (p.target) throw new Error(`${p.name} is busy: finish or leave their encounter first`);
  b.parties.splice(i, 1);
  log(b, `${p.name} rejoins the party.`);
  return p;
}

export function addPartyGroup(b, name) {
  // A fresh id even after a group has rejoined.
  let n = b.parties.length + 1;
  while (b.parties.some(p => p.id === `party${n}`)) n++;
  const id = `party${n}`;
  b.parties.push({ id, name: name || `Group ${b.parties.length + 1}`, target: null, travel: 0 });
  return id;
}

/**
 * Resolve an encounter: outcome "success" | "partial" | "failure".
 * opts.by: a party id or an officer id (for the ledger). opts.choice for O1: "slay" | "capture".
 */
export function resolveEncounter(b, uid, outcome, opts = {}) {
  const e = b.encounters.find(x => x.uid === uid);
  if (!e) throw new Error("Unknown encounter");
  const def = defOf(b, e.id);
  const party = b.parties.find(p => p.target === uid);
  if (party && party.travel > 0 && !opts.force) throw new Error(`${party.name} hasn't arrived yet`);
  log(b, `"${e.name}": ${outcome.toUpperCase()}${opts.byName ? ` (${opts.byName})` : ""}.`);
  if (party) { party.target = null; party.travel = 0; }
  if (def.custom) {
    applyEffects(b, def.results?.[outcome], `"${e.name}": ${outcome}`, e.name);
    if (outcome === "failure") { e.status = "open"; delete e.engagedBy; }
    else { e.status = "resolved"; e.outcome = outcome; clearEncounterMods(b, e); }
    return e;
  }
  if (outcome === "failure") {
    // A Threat keeps applying. An Opportunity's window keeps running.
    e.status = "open"; delete e.engagedBy;
    if (e.id === "O7") changeMorale(b, "us", -2, "our champion lost the duel");
    return e;
  }
  const full = outcome === "success";
  const { us, them } = b.sides;
  const done = () => { e.status = "resolved"; e.outcome = outcome; clearEncounterMods(b, e); };
  const pause = () => { e.status = "paused"; e.pausedUntil = b.round + 2; clearEncounterMods(b, e); delete e.engagedBy; log(b, `"${e.name}" is pushed back for 2 rounds.`); };
  const delay = () => { e.fireRound += 2; e.status = "open"; delete e.engagedBy; log(b, `"${e.name}" is delayed 2 rounds.`); };
  switch (e.id) {
    // Threats that keep hurting: success ends them, partial pushes them back 2 rounds.
    case "T1": case "T2": case "T5": case "T6": case "U3": case "U4": case "W5": full ? done() : pause(); break;
    // Threats on a timer: success ends them, partial delays them 2 rounds.
    case "T3": case "T7": case "T8": case "U1": case "U5": full ? done() : delay(); break;
    case "T4": if (full) done(); else { e.ticks = Math.max(0, (e.ticks ?? 0) - 1); e.status = e.ticks ? "open" : "resolved"; delete e.engagedBy; } break;
    case "T9": done(); if (full) changeMorale(b, "us", 1, "civilians rescued"); break;
    // Opportunities: partial = half the effect, rounded down.
    case "O1": done();
      if (full && opts.choice === "capture") captureCommander(b, "them");
      else if (full) slayCommander(b, "them");
      else changeMorale(b, "them", -1, "commander wounded and driven back");
      break;
    case "O2": done();
      if (full) { b.siegeEngine = false; log(b, "Siege engine destroyed: the gate and sapper threats can no longer come up."); }
      else { b.siegeEngineDownUntil = b.round + 3; log(b, "Siege engine damaged: out of action for 3 rounds."); }
      break;
    case "O3": done(); changeMorale(b, "them", full ? -2 : -1, "supplies burned"); break;
    case "O4": done(); changeHP(b, "them", -(them.kind === "undead" ? (full ? 4 : 2) : (full ? 2 : 1)), "a gap in the line"); break;
    case "O5": done();
      if (full) changeMorale(b, "us", 1, "rallied");
      us.mods.push({ key: e.uid, label: "Rallied", hpRoll: full ? 2 : 1, once: true });
      break;
    case "O6": done(); changeHP(b, "us", full ? e.reinforcementHP : Math.floor(e.reinforcementHP / 2), "reinforcements"); break;
    case "O7": done();
      if (full) { changeMorale(b, "them", -2, "their champion defeated"); changeMorale(b, "us", 1, "our champion triumphs"); }
      else changeMorale(b, "them", -1, "a hard-fought duel");
      break;
    case "U2": done(); killNecromancer(b, "them", { partial: !full }); break;
    case "U6": done();
      if (full) { b.noRiseForever = true; log(b, "The ground is consecrated: no more rising this battle."); news(b, { type: "holy" }); }
      else { b.noRiseUntil = b.round + 3; log(b, "Partly consecrated: no rising for 3 rounds."); news(b, { type: "holy", until: b.noRiseUntil }); }
      break;
    default: done();
  }
  return e;
}

function clearEncounterMods(b, e) {
  for (const s of SIDES) b.sides[s].mods = b.sides[s].mods.filter(m => m.key !== e.uid || m.once);
  if (e.suppressed?.length) {
    const sup = b.sides.us.suppressedDefences;
    for (const d of e.suppressed) { const i = sup.indexOf(d); if (i >= 0) sup.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- custom encounters (the GM's own, encounters.js)

/** Apply plain effects { usHP, usMorale, themHP, themMorale }. Each change goes to the news, for the chat card. */
function applyEffects(b, fx, why, name) {
  if (!hasEffects(fx)) return;
  for (const k of EFFECT_KEYS) {
    const n = Math.trunc(Number(fx[k]) || 0);
    if (!n || b.ended) continue;
    const [side, stat] = effectTarget(k);
    const delta = stat === "hp" ? changeHP(b, side, n, why) : changeMorale(b, side, n, why);
    if (delta) news(b, { type: "fx", name: name ?? why, side, stat, delta });
  }
}

/** The d20 bonuses a custom encounter gives while it's on the board. */
function customMods(b, e, def) {
  const r = def.rollMod ?? {};
  for (const side of SIDES) {
    const hpRoll = Number(r[`${side}HP`]) || 0, moraleRoll = Number(r[`${side}Morale`]) || 0;
    if (hpRoll || moraleRoll) b.sides[side].mods.push({ key: e.uid, label: def.name, hpRoll, moraleRoll });
  }
}

/** A custom encounter comes up: its effects now, its d20 bonuses, and how long it lasts. */
function startCustom(b, e, def) {
  applyEffects(b, def.now, def.name, def.name);
  customMods(b, e, def);
  if (def.duration) e.endRound = b.round + def.duration - 1;
  // Nothing to deal with and nothing that keeps it going: it's over as soon as it happens (like a Twist).
  const lasts = def.challenge || def.timer || def.duration || hasEffects(def.ongoing) || hasEffects(def.rollMod) || (def.kind === "O");
  if (!lasts) { e.status = "resolved"; e.outcome = "happened"; }
}

/** End of round for a custom encounter: its every-round effects, then its timer and its duration. */
function endRoundCustom(b, e, def) {
  if (hasEffects(def.ongoing)) applyEffects(b, def.ongoing, def.name, def.name);
  if (b.ended) return;
  if (def.timer && e.fireRound != null && b.round >= e.fireRound && activeStatuses.has(e.status)) {
    e.status = "resolved"; e.outcome = "struck";
    clearEncounterMods(b, e);
    news(b, { type: "strike", id: e.id, name: e.name });
    for (const p of b.parties) if (p.target === e.uid) { p.target = null; p.travel = 0; }
    applyEffects(b, def.strike, `${def.name} strikes`, def.name);
    return;
  }
  if (e.endRound != null && b.round >= e.endRound && activeStatuses.has(e.status)) {
    e.status = "resolved"; e.outcome = "over";
    clearEncounterMods(b, e);
    for (const p of b.parties) if (p.target === e.uid) { p.target = null; p.travel = 0; }
    log(b, `"${e.name}" is over.`);
    news(b, { type: "over", name: e.name });
  }
}

function reapplyEncounterMods(b, e) {
  const def = defOf(b, e.id);
  if (def.custom) return customMods(b, e, def);
  if (e.id === "T5" || e.id === "T6") b.sides.them.mods.push({ key: e.uid, label: def.name, hpRoll: 2 });
  if (e.id === "T2" && e.suppressed?.length) b.sides.us.suppressedDefences.push(...e.suppressed);
}

/**
 * An officer leads a detachment against an encounter the party isn't handling. total = d20 + Officer bonus.
 * DC 14. Success: resolved as a Partial, no HP cost. Failure: -1 HP. Failure by 5+: the officer is wounded.
 */
/** The DC a detachment rolls against: the battle's own (a GM setting) or the rules' 14. */
export const detachmentDC = b => (Number.isFinite(b.detachmentDC) ? b.detachmentDC : DETACHMENT_DC);

export function sendDetachment(b, officerId, uid, total) {
  const us = b.sides.us;
  const o = us.officers.find(x => x.id === officerId);
  const e = b.encounters.find(x => x.uid === uid);
  if (!o || !e) throw new Error("Unknown officer or encounter");
  if (o.status !== "ready") throw new Error(`${o.name} is ${o.status}`);
  if (!defOf(b, e.id).detachable) throw new Error(`Soldiers can't take on "${e.name}"`);
  if (e.status !== "open") throw new Error(`"${e.name}" is ${e.status}`);
  if (e.id === "W5" && e.target !== "us") throw new Error("That monster is the enemy's problem");
  o.status = "busy";
  const dc = detachmentDC(b);
  log(b, `${o.name} leads a detachment against "${e.name}": ${total} vs DC ${dc}.`);
  if (total >= dc) {
    resolveEncounter(b, uid, "partial", { byName: o.name });
    return { success: true };
  }
  changeHP(b, "us", -1, "a failed detachment");
  if (total <= dc - 5) {
    o.status = "wounded";
    log(b, `${o.name} is wounded and out of the battle.`);
    if (o.isCommander && us.commander) { us.commander.status = "wounded"; log(b, "Our commander is wounded: the Charisma bonus is lost."); }
  }
  return { success: false, wounded: o.status === "wounded" };
}

// ---------------------------------------------------------------- playing a round (the Clash! button)

/**
 * If this round's Clash has been played, end the round (ongoing effects, timers, windows, travel) and start the next.
 * The party acts between Clashes, so a round ends only when the next Clash! is pressed.
 */
export function advanceRound(b) {
  if (!b.ended && b.clashedRound === b.round) endRound(b);
  return b;
}

/**
 * One press of Clash!: end the last round if it was played, Clash, then draw this round's encounter.
 * natural: the d20s for clash(). draw: { kindRoll, pickRoll } in [0, 1), or null to draw nothing.
 */
export function playRound(b, natural, draw = null) {
  advanceRound(b);
  if (b.ended) return { result: { skipped: "ended" }, drawn: null };
  const result = clash(b, natural);
  b.clashedRound = b.round;
  const drawn = !b.ended && draw ? drawEncounter(b, draw.kindRoll, draw.pickRoll, draw.opts ?? {}) : null;
  return { result, drawn };
}

/** A shortcut (approved by the GM) cuts a party's remaining travel by 1 round. */
export function takeShortcut(b, partyId) {
  const p = b.parties.find(x => x.id === partyId);
  if (!p || !p.target) throw new Error("That group isn't on the way anywhere");
  if (p.travel <= 0) throw new Error(`${p.name} is already there`);
  p.travel--;
  const e = b.encounters.find(x => x.uid === p.target);
  log(b, `${p.name} takes a shortcut to "${e?.name}": ${p.travel ? `arrives in ${p.travel} round${p.travel > 1 ? "s" : ""}` : "there now"}.`);
  return p;
}

/** The GM takes an encounter off the board, with no effect (anything it was doing stops). */
export function dismissEncounter(b, uid) {
  const e = b.encounters.find(x => x.uid === uid);
  if (!e) throw new Error("Unknown encounter");
  e.status = "resolved"; e.outcome = "dismissed";
  clearEncounterMods(b, e);
  for (const p of b.parties) if (p.target === uid) { p.target = null; p.travel = 0; }
  log(b, `"${e.name}" is dismissed by the GM.`);
  return e;
}

// ---------------------------------------------------------------- reinforcements

/** Morale the sight of allies arriving gives, on top of the recount. */
export const REINFORCEMENT_ARRIVAL_BOOST = 1;

/**
 * Allies join a side mid-battle (DESIGN.md "Reinforcements").
 * HP: recount the combined troops by the brackets, then keep the damage already taken.
 * Morale: the maximum rises by the recount difference; current Morale rises by that plus 1, capped at the new maximum.
 * Bonuses (trained share, specialists, outnumbering) follow from the combined troops on the next Clash.
 * Arriving officers join the side; an arriving commander takes command only if the side has none standing.
 * `input` has the same shape as an army for buildArmy (troops, officers, commander, necromancers).
 */
export function reinforce(b, side, input = {}) {
  if (b.ended) throw new Error("The battle is over.");
  const a = b.sides[side];
  const before = a.troops;
  const after = mergeTroops(before, input.troops);
  const hpGain = armyHP(after) - armyHP(before);
  a.troops = after;
  a.hp0 += hpGain;
  a.hp += hpGain;
  let moraleGain = 0, maxGain = 0;
  if (a.morale != null) {
    maxGain = troopMorale(after) - troopMorale(before);
    a.morale0 += maxGain;
    const was = a.morale;
    a.morale = Math.min(a.morale0, a.morale + maxGain + REINFORCEMENT_ARRIVAL_BOOST);
    moraleGain = a.morale - was;
  }
  for (const o of input.officers ?? []) {
    a.officers.push({ id: `officer${b.nextUid++}`, name: o.name ?? "Officer", bonus: Math.max(1, Math.min(5, Number(o.bonus) || 1)), isCommander: false, status: "ready" });
  }
  const cmd = input.commander;
  if (cmd && (cmd.name || cmd.cha) && a.commander?.status !== "active") {
    a.commander = { name: cmd.name ?? "", cha: Number(cmd.cha) || 0, status: "active" };
    log(b, `${cmd.name || "A new commander"} takes command of ${a.name}.`);
  }
  const nec = Math.max(0, Math.floor(Number(input.necromancers) || 0));
  if (nec && a.necromancers) { a.necromancers.start += nec; a.necromancers.alive += nec; }
  log(b, `Reinforcements${input.name ? ` (${input.name})` : ""} join ${a.name}: +${hpGain} HP${a.morale != null ? `, +${moraleGain} Morale (maximum +${maxGain})` : ""}.`,
    { type: "reinforce", side, hpGain, moraleGain, maxGain });
  return { hpGain, moraleGain, maxGain };
}

// ---------------------------------------------------------------- leaders and necromancers

/** A side's general is slain: that side -2 Morale, the other side +1, and the Charisma bonus is lost. */
export function slayCommander(b, side) {
  const a = b.sides[side];
  if (!a.commander || a.commander.status === "slain") return;
  a.commander.status = "slain";
  news(b, { type: "commander", side, status: "slain", name: a.commander.name });
  log(b, `${a.name}'s commander${a.commander.name ? ` ${a.commander.name}` : ""} is slain.`);
  changeMorale(b, side, -2, "commander slain");
  changeMorale(b, other(side), 1, "a decisive blow");
}

/** A side's general is captured: that side -1 Morale. The captors gain no Morale but hold a prisoner. */
export function captureCommander(b, side) {
  const a = b.sides[side];
  if (!a.commander || a.commander.status !== "active") return;
  a.commander.status = "captured";
  news(b, { type: "commander", side, status: "captured", name: a.commander.name });
  log(b, `${a.name}'s commander${a.commander.name ? ` ${a.commander.name}` : ""} is captured.`);
  changeMorale(b, side, -1, "commander captured");
}

/**
 * Kill one of an undead side's necromancers: the horde loses that necromancer's share of its current HP,
 * the other side +1 Morale. The last one's death collapses the horde. partial: half the share, the necromancer survives.
 */
export function killNecromancer(b, side = "them", { partial = false } = {}) {
  const a = b.sides[side];
  const nec = a.necromancers;
  if (!nec || nec.alive <= 0) return;
  const share = Math.round(a.hp / nec.alive);
  if (partial) {
    news(b, { type: "necro", side, partial: true });
    changeHP(b, side, -Math.floor(share / 2), "a necromancer wounded");
    return;
  }
  nec.alive--;
  log(b, `A necromancer falls (${nec.alive} of ${nec.start} left).`);
  news(b, { type: "necro", side, alive: nec.alive, start: nec.start, collapse: nec.alive === 0 });
  if (nec.alive === 0) changeHP(b, side, -a.hp, "the last necromancer falls - the horde collapses");
  else changeHP(b, side, -share, "a necromancer's share of the horde collapses");
  changeMorale(b, other(side), 1, "a decisive blow");
}

/**
 * The Fallen Rise. full: all the fallen rise and no Morale is lost (Dark ritual).
 * Otherwise the share rising = necromancers alive / starting necromancers (rounded down), and us -1 Morale if any rise.
 */
export function fallenRise(b, { full = false } = {}) {
  const { us } = b.sides;
  const p = risingPreview(b, { full });
  if (p.blocked === "none") { log(b, "No necromancers left: the dead stay dead."); news(b, { type: "rise", blocked: "none" }); return 0; }
  if (p.blocked === "consecrated") { log(b, "Consecrated ground: the dead stay dead."); news(b, { type: "rise", blocked: "consecrated" }); return 0; }
  const { lost, amount } = p;
  us.hpLostSinceRising = 0;
  log(b, `The fallen rise: ${amount} of ${lost} HP of our dead join the horde.`);
  news(b, { type: "rise", full, amount, lost });
  if (amount) changeHP(b, "them", amount, "the fallen rise");
  if (!full && amount > 0) changeMorale(b, "us", -1, "fighting their own fallen"); // only if the risen join the fight
  return amount;
}

/**
 * What a Fallen Rise would do now, without doing it: { lost, amount, blocked }.
 * blocked: "none" (no undead necromancers left), "consecrated" (holy ground), or null.
 */
export function risingPreview(b, { full = false } = {}) {
  const { us, them } = b.sides;
  const nec = them.necromancers;
  const lost = us.hpLostSinceRising ?? 0;
  if (them.kind !== "undead" || !nec || nec.alive <= 0) return { lost, amount: 0, blocked: "none" };
  if (b.noRiseForever || b.round <= b.noRiseUntil) return { lost, amount: 0, blocked: "consecrated" };
  return { lost, amount: full ? lost : Math.floor(lost * nec.alive / nec.start), blocked: null };
}

/** Healers / priests restore 1 HP once per battle. */
export function useHealers(b, side) {
  const a = b.sides[side];
  if (a.healUsed || !(a.troops.specialists ?? []).some(s => s.kind === "healers" && s.count > 0)) return false;
  a.healUsed = true;
  changeHP(b, side, 1, "healers");
  return true;
}

// ---------------------------------------------------------------- end of round

/** Ongoing effects, timers, windows and travel, then the next round begins. */
export function endRound(b) {
  if (b.ended) return;
  const { us } = b.sides;
  for (const e of [...b.encounters]) {
    if (b.ended) break;
    if (e.status === "paused") {
      if (b.round + 1 >= e.pausedUntil) { e.status = "open"; reapplyEncounterMods(b, e); log(b, `"${e.name}" is back.`); }
      continue;
    }
    if (!activeStatuses.has(e.status)) continue;
    const def = defOf(b, e.id);
    if (def.custom) endRoundCustom(b, e, def);
    else switch (e.id) {
      case "T1": news(b, { type: "ongoing", name: e.name, side: "us", stat: "hp", n: -changeHP(b, "us", -1, "Breakthrough") }); break;
      case "U3": news(b, { type: "ongoing", name: e.name, side: "us", stat: "hp", n: -changeHP(b, "us", -2, "Abomination") }); break;
      case "U4": news(b, { type: "ongoing", name: e.name, side: "us", stat: "morale", n: -changeMorale(b, "us", -1, "the banshee's wail") }); break;
      case "W5": news(b, { type: "ongoing", name: e.name, side: e.target, stat: "hp", n: -changeHP(b, e.target, -1, "something wild") }); break;
      case "T4": news(b, { type: "ongoing", name: e.name, side: "us", stat: "morale", n: -changeMorale(b, "us", -1, "the village burns") }); if (--e.ticks <= 0) { e.status = "resolved"; e.outcome = "burned out"; } break;
    }
    if (!def.custom && def.timer && e.fireRound != null && b.round >= e.fireRound && activeStatuses.has(e.status)) {
      e.status = "resolved"; e.outcome = "struck";
      news(b, { type: "strike", id: e.id, name: e.name });
      if (b.parties.some(p => p.target === e.uid)) for (const p of b.parties) if (p.target === e.uid) { p.target = null; p.travel = 0; }
      switch (e.id) {
        case "T3": us.lostDefences.push("palisade", "stoneWalls"); log(b, "The sappers bring down the wall: its bonus is lost for good."); break;
        case "T7": us.standard = false; changeMorale(b, "us", -2, "the standard is lost"); break;
        case "T8": slayCommander(b, "us"); break;
        case "T9": changeMorale(b, "us", -1, "civilians lost"); break;
        case "U1": fallenRise(b); break;
        case "U5": fallenRise(b, { full: true }); break;
      }
    }
    if (def.kind === "O" && e.status === "open" && def.window != null && b.round >= e.drawnRound + def.window - 1) {
      e.status = "expired";
      log(b, `"${e.name}": the chance has passed.`);
      news(b, { type: "expired", name: e.name });
    }
  }
  for (const p of b.parties) {
    if (p.target && p.travel > 0) {
      p.travel--;
      const e = b.encounters.find(x => x.uid === p.target);
      log(b, p.travel ? `${p.name} is on the way to "${e?.name}".` : `${p.name} arrives at "${e?.name}".`);
      if (!p.travel) news(b, { type: "arrive", party: p.name, name: e?.name });
    }
  }
  for (const o of us.officers) if (o.status === "busy") o.status = "ready";
  if (!b.ended) { b.round++; log(b, `Round ${b.round} begins.`); }
}

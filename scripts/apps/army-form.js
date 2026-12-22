// Armies in the shape the GM window's Armies tab edits them, and turning that into the rules engine's army input.
import * as E from "../engine/index.js";

const ID = "tides-of-battle";

export const SPECIALIST_IDS = Object.keys(E.SPECIALISTS);
/** How many officer rows the Armies tab offers. */
export const OFFICER_ROWS = 4;
export const SITUATION_GROUPS = ["cause", "supply", "condition"];

/** A blank side, in the form's own shape. */
export function blankSide(isUs) {
  return {
    name: isUs ? "Our army" : "The enemy", kind: "living", isDefender: isUs,
    untrained: 0, trained: 0, spec: Object.fromEntries(SPECIALIST_IDS.map(k => [k, 0])), necromancers: 0,
    commanderName: "", cha: 0,
    situation: { cause: "", supply: "", condition: "" },
    prep: {}, speech: 0, def: {}, trait: {},
    officers: Array.from({ length: OFFICER_ROWS }, () => ({ name: "", bonus: 1 }))
  };
}

/** Test battle 1 from DESIGN.md, so the GM can see a worked example. */
export function exampleInput() {
  const us = Object.assign(blankSide(true), {
    name: "Millbrook village", untrained: 60, trained: 20, commanderName: "Mayor Oswin", cha: 2,
    situation: { cause: "homes", supply: "", condition: "" }, prep: { builtPalisade: true }, def: { palisade: true }
  });
  us.spec.cavalry = 5;
  const them = Object.assign(blankSide(false), {
    name: "Raiders", untrained: 300, commanderName: "Warlord", cha: 1,
    situation: { cause: "paid", supply: "", condition: "exhausted" }
  });
  return { us, them };
}

/** Form shape -> the engine's army input. */
export function toArmy(side, isUs) {
  const on = obj => Object.entries(obj ?? {}).filter(([, v]) => v).map(([k]) => k);
  return {
    name: side.name || (isUs ? "Our army" : "The enemy"),
    kind: side.kind,
    isDefender: isUs && !!side.isDefender,
    troops: {
      untrained: side.untrained, trained: side.trained,
      specialists: SPECIALIST_IDS.map(kind => ({ kind, count: side.spec?.[kind] ?? 0 })).filter(s => s.count > 0)
    },
    necromancers: side.necromancers,
    commander: side.commanderName || side.cha ? { name: side.commanderName, cha: side.cha } : null,
    situation: Object.values(side.situation ?? {}).filter(Boolean),
    preparation: on(side.prep), speech: side.speech,
    defences: isUs ? on(side.def) : [],
    traits: on(side.trait),
    officers: (side.officers ?? []).filter(o => (o?.name ?? "").trim()).map(o => ({ name: o.name.trim(), bonus: Number(o.bonus) || 1 }))
  };
}

export const signed = v => (v > 0 ? `+${v}` : `${v}`);

/** Saved armies live in the world (GM only). Stored as { id: { id, name, side } }, side in the form's shape. */
export function savedArmies() {
  return Object.values(game.settings.get(ID, "armies") ?? {}).sort((a, b) => a.name.localeCompare(b.name));
}

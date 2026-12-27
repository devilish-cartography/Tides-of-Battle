// The GM's saved encounters and encounter sets (world settings), kept with the campaign like the saved armies.
// - "encounters":    { id: custom encounter }  (shape: normalizeCustom in engine/encounters.js)
// - "encounterSets": { id: { id, name, ids: [encounter ids, built-in or custom] } }
// A battle takes a copy of its set's custom encounters when it starts, so editing one later doesn't change a battle being fought.
import * as E from "../engine/index.js";

const ID = "tides-of-battle";

export const customEncounters = () => foundry.utils.deepClone(game.settings.get(ID, "encounters") ?? {});
export const encounterSets = () => foundry.utils.deepClone(game.settings.get(ID, "encounterSets") ?? {});

const KIND_ORDER = { T: 0, O: 1, W: 2 };
const byKindThenName = (a, b) => (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]) || a.name.localeCompare(b.name);

/** Every encounter a set can use: the built-ins, then the GM's own, each sorted by kind and name. */
export function encounterLibrary() {
  const custom = Object.values(customEncounters()).map(E.normalizeCustom).sort(byKindThenName);
  return [...[...E.ENCOUNTERS].sort(byKindThenName), ...custom];
}

/** One encounter by id, built-in or custom, or null. */
export function libraryEncounter(id) {
  const c = customEncounters()[id];
  return c ? E.normalizeCustom(c) : E.ENCOUNTER_BY_ID[id] ?? null;
}

/** The sets, sorted by name. */
export const setList = () => Object.values(encounterSets()).sort((a, b) => a.name.localeCompare(b.name));

/** What createBattle needs for a set: the ids it draws from and copies of its custom encounters. "" = every built-in. */
export function battlePool(setId) {
  const set = setId ? encounterSets()[setId] : null;
  if (!set) return { pool: null, customDefs: {} };
  const custom = customEncounters();
  const pool = (set.ids ?? []).filter(id => custom[id] || E.ENCOUNTER_BY_ID[id]);
  const customDefs = Object.fromEntries(pool.filter(id => custom[id]).map(id => [id, E.normalizeCustom(custom[id])]));
  return { pool, customDefs };
}

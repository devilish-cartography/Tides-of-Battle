// The GM window's Encounters tab: the encounter list (the 27 built-ins, locked, and the GM's own) and encounter sets.
// It works like the Armies tab: a list on the left (+ Add at the top; edit / delete / details / ⋮ on each row),
// the chosen encounter or set on the right, read or edited after the pen. Every change in a form is saved straight away.
// The functions in ENC_ACTIONS run as the GM window's actions (`this` is the window); its state lives in `this.enc`.
import * as E from "../engine/index.js";
import { customEncounters, encounterSets, encounterLibrary, libraryEncounter, setList } from "./encounter-store.js";
import { currentBattle } from "./battle-store.js";

const ID = "tides-of-battle";
const { DialogV2 } = foundry.applications.api;
const t = (k, d) => (d ? game.i18n.format(`TIDES.${k}`, d) : game.i18n.localize(`TIDES.${k}`));
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const signed = v => (v > 0 ? `+${v}` : `${v}`);

export const KIND_ICON = { T: "fa-triangle-exclamation", O: "fa-star", W: "fa-shuffle" };
const KINDS = ["T", "O", "W"];
const TAGS = ["any", "living", "undead", "siege"];
const RESULTS = ["success", "partial", "failure"];

/** The tab's state, kept on the window. */
export const newEncState = () => ({ view: "list", selected: null, editing: false, expanded: new Set(), filter: "" });

/** Column headings for effects: Our HP, Our Morale, Enemy HP, Enemy Morale. */
const fxCol = k => t(`Encs.Fx.${k}`);

/** "Our HP -1, Enemy Morale +2", or "" when nothing changes. */
export function fxWords(fx) {
  return E.EFFECT_KEYS.filter(k => Number(fx?.[k])).map(k => `${fxCol(k)} ${signed(Number(fx[k]))}`).join(", ");
}

/** "Threat · Across the field · Fight · Undead enemies only". */
function metaLine(d) {
  const bits = [t(`Enc.Kind.${d.kind}`)];
  if (d.challenge) {
    if (d.distance != null) bits.push(E.DISTANCE_LABELS[d.distance]);
    bits.push(t(`Enc.Challenge.${d.challenge}`));
  } else bits.push(t("Encs.NoChallenge"));
  if (d.tag && d.tag !== "any") bits.push(t(`Encs.TagShort.${d.tag}`));
  return bits.join(" · ");
}

// ---------------------------------------------------------------- the tab's data

export function encountersContext(app) {
  const s = app.enc;
  const sets = encounterSets();
  const picks = game.settings.get(ID, "picks") ?? {};
  const rows = [];
  if (s.view === "sets") {
    for (const set of setList()) {
      const names = (set.ids ?? []).map(id => libraryEncounter(id)?.name).filter(Boolean);
      rows.push({
        id: set.id, name: set.name, kind: "set", icon: "fa-layer-group", isSetRow: true,
        sub: t("Sets.Count", { n: names.length }),
        canEdit: true, selected: set.id === s.selected, expanded: s.expanded.has(set.id),
        isPicked: picks.encSet === set.id,
        summary: names.join(", ") || t("Sets.NoneYet")
      });
    }
  } else {
    let kind = null;
    for (const d of encounterLibrary()) {
      if (d.kind !== kind) { kind = d.kind; rows.push({ heading: t(`Encs.Group.${kind}`) }); }
      rows.push({
        id: d.id, name: d.name, kind: d.kind, icon: KIND_ICON[d.kind],
        sub: metaLine(d), builtIn: !d.custom, canEdit: !!d.custom,
        selected: d.id === s.selected, expanded: s.expanded.has(d.id),
        summary: d.text || t("Encs.NoText")
      });
    }
  }
  const ctx = { showSets: s.view === "sets", rows, empty: !rows.some(r => !r.heading), editing: false };
  if (s.view === "sets") {
    const set = s.selected ? sets[s.selected] : null;
    if (!set) { s.selected = null; s.editing = false; }
    else { ctx.set = setView(set, s.editing); ctx.editing = s.editing; }
  } else {
    const d = s.selected ? libraryEncounter(s.selected) : null;
    if (!d) { s.selected = null; s.editing = false; }
    else {
      if (!d.custom) s.editing = false;
      ctx.enc = { id: d.id, name: d.name, builtIn: !d.custom };
      ctx.editing = s.editing;
      if (s.editing) ctx.form = encForm(d);
      else ctx.sheet = encSheet(d, sets);
    }
  }
  return ctx;
}

/** The read-only view of one encounter. */
function encSheet(d, sets) {
  const timing = [];
  if (d.kind === "O" && d.challenge) timing.push(d.window == null ? t("Encs.WindowOpen") : t("Encs.WindowN", { n: d.window }));
  if (d.timer) timing.push(t("Encs.TimerN", { n: d.timer }));
  if (d.duration) timing.push(t("Encs.DurationN", { n: d.duration }));
  if (d.ticks) timing.push(t("Encs.DurationN", { n: d.ticks }));
  const effects = [];
  if (d.custom) {
    const add = (key, fx) => { const w = fxWords(fx); if (w) effects.push({ label: t(`Encs.Row.${key}`), value: w }); };
    add("now", d.now); add("ongoing", d.ongoing); add("rollMod", d.rollMod);
    if (d.timer) add("strike", d.strike);
  }
  const results = d.challenge ? RESULTS.map(k => ({
    key: k, label: t(`Enc.Outcome.${k}`),
    text: d.outcomes?.[k] || (d.custom ? "" : t("Enc.NoOutcomeText")),
    fx: d.custom ? fxWords(d.results?.[k]) : ""
  })).filter(r => r.text || r.fx) : [];
  return {
    meta: metaLine(d) + (d.detachable ? ` · ${t("Encs.DetachableShort")}` : ""),
    text: d.text, builtIn: !d.custom, timing, effects, results,
    inSets: Object.values(sets).filter(s => (s.ids ?? []).includes(d.id)).map(s => s.name).sort()
  };
}

/** The edit form of one of the GM's encounters. */
function encForm(d) {
  const opt = (list, cur, label) => list.map(v => ({ value: v, label: label(v), selected: v === cur }));
  const cells = (prefix, fx) => E.EFFECT_KEYS.map(k => ({ name: `enc.${prefix}.${k}`, value: Number(fx?.[k]) || 0, col: fxCol(k) }));
  const fxRows = [
    { key: "now", fx: d.now }, { key: "ongoing", fx: d.ongoing }, { key: "rollMod", fx: d.rollMod },
    ...(d.timer ? [{ key: "strike", fx: d.strike }] : [])
  ].map(r => ({ label: t(`Encs.Row.${r.key}`), hint: t(`Encs.RowHint.${r.key}`), cells: cells(r.key, r.fx) }));
  return {
    d: { ...d, window: d.window ?? "", timer: d.timer ?? "", duration: d.duration ?? "" },
    isOpp: d.kind === "O" && !!d.challenge,
    kinds: opt(KINDS, d.kind, k => t(`Enc.Kind.${k}`)),
    tags: opt(TAGS, d.tag, k => t(`Encs.TagLong.${k}`)),
    challenges: [{ value: "", label: t("Encs.NoChallenge"), selected: !d.challenge }, ...["fight", "skill", "check"].map(c => ({ value: c, label: t(`Enc.Challenge.${c}`), selected: d.challenge === c }))],
    distances: [0, 1, 2].map(n => ({ value: n, label: E.DISTANCE_LABELS[n], selected: (d.distance ?? 0) === n })),
    fxCols: E.EFFECT_KEYS.map(fxCol),
    fxRows,
    results: RESULTS.map(k => ({ key: k, label: t(`Enc.Outcome.${k}`), text: d.outcomes?.[k] ?? "", cells: cells(`results.${k}`, d.results?.[k]) }))
  };
}

/** A set, read or edited: its encounters grouped by kind (when editing, every encounter with a tick box). */
function setView(set, editing) {
  const ids = new Set(set.ids ?? []);
  const lib = encounterLibrary();
  const groups = KINDS.map(kind => {
    const all = lib.filter(d => d.kind === kind);
    const items = (editing ? all : all.filter(d => ids.has(d.id))).map(d => ({
      id: d.id, name: d.name, checked: ids.has(d.id), text: d.text,
      note: [d.custom ? t("Encs.Custom") : null, d.tag !== "any" ? t(`Encs.TagShort.${d.tag}`) : null].filter(Boolean).join(", ")
    }));
    return { kind, label: t(`Encs.Group.${kind}`), icon: KIND_ICON[kind], items, n: all.filter(d => ids.has(d.id)).length };
  });
  const n = lib.filter(d => ids.has(d.id)).length;
  return { id: set.id, name: set.name, groups, countText: t("Sets.CountLong", { n }) };
}

// ---------------------------------------------------------------- the ⋮ menu

export function encMenuItems(app) {
  const id = row => row?.closest?.("[data-enc-id]")?.dataset.encId;
  const isSet = () => app.enc.view === "sets";
  const custom = row => !isSet() && !!customEncounters()[id(row)];
  const builtIn = row => !isSet() && !customEncounters()[id(row)];
  return [
    { label: "TIDES.Armies.View", icon: '<i class="fa-solid fa-eye"></i>', onClick: (e, row) => select(app, id(row), false) },
    { label: "TIDES.Armies.Edit", icon: '<i class="fa-solid fa-pen-to-square"></i>', visible: row => isSet() || custom(row), onClick: (e, row) => select(app, id(row), true) },
    { label: "TIDES.Sets.Use", icon: '<i class="fa-solid fa-flag"></i>', visible: () => isSet(), onClick: (e, row) => pickSet(app, id(row)) },
    { label: "TIDES.Encs.AddToSet", icon: '<i class="fa-solid fa-layer-group"></i>', visible: () => !isSet(), onClick: (e, row) => addToSet(app, id(row)) },
    { label: "TIDES.Armies.Duplicate", icon: '<i class="fa-solid fa-copy"></i>', onClick: (e, row) => duplicate(app, id(row)) },
    { label: "TIDES.Armies.Delete", icon: '<i class="fa-solid fa-trash"></i>', visible: row => isSet() || custom(row), onClick: (e, row) => remove(app, id(row)) },
    { label: "TIDES.Encs.Locked", icon: '<i class="fa-solid fa-lock"></i>', visible: row => builtIn(row), onClick: () => ui.notifications.info(t("Encs.BuiltInHint")) }
  ];
}

// ---------------------------------------------------------------- actions

const rowId = (app, target) => target.closest("[data-enc-id]")?.dataset.encId ?? app.enc.selected;
// The Battle tab's setup lists the sets, so it is redrawn too while no battle is being fought.
const redraw = app => app.render({ parts: currentBattle() ? ["encounters"] : ["encounters", "battle"] });

function select(app, id, edit) {
  if (!id) return;
  app.enc.selected = id;
  app.enc.editing = !!edit;
  redraw(app);
}

/** "New encounter", or "New encounter 2" if that name is taken. */
function uniqueName(names, base) {
  const taken = new Set(names.map(n => n.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base} ${n}`.toLowerCase())) return `${base} ${n}`;
}
const encNames = () => encounterLibrary().map(d => d.name);
const setNames = () => Object.values(encounterSets()).map(s => s.name);

async function saveCustom(all) { await game.settings.set(ID, "encounters", all); }
async function saveSets(all) { await game.settings.set(ID, "encounterSets", all); }

/** Copy an encounter (built-in or custom) into a new custom one, opened for editing. */
async function duplicate(app, id) {
  if (app.enc.view === "sets") {
    const all = encounterSets();
    if (!all[id]) return;
    const copy = foundry.utils.randomID();
    all[copy] = { id: copy, name: uniqueName(setNames(), t("Armies.CopyOf", { name: all[id].name })), ids: [...(all[id].ids ?? [])] };
    await saveSets(all);
    return select(app, copy, true);
  }
  const d = libraryEncounter(id);
  if (!d) return;
  const all = customEncounters();
  const copy = foundry.utils.randomID();
  all[copy] = E.normalizeCustom({ ...builtInAsCustom(d), id: copy, name: uniqueName(encNames(), t("Armies.CopyOf", { name: d.name })) });
  await saveCustom(all);
  select(app, copy, true);
}

/**
 * A built-in as a starting point for a custom encounter. Its special rules can't be copied, but its plain parts can:
 * the text, kind, distance, timer, window and result text, plus the simple every-round and bonus effects some have.
 */
function builtInAsCustom(d) {
  if (d.custom) return foundry.utils.deepClone(d);
  const ongoing = { T1: { usHP: -1 }, U3: { usHP: -2 }, U4: { usMorale: -1 }, W5: { usHP: -1 }, T4: { usMorale: -1 } }[d.id] ?? {};
  const rollMod = { T5: { themHP: 2 }, T6: { themHP: 2 } }[d.id] ?? {};
  const results = {
    T9: { success: { usMorale: 1 } }, O1: { success: { themMorale: -2, usMorale: 1 }, partial: { themMorale: -1 } },
    O3: { success: { themMorale: -2 }, partial: { themMorale: -1 } }, O4: { success: { themHP: -2 }, partial: { themHP: -1 } },
    O5: { success: { usMorale: 1 } }, O6: { success: { usHP: 3 }, partial: { usHP: 1 } },
    O7: { success: { themMorale: -2, usMorale: 1 }, partial: { themMorale: -1 }, failure: { usMorale: -2 } }
  }[d.id] ?? {};
  const strike = { T7: { usMorale: -2 }, T8: { usMorale: -2, themMorale: 1 }, T9: { usMorale: -1 } }[d.id] ?? {};
  return {
    name: d.name, kind: d.kind, tag: d.tag, distance: d.distance, challenge: d.challenge, detachable: d.detachable,
    window: d.window, timer: d.timer, duration: d.ticks ?? null, text: d.text,
    ongoing, rollMod, results, strike,
    outcomes: d.outcomes ? { success: d.outcomes.success, partial: d.outcomes.partial, failure: d.outcomes.failure } : null
  };
}

async function remove(app, id) {
  const sets = app.enc.view === "sets";
  const all = sets ? encounterSets() : customEncounters();
  if (!all[id]) return;
  const ok = await DialogV2.confirm({
    window: { title: t(sets ? "Sets.DeleteTitle" : "Encs.DeleteTitle") },
    content: `<p>${t("Saved.ConfirmDelete", { name: esc(all[id].name) })}</p>`
  });
  if (!ok) return;
  delete all[id];
  if (sets) {
    await saveSets(all);
    const picks = { ...(game.settings.get(ID, "picks") ?? {}) };
    if (picks.encSet === id) { delete picks.encSet; await game.settings.set(ID, "picks", picks); }
  } else {
    await saveCustom(all);
    // Take it out of every set too.
    const setsAll = encounterSets();
    let changed = false;
    for (const s of Object.values(setsAll)) if ((s.ids ?? []).includes(id)) { s.ids = s.ids.filter(x => x !== id); changed = true; }
    if (changed) await saveSets(setsAll);
  }
  if (app.enc.selected === id) { app.enc.selected = null; app.enc.editing = false; }
  app.enc.expanded.delete(id);
  app.render({ parts: currentBattle() ? ["encounters"] : ["encounters", "battle"] });
}

/** "Use for the next battle": the Battle tab's encounter list starts on this set. */
async function pickSet(app, id) {
  const set = encounterSets()[id];
  if (!set) return;
  await game.settings.set(ID, "picks", { ...(game.settings.get(ID, "picks") ?? {}), encSet: id });
  ui.notifications.info(t("Sets.Picked", { name: set.name }));
  app.render({ parts: ["encounters", "battle"] });
}

/** "Add to a set…": choose a set (or make a new one) and put this encounter in it. */
async function addToSet(app, id) {
  const d = libraryEncounter(id);
  if (!d) return;
  const list = setList();
  const options = list.map(s => `<option value="${s.id}">${esc(s.name)}${(s.ids ?? []).includes(id) ? ` (${esc(t("Encs.AlreadyIn"))})` : ""}</option>`).join("");
  const choice = await DialogV2.prompt({
    window: { title: t("Encs.AddToSet") },
    content: `<p>${t("Encs.AddToSetPrompt", { name: esc(d.name) })}</p><select name="set" style="width:100%">${options}<option value="__new">${esc(t("Sets.NewSetOption"))}</option></select>`,
    ok: { label: t("Encs.AddToSetOk"), callback: (ev, button) => button.form.elements.set.value }
  }).catch(() => null);
  if (!choice) return;
  const all = encounterSets();
  let setId = choice;
  if (choice === "__new") {
    setId = foundry.utils.randomID();
    all[setId] = { id: setId, name: uniqueName(setNames(), t("Sets.NewSet")), ids: [] };
  }
  const set = all[setId];
  if (!set) return;
  if (!(set.ids ?? []).includes(id)) set.ids = [...(set.ids ?? []), id];
  await saveSets(all);
  ui.notifications.info(t("Encs.Added", { name: d.name, set: set.name }));
  redraw(app);
}

export const ENC_ACTIONS = {
  encView(event, target) {
    const view = target.dataset.view === "sets" ? "sets" : "list";
    if (view === this.enc.view) return;
    Object.assign(this.enc, { view, selected: null, editing: false, filter: "" });
    redraw(this);
  },
  selectEnc(event, target) {
    const id = target.closest("[data-enc-id]")?.dataset.encId;
    if (id === this.enc.selected) return; // a stray click on the row being edited keeps editing
    select(this, id, false);
  },
  editEnc(event, target) { event.stopPropagation(); select(this, rowId(this, target), true); },
  doneEnc() { this.enc.editing = false; redraw(this); },
  expandEnc(event, target) {
    event.stopPropagation();
    const id = target.closest("[data-enc-id]")?.dataset.encId;
    if (!id) return;
    if (this.enc.expanded.has(id)) this.enc.expanded.delete(id); else this.enc.expanded.add(id);
    redraw(this);
  },
  async deleteEnc(event, target) { event.stopPropagation(); await remove(this, rowId(this, target)); },
  async duplicateEnc(event, target) { event.stopPropagation(); await duplicate(this, rowId(this, target)); },
  encMenu(event, target) {
    event.stopPropagation();
    const row = target.closest(".tides-army-row");
    if (!row) return;
    const r = target.getBoundingClientRect();
    row.dispatchEvent(new PointerEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left, clientY: r.bottom }));
  },
  async addEncounter() {
    const all = customEncounters();
    const id = foundry.utils.randomID();
    all[id] = E.normalizeCustom({ id, name: uniqueName(encNames(), t("Encs.New")), kind: "T", challenge: "fight", distance: 1 });
    await saveCustom(all);
    select(this, id, true);
  },
  async addSet() {
    const all = encounterSets();
    const id = foundry.utils.randomID();
    all[id] = { id, name: uniqueName(setNames(), t("Sets.NewSet")), ids: [] };
    await saveSets(all);
    select(this, id, true);
    if (!currentBattle()) this.render({ parts: ["battle"] });
  },
  async useSet() { await pickSet(this, this.enc.selected); },
  /** The set's quick buttons: every built-in, every custom encounter, or none. */
  async setAll(event, target) {
    const all = encounterSets();
    const set = all[this.enc.selected];
    if (!set) return;
    const which = target.dataset.which;
    const custom = Object.keys(customEncounters());
    const builtIn = E.ENCOUNTERS.map(d => d.id);
    if (which === "none") set.ids = [];
    else set.ids = [...new Set([...(set.ids ?? []), ...(which === "custom" ? custom : builtIn)])];
    await saveSets(all);
    redraw(this);
  }
};

// ---------------------------------------------------------------- saving the forms

/** A change in the encounter or set form. Returns true if it handled it. */
export async function encFormChange(app, event, formData) {
  const target = event?.target;
  if (!app.enc.editing || !target?.closest) return false;
  const data = foundry.utils.expandObject(formData.object);
  if (target.closest(".tides-set-form")) {
    const all = encounterSets();
    const set = all[app.enc.selected];
    if (!set) return true;
    const d = data.set ?? {};
    set.name = String(d.name ?? "").trim() || set.name;
    // Keep the list's order: what was there and is still ticked, then what's newly ticked.
    const ticked = Object.entries(d.ids ?? {}).filter(([, v]) => v).map(([k]) => k);
    set.ids = [...(set.ids ?? []).filter(id => ticked.includes(id)), ...ticked.filter(id => !(set.ids ?? []).includes(id))];
    await saveSets(all);
    if (target.name === "set.name") { updateRowName(app, set.id, set.name); if (!currentBattle()) app.render({ parts: ["battle"] }); }
    else redraw(app);
    return true;
  }
  if (target.closest(".tides-enc-form")) {
    const all = customEncounters();
    const old = all[app.enc.selected];
    if (!old) return true;
    const d = data.enc ?? {};
    const next = E.normalizeCustom({ ...old, ...d, id: old.id, outcomes: { ...(old.outcomes ?? {}), ...(d.outcomes ?? {}) }, results: foundry.utils.mergeObject(old.results ?? {}, d.results ?? {}, { inplace: false }) });
    if (!String(d.name ?? "").trim()) next.name = old.name;
    all[old.id] = next;
    await saveCustom(all);
    // A change that shows or hides parts of the form redraws it; typing in a box only updates the row.
    const reshape = ["enc.kind", "enc.challenge", "enc.timer"].includes(target.name) || (old.kind !== next.kind) || (!!old.challenge !== !!next.challenge) || (!!old.timer !== !!next.timer);
    if (reshape) redraw(app);
    else updateRowName(app, next.id, next.name, metaLine(next));
    return true;
  }
  return false;
}

/** Bring a row's name (and line under it) up to date without redrawing the form being typed in. */
function updateRowName(app, id, name, sub) {
  const row = app.element.querySelector(`.tides-encs .tides-army-row[data-enc-id="${id}"]`);
  if (row) {
    row.dataset.name = name;
    const n = row.querySelector(".tides-army-name");
    if (n) n.textContent = name;
    if (sub != null) { const s = row.querySelector(".tides-army-sub"); if (s) s.textContent = sub; }
  }
  const head = app.element.querySelector(".tides-encs .tides-army-title");
  if (head) head.textContent = name;
}

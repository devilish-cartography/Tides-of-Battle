// The GM's window (the rook button): a Battle tab to run the battle, and an Armies tab to keep the world's armies.
// The Armies tab works like Foundry's journal list: every saved army in a list on the left (+ Add Army at the top,
// and edit / delete / details / ⋮ on each row), the chosen army in the middle (read, or edited after the pen),
// and its HP, Morale and d20 bonuses on the right.
import * as E from "../engine/index.js";
import { SPECIALIST_IDS, SITUATION_GROUPS, OFFICER_ROWS, blankSide, exampleInput, toArmy, signed, savedArmies } from "./army-form.js";
import { battleContext, BATTLE_ACTIONS } from "./battle-window.js";
import { currentBattle } from "./battle-store.js";
import { ENC_ACTIONS, encountersContext, encMenuItems, encFormChange, newEncState } from "./encounters-tab.js";

const ID = "tides-of-battle";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const t = (k, d) => (d ? game.i18n.format(`TIDES.${k}`, d) : game.i18n.localize(`TIDES.${k}`));
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The saved armies as stored: { id: { id, name, side } }, side in the form's shape. */
const TAB_ICON = { battle: "fa-solid fa-khanda", armies: "fa-solid fa-chess-rook", encounters: "fa-solid fa-dice-d20" };

const allArmies = () => foundry.utils.deepClone(game.settings.get(ID, "armies") ?? {});

export class GMWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "tides-gm",
    tag: "form",
    classes: ["tides-of-battle", "tides-gm"],
    window: { title: "TIDES.GM.Title", icon: "fa-solid fa-chess-rook", resizable: true },
    position: { width: 1100, height: 780 },
    form: { handler: GMWindow.#onChange, submitOnChange: true, closeOnSubmit: false },
    actions: {
      // Not "tab": Foundry keeps that action name for its own tabs and never passes it on.
      switchTab: GMWindow.#onTab,
      addArmy: GMWindow.#onAddArmy, addExample: GMWindow.#onAddExample,
      selectArmy: GMWindow.#onSelectArmy, editArmy: GMWindow.#onEditArmy, doneEditing: GMWindow.#onDoneEditing,
      deleteArmy: GMWindow.#onDeleteArmy, expandArmy: GMWindow.#onExpandArmy, armyMenu: GMWindow.#onArmyMenu,
      // The Encounters tab (encounters-tab.js).
      ...ENC_ACTIONS,
      // The battle buttons, each followed by a redraw of the Battle tab.
      ...Object.fromEntries(Object.entries(BATTLE_ACTIONS).map(([name, fn]) => [name, async function (...args) {
        await fn.apply(this, args);
        this.render({ parts: ["battle"] });
      }]))
    }
  };

  static PARTS = {
    tabs: { template: `modules/${ID}/templates/gm-tabs.hbs` },
    battle: { template: `modules/${ID}/templates/battle.hbs`, scrollable: [""] },
    armies: { template: `modules/${ID}/templates/calculator-armies.hbs`, scrollable: [".tides-army-rows", ".tides-army-main"] },
    encounters: { template: `modules/${ID}/templates/encounters.hbs`, scrollable: [".tides-army-rows", ".tides-army-main"] },
    results: { template: `modules/${ID}/templates/calculator-results.hbs`, scrollable: [""] }
  };

  /** Open the GM window on a tab ("battle" or "armies"), or bring it to the front on that tab. */
  static open(tab) {
    const open = foundry.applications.instances.get(GMWindow.DEFAULT_OPTIONS.id);
    if (open) {
      if (tab) open.showTab(tab);
      return open.bringToFront();
    }
    const win = new GMWindow();
    if (tab) win.tab = tab;
    return win.render({ force: true });
  }

  /** Redraw the Battle tab wherever the GM window is open (the battle setting changed). */
  static refresh() {
    foundry.applications.instances.get(GMWindow.DEFAULT_OPTIONS.id)?.render({ parts: ["battle"] });
  }

  /** Which tab is showing. */
  tab = "battle";
  /** The army shown in the middle, whether it is being edited, and which rows show their short details. */
  selected = null;
  editing = false;
  expanded = new Set();
  filterText = "";
  /** The Encounters tab: list or sets, the chosen one, editing, open rows, search text. */
  enc = newEncState();
  /** The ⋮ / right-click menu on the army rows. */
  #menu = null;

  /** Each part gets its own data. */
  async _preparePartContext(partId, context, options) {
    const ctx = { ...(await super._preparePartContext(partId, context, options)) };
    switch (partId) {
      case "tabs":
        ctx.tabs = ["battle", "armies", "encounters"].map(id => ({ id, label: t(`GM.Tab.${id}`), icon: TAB_ICON[id], active: id === this.tab }));
        break;
      case "battle": Object.assign(ctx, battleContext({ gm: true })); break;
      case "armies": Object.assign(ctx, this.#armiesContext()); break;
      case "encounters": Object.assign(ctx, encountersContext(this)); break;
      case "results": {
        const army = this.#selectedArmy();
        ctx.result = army ? armyStats(army.side) : null;
        break;
      }
    }
    return ctx;
  }

  /** Show a tab without redrawing anything. */
  showTab(tab) {
    this.tab = tab;
    if (!this.element) return;
    this.element.dataset.tab = tab;
    this.element.querySelectorAll(".tides-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender?.(context, options);
    // Right-click on a row, or its ⋮ button, opens the same menu.
    this.#menu = new foundry.applications.ux.ContextMenu(this.element, ".tides-armies .tides-army-row", this.#menuItems(), { jQuery: false, fixed: true });
    new foundry.applications.ux.ContextMenu(this.element, ".tides-encs .tides-army-row", encMenuItems(this), { jQuery: false, fixed: true });
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.showTab(this.tab);
    this.element.dataset.armyMode = this.#selectedArmy() ? (this.editing ? "edit" : "view") : "none";
    // The search box filters the rows as you type, without a redraw.
    const filter = this.element.querySelector(".tides-armies .tides-army-filter");
    if (filter && !filter.dataset.wired) {
      filter.dataset.wired = "1";
      filter.value = this.filterText;
      filter.addEventListener("input", () => { this.filterText = filter.value; this.#applyFilter(); });
    }
    this.#applyFilter();
    // The Encounters tab's search box: hides rows that don't match, and group headings left with no rows.
    const encFilter = this.element.querySelector(".tides-encs .tides-enc-filter");
    const applyEnc = () => {
      const q = this.enc.filter.trim().toLowerCase();
      let heading = null, shown = 0;
      const close = () => { if (heading) heading.hidden = !!q && !shown; };
      this.element.querySelectorAll(".tides-encs .tides-army-rows > li").forEach(li => {
        if (li.classList.contains("tides-enc-group")) { close(); heading = li; shown = 0; return; }
        li.hidden = !!q && !(li.dataset.name ?? "").toLowerCase().includes(q);
        if (!li.hidden) shown++;
      });
      close();
    };
    if (encFilter && !encFilter.dataset.wired) {
      encFilter.dataset.wired = "1";
      encFilter.value = this.enc.filter;
      encFilter.addEventListener("input", () => { this.enc.filter = encFilter.value; applyEnc(); });
    }
    applyEnc();
    // Keep the chosen encounter or set in view in the list (a new copy may land far down it).
    // (After Foundry puts back the old scroll position, hence the frame's wait.)
    if (options.parts?.includes("encounters")) requestAnimationFrame(() => this.element?.querySelector(".tides-encs .tides-army-row.active")?.scrollIntoView({ block: "nearest" }));
    // The Battle tab's setup: the battle's name follows the two armies chosen, until the GM types a name of their own.
    const nameBox = this.element.querySelector("[name=battleName]");
    if (nameBox && !nameBox.dataset.wired) {
      nameBox.dataset.wired = "1";
      const label = name => this.element.querySelector(`[name=${name}] option:checked`)?.textContent ?? "";
      const auto = () => `${label("usSource")} vs ${label("themSource")}`;
      let last = nameBox.value;
      for (const name of ["usSource", "themSource"]) {
        this.element.querySelector(`[name=${name}]`)?.addEventListener("change", () => {
          if (nameBox.value === last || !nameBox.value.trim()) nameBox.value = last = auto();
        });
      }
    }
  }

  #applyFilter() {
    const q = this.filterText.trim().toLowerCase();
    this.element.querySelectorAll(".tides-armies .tides-army-row").forEach(row => {
      row.hidden = !!q && !(row.dataset.name ?? "").toLowerCase().includes(q);
    });
  }

  static #onTab(event, target) {
    this.showTab(target.dataset.tab);
  }

  /** The chosen army ({ id, name, side }), or null. */
  #selectedArmy() {
    const a = this.selected ? game.settings.get(ID, "armies")?.[this.selected] : null;
    if (!a) { this.selected = null; this.editing = false; }
    return a ?? null;
  }

  #armiesContext() {
    const picks = game.settings.get(ID, "picks") ?? {};
    const list = savedArmies().map(a => {
      const s = armyStats(a.side);
      return {
        id: a.id, name: a.name,
        undead: a.side.kind === "undead",
        sub: rowSub(a.side, s),
        selected: a.id === this.selected,
        expanded: this.expanded.has(a.id),
        isUs: picks.us === a.id, isThem: picks.them === a.id,
        stats: s
      };
    });
    const army = this.#selectedArmy();
    return {
      list, empty: list.length === 0,
      army: army ? { id: army.id, name: army.name } : null,
      editing: this.editing && !!army,
      form: army && this.editing ? sideForm(army.side) : null,
      sheet: army && !this.editing ? armySheet(army.side) : null
    };
  }

  // ---------------------------------------------------------------- the ⋮ menu

  #menuItems() {
    const id = row => row?.closest?.("[data-army-id]")?.dataset.armyId;
    return [
      { label: "TIDES.Armies.View", icon: '<i class="fa-solid fa-eye"></i>', onClick: (e, row) => this.#select(id(row), false) },
      { label: "TIDES.Armies.Edit", icon: '<i class="fa-solid fa-pen-to-square"></i>', onClick: (e, row) => this.#select(id(row), true) },
      { label: "TIDES.Armies.UseUs", icon: '<i class="fa-solid fa-flag"></i>', onClick: (e, row) => this.#pick("us", id(row)) },
      { label: "TIDES.Armies.UseThem", icon: '<i class="fa-solid fa-skull-crossbones"></i>', onClick: (e, row) => this.#pick("them", id(row)) },
      { label: "TIDES.Armies.Duplicate", icon: '<i class="fa-solid fa-copy"></i>', onClick: (e, row) => this.#duplicate(id(row)) },
      { label: "TIDES.Armies.Delete", icon: '<i class="fa-solid fa-trash"></i>', onClick: (e, row) => this.#delete(id(row)) }
    ];
  }

  static #onArmyMenu(event, target) {
    event.stopPropagation();
    const row = target.closest(".tides-army-row");
    if (!row || !this.#menu) return;
    // Open the menu just under the ⋮ button, as dnd5e's sheets do.
    const r = target.getBoundingClientRect();
    row.dispatchEvent(new PointerEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left, clientY: r.bottom }));
  }

  // ---------------------------------------------------------------- choosing and editing

  #select(id, edit) {
    if (!id) return;
    this.selected = id;
    this.editing = !!edit;
    this.render({ parts: ["armies", "results"] });
  }

  static #onSelectArmy(event, target) {
    const id = target.closest("[data-army-id]")?.dataset.armyId;
    // Clicking the army already shown keeps its mode (so a stray click doesn't end editing).
    if (id === this.selected) return;
    this.#select(id, false);
  }

  static #onEditArmy(event, target) {
    event.stopPropagation();
    this.#select(target.closest("[data-army-id]")?.dataset.armyId ?? this.selected, true);
  }

  static #onDoneEditing() {
    this.editing = false;
    this.render({ parts: ["armies", "results"] });
  }

  static #onExpandArmy(event, target) {
    event.stopPropagation();
    const id = target.closest("[data-army-id]")?.dataset.armyId;
    if (!id) return;
    if (this.expanded.has(id)) this.expanded.delete(id); else this.expanded.add(id);
    this.render({ parts: ["armies"] });
  }

  static async #onDeleteArmy(event, target) {
    event.stopPropagation();
    await this.#delete(target.closest("[data-army-id]")?.dataset.armyId ?? this.selected);
  }

  /** "+ Add Army": a blank army, opened for editing. */
  static async #onAddArmy() {
    const all = allArmies();
    const id = foundry.utils.randomID();
    const side = blankSide(true);
    side.name = uniqueName(all, t("Armies.NewArmy"));
    side.isDefender = false;
    all[id] = { id, name: side.name, side };
    await game.settings.set(ID, "armies", all);
    this.#select(id, true);
    if (!currentBattle()) this.render({ parts: ["battle"] });
  }

  /** The worked example from DESIGN.md: Millbrook village and the Raiders, picked for the next battle. */
  static async #onAddExample() {
    const all = allArmies();
    const ex = exampleInput();
    const ids = {};
    for (const key of ["us", "them"]) {
      const id = foundry.utils.randomID();
      const side = foundry.utils.deepClone(ex[key]);
      side.name = uniqueName(all, side.name);
      all[id] = { id, name: side.name, side };
      ids[key] = id;
    }
    await game.settings.set(ID, "armies", all);
    await game.settings.set(ID, "picks", ids);
    this.#select(ids.us, false);
    if (!currentBattle()) this.render({ parts: ["battle"] });
  }

  async #duplicate(id) {
    const all = allArmies();
    if (!all[id]) return;
    const copy = foundry.utils.randomID();
    const side = foundry.utils.deepClone(all[id].side);
    side.name = uniqueName(all, t("Armies.CopyOf", { name: all[id].name }));
    all[copy] = { id: copy, name: side.name, side };
    await game.settings.set(ID, "armies", all);
    this.#select(copy, false);
    if (!currentBattle()) this.render({ parts: ["battle"] });
  }

  async #delete(id) {
    const all = allArmies();
    if (!all[id]) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: t("Saved.Title") },
      content: `<p>${t("Saved.ConfirmDelete", { name: esc(all[id].name) })}</p>`
    });
    if (!ok) return;
    delete all[id];
    await game.settings.set(ID, "armies", all);
    const picks = { ...(game.settings.get(ID, "picks") ?? {}) };
    if (picks.us === id || picks.them === id) {
      for (const k of ["us", "them"]) if (picks[k] === id) delete picks[k];
      await game.settings.set(ID, "picks", picks);
    }
    if (this.selected === id) { this.selected = null; this.editing = false; }
    this.expanded.delete(id);
    this.render({ parts: ["armies", "results", "battle"] });
  }

  /** "Use as our army" / "Use as the enemy": chosen on the Battle tab for the next battle. */
  async #pick(key, id) {
    if (!id) return;
    const picks = { ...(game.settings.get(ID, "picks") ?? {}) };
    picks[key] = id;
    const other = key === "us" ? "them" : "us";
    if (picks[other] === id) delete picks[other];
    await game.settings.set(ID, "picks", picks);
    const name = game.settings.get(ID, "armies")?.[id]?.name ?? "";
    ui.notifications.info(t(key === "us" ? "Armies.PickedUs" : "Armies.PickedThem", { name }));
    this.render({ parts: ["armies", "battle"] });
  }

  /** Every change in the edit form is saved to the army straight away. */
  static async #onChange(event, form, formData) {
    if (await encFormChange(this, event, formData)) return;
    if (!this.editing || !event?.target?.closest?.(".tides-army-form")) return;
    const all = allArmies();
    const entry = all[this.selected];
    if (!entry) return;
    const d = foundry.utils.expandObject(formData.object).army ?? {};
    // Number boxes left empty come through as null: treat them as 0.
    for (const f of ["untrained", "trained", "necromancers", "cha", "speech"]) d[f] = Number(d[f]) || 0;
    d.spec ??= {};
    for (const sp of SPECIALIST_IDS) d.spec[sp] = Number(d.spec[sp]) || 0;
    // Officer rows come through as { 0: {...}, 1: {...} }: make them a list again.
    if (d.officers) d.officers = Object.values(d.officers).map(o => ({ name: o?.name ?? "", bonus: Math.max(1, Math.min(5, Number(o?.bonus) || 1)) }));
    const kindChanged = d.kind !== entry.side.kind;
    // Keep what the form doesn't show for this army type (an undead army has no situation boxes, for example).
    const side = foundry.utils.mergeObject(foundry.utils.mergeObject(blankSide(true), entry.side), d);
    side.name = (side.name ?? "").trim() || entry.name;
    entry.side = side;
    entry.name = side.name;
    await game.settings.set(ID, "armies", all);
    // Undead armies have other boxes, so a change of type redraws the form; otherwise only the numbers.
    if (kindChanged) return this.render({ parts: ["armies", "results"] });
    this.#updateRow(entry);
    const parts = ["results"];
    if (!currentBattle()) parts.push("battle"); // the setup lists the armies by name
    this.render({ parts });
  }

  /** Bring one row of the list up to date without redrawing the form being typed in. */
  #updateRow(entry) {
    const row = this.element.querySelector(`.tides-army-row[data-army-id="${entry.id}"]`);
    if (!row) return;
    row.dataset.name = entry.name;
    const name = row.querySelector(".tides-army-name");
    if (name) name.textContent = entry.name;
    const sub = row.querySelector(".tides-army-sub");
    if (sub) sub.textContent = rowSub(entry.side, armyStats(entry.side));
    const head = this.element.querySelector(".tides-army-main .tides-army-title");
    if (head) head.textContent = entry.name;
  }
}

// ---------------------------------------------------------------- helpers

/** "Living · 85 soldiers" under a row's name. */
function rowSub(side, stats) {
  return `${t(side.kind === "undead" ? "Calculator.Undead" : "Calculator.Living")} · ${t("Armies.SoldiersN", { n: stats.headCount })}`;
}

/** A d20 bonus: "+5", "+0", "-1". */
const d20 = v => (v >= 0 ? `+${v}` : `${v}`);

/** "New army", or "New army 2" if that name is taken. */
function uniqueName(all, base) {
  const taken = new Set(Object.values(all).map(a => a.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base} ${n}`.toLowerCase())) return `${base} ${n}`;
}

/**
 * An army's numbers on its own: HP, Morale, soldiers and the d20 bonuses, as our army.
 * Outnumbering depends on the enemy, so it isn't counted here: worked out against an army of the same size.
 * The Battle tab adds it when the battle starts.
 */
export function armyStats(side) {
  try {
    const b = E.createBattle({ us: toArmy(side, true), them: toArmy(side, false) });
    const bonus = E.clashBonuses(b);
    const a = b.sides.us, hpB = bonus.hp.us, mB = bonus.morale.us;
    return {
      name: a.name,
      headCount: E.headCount(a.troops), hp: a.hp,
      morale: a.morale ?? "—", mindless: a.morale == null,
      moraleParts: a.moraleParts.map(p => ({ label: p.label, value: signed(p.value) })),
      hpBonus: d20(hpB.total), hpParts: hpB.parts.map(p => ({ label: p.label, value: signed(p.value) })),
      moraleBonus: d20(mB.total), moraleBonusParts: mB.parts.map(p => ({ label: p.label, value: signed(p.value) })),
      necromancers: a.necromancers?.start ?? 0,
      seen: E.describe(a)
    };
  } catch (err) {
    console.error(`${ID} |`, err);
    return { name: side?.name ?? "?", headCount: 0, hp: 0, morale: "—", error: true, moraleParts: [], hpParts: [], moraleBonusParts: [], hpBonus: "+0", moraleBonus: "+0", seen: {} };
  }
}

/*
 * The modifiers, grouped by what they change: HP or Morale.
 * A defence that adds to both contests (the gatehouse) sits with HP, its label naming both effects.
 */
const DEF_HP = Object.keys(E.DEFENCES).filter(id => E.DEFENCES[id].hpRoll);
const DEF_MORALE = Object.keys(E.DEFENCES).filter(id => !E.DEFENCES[id].hpRoll && E.DEFENCES[id].moraleRoll);
const TRAIT_ROLL = Object.keys(E.TRAITS).filter(id => E.TRAITS[id].moraleRoll);
const TRAIT_OTHER = Object.keys(E.TRAITS).filter(id => !E.TRAITS[id].moraleRoll);

/** "Terrifying (Morale contest +2)". */
const rollTraitLabel = id => `${E.TRAITS[id].label.split(" (")[0]} (${t("Armies.EffMorale", { n: signed(E.TRAITS[id].moraleRoll) })})`;

/** "Palisade / ditch (HP contest +2)", "Gatehouse / towers (HP contest +1, Morale contest +1)". */
function defenceLabel(id) {
  const d = E.DEFENCES[id], bits = [];
  if (d.hpRoll) bits.push(t("Armies.EffHP", { n: signed(d.hpRoll) }));
  if (d.moraleRoll) bits.push(t("Armies.EffMorale", { n: signed(d.moraleRoll) }));
  return `${d.label} (${bits.join(", ")})`;
}

/** The edit form's data for one army. Every army can have officers and defences; they count when it fights as ours. */
function sideForm(s) {
  const check = (ids, table, picked, label = id => table[id].label) => ids.map(id => ({ id, label: label(id), checked: !!picked?.[id] }));
  return {
    s,
    officers: Array.from({ length: OFFICER_ROWS }, (_, i) => ({ i, name: s.officers?.[i]?.name ?? "", bonus: s.officers?.[i]?.bonus ?? 1 })),
    undead: s.kind === "undead",
    specialists: SPECIALIST_IDS.map(id => ({ id, label: E.SPECIALISTS[id].label, value: s.spec?.[id] ?? 0 })),
    situation: SITUATION_GROUPS.map(group => ({
      group, label: t(`Calculator.Group.${group}`), value: s.situation?.[group] ?? "",
      options: Object.entries(E.SITUATION).filter(([, d]) => d.group === group)
        .map(([id, d]) => ({ id, label: `${d.label} (${signed(d.morale)})`, selected: s.situation?.[group] === id }))
    })),
    prep: check(Object.keys(E.PREPARATION), E.PREPARATION, s.prep, id => `${E.PREPARATION[id].label} (+${E.PREPARATION[id].morale})`),
    hpDefences: check(DEF_HP, E.DEFENCES, s.def, defenceLabel),
    moraleDefences: check(DEF_MORALE, E.DEFENCES, s.def, defenceLabel),
    rollTraits: check(TRAIT_ROLL, E.TRAITS, s.trait, rollTraitLabel),
    otherTraits: check(TRAIT_OTHER, E.TRAITS, s.trait)
  };
}

/** The read-only view of one army: only what has been filled in, grouped the same way as the form. */
function armySheet(s) {
  const undead = s.kind === "undead";
  const on = (ids, picked, label) => ids.filter(id => picked?.[id]).map(label);
  const troops = [];
  if (s.untrained) troops.push({ label: t("Calculator.Untrained"), value: s.untrained });
  if (s.trained) troops.push({ label: t("Calculator.Trained"), value: s.trained });
  for (const id of SPECIALIST_IDS) if (s.spec?.[id]) troops.push({ label: E.SPECIALISTS[id].label, value: s.spec[id] });
  if (undead && s.necromancers) troops.push({ label: t("Calculator.Necromancers"), value: s.necromancers });
  const situation = undead ? [] : SITUATION_GROUPS.filter(g => s.situation?.[g] && E.SITUATION[s.situation[g]])
    .map(g => ({ label: t(`Calculator.Group.${g}`), value: `${E.SITUATION[s.situation[g]].label} (${signed(E.SITUATION[s.situation[g]].morale)})` }));
  const prep = undead ? [] : on(Object.keys(E.PREPARATION), s.prep, id => `${E.PREPARATION[id].label} (+${E.PREPARATION[id].morale})`);
  if (!undead && s.speech) prep.push(`${t("Calculator.Speech")}: +${s.speech}`);
  const defending = !!s.isDefender;
  const cha = Number(s.cha) || 0;
  const hp = defending ? on(DEF_HP, s.def, defenceLabel) : [];
  const moraleRoll = [];
  if (cha) moraleRoll.push(`${t("Armies.Cha")} (${t("Armies.EffMorale", { n: signed(cha) })})`);
  if (defending) moraleRoll.push(...on(DEF_MORALE, s.def, defenceLabel));
  moraleRoll.push(...on(TRAIT_ROLL, s.trait, rollTraitLabel));
  return {
    kind: t(undead ? "Calculator.Undead" : "Calculator.Living"),
    troops,
    commander: s.commanderName || "",
    officers: (s.officers ?? []).filter(o => (o?.name ?? "").trim()).map(o => `${o.name.trim()} (+${Number(o.bonus) || 1})`),
    defending,
    hp,
    situation, prep, moraleRoll,
    otherTraits: on(TRAIT_OTHER, s.trait, id => E.TRAITS[id].label),
    hasMorale: situation.length || prep.length || moraleRoll.length || on(TRAIT_OTHER, s.trait, id => id).length
  };
}

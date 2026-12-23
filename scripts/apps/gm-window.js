// The GM's window (the rook button): a Battle tab to run the battle, and an Armies tab to describe and save armies.
import * as E from "../engine/index.js";
import { SPECIALIST_IDS, SITUATION_GROUPS, OFFICER_ROWS, blankSide, exampleInput, toArmy, signed, savedArmies } from "./army-form.js";
import { battleContext, BATTLE_ACTIONS } from "./battle-window.js";
import { currentBattle } from "./battle-store.js";

const ID = "tides-of-battle";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class GMWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "tides-gm",
    tag: "form",
    classes: ["tides-of-battle", "tides-gm"],
    window: { title: "TIDES.GM.Title", icon: "fa-solid fa-chess-rook", resizable: true },
    position: { width: 1000, height: 780 },
    form: { handler: GMWindow.#onChange, submitOnChange: true, closeOnSubmit: false },
    actions: {
      // Not "tab": Foundry keeps that action name for its own tabs and never passes it on.
      switchTab: GMWindow.#onTab,
      example: GMWindow.#onExample, clear: GMWindow.#onClear,
      saveArmy: GMWindow.#onSaveArmy, loadArmy: GMWindow.#onLoadArmy, deleteArmy: GMWindow.#onDeleteArmy,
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
    armies: { template: `modules/${ID}/templates/calculator-armies.hbs`, scrollable: [""] },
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

  constructor(options) {
    super(options);
    const saved = game.settings.get(ID, "calculator");
    this.input = saved?.us ? foundry.utils.mergeObject({ us: blankSide(true), them: blankSide(false) }, saved) : exampleInput();
  }

  /** Each part gets its own data (the Battle tab and the Armies tab both use "sides", meaning different things). */
  async _preparePartContext(partId, context, options) {
    const ctx = { ...(await super._preparePartContext(partId, context, options)) };
    switch (partId) {
      case "tabs":
        ctx.tabs = ["battle", "armies"].map(id => ({ id, label: game.i18n.localize(`TIDES.GM.Tab.${id}`), icon: id === "battle" ? "fa-solid fa-khanda" : "fa-solid fa-chess-rook", active: id === this.tab }));
        break;
      case "battle": Object.assign(ctx, battleContext({ gm: true })); break;
      case "armies": ctx.sides = ["us", "them"].map(key => this.#sideForm(key)); break;
      case "results": ctx.results = this.#results(); break;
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

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.showTab(this.tab);
  }

  static #onTab(event, target) {
    this.showTab(target.dataset.tab);
  }

  #sideForm(key) {
    const isUs = key === "us";
    const s = this.input[key];
    const check = (table, picked, extra = () => true) =>
      Object.entries(table).filter(([id]) => extra(id)).map(([id, d]) => ({ id, label: d.label, checked: !!picked?.[id] }));
    return {
      key, isUs, s,
      officers: isUs ? Array.from({ length: OFFICER_ROWS }, (_, i) => ({ i, name: s.officers?.[i]?.name ?? "", bonus: s.officers?.[i]?.bonus ?? 1 })) : [],
      saved: savedArmies().map(a => ({ id: a.id, name: a.name })),
      heading: game.i18n.localize(isUs ? "TIDES.Calculator.Us" : "TIDES.Calculator.Them"),
      undead: s.kind === "undead",
      specialists: SPECIALIST_IDS.map(id => ({ id, label: E.SPECIALISTS[id].label, value: s.spec?.[id] ?? 0 })),
      situation: SITUATION_GROUPS.map(group => ({
        group, label: game.i18n.localize(`TIDES.Calculator.Group.${group}`), value: s.situation?.[group] ?? "",
        options: Object.entries(E.SITUATION).filter(([, d]) => d.group === group)
          .map(([id, d]) => ({ id, label: `${d.label} (${signed(d.morale)})`, selected: s.situation?.[group] === id }))
      })),
      prep: check(E.PREPARATION, s.prep).map(p => ({ ...p, label: `${p.label} (+${E.PREPARATION[p.id].morale})` })),
      defences: isUs ? check(E.DEFENCES, s.def) : [],
      traits: check(E.TRAITS, s.trait)
    };
  }

  #results() {
    try {
      const b = E.createBattle({ us: toArmy(this.input.us, true), them: toArmy(this.input.them, false) });
      const bonus = E.clashBonuses(b);
      return ["us", "them"].map(key => {
        const a = b.sides[key];
        const hpB = bonus.hp[key], mB = bonus.morale[key];
        const capped = (x) => (x.counted !== x.total ? game.i18n.format("TIDES.Calculator.Capped", { n: signed(x.counted) }) : "");
        return {
          key, name: a.name,
          headCount: E.headCount(a.troops), hp: a.hp,
          morale: a.morale ?? "—", mindless: a.morale == null,
          moraleParts: a.moraleParts.map(p => ({ label: p.label, value: signed(p.value) })),
          hpBonus: signed(hpB.total), hpCapped: capped(hpB), hpParts: hpB.parts.map(p => ({ label: p.label, value: signed(p.value) })),
          moraleBonus: signed(mB.total), moraleCapped: capped(mB), moraleBonusParts: mB.parts.map(p => ({ label: p.label, value: signed(p.value) })),
          necromancers: a.necromancers?.start ?? 0,
          seen: E.describe(a)
        };
      });
    } catch (err) {
      console.error(`${ID} |`, err);
      return [];
    }
  }

  /** Every change: store it, then redraw. A change of army type redraws the whole form (undead fields). */
  static async #onChange(event, form, formData) {
    // Only changes on the Armies tab are stored. (The Battle tab's own boxes are read when its buttons are pressed.)
    if (!event?.target?.closest?.(".tides-armies")) return;
    const data = foundry.utils.expandObject(formData.object);
    const kindChanged = ["us", "them"].some(k => data[k]?.kind !== this.input[k].kind);
    for (const k of ["us", "them"]) {
      // Number boxes left empty come through as null: treat them as 0.
      const d = data[k];
      for (const f of ["untrained", "trained", "necromancers", "cha", "speech"]) d[f] = Number(d[f]) || 0;
      for (const sp of SPECIALIST_IDS) d.spec[sp] = Number(d.spec?.[sp]) || 0;
      // Officer rows come through as { 0: {...}, 1: {...} }: make them a list again.
      if (d.officers) d.officers = Object.values(d.officers).map(o => ({ name: o?.name ?? "", bonus: Math.max(1, Math.min(5, Number(o?.bonus) || 1)) }));
      this.input[k] = foundry.utils.mergeObject(blankSide(k === "us"), d);
    }
    await game.settings.set(ID, "calculator", this.input);
    // With no battle running, the Battle tab's setup lists these armies, so it is redrawn too.
    const parts = kindChanged ? ["armies", "results"] : ["results"];
    if (!currentBattle()) parts.push("battle");
    this.render({ parts });
  }

  /** The saved-army list beside the clicked button. */
  static #picked(target) {
    return target.closest("fieldset")?.querySelector("select.tides-saved")?.value || "";
  }

  /** Save this side under its Name; saving again under the same name replaces it (after asking). */
  static async #onSaveArmy(event, target) {
    const key = target.dataset.side;
    const side = this.input[key];
    const name = (side.name || "").trim();
    if (!name) return ui.notifications.warn(game.i18n.localize("TIDES.Saved.NeedName"));
    const all = foundry.utils.deepClone(game.settings.get(ID, "armies") ?? {});
    const existing = Object.values(all).find(a => a.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: game.i18n.localize("TIDES.Saved.Title") },
        content: `<p>${game.i18n.format("TIDES.Saved.Replace", { name: foundry.utils.escapeHTML(existing.name) })}</p>`
      });
      if (!ok) return;
    }
    const id = existing?.id ?? foundry.utils.randomID();
    all[id] = { id, name, side: foundry.utils.deepClone(side) };
    await game.settings.set(ID, "armies", all);
    ui.notifications.info(game.i18n.format("TIDES.Saved.Done", { name }));
    this.render({ parts: ["armies"] });
  }

  /** Put a saved army into this side. Our army keeps its current defences. */
  static async #onLoadArmy(event, target) {
    const key = target.dataset.side;
    const saved = (game.settings.get(ID, "armies") ?? {})[GMWindow.#picked(target)];
    if (!saved) return ui.notifications.warn(game.i18n.localize("TIDES.Saved.PickOne"));
    const side = foundry.utils.mergeObject(blankSide(key === "us"), foundry.utils.deepClone(saved.side));
    // Defences belong to the place, not the army: our side keeps its own; the enemy never has any.
    if (key === "us") { side.isDefender = this.input.us.isDefender; side.def = foundry.utils.deepClone(this.input.us.def ?? {}); }
    else { side.isDefender = false; side.def = {}; }
    this.input[key] = side;
    await game.settings.set(ID, "calculator", this.input);
    this.render();
  }

  static async #onDeleteArmy(event, target) {
    const id = GMWindow.#picked(target);
    const all = foundry.utils.deepClone(game.settings.get(ID, "armies") ?? {});
    if (!all[id]) return ui.notifications.warn(game.i18n.localize("TIDES.Saved.PickOne"));
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("TIDES.Saved.Title") },
      content: `<p>${game.i18n.format("TIDES.Saved.ConfirmDelete", { name: foundry.utils.escapeHTML(all[id].name) })}</p>`
    });
    if (!ok) return;
    delete all[id];
    await game.settings.set(ID, "armies", all);
    this.render({ parts: ["armies"] });
  }

  static async #onExample() {
    this.input = exampleInput();
    await game.settings.set(ID, "calculator", this.input);
    this.render();
  }

  static async #onClear() {
    this.input = { us: blankSide(true), them: blankSide(false) };
    await game.settings.set(ID, "calculator", this.input);
    this.render();
  }
}

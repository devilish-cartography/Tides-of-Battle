// The Army Calculator: the GM describes both armies and sees their HP, Morale and roll bonuses.
import * as E from "../engine/index.js";

const ID = "tides-of-battle";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const SPECIALIST_IDS = Object.keys(E.SPECIALISTS);
const SITUATION_GROUPS = ["cause", "supply", "condition"];

/** A blank side, in the form's own shape. */
export function blankSide(isUs) {
  return {
    name: isUs ? "Our army" : "The enemy", kind: "living", isDefender: isUs,
    untrained: 0, trained: 0, spec: Object.fromEntries(SPECIALIST_IDS.map(k => [k, 0])), necromancers: 0,
    commanderName: "", cha: 0,
    situation: { cause: "", supply: "", condition: "" },
    prep: {}, speech: 0, def: {}, trait: {}
  };
}

/** Test battle 1 from DESIGN.md, so the GM can see a worked example. */
function exampleInput() {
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
    traits: on(side.trait)
  };
}

const signed = v => (v > 0 ? `+${v}` : `${v}`);

/** Saved armies live in the world (GM only). Stored as { id: { id, name, side } }, side in the form's shape. */
export function savedArmies() {
  return Object.values(game.settings.get(ID, "armies") ?? {}).sort((a, b) => a.name.localeCompare(b.name));
}

export class ArmyCalculator extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "tides-army-calculator",
    tag: "form",
    classes: ["tides-of-battle", "tides-calculator"],
    window: { title: "TIDES.Calculator.Title", icon: "fa-solid fa-chess-rook", resizable: true },
    position: { width: 980, height: 760 },
    form: { handler: ArmyCalculator.#onChange, submitOnChange: true, closeOnSubmit: false },
    actions: { example: ArmyCalculator.#onExample, clear: ArmyCalculator.#onClear, saveArmy: ArmyCalculator.#onSaveArmy, loadArmy: ArmyCalculator.#onLoadArmy, deleteArmy: ArmyCalculator.#onDeleteArmy }
  };

  static PARTS = {
    armies: { template: `modules/${ID}/templates/calculator-armies.hbs`, scrollable: [""] },
    results: { template: `modules/${ID}/templates/calculator-results.hbs`, scrollable: [""] }
  };

  constructor(options) {
    super(options);
    const saved = game.settings.get(ID, "calculator");
    this.input = saved?.us ? foundry.utils.mergeObject({ us: blankSide(true), them: blankSide(false) }, saved) : exampleInput();
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    ctx.sides = ["us", "them"].map(key => this.#sideForm(key));
    ctx.results = this.#results();
    return ctx;
  }

  #sideForm(key) {
    const isUs = key === "us";
    const s = this.input[key];
    const check = (table, picked, extra = () => true) =>
      Object.entries(table).filter(([id]) => extra(id)).map(([id, d]) => ({ id, label: d.label, checked: !!picked?.[id] }));
    return {
      key, isUs, s,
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
    const data = foundry.utils.expandObject(formData.object);
    const kindChanged = ["us", "them"].some(k => data[k]?.kind !== this.input[k].kind);
    for (const k of ["us", "them"]) {
      // Number boxes left empty come through as null: treat them as 0.
      const d = data[k];
      for (const f of ["untrained", "trained", "necromancers", "cha", "speech"]) d[f] = Number(d[f]) || 0;
      for (const sp of SPECIALIST_IDS) d.spec[sp] = Number(d.spec?.[sp]) || 0;
      this.input[k] = foundry.utils.mergeObject(blankSide(k === "us"), d);
    }
    await game.settings.set(ID, "calculator", this.input);
    this.render({ parts: kindChanged ? ["armies", "results"] : ["results"] });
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
    const saved = (game.settings.get(ID, "armies") ?? {})[ArmyCalculator.#picked(target)];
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
    const id = ArmyCalculator.#picked(target);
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

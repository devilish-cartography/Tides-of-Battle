// The Army Calculator: the GM describes both armies and sees their HP, Morale and roll bonuses.
import * as E from "../engine/index.js";

const ID = "tides-of-battle";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const SPECIALIST_IDS = Object.keys(E.SPECIALISTS);
const SITUATION_GROUPS = ["cause", "supply", "condition"];

/** A blank side, in the form's own shape. */
function blankSide(isUs) {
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
function toArmy(side, isUs) {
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

export class ArmyCalculator extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "tides-army-calculator",
    tag: "form",
    classes: ["tides-of-battle", "tides-calculator"],
    window: { title: "TIDES.Calculator.Title", icon: "fa-solid fa-chess-rook", resizable: true },
    position: { width: 980, height: 760 },
    form: { handler: ArmyCalculator.#onChange, submitOnChange: true, closeOnSubmit: false },
    actions: { example: ArmyCalculator.#onExample, clear: ArmyCalculator.#onClear }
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

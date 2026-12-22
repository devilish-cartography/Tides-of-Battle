// The battle window. The GM sets up a battle, presses Clash! each round, adds reinforcements and adjusts by hand.
// Players get a read-only view: their own army in numbers, the enemy only in words.
import * as E from "../engine/index.js";
import { toArmy, savedArmies } from "./army-calculator.js";
import { currentBattle, saveBattle } from "./battle-store.js";
import { rollClash, postClash, postNews, endText } from "./clash-card.js";

const ID = "tides-of-battle";
const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const UNDO_LIMIT = 10;
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const signed = v => (v > 0 ? `+${v}` : `${v}`);
const pct = (v, max) => (max > 0 ? Math.max(0, Math.min(100, Math.round((v / max) * 100))) : 0);
// Players see the enemy only in words, so its bars fill to the word's band, never the exact fraction.
const BAND_FILL = [100, 75, 50, 25];
const bandPct = (word, table) => BAND_FILL[Math.max(0, table.findIndex(([, w]) => w === word))];

export class BattleWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "tides-battle",
    classes: ["tides-of-battle", "tides-battle"],
    window: { title: "TIDES.Battle.Title", icon: "fa-solid fa-shield-halved", resizable: true },
    position: { width: 720, height: "auto" },
    actions: {
      start: BattleWindow.#onStart,
      clash: BattleWindow.#onClash,
      undo: BattleWindow.#onUndo,
      endBattle: BattleWindow.#onEndBattle,
      reinforce: BattleWindow.#onReinforce,
      adjust: BattleWindow.#onAdjust,
      openCalculator: () => game.modules.get(ID).api.openCalculator()
    }
  };

  static PARTS = { main: { template: `modules/${ID}/templates/battle.hbs`, scrollable: [".tides-ledger"] } };

  /** GM only: copies of the battle before each change, newest last (this browser, this session). */
  static history = [];

  /** Open the window, or bring it to the front. */
  static open() {
    const open = foundry.applications.instances.get(BattleWindow.DEFAULT_OPTIONS.id);
    if (open) { open.render(); return open.bringToFront(); }
    return new BattleWindow().render({ force: true });
  }

  /** Redraw the window wherever it is open (called when the battle setting changes). */
  static refresh() {
    foundry.applications.instances.get(BattleWindow.DEFAULT_OPTIONS.id)?.render();
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const isGM = game.user.isGM;
    const b = currentBattle();
    ctx.isGM = isGM;
    ctx.battle = !!b;
    if (!b) {
      if (isGM) ctx.setup = this.#setupContext();
      return ctx;
    }
    const bonus = E.clashBonuses(b);
    ctx.name = b.name;
    ctx.round = b.round;
    ctx.ended = b.ended ? endText(b) : "";
    ctx.endedClass = b.ended ? (b.ended.winner === "us" ? "win" : b.ended.winner === "them" ? "loss" : "draw") : "";
    ctx.lull = b.lull;
    ctx.canUndo = isGM && BattleWindow.history.length > 0;
    ctx.saved = savedArmies().map(a => ({ id: a.id, name: a.name }));
    ctx.sides = ["us", "them"].map(key => {
      const a = b.sides[key];
      const words = E.describe(a);
      const numbers = isGM || key === "us";
      return {
        key, name: a.name, isUs: key === "us", numbers,
        hp: a.hp, hp0: a.hp0, hpPct: numbers ? pct(a.hp, a.hp0) : bandPct(words.hp, E.DESCRIPTORS.hp),
        hasMorale: a.morale != null, morale: a.morale, morale0: a.morale0,
        moralePct: a.morale == null ? 100 : numbers ? pct(a.morale, a.morale0) : bandPct(words.morale, E.DESCRIPTORS.morale),
        words,
        soldiers: E.headCount(a.troops),
        commander: a.commander ? `${a.commander.name || game.i18n.localize("TIDES.Battle.Commander")}${a.commander.status !== "active" ? ` (${game.i18n.localize(`TIDES.Battle.Status.${a.commander.status}`)})` : ""}` : "",
        necromancers: a.necromancers ? `${a.necromancers.alive} / ${a.necromancers.start}` : "",
        hpBonus: isGM ? signed(bonus.hp[key].counted) : "",
        moraleBonus: isGM ? signed(bonus.morale[key].counted) : "",
        hpTip: isGM ? bonus.hp[key].parts.map(p => `${p.label} ${signed(p.value)}`).join("\n") : "",
        moraleTip: isGM ? bonus.morale[key].parts.map(p => `${p.label} ${signed(p.value)}`).join("\n") : ""
      };
    });
    const last = b.lastClash;
    if (last) {
      ctx.last = {
        round: last.round, lull: last.lull,
        hp: last.hp ? { us: last.hp.totals.us, them: last.hp.totals.them, loser: last.hp.loser ? b.sides[last.hp.loser].name : "" } : null,
        morale: last.morale ? { us: last.morale.totals.us, them: last.morale.totals.them, loser: last.morale.loser ? b.sides[last.morale.loser].name : "" } : null
      };
    }
    if (isGM) ctx.ledger = b.ledger.slice(-40).reverse().map(l => ({ round: l.round, text: l.text }));
    return ctx;
  }

  #setupContext() {
    const calc = game.settings.get(ID, "calculator") ?? {};
    const sources = [];
    if (calc.us) sources.push({ value: "calc:us", label: game.i18n.format("TIDES.Battle.FromCalcUs", { name: calc.us.name || "?" }) });
    if (calc.them) sources.push({ value: "calc:them", label: game.i18n.format("TIDES.Battle.FromCalcThem", { name: calc.them.name || "?" }) });
    for (const a of savedArmies()) sources.push({ value: `saved:${a.id}`, label: game.i18n.format("TIDES.Battle.FromSaved", { name: a.name }) });
    const pick = (want) => sources.map(s => ({ ...s, selected: s.value === want }));
    return {
      name: calc.us?.name && calc.them?.name ? `${calc.us.name} vs ${calc.them.name}` : game.i18n.localize("TIDES.Battle.DefaultName"),
      us: pick("calc:us"), them: pick("calc:them"), empty: sources.length === 0
    };
  }

  /** The form-shaped army for a setup choice ("calc:us", "calc:them" or "saved:<id>"). */
  static #source(value) {
    const [kind, ref] = value.split(":");
    if (kind === "calc") return game.settings.get(ID, "calculator")?.[ref] ?? null;
    return (game.settings.get(ID, "armies") ?? {})[ref]?.side ?? null;
  }

  /** Change the battle: remember the old state for Undo, apply, save. */
  static async #change(fn) {
    const b = currentBattle();
    if (!b) return;
    BattleWindow.history.push(foundry.utils.deepClone(b));
    if (BattleWindow.history.length > UNDO_LIMIT) BattleWindow.history.shift();
    const out = await fn(b);
    await saveBattle(b);
    return { b, out };
  }

  static async #onStart() {
    const el = this.element;
    const usSide = BattleWindow.#source(el.querySelector("[name=usSource]")?.value ?? "");
    const themSide = BattleWindow.#source(el.querySelector("[name=themSource]")?.value ?? "");
    if (!usSide || !themSide) return ui.notifications.warn(game.i18n.localize("TIDES.Battle.PickBoth"));
    // Defences belong to the place: they always come from the Army Calculator's "Our army" column.
    const calcUs = game.settings.get(ID, "calculator")?.us;
    const us = toArmy({ ...usSide, isDefender: calcUs?.isDefender ?? usSide.isDefender, def: calcUs?.def ?? usSide.def }, true);
    const them = toArmy(themSide, false);
    if (!E.headCount(us.troops) || !E.headCount(them.troops)) return ui.notifications.warn(game.i18n.localize("TIDES.Battle.NoTroops"));
    const name = (el.querySelector("[name=battleName]")?.value || "").trim() || game.i18n.localize("TIDES.Battle.DefaultName");
    const b = E.createBattle({ name, us, them });
    b.id = foundry.utils.randomID();
    BattleWindow.history = [];
    await saveBattle(b);
    await postNews(b, game.i18n.format("TIDES.Card.Begins", { us: esc(b.sides.us.name), them: esc(b.sides.them.name) }));
    this.render();
  }

  static async #onClash() {
    const b0 = currentBattle();
    if (!b0 || b0.ended) return;
    const button = this.element.querySelector("[data-action=clash]");
    if (button) button.disabled = true;
    try {
      // Roll first (outside the change), so a failed roll changes nothing.
      const { natural, rolls } = b0.lull ? { natural: null, rolls: [] } : await rollClash(b0);
      const { b, out } = await BattleWindow.#change(b => {
        const result = b.lull ? E.clash(b, null) : E.clash(b, natural);
        b.lastClash = result.skipped ? { round: b.round, lull: true } : { round: result.round, hp: { totals: result.hp.totals, loser: result.hp.loser }, morale: { totals: result.morale.totals, loser: result.morale.loser } };
        if (!b.ended) E.endRound(b);
        return result;
      });
      await postClash(b, out, rolls);
    } finally {
      this.render();
    }
  }

  static async #onUndo() {
    const prev = BattleWindow.history.pop();
    if (!prev) return;
    await saveBattle(prev);
    ui.notifications.info(game.i18n.localize("TIDES.Battle.Undone"));
    this.render();
  }

  static async #onEndBattle() {
    const b = currentBattle();
    if (!b) return;
    if (!b.ended) {
      const ok = await DialogV2.confirm({ window: { title: game.i18n.localize("TIDES.Battle.EndTitle") }, content: `<p>${game.i18n.localize("TIDES.Battle.EndConfirm")}</p>` });
      if (!ok) return;
    }
    BattleWindow.history = [];
    await saveBattle(null);
    this.render();
  }

  static async #onReinforce(event, target) {
    const side = target.dataset.side;
    const pickEl = target.closest(".tides-reinforce")?.querySelector("select");
    const saved = (game.settings.get(ID, "armies") ?? {})[pickEl?.value];
    if (!saved) return ui.notifications.warn(game.i18n.localize("TIDES.Saved.PickOne"));
    const input = toArmy(saved.side, false);
    if (!E.headCount(input.troops)) return ui.notifications.warn(game.i18n.localize("TIDES.Battle.NoTroops"));
    const res = await BattleWindow.#change(b => E.reinforce(b, side, { ...input, name: saved.name }));
    if (!res) return;
    const { b, out } = res;
    const joined = esc(b.sides[side].name);
    // Players learn of our reinforcements in numbers, the enemy's only in words.
    const text = side === "us"
      ? game.i18n.format("TIDES.Card.ReinforceUs", { name: esc(saved.name), side: joined, hp: out.hpGain, morale: out.moraleGain })
      : game.i18n.format("TIDES.Card.ReinforceThem", { name: esc(saved.name), side: joined });
    await postNews(b, text);
    this.render();
  }

  static async #onAdjust(event, target) {
    const { side, stat } = target.dataset;
    const amount = Number(target.dataset.amount);
    await BattleWindow.#change(b => (stat === "hp" ? E.changeHP(b, side, amount, "set by the GM") : E.changeMorale(b, side, amount, "set by the GM")));
    this.render();
  }
}

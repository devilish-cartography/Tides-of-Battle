// The battle: what both windows show of it, the GM's actions on it, and the players' read-only view.
// - battleContext(): the data for templates/battle.hbs. gm=false shows the enemy only in words.
// - BATTLE_ACTIONS: the GM's buttons (Start, Clash!, Undo, encounters...), used by the GM window (gm-window.js).
// - PlayerView: the shield button's window. Players see the battle and choose which encounter the party goes after.
// - applyPlayerChoice(): runs on the GM's browser when a player chooses (sent over the module socket).
import * as E from "../engine/index.js";
import { toArmy, savedArmies } from "./army-form.js";
import { currentBattle, saveBattle } from "./battle-store.js";
import { rollClash, postClash, postNews, endText, encounterBlock, newsBlock } from "./clash-card.js";
import { startSkirmish, skirmishLine } from "./skirmish.js";
import { setList, battlePool } from "./encounter-store.js";

const ID = "tides-of-battle";
export const SOCKET = `module.${ID}`;
const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const UNDO_LIMIT = 10;
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const signed = v => (v > 0 ? `+${v}` : `${v}`);
const t = (k, d) => (d ? game.i18n.format(`TIDES.${k}`, d) : game.i18n.localize(`TIDES.${k}`));
const pct = (v, max) => (max > 0 ? Math.max(0, Math.min(100, Math.round((v / max) * 100))) : 0);
// Players see the enemy only in words, so its bars fill to the word's band, never the exact fraction.
const BAND_FILL = [100, 75, 50, 25];
const bandPct = (word, table) => BAND_FILL[Math.max(0, table.findIndex(([, w]) => w === word))];
const random = () => (CONFIG.Dice?.randomUniform ?? Math.random)();

/** The GM's Game Settings that shape a battle: the encounter draw odds and the detachment DC. */
export function battleSettings() {
  const get = k => Number(game.settings.get(ID, k));
  return {
    weights: { T: get("weightThreat"), O: get("weightOpportunity"), W: get("weightTwist") },
    detachmentDC: get("detachmentDC")
  };
}

/** GM only: copies of the battle before each change, newest last (this browser, this session). */
const history = [];

// ---------------------------------------------------------------- what the windows show

/** Template data for battle.hbs. `gm`: show the GM's numbers and controls. */
export function battleContext({ gm }) {
  const ctx = { isGM: gm };
  const b = currentBattle();
  ctx.battle = !!b;
  if (!b) {
    if (gm) ctx.setup = setupContext();
    return ctx;
  }
  const bonus = E.clashBonuses(b);
  ctx.name = b.name;
  ctx.round = b.round;
  ctx.clashed = b.clashedRound === b.round;
  ctx.ended = b.ended ? endText(b) : "";
  ctx.endedClass = b.ended ? (b.ended.winner === "us" ? "win" : b.ended.winner === "them" ? "loss" : "draw") : "";
  ctx.lull = b.lull;
  ctx.canUndo = gm && history.length > 0;
  ctx.saved = gm ? savedArmies().map(a => ({ id: a.id, name: a.name })) : [];
  ctx.sides = ["us", "them"].map(key => {
    const a = b.sides[key];
    const words = E.describe(a);
    const numbers = gm || key === "us";
    return {
      key, name: a.name, isUs: key === "us", numbers,
      hp: a.hp, hp0: a.hp0, hpPct: numbers ? pct(a.hp, a.hp0) : bandPct(words.hp, E.DESCRIPTORS.hp),
      hasMorale: a.morale != null, morale: a.morale, morale0: a.morale0,
      moralePct: a.morale == null ? 100 : numbers ? pct(a.morale, a.morale0) : bandPct(words.morale, E.DESCRIPTORS.morale),
      words,
      soldiers: E.headCount(a.troops),
      commander: a.commander ? `${a.commander.name || t("Battle.Commander")}${a.commander.status !== "active" ? ` (${t(`Battle.Status.${a.commander.status}`)})` : ""}` : "",
      necromancers: a.necromancers ? `${a.necromancers.alive} / ${a.necromancers.start}` : "",
      // Players learn how many necromancers they've slain, never how many there were.
      necroSlain: a.necromancers ? a.necromancers.start - a.necromancers.alive : 0,
      canSlayNecro: gm && !b.ended && (a.necromancers?.alive ?? 0) > 0,
      canCommander: gm && !b.ended && a.commander?.status === "active",
      rising: gm && key === "them" && a.kind === "undead" ? risingContext(b) : null,
      hpBonus: gm ? signed(bonus.hp[key].counted) : "",
      moraleBonus: gm ? signed(bonus.morale[key].counted) : "",
      hpTip: gm ? bonus.hp[key].parts.map(p => `${p.label} ${signed(p.value)}`).join("\n") : "",
      moraleTip: gm ? bonus.morale[key].parts.map(p => `${p.label} ${signed(p.value)}`).join("\n") : ""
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
  ctx.holyGround = b.noRiseForever ? t("Undead.Consecrated") : b.round <= (b.noRiseUntil ?? 0) ? t("Undead.ConsecratedUntil", { n: b.noRiseUntil }) : "";
  ctx.holyGround = b.sides.them.kind === "undead" ? ctx.holyGround : "";
  Object.assign(ctx, encounterContext(b, gm));
  if (gm) ctx.ledger = b.ledger.slice(-40).reverse().map(l => ({ round: l.round, text: l.text }));
  return ctx;
}

/** GM: what a Fallen Rise would do right now. */
function risingContext(b) {
  const p = E.risingPreview(b);
  const text = p.blocked === "none" ? t("Undead.PreviewNone")
    : p.blocked === "consecrated" ? t("Undead.PreviewHoly")
    : t("Undead.Preview", { amount: p.amount, lost: p.lost });
  return { lost: p.lost, text, canRise: !b.ended && !p.blocked && p.amount > 0 };
}

/** The encounters on the board, the party's groups, and (for the GM) officers and the encounter picker. */
function encounterContext(b, gm) {
  const parties = b.parties.map(p => {
    const e = p.target ? b.encounters.find(x => x.uid === p.target) : null;
    let status = t("Enc.PartyFree");
    if (e) status = p.travel > 0 ? t("Enc.PartyOnWay", { name: e.name, n: p.travel }) : t("Enc.PartyThere", { name: e.name });
    return { id: p.id, name: p.name, status, busy: !!e, canRejoin: gm && p.id !== "party" && !e };
  });
  const multi = parties.length > 1;
  const officers = b.sides.us.officers.filter(o => o.status === "ready").map(o => ({ id: o.id, name: o.name, bonus: o.bonus }));
  const encounters = E.activeEncounters(b).map(e => {
    const def = E.defOf(b, e.id);
    const party = b.parties.find(p => p.target === e.uid);
    const lines = [];
    if (party) lines.push(party.travel > 0 ? t("Enc.PartyComing", { name: party.name, n: party.travel }) : t("Enc.PartyHere", { name: party.name }));
    if (e.status === "paused") lines.push(t("Enc.Paused", { n: e.pausedUntil }));
    if (def.timer && e.fireRound != null && e.status !== "paused") lines.push(t("Enc.Strikes", { n: e.fireRound }));
    if (e.id === "T4" && e.ticks) lines.push(t("Enc.Burns", { n: e.ticks }));
    if (def.kind === "O" && !party) lines.push(def.window == null ? t("Enc.UntilTaken") : t("Enc.WindowEnds", { n: e.drawnRound + def.window - 1 }));
    if (e.id === "W5") lines.push(t("Enc.FallsOn", { name: b.sides[e.target].name }));
    if (e.endRound != null && e.status !== "paused") lines.push(t("Enc.LastsUntil", { n: e.endRound }));
    const skirmishText = skirmishLine(e);
    if (skirmishText) lines.push(skirmishText);
    const canChoose = !!def.challenge && e.status !== "paused" && !(e.id === "W5" && e.target !== "us");
    return {
      uid: e.uid, id: e.id, name: def.name, text: def.text, kind: def.kind,
      // What Success, Partial and Failure do (players see this too, so they know what is at stake).
      outcomes: def.challenge ? ["success", "partial", "failure"].map(k => ({ key: k, label: t(`Enc.Outcome.${k}`), text: def.outcomes?.[k] || t("Enc.NoOutcomeText") })) : [],
      kindLabel: t(`Enc.Kind.${def.kind}`),
      meta: [def.distance != null ? E.DISTANCE_LABELS[def.distance] : null, def.challenge ? t(`Enc.Challenge.${def.challenge}`) : null].filter(Boolean).join(" · "),
      lines,
      canChoose,
      choosers: canChoose ? parties.filter(p => !b.parties.find(x => x.id === p.id && x.target === e.uid)).map(p => ({ id: p.id, name: p.name })) : [],
      multi,
      // GM controls
      enRoute: !!party && party.travel > 0,
      partyId: party?.id ?? "",
      canResolve: gm && def.challenge && e.status !== "paused" && !(party && party.travel > 0),
      canDetach: gm && def.detachable && e.status === "open" && officers.length > 0 && !(e.id === "W5" && e.target !== "us"),
      isW5: e.id === "W5",
      canSkirmish: gm && def.challenge === "fight" && e.status !== "paused" && !!party && party.travel <= 0 && !skirmishText
    };
  });
  const out = { encounters, parties, multi, hasEncounters: encounters.length > 0 };
  if (gm) {
    out.officers = officers;
    out.autoDraw = b.autoDraw !== false;
    out.addable = E.poolDefs(b).filter(d => E.isEligible(b, d)).map(d => ({ id: d.id, label: `${t(`Enc.Kind.${d.kind}`)}: ${d.name}` }));
  }
  return out;
}

function setupContext() {
  const armies = savedArmies();
  const ids = new Set(armies.map(a => a.id));
  // The armies picked last time (Use as our army / the enemy, or the last battle), else the first two in the list.
  const picks = game.settings.get(ID, "picks") ?? {};
  const us = ids.has(picks.us) ? picks.us : armies[0]?.id;
  const them = ids.has(picks.them) && picks.them !== us ? picks.them : armies.find(a => a.id !== us)?.id;
  const pick = want => armies.map(a => ({ value: a.id, label: a.name, selected: a.id === want }));
  const name = id => armies.find(a => a.id === id)?.name;
  return {
    name: name(us) && name(them) ? `${name(us)} vs ${name(them)}` : t("Battle.DefaultName"),
    us: pick(us), them: pick(them), empty: armies.length < 2,
    // The encounter set to draw from: every built-in, or one of the GM's sets.
    sets: [{ value: "", label: t("Sets.Default"), selected: !picks.encSet }, ...setList().map(s => ({ value: s.id, label: t("Sets.Option", { name: s.name, n: s.ids?.length ?? 0 }), selected: s.id === picks.encSet }))]
  };
}

/** The form-shaped army for a saved army's id. */
function source(id) {
  return (game.settings.get(ID, "armies") ?? {})[id]?.side ?? null;
}

// ---------------------------------------------------------------- changing the battle (GM)

/** Change the battle: remember the old state for Undo, apply, save. Rule errors become a warning and change nothing. */
export async function change(fn) {
  const b = currentBattle();
  if (!b) return null;
  const before = foundry.utils.deepClone(b);
  let out;
  b.news = []; // the engine adds what happened, for the chat card
  Object.assign(b, battleSettings()); // a settings change applies to the running battle
  try {
    out = await fn(b);
  } catch (err) {
    ui.notifications.warn(err.message);
    return null;
  }
  const news = b.news;
  delete b.news;
  history.push(before);
  if (history.length > UNDO_LIMIT) history.shift();
  await saveBattle(b);
  return { b, out, news };
}

/** The battle's end, as a line for a news card ("" while it goes on). */
const endLine = b => (b.ended ? `<p class="tides-card-ended">${esc(endText(b))}</p>` : "");

/** The encounter a button belongs to. */
const encounterOf = (b, target) => b.encounters.find(e => e.uid === target.closest("[data-uid]")?.dataset.uid);

/** A player (or the GM for them) chooses an encounter for a group of the party. Runs on the GM's browser. */
export async function applyPlayerChoice({ uid, partyId, userName }) {
  const res = await change(b => E.engage(b, partyId || "party", uid));
  if (!res) return;
  const { b, out: party } = res;
  const e = b.encounters.find(x => x.uid === uid);
  const when = party.travel ? t("Enc.ArrivesIn", { n: party.travel }) : t("Enc.ThereNow");
  await postNews(b, t("Card.SetsOut", { party: esc(party.name), name: esc(e.name), when, who: userName ? ` (${esc(userName)})` : "" }));
}

/** The GM's battle buttons. Called as ApplicationV2 actions: `this` is the window. */
export const BATTLE_ACTIONS = {
  async start() {
    const el = this.element;
    const usId = el.querySelector("[name=usSource]")?.value ?? "";
    const themId = el.querySelector("[name=themSource]")?.value ?? "";
    const usSide = source(usId), themSide = source(themId);
    if (!usSide || !themSide) return ui.notifications.warn(t("Battle.PickBoth"));
    if (usId === themId) return ui.notifications.warn(t("Battle.PickTwo"));
    // Our army brings its own defences (and officers); the enemy's are not used.
    const us = toArmy(usSide, true);
    const them = toArmy(themSide, false);
    const encSet = el.querySelector("[name=encSet]")?.value ?? "";
    await game.settings.set(ID, "picks", { ...(game.settings.get(ID, "picks") ?? {}), us: usId, them: themId, encSet });
    if (!E.headCount(us.troops) || !E.headCount(them.troops)) return ui.notifications.warn(t("Battle.NoTroops"));
    const name = (el.querySelector("[name=battleName]")?.value || "").trim() || t("Battle.DefaultName");
    const b = E.createBattle({ name, us, them, ...battlePool(encSet) });
    if (Array.isArray(b.pool) && !b.pool.length) return ui.notifications.warn(t("Sets.EmptyWarn"));
    Object.assign(b, battleSettings());
    b.id = foundry.utils.randomID();
    b.autoDraw = true;
    history.length = 0;
    await saveBattle(b);
    await postNews(b, t("Card.Begins", { us: esc(b.sides.us.name), them: esc(b.sides.them.name) }));
  },

  /** Clash!: end the last round (if it was played), roll both contests, then draw this round's encounter. */
  async clash() {
    const b0 = currentBattle();
    if (!b0 || b0.ended) return;
    const button = this?.element?.querySelector?.("[data-action=clash]"); // also called from a skirmish prompt, with no window
    if (button) button.disabled = true;
    try {
      // Work out the round's start on a copy, so the dice show this round's real bonuses.
      const preview = E.advanceRound(foundry.utils.deepClone(b0));
      if (preview.ended) {
        // The end of the last round finished the battle (a Threat struck): no Clash.
        const res = await change(b => E.advanceRound(b));
        if (res) await postNews(res.b, newsBlock(res.b, res.news) + esc(endText(res.b)));
        return;
      }
      const { natural, rolls } = preview.lull ? { natural: null, rolls: [] } : await rollClash(preview);
      const draw = b0.autoDraw !== false ? { kindRoll: random(), pickRoll: random() } : null;
      const res = await change(b => {
        const out = E.playRound(b, natural, draw);
        const r = out.result;
        b.lastClash = r.skipped ? { round: b.round, lull: true } : { round: r.round, hp: { totals: r.hp.totals, loser: r.hp.loser }, morale: { totals: r.morale.totals, loser: r.morale.loser } };
        return out;
      });
      if (res) await postClash(res.b, res.out.result, rolls, res.out.drawn, res.news, preview.sides);
    } finally {
      if (button) button.disabled = false;
    }
  },

  async undo() {
    const prev = history.pop();
    if (!prev) return;
    await saveBattle(prev);
    ui.notifications.info(t("Battle.Undone"));
  },

  async endBattle() {
    const b = currentBattle();
    if (!b) return;
    if (!b.ended) {
      const ok = await DialogV2.confirm({ window: { title: t("Battle.EndTitle") }, content: `<p>${t("Battle.EndConfirm")}</p>` });
      if (!ok) return;
    }
    history.length = 0;
    await saveBattle(null);
  },

  async reinforce(event, target) {
    const side = target.dataset.side;
    const pickEl = target.closest(".tides-reinforce")?.querySelector("select");
    const saved = (game.settings.get(ID, "armies") ?? {})[pickEl?.value];
    if (!saved) return ui.notifications.warn(t("Saved.PickOne"));
    const input = toArmy(saved.side, false);
    if (!E.headCount(input.troops)) return ui.notifications.warn(t("Battle.NoTroops"));
    const res = await change(b => E.reinforce(b, side, { ...input, name: saved.name }));
    if (!res) return;
    const { b, out } = res;
    const joined = esc(b.sides[side].name);
    // Players learn of our reinforcements in numbers, the enemy's only in words.
    const text = side === "us"
      ? t("Card.ReinforceUs", { name: esc(saved.name), side: joined, hp: out.hpGain, morale: out.moraleGain })
      : t("Card.ReinforceThem", { name: esc(saved.name), side: joined });
    await postNews(b, text);
  },

  async adjust(event, target) {
    const { side, stat } = target.dataset;
    const amount = Number(target.dataset.amount);
    await change(b => (stat === "hp" ? E.changeHP(b, side, amount, "set by the GM") : E.changeMorale(b, side, amount, "set by the GM")));
  },

  // ---- encounters ----

  async toggleAutoDraw(event, target) {
    await change(b => { b.autoDraw = !!target.checked; });
  },

  /** Draw an encounter now (on top of the one drawn after each Clash). */
  async drawNow() {
    const res = await change(b => {
      const e = E.drawEncounter(b, random(), random());
      if (!e) throw new Error(t("Enc.NoneEligible"));
      return e;
    });
    if (res) await postNews(res.b, `${t("Card.Drawn")}<br>${encounterBlock(res.out, res.b)}` + newsBlock(res.b, res.news) + endLine(res.b));
  },

  /** Put the encounter chosen in the list into play. */
  async addChosen(event, target) {
    const id = target.closest(".tides-enc-tools")?.querySelector("select[name=addEncounter]")?.value;
    if (!id) return ui.notifications.warn(t("Enc.PickOne"));
    const res = await change(b => E.addEncounter(b, id));
    if (res) await postNews(res.b, `${t("Card.Drawn")}<br>${encounterBlock(res.out, res.b)}` + newsBlock(res.b, res.news) + endLine(res.b));
  },

  /** The GM sends a group of the party (for when players tell the GM rather than click). */
  async sendParty(event, target) {
    const uid = target.closest("[data-uid]")?.dataset.uid;
    const partyId = target.dataset.party || target.closest("[data-uid]")?.querySelector("select[name=party]")?.value || "party";
    await applyPlayerChoice({ uid, partyId });
  },

  async shortcut(event, target) {
    const partyId = target.dataset.party;
    const res = await change(b => E.takeShortcut(b, partyId));
    if (res) {
      const p = res.out;
      const e = res.b.encounters.find(x => x.uid === p.target);
      await postNews(res.b, t("Card.Shortcut", { party: esc(p.name), name: esc(e?.name), when: p.travel ? t("Enc.ArrivesIn", { n: p.travel }) : t("Enc.ThereNow") }));
    }
  },

  /** Success / Partial / Failure for an encounter the party (or anyone) played out. */
  async outcome(event, target) {
    const b0 = currentBattle();
    const e0 = b0 && encounterOf(b0, target);
    if (e0) await resolveOutcome(e0.uid, target.dataset.outcome);
  },

  /** A skirmish: put creatures and the party into a normal Foundry combat, linked to this encounter. */
  async skirmish(event, target) {
    const b0 = currentBattle();
    const e0 = b0 && encounterOf(b0, target);
    if (e0) await startSkirmish(e0.uid);
  },

  /** An officer leads a detachment: d20 + Officer bonus against DC 14. */
  async detach(event, target) {
    const card = target.closest("[data-uid]");
    const officerId = card?.querySelector("select[name=officer]")?.value;
    const b0 = currentBattle();
    const e0 = b0 && encounterOf(b0, target);
    const officer = b0?.sides.us.officers.find(o => o.id === officerId);
    if (!e0 || !officer) return ui.notifications.warn(t("Enc.PickOfficer"));
    const roll = await new Roll(`1d20 + ${officer.bonus}`).evaluate();
    await roll.toMessage({ speaker: { alias: officer.name }, flavor: t("Enc.DetachFlavor", { officer: esc(officer.name), name: esc(e0.name), dc: battleSettings().detachmentDC }) });
    const res = await change(b => E.sendDetachment(b, officerId, e0.uid, roll.total));
    if (!res) return;
    const r = res.out;
    const text = r.success ? t("Card.DetachWin", { officer: esc(officer.name), name: esc(e0.name) })
      : r.wounded ? t("Card.DetachWounded", { officer: esc(officer.name), name: esc(e0.name) })
      : t("Card.DetachFail", { officer: esc(officer.name), name: esc(e0.name) });
    await postNews(res.b, text + endLine(res.b));
  },

  async dismiss(event, target) {
    await change(b => E.dismissEncounter(b, encounterOf(b, target).uid));
  },

  /** Something wild: which side it attacks. */
  async flipTarget(event, target) {
    await change(b => { const e = encounterOf(b, target); e.target = e.target === "us" ? "them" : "us"; });
  },

  // ---- undead and leaders (Phase 4) ----

  /** A necromancer is slain outside an encounter card (a duel, a spell, the GM's call). */
  async slayNecro(event, target) {
    const side = target.dataset.side;
    const b0 = currentBattle();
    const a = b0?.sides[side];
    if (!a?.necromancers?.alive) return;
    const last = a.necromancers.alive === 1;
    const share = Math.round(a.hp / a.necromancers.alive);
    const ok = await DialogV2.confirm({
      window: { title: t("Undead.SlayNecro") },
      content: `<p>${last ? t("Undead.SlayNecroLast", { army: esc(a.name) }) : t("Undead.SlayNecroConfirm", { army: esc(a.name), share, alive: a.necromancers.alive })}</p>`
    });
    if (!ok) return;
    const res = await change(b => E.killNecromancer(b, side));
    if (res) await postNews(res.b, newsBlock(res.b, res.news) + endLine(res.b));
  },

  /** The Fallen Rise, when the GM calls it (the encounter card does it on its own when it strikes). */
  async fallenRise() {
    const b0 = currentBattle();
    if (!b0) return;
    const p = E.risingPreview(b0);
    if (p.blocked) return ui.notifications.warn(p.blocked === "consecrated" ? t("Undead.PreviewHoly") : t("Undead.PreviewNone"));
    const ok = await DialogV2.confirm({
      window: { title: t("Undead.Rise") },
      content: `<p>${t("Undead.RiseConfirm", { amount: p.amount, lost: p.lost })}</p>`
    });
    if (!ok) return;
    const res = await change(b => E.fallenRise(b));
    if (res) await postNews(res.b, newsBlock(res.b, res.news) + endLine(res.b));
  },

  /** A side's commander falls outside an encounter card: slain or captured (the Decisive Blow). */
  async commanderFalls(event, target) {
    const side = target.dataset.side;
    const b0 = currentBattle();
    const a = b0?.sides[side];
    if (a?.commander?.status !== "active") return;
    const who = esc(a.commander.name || t("Battle.Commander"));
    const choice = await DialogV2.wait({
      window: { title: t("Undead.CommanderFalls") },
      content: `<p>${t("Undead.CommanderAsk", { name: who, army: esc(a.name) })}</p>`,
      buttons: [
        { action: "slay", label: t("Enc.Slay"), default: true },
        { action: "capture", label: t("Enc.Capture") },
        { action: "cancel", label: t("Undead.Cancel") }
      ]
    }).catch(() => null);
    if (choice !== "slay" && choice !== "capture") return;
    const res = await change(b => (choice === "slay" ? E.slayCommander(b, side) : E.captureCommander(b, side)));
    if (res) await postNews(res.b, newsBlock(res.b, res.news) + endLine(res.b));
  },

  async rejoin(event, target) {
    await change(b => E.removePartyGroup(b, target.dataset.party));
  },

  async addGroup() {
    const res = await change(b => E.addPartyGroup(b, t("Enc.GroupName", { n: b.parties.length + 1 })));
    if (res) ui.notifications.info(t("Enc.GroupAdded"));
  }
};

/**
 * Mark an encounter Success / Partial / Failure: asks the questions some encounters need, applies it, posts to chat.
 * Used by the encounter card's buttons and when a skirmish's combat ends (skirmish.js).
 */
export async function resolveOutcome(uid, outcome) {
  const b0 = currentBattle();
  const e0 = b0?.encounters.find(x => x.uid === uid);
  if (!e0) return;
  const opts = {};
  // The commander: slain or captured?
  if (e0.id === "O1" && outcome === "success") {
    opts.choice = await DialogV2.wait({
      window: { title: e0.name }, content: `<p>${t("Enc.SlayOrCapture")}</p>`,
      buttons: [{ action: "slay", label: t("Enc.Slay"), default: true }, { action: "capture", label: t("Enc.Capture") }]
    }).catch(() => null);
    if (!opts.choice) return;
  }
  // Reinforcements: how much HP arrives?
  let hp = null;
  if (e0.id === "O6" && outcome !== "failure") {
    hp = await DialogV2.prompt({
      window: { title: e0.name },
      content: `<p>${t("Enc.HowManyHP")}</p><input type="number" name="hp" min="0" step="1" value="${e0.reinforcementHP ?? 3}" autofocus>`,
      ok: { callback: (ev, button) => button.form.elements.hp.valueAsNumber }
    }).catch(() => null);
    if (hp == null || Number.isNaN(hp)) return;
  }
  const res = await change(b => {
    const e = b.encounters.find(x => x.uid === e0.uid);
    if (hp != null) e.reinforcementHP = Math.max(0, Math.floor(hp));
    return E.resolveEncounter(b, e.uid, outcome, opts);
  });
  // The news line ("the commander is slain") says what happened; the suffix is only a fallback.
  const how = opts.choice && !res?.news?.some(n => n.type === "commander") ? ` (${t(`Enc.Done.${opts.choice}`)})` : "";
  if (!res) return;
  // What this result does, in words (the same text as on the encounter card).
  const def = E.defOf(res.b, e0.id);
  const said = (opts.choice && def.outcomes?.[opts.choice]) || def.outcomes?.[outcome] || "";
  const color = { success: "#2e6b2e", partial: "#8a6a12", failure: "#7a1f12" }[outcome];
  const what = said ? `<p class="tides-card-outcome-text" style="margin:2px 0 0;padding:1px 6px;border-left:4px solid ${color};font-style:italic;">${esc(said)}</p>` : "";
  await postNews(res.b, t("Card.Outcome", { name: esc(e0.name), outcome: t(`Enc.Outcome.${outcome}`) + how }) + what + newsBlock(res.b, res.news) + endLine(res.b));
}

// ---------------------------------------------------------------- the players' view

/** The shield button's window: the battle as players see it. They can choose which encounter the party goes after. */
export class PlayerView extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "tides-player-view",
    classes: ["tides-of-battle", "tides-battle"],
    window: { title: "TIDES.Battle.Title", icon: "fa-solid fa-shield-halved", resizable: true },
    position: { width: 640, height: "auto" },
    actions: { choose: PlayerView.#onChoose }
  };

  static PARTS = { main: { template: `modules/${ID}/templates/battle.hbs` } };

  static open() {
    const open = foundry.applications.instances.get(PlayerView.DEFAULT_OPTIONS.id);
    if (open) { open.render(); return open.bringToFront(); }
    return new PlayerView().render({ force: true });
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    Object.assign(ctx, battleContext({ gm: false }));
    // The GM opening this sees exactly what players see, with a note saying so.
    ctx.previewNote = game.user.isGM;
    ctx.playerHelp = ctx.battle; // the short "How this works" for players (the GM sees it in the preview too)
    return ctx;
  }

  /** "Go after this": tell the GM's browser, which changes the battle for everyone. */
  static async #onChoose(event, target) {
    const uid = target.closest("[data-uid]")?.dataset.uid;
    const partyId = target.dataset.party || "party";
    const msg = { type: "choose", uid, partyId, userName: game.user.name };
    if (game.user.isGM) return applyPlayerChoice(msg);
    if (!game.users.activeGM) return ui.notifications.warn(t("Enc.NoGM"));
    game.socket.emit(SOCKET, msg);
    ui.notifications.info(t("Enc.Sent"));
  }
}

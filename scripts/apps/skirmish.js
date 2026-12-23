// The skirmish link (Phase 5): an encounter played as a normal Foundry combat.
// - startSkirmish(): from an encounter card, place creatures, gather tokens and make a combat linked to the encounter.
// - Every N combat rounds (setting "skirmishRounds"), ask whether to press Clash! (DESIGN.md: 2 combat rounds = 1 Clash round).
// - When that combat is deleted (End Combat), ask how the encounter went: Success, Partial, Failure, or decide later.
// The module only *reads* combat state through hooks. It never rolls initiative, starts, ends or changes a combat,
// so combat-tracker modules (Action Initiative, Combat Booster, Monk's Combat Marker...) work as usual.
import * as E from "../engine/index.js";
import { currentBattle } from "./battle-store.js";
import { change, resolveOutcome, BATTLE_ACTIONS } from "./battle-window.js";
import { postNews } from "./clash-card.js";

const ID = "tides-of-battle";
const FLAG = "skirmish";
const PLACE_ROWS = 3;
const OUTCOME_DELAY_MS = 1200;
const PER_ROW = 5; // placed creatures stand in rows of 5 around the middle of the view
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const t = (k, d) => (d ? game.i18n.format(`TIDES.${k}`, d) : game.i18n.localize(`TIDES.${k}`));

/** The line an encounter card shows while its skirmish runs ("" if none). */
export function skirmishLine(e) {
  const combat = e.skirmish ? game.combats?.get(e.skirmish) : null;
  if (!combat) return "";
  return combat.started ? t("Skirmish.Line", { n: combat.round }) : t("Skirmish.LineReady");
}

/** The GM chooses the creatures, then the combat is made and linked to the encounter. */
export async function startSkirmish(uid) {
  const scene = canvas?.scene;
  if (!scene) return ui.notifications.warn(t("Skirmish.NoScene"));
  const b0 = currentBattle();
  const e0 = b0?.encounters.find(x => x.uid === uid);
  if (!e0) return;

  const selected = canvas.tokens.controlled.map(tk => tk.document).filter(td => td.parent === scene);
  const pcs = scene.tokens.filter(td => td.actor?.type === "character" || td.actor?.hasPlayerOwner);
  const npcs = game.actors.filter(a => a.type === "npc").sort((a, b) => a.name.localeCompare(b.name));
  const options = `<option value="">${t("Skirmish.NoCreature")}</option>` + npcs.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join("");
  const rows = Array.from({ length: PLACE_ROWS }, (_, i) => `<div class="tides-skirmish-row">
      <select name="actor${i}" aria-label="${t("Skirmish.Creature")}">${options}</select>
      <span>×</span><input type="number" name="count${i}" value="1" min="1" max="20" step="1" aria-label="${t("Skirmish.Count")}">
    </div>`).join("");
  const content = `<div class="tides-skirmish-dialog">
    <p>${t("Skirmish.Intro", { name: esc(e0.name) })}</p>
    <p><b>${t("Skirmish.Selected")}</b> ${selected.length ? selected.map(td => esc(td.name)).join(", ") : `<i>${t("Skirmish.NoneSelected")}</i>`}</p>
    <label class="tides-check"><input type="checkbox" name="pcs" ${pcs.length ? "checked" : "disabled"}> ${t("Skirmish.AddPCs", { n: pcs.length })}</label>
    <h4>${t("Skirmish.Place")}</h4>
    ${npcs.length ? rows : `<p><i>${t("Skirmish.NoActors")}</i></p>`}
    <p class="hint">${t("Skirmish.Hint")}</p>
  </div>`;

  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: t("Skirmish.Title"), icon: "fa-solid fa-swords" },
    classes: ["tides-of-battle"],
    content,
    ok: {
      label: t("Skirmish.Start"),
      callback: (event, button) => {
        const f = button.form.elements;
        const place = [];
        for (let i = 0; i < PLACE_ROWS; i++) {
          const id = f[`actor${i}`]?.value;
          const n = Math.max(1, Math.min(20, Math.floor(f[`count${i}`]?.valueAsNumber || 1)));
          if (id) place.push({ id, n });
        }
        return { pcs: !!f.pcs?.checked, place };
      }
    }
  }).catch(() => null);
  if (!choice) return;

  // Place the creatures in rows around the middle of the GM's view, on the grid.
  const size = canvas.grid.size;
  const cx = Math.floor(canvas.stage.pivot.x / size) * size;
  const cy = Math.floor(canvas.stage.pivot.y / size) * size;
  const docs = [];
  let i = 0;
  for (const { id, n } of choice.place) {
    const actor = game.actors.get(id);
    if (!actor) continue;
    for (let k = 0; k < n; k++, i++) {
      const x = cx + ((i % PER_ROW) - Math.floor(PER_ROW / 2)) * size;
      const y = cy + Math.floor(i / PER_ROW) * size;
      const td = await actor.getTokenDocument({ x, y });
      docs.push(td.toObject());
    }
  }
  const placed = docs.length ? await scene.createEmbeddedDocuments("Token", docs) : [];

  const tokens = new Map();
  for (const td of [...selected, ...(choice.pcs ? pcs : []), ...placed]) tokens.set(td.id, td);
  if (!tokens.size) return ui.notifications.warn(t("Skirmish.NoTokens"));

  const combat = await Combat.implementation.create({
    scene: scene.id,
    active: true,
    flags: { [ID]: { [FLAG]: { battleId: b0.id, uid, gm: game.user.id } } }
  });
  await combat.createEmbeddedDocuments("Combatant", [...tokens.values()].map(td => ({
    tokenId: td.id, sceneId: scene.id, actorId: td.actorId, hidden: td.hidden
  })));
  const res = await change(b => { const e = b.encounters.find(x => x.uid === uid); if (e) e.skirmish = combat.id; });
  if (res) await postNews(res.b, t("Card.SkirmishBegins", { name: esc(e0.name), n: tokens.size }));
  try { ui.combat?.activate?.(); } catch (err) { /* the tracker tab is a nicety */ }
}

/** The link on a combat, if this browser is the one that answers for it: the GM who started it, or the active GM if they've left. */
function linkFor(combat) {
  const link = combat?.flags?.[ID]?.[FLAG];
  if (!link) return null;
  const starter = game.users.get(link.gm);
  const mine = starter?.active ? starter.isSelf : game.users.activeGM?.isSelf;
  return mine ? link : null;
}

/** Highest combat round already asked about, per combat (so going back and forward doesn't ask twice). */
const asked = new Map();

export function registerSkirmishHooks() {
  Hooks.on("updateCombat", (combat, changed) => {
    if (!("round" in changed)) return;
    const link = linkFor(combat);
    if (!link) return;
    const every = Number(game.settings.get(ID, "skirmishRounds")) || 0;
    const round = changed.round;
    if (!every || round <= 1 || (round - 1) % every !== 0) return;
    if ((asked.get(combat.id) ?? 0) >= round) return;
    asked.set(combat.id, round);
    const b = currentBattle();
    if (!b || b.id !== link.battleId || b.ended) return;
    askClash(round - 1);
  });

  Hooks.on("deleteCombat", combat => {
    const link = linkFor(combat);
    if (!link) return;
    asked.delete(combat.id);
    // Other modules open windows when a combat ends (XP, loot). Wait a moment so this question opens on top of them.
    setTimeout(() => askOutcome(link), OUTCOME_DELAY_MS);
  });
}

/** N combat rounds have passed: play the next Clash? */
async function askClash(rounds) {
  const go = await foundry.applications.api.DialogV2.confirm({
    window: { title: t("Skirmish.ClashTitle") },
    content: `<p>${t("Skirmish.ClashAsk", { n: rounds })}</p>`,
    yes: { label: t("Battle.Clash"), icon: "fa-solid fa-khanda" },
    no: { label: t("Skirmish.NotYet") }
  }).catch(() => false);
  if (go) await BATTLE_ACTIONS.clash.call(foundry.applications.instances.get("tides-gm") ?? {});
}

/** The skirmish's combat has ended: how did the encounter go? */
async function askOutcome(link) {
  const b = currentBattle();
  if (!b || b.id !== link.battleId || b.ended) return;
  const e = E.activeEncounters(b).find(x => x.uid === link.uid);
  if (!e) return; // already resolved, dismissed or struck
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: t("Skirmish.OverTitle") },
    content: `<p>${t("Skirmish.OverAsk", { name: esc(e.name) })}</p>`,
    buttons: [
      { action: "success", label: t("Enc.Outcome.success"), default: true },
      { action: "partial", label: t("Enc.Outcome.partial") },
      { action: "failure", label: t("Enc.Outcome.failure") },
      { action: "later", label: t("Skirmish.Later") }
    ]
  }).catch(() => null);
  if (["success", "partial", "failure"].includes(choice)) await resolveOutcome(e.uid, choice);
}

// Chat cards for the battle: the Clash (with real Foundry Rolls, so Dice So Nice shows the dice) and other news.
// Players read these cards too, so the enemy only ever appears as words (Strong, Wavering...), never as HP or Morale.
import * as E from "../engine/index.js";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const loc = (k, d) => (d ? game.i18n.format(`TIDES.Card.${k}`, d) : game.i18n.localize(`TIDES.Card.${k}`));
const formula = bonus => (bonus >= 0 ? `1d20 + ${bonus}` : `1d20 - ${-bonus}`);

/**
 * Roll the four d20s for this round with Foundry's dice.
 * Returns { natural: {hp:{us,them}, morale:{us,them}}, rolls: [Roll, ...] } for the engine and the chat card.
 */
export async function rollClash(b) {
  const bonus = E.clashBonuses(b);
  const natural = { hp: {}, morale: {} }, rolls = [];
  for (const kind of ["hp", "morale"]) {
    for (const side of ["us", "them"]) {
      const roll = await new Roll(formula(bonus[kind][side].counted)).evaluate();
      natural[kind][side] = roll.dice[0].total;
      rolls.push(roll);
    }
  }
  return { natural, rolls };
}

/** How a side's state reads in chat: our numbers, the enemy's words. */
function standing(army, side) {
  const words = E.describe(army);
  if (side === "them") return `${esc(words.hp)} · ${esc(words.morale)}`;
  return army.morale == null ? `HP ${army.hp}` : `HP ${army.hp} · ${loc("Morale")} ${army.morale}`;
}

function contestLine(b, kind, r) {
  const us = b.sides.us.name, them = b.sides.them.name;
  const title = loc(kind === "hp" ? "HPContest" : "MoraleContest");
  const scores = `<span class="tides-card-score">${esc(us)} <b>${r.totals.us}</b></span><span class="tides-card-vs">vs</span><span class="tides-card-score">${esc(them)} <b>${r.totals.them}</b></span>`;
  let outcome;
  if (!r.loser) outcome = loc("Tie");
  else {
    const loser = b.sides[r.loser];
    if (kind === "morale" && loser.morale == null) outcome = loc("NoMoraleToLose", { name: esc(loser.name) });
    else if (r.loss) outcome = loc(kind === "hp" ? "LosesHP" : "LosesMorale", { name: esc(loser.name), n: r.loss });
    else outcome = "";
  }
  return `<div class="tides-card-contest"><h4>${title}</h4><div class="tides-card-scores">${scores}</div><p>${outcome}</p></div>`;
}

/** One encounter as a short chat block: name, kind, distance, challenge and what it does. */
export function encounterBlock(e) {
  const def = E.ENCOUNTER_BY_ID[e.id];
  const bits = [game.i18n.localize(`TIDES.Enc.Kind.${def.kind}`)];
  if (def.distance != null) bits.push(E.DISTANCE_LABELS[def.distance]);
  if (def.challenge) bits.push(game.i18n.localize(`TIDES.Enc.Challenge.${def.challenge}`));
  return `<div class="tides-card-encounter tides-kind-${def.kind}"><h4>${esc(def.name)}</h4><p class="tides-card-meta">${bits.map(esc).join(" · ")}</p><p>${esc(def.text)}</p></div>`;
}

/**
 * The engine's news (end of round, necromancers, commanders) as chat lines.
 * Players read these, so the enemy's HP and Morale never appear as numbers; ours do.
 */
export function newsLines(b, items = []) {
  const army = side => esc(b.sides[side]?.name);
  const lines = [];
  for (const n of items) {
    switch (n.type) {
      case "strike":
        if (n.id !== "U1" && n.id !== "U5") lines.push(loc("Strikes", { name: esc(n.name) }));
        break;
      case "rise":
        if (n.blocked === "none") lines.push(loc("RiseNone"));
        else if (n.blocked === "consecrated") lines.push(loc("RiseConsecrated"));
        else if (!n.amount) lines.push(loc("RiseNothing"));
        else lines.push(loc(n.full ? "RiseFull" : "Rise", { army: army("us") }));
        break;
      case "ongoing":
        if (!n.n) break;
        if (n.side === "us") lines.push(loc(n.stat === "hp" ? "OngoingHP" : "OngoingMorale", { name: esc(n.name), army: army("us"), n: n.n }));
        else lines.push(loc("OngoingThem", { name: esc(n.name), army: army(n.side) }));
        break;
      case "holy": lines.push(n.until ? loc("HolyUntil", { n: n.until }) : loc("Holy")); break;
      case "expired": lines.push(loc("Expired", { name: esc(n.name) })); break;
      case "arrive": lines.push(loc("Arrives", { party: esc(n.party), name: esc(n.name) })); break;
      case "necro":
        lines.push(loc(n.partial ? "NecroWounded" : n.collapse ? "NecroLast" : "NecroSlain", { army: army(n.side) }));
        break;
      case "commander":
        lines.push(loc(n.status === "slain" ? "CommanderSlain" : "CommanderCaptured", { army: army(n.side), name: n.name ? ` ${esc(n.name)}` : "" }));
        break;
    }
  }
  return lines;
}

/** The news lines as a chat block, or "" when there is nothing to say. */
export function newsBlock(b, items, title = "") {
  const lines = newsLines(b, items);
  if (!lines.length) return "";
  return `<div class="tides-card-news">${title ? `<h4>${title}</h4>` : ""}<ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul></div>`;
}

/** Post the Clash to chat. `result` is what the engine's clash() returned; `b` is the battle after the round; `drawn` the encounter drawn. */
export async function postClash(b, result, rolls, drawn = null, news = []) {
  let body;
  if (result.skipped === "lull") body = `<p>${loc("Lull")}</p>`;
  else body = contestLine(b, "hp", result.hp) + contestLine(b, "morale", result.morale);
  const ended = b.ended ? `<p class="tides-card-ended">${esc(endText(b))}</p>` : "";
  const content = `<div class="tides-card">
    <header class="tides-card-head"><i class="fa-solid fa-chess-rook"></i> ${esc(b.name)} · ${loc("Round", { n: result.round ?? b.round })}</header>
    ${newsBlock(b, news, loc("RoundEnds", { n: (result.round ?? b.round) - 1 }))}
    ${body}
    <footer class="tides-card-standing">
      <div><span>${esc(b.sides.us.name)}</span><b>${standing(b.sides.us, "us")}</b></div>
      <div><span>${esc(b.sides.them.name)}</span><b>${standing(b.sides.them, "them")}</b></div>
    </footer>
    ${drawn ? `<h4 class="tides-card-drawn">${loc("Drawn")}</h4>${encounterBlock(drawn)}` : ""}
    ${ended}
  </div>`;
  return ChatMessage.create({ speaker: { alias: game.i18n.localize("TIDES.Name") }, content, rolls: rolls ?? [], sound: rolls?.length ? CONFIG.sounds.dice : undefined });
}

/** A short news card (reinforcements, the battle starting or ending). */
export async function postNews(b, html) {
  const content = `<div class="tides-card"><header class="tides-card-head"><i class="fa-solid fa-chess-rook"></i> ${esc(b.name)}</header><div class="tides-card-text">${html}</div></div>`;
  return ChatMessage.create({ speaker: { alias: game.i18n.localize("TIDES.Name") }, content });
}

/** "Victory: the Raiders broke" style line. */
export function endText(b) {
  if (!b.ended) return "";
  const { winner, how } = b.ended;
  const lead = winner === "us" ? loc("Victory") : winner === "them" ? loc("Defeat") : loc("Draw");
  return `${lead}: ${how}.`;
}

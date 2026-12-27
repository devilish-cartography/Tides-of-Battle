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

/** One encounter as a short chat block: name, kind, distance, challenge and what it does. */
export function encounterBlock(e, b) {
  const def = E.defOf(b, e.id);
  const bits = [game.i18n.localize(`TIDES.Enc.Kind.${def.kind}`)];
  if (def.distance != null) bits.push(E.DISTANCE_LABELS[def.distance]);
  if (def.challenge) bits.push(game.i18n.localize(`TIDES.Enc.Challenge.${def.challenge}`));
  return `<div class="tides-card-encounter tides-kind-${def.kind}" style="padding:2px 6px;border-left:4px solid ${def.kind === "T" ? "#7a1f12" : def.kind === "O" ? "#2e6b2e" : "#555"};background:rgba(0,0,0,0.05);"><h4 style="margin:0;font-size:1.05em;font-family:inherit;font-weight:bold;color:inherit;text-shadow:none;line-height:1.25;border:none;">${esc(def.name)}</h4><p class="tides-card-meta" style="margin:1px 0;font-size:0.85em;opacity:0.75;">${bits.map(esc).join(" · ")}</p><p style="margin:1px 0;">${esc(def.text)}</p></div>`;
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
      // A custom encounter's effect. The enemy's numbers stay hidden from players.
      case "fx":
        if (n.side === "us") lines.push(loc(n.stat === "hp" ? "FxHP" : "FxMorale", { name: esc(n.name), army: army("us"), n: n.delta > 0 ? `+${n.delta}` : `−${-n.delta}` }));
        else lines.push(loc(n.delta < 0 ? "OngoingThem" : "FxThemUp", { name: esc(n.name), army: army(n.side) }));
        break;
      case "over": lines.push(loc("Over", { name: esc(n.name) })); break;
      case "necro":
        lines.push(loc(n.partial ? "NecroWounded" : n.collapse ? "NecroLast" : "NecroSlain", { army: army(n.side) }));
        break;
      case "commander":
        lines.push(loc(n.status === "slain" ? "CommanderSlain" : "CommanderCaptured", { army: army(n.side), name: n.name ? ` ${esc(n.name)}` : "" }));
        break;
    }
  }
  // The same line twice says nothing more (an encounter that hurts the enemy's HP and Morale reads "tears into" once).
  return [...new Set(lines)];
}

/** The news lines as a chat block, or "" when there is nothing to say. */
export function newsBlock(b, items, title = "") {
  const lines = newsLines(b, items);
  if (!lines.length) return "";
  return `<div class="tides-card-news">${title ? `<h4>${title}</h4>` : ""}<ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul></div>`;
}

/*
 * The Clash card's look is written into the card itself (inline styles), not only in tides.css.
 * A browser keeps a module's stylesheet until it reloads, so a stale stylesheet (or a theme rule)
 * could otherwise flatten the two columns into one. Inline styles always arrive with the card.
 */
const CC = {
  card: "font-size:0.92em;line-height:1.25;border:1px solid rgba(0,0,0,0.35);border-radius:3px;overflow:hidden;",
  banner: "display:block;margin:0;padding:2px 6px;font-weight:bold;color:#fff;text-shadow:0 1px 2px #000;background:#7a1f12;",
  news: "margin:0;padding:2px 6px;border-left:4px solid #4a3b5c;background:rgba(0,0,0,0.05);",
  newsHead: "font-weight:bold;font-size:0.85em;text-transform:uppercase;letter-spacing:0.04em;",
  newsLine: "margin:0;",
  grid2: "display:grid;grid-template-columns:1fr 1fr;border-top:1px solid rgba(0,0,0,0.25);",
  grid3: "display:grid;grid-template-columns:1fr auto 1fr;border-top:1px solid rgba(0,0,0,0.25);",
  us: "background:rgba(76,140,60,0.22);",
  them: "background:rgba(190,80,40,0.22);",
  cell: "padding:1px 6px;text-align:center;",
  armyCell: "padding:2px 6px;",
  divider: "border-left:1px solid rgba(0,0,0,0.25);",
  vs: "display:flex;align-items:center;padding:0 6px;font-style:italic;border-left:1px solid rgba(0,0,0,0.25);border-right:1px solid rgba(0,0,0,0.25);",
  section: "padding:1px 6px;text-align:center;font-weight:bold;font-size:0.8em;text-transform:uppercase;letter-spacing:0.05em;background:rgba(0,0,0,0.1);border-top:1px solid rgba(0,0,0,0.25);",
  line: "padding:1px 6px;text-align:center;font-style:italic;border-top:1px solid rgba(0,0,0,0.12);",
  ended: "padding:2px 6px;text-align:center;font-weight:bold;background:rgba(0,0,0,0.12);border-top:1px solid rgba(0,0,0,0.25);",
  drawnHead: "margin:0;padding:3px 6px 0;font-size:0.8em;font-weight:bold;text-transform:uppercase;letter-spacing:0.04em;border-top:1px solid rgba(0,0,0,0.25);",
  enc: "margin:2px 6px 4px;"
};

/**
 * Post the Clash to chat, laid out in two columns: our army on the left (green), the enemy on the right (red).
 *   Banner (battle and round) · end-of-round news · both armies at the start of the round
 *   HP contest: each side's d20 + bonus, then who lost what · the same for Morale
 *   Clash outcome: each side's HP and Morale now · the encounter drawn · the end of the battle
 * Players read it, so the enemy is always in words (Strong, Steady...), never numbers.
 * `result`: what the engine's clash() returned. `b`: the battle after the round.
 * `start`: the two armies at the start of the round (before the Clash), as { us, them }.
 */
export async function postClash(b, result, rolls, drawn = null, news = [], start = null) {
  const round = result.round ?? b.round;
  const before = start ?? b.sides;
  const row = (us, them) =>
    `<div class="tides-cc-row" style="${CC.grid2}"><div class="tides-cc-us" style="${CC.cell}${CC.us}">${us}</div><div class="tides-cc-them" style="${CC.cell}${CC.them}${CC.divider}">${them}</div></div>`;
  const section = title => `<div class="tides-cc-section" style="${CC.section}">${title}</div>`;
  const line = html => `<div class="tides-cc-line" style="${CC.line}">${html}</div>`;

  let contests;
  if (result.skipped === "lull") contests = line(loc("Lull"));
  else contests = contestRows(b, "hp", result.hp, row, section, line) + contestRows(b, "morale", result.morale, row, section, line);

  const content = `<div class="tides-card tides-clash-card" style="${CC.card}">
    <header class="tides-card-head tides-cc-title" style="${CC.banner}"><i class="fa-solid fa-chess-rook"></i> ${esc(b.name)} – ${loc("Round", { n: round })}</header>
    ${clashNews(b, news, loc("RoundEnds", { n: round - 1 }))}
    <div class="tides-cc-armies" style="${CC.grid3}">
      <div class="tides-cc-us" style="${CC.armyCell}${CC.us}">${armyCell(before.us, "us")}</div>
      <div class="tides-cc-vs" style="${CC.vs}">${loc("Vs")}</div>
      <div class="tides-cc-them" style="${CC.armyCell}${CC.them}">${armyCell(before.them, "them")}</div>
    </div>
    ${contests}
    ${section(loc("ClashOutcome"))}
    ${row(statLine(b.sides.us, "us", "hp"), statLine(b.sides.them, "them", "hp"))}
    ${row(statLine(b.sides.us, "us", "morale"), statLine(b.sides.them, "them", "morale"))}
    ${drawn ? `<div class="tides-card-drawn" style="${CC.drawnHead}">${loc("Drawn")}</div><div style="${CC.enc}">${encounterBlock(drawn, b)}</div>` : ""}
    ${b.ended ? `<div class="tides-card-ended" style="${CC.ended}">${esc(endText(b))}</div>` : ""}
  </div>`;
  return ChatMessage.create({ speaker: { alias: game.i18n.localize("TIDES.Name") }, content, rolls: rolls ?? [], sound: rolls?.length ? CONFIG.sounds.dice : undefined });
}

/** The end-of-round news for the Clash card: a small heading and one line each, or "" when nothing happened. */
function clashNews(b, items, title) {
  const lines = newsLines(b, items);
  if (!lines.length) return "";
  return `<div class="tides-card-news" style="${CC.news}"><div style="${CC.newsHead}">${title}</div>${lines.map(l => `<div style="${CC.newsLine}">• ${l}</div>`).join("")}</div>`;
}

/** "HP: 33" for our army; "HP: Strong" for the enemy (players never see its numbers). */
function statLine(army, side, stat) {
  const label = loc(stat === "hp" ? "HP" : "Morale");
  let value;
  if (side === "them") value = E.describe(army)[stat];
  else if (stat === "morale" && army.morale == null) value = E.describe(army).morale;
  else value = army[stat];
  return `${label}: <b>${esc(value)}</b>`;
}

/** An army at the start of the round: its name, then HP and Morale on one line. */
function armyCell(army, side) {
  return `<b class="tides-cc-name" style="display:block;">${esc(army.name)}</b><span style="display:block;font-size:0.95em;">${statLine(army, side, "hp")} · ${statLine(army, side, "morale")}</span>`;
}

/** One contest: its heading, each side's d20 + bonus = total, and who lost what. */
function contestRows(b, kind, r, row, section, line) {
  const roll = side => {
    const nat = r.rolls?.[side];
    const bonus = r.bonus?.[side]?.counted ?? (r.totals[side] - nat);
    const sign = bonus < 0 ? "−" : "+";
    return `<span class="tides-cc-roll" style="white-space:nowrap;"><i class="fa-solid fa-dice-d20" style="opacity:0.7;"></i> ${nat} ${sign} ${Math.abs(bonus)} = <b>${r.totals[side]}</b></span>`;
  };
  let outcome;
  if (!r.loser) outcome = loc("Tie");
  else {
    const loser = b.sides[r.loser];
    if (kind === "morale" && loser.morale == null) outcome = loc("NoMoraleToLose", { name: esc(loser.name) });
    else if (r.loss) outcome = loc(kind === "hp" ? "LosesHP" : "LosesMorale", { name: esc(loser.name), n: r.loss });
    else outcome = loc("NoLossEnded");
  }
  return section(loc(kind === "hp" ? "HPContest" : "MoraleContest")) + row(roll("us"), roll("them")) + line(outcome);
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

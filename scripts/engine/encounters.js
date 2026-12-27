// Tides of Battle - the 27 decided encounters (DESIGN.md "The encounter list").
// kind: T = Threat, O = Opportunity, W = Twist.  tag: any | living (enemy is living) | undead (enemy is undead) | siege (we hold walls).
// distance: 0 Close, 1 Across the field, 2 Behind enemy lines (null = affects the whole battle).
// challenge: fight | skill | check.  window: Opportunity rounds open (null = until taken).
// timer: for Threats that strike once - they strike at the end of round (drawn round + timer) unless dealt with.
// detachable: an officer's detachment may take it on (the GM may still say no).

export const DISTANCE_LABELS = ["Close", "Across the field", "Behind enemy lines"];
export const KIND_LABELS = { T: "Threat", O: "Opportunity", W: "Twist" };

export const ENCOUNTERS = [
  // ---- Threats ----
  { id: "T1", name: "Breakthrough", kind: "T", tag: "any", distance: 0, challenge: "fight", detachable: true,
    text: "A troll, ogre or other brute smashes through the line. Us -1 HP every round until it's killed." },
  { id: "T2", name: "The gate is breached", kind: "T", tag: "siege", distance: 1, challenge: "fight", detachable: true,
    text: "Us lose the gatehouse bonus (or, with no gatehouse, the wall bonus) until the gate is retaken." },
  { id: "T3", name: "Sappers at the wall", kind: "T", tag: "siege", distance: 1, challenge: "fight", detachable: true, timer: 2,
    text: "Miners are digging under the wall. In 2 rounds the wall bonus is lost for good." },
  { id: "T4", name: "Fire in the village", kind: "T", tag: "siege", distance: 1, challenge: "skill", detachable: true, ticks: 2,
    text: "Skill challenge (e.g. 4 successes before 3 failures). Us -1 Morale a round for 2 rounds." },
  { id: "T5", name: "Archers on the ridge", kind: "T", tag: "any", distance: 1, challenge: "fight", detachable: true,
    text: "The enemy gets +2 on the HP contest until the ridge is cleared." },
  { id: "T6", name: "Flanking force", kind: "T", tag: "any", distance: 1, challenge: "fight", detachable: true,
    text: "The enemy gets +2 on every HP contest until the flanking force is intercepted." },
  { id: "T7", name: "The standard falls", kind: "T", tag: "any", distance: 0, challenge: "fight", detachable: false, timer: 1,
    text: "The banner bearer is cut down. Unless the banner is recovered by the end of next round: us -2 Morale and the standard's +1 is lost." },
  { id: "T8", name: "Assassins hunt the commander", kind: "T", tag: "living", distance: 1, challenge: "fight", detachable: false, timer: 2,
    text: "Unless the assassins are slain within 2 rounds, our commander is slain: us -2 Morale, the enemy +1, and the commander's Charisma bonus is lost." },
  { id: "T9", name: "Civilians trapped", kind: "T", tag: "siege", distance: 1, challenge: "skill", detachable: true, timer: 2,
    text: "Rescue them: us +1 Morale. Left for 2 rounds: us -1 Morale." },
  // ---- Opportunities ----
  { id: "O1", name: "Enemy commander spotted", kind: "O", tag: "living", distance: 2, challenge: "fight", window: 2,
    text: "Captured: the enemy -1 Morale, and a prisoner for later. Slain: the enemy -2 Morale, us +1." },
  { id: "O2", name: "Siege engine unguarded", kind: "O", tag: "siege", distance: 2, challenge: "fight", window: null,
    text: "Destroyed: the enemy loses its siege bonus. 'The gate is breached' and 'Sappers at the wall' can no longer come up." },
  { id: "O3", name: "Supply wagons", kind: "O", tag: "any", distance: 2, challenge: "fight", window: null,
    text: "Burned: the enemy -2 Morale (and short rations if the siege continues)." },
  { id: "O4", name: "A gap in the line", kind: "O", tag: "any", distance: 0, challenge: "fight", window: 1,
    text: "The party strikes: the enemy -2 HP (-4 if they are undead)." },
  { id: "O5", name: "Rally the troops", kind: "O", tag: "any", distance: 0, challenge: "check", window: 1,
    text: "Persuasion or Intimidation, no fight. Us +1 Morale, and +2 on the next HP contest." },
  { id: "O6", name: "Reinforcements sighted", kind: "O", tag: "any", distance: 1, challenge: "fight", window: 2, reinforcementHP: 3,
    text: "Escorted in safely: us +HP (the GM sets how many arrive; default 3 HP)." },
  { id: "O7", name: "Enemy champion offers a duel", kind: "O", tag: "living", distance: 1, challenge: "check", window: 1,
    text: "One PC fights. Win: the enemy -2 Morale, us +1. Lose: us -2 Morale (opting in is the risk)." },
  // ---- Twists ----
  { id: "W1", name: "A lull in the fighting", kind: "W", tag: "any", distance: null,
    text: "No Clash next round. The party can take a short rest." },
  { id: "W2", name: "Storm or fog rolls in", kind: "W", tag: "any", distance: null,
    text: "Archers' and mages' bonuses are lost for 2 rounds." },
  { id: "W3", name: "Parley flag", kind: "W", tag: "living", distance: null,
    text: "The enemy offers terms. The GM roleplays it, and the battle can end here." },
  { id: "W4", name: "Deserters", kind: "W", tag: "living", distance: null,
    text: "The army with the lower Morale loses 1 more Morale." },
  { id: "W5", name: "Something wild arrives", kind: "W", tag: "any", distance: 1, challenge: "fight", detachable: true,
    text: "A monster drawn to the slaughter attacks whichever side the GM chooses (-1 HP a round) until the party or that side deals with it." },
  // ---- Undead only ----
  { id: "U1", name: "The Fallen Rise", kind: "T", tag: "undead", distance: 1, challenge: "fight", detachable: false, timer: 1,
    text: "Unless stopped, the fallen rise: the HP we lost since the last rising join the horde (in proportion to necromancers still alive), and us -1 Morale if any rise." },
  { id: "U2", name: "Necromancer exposed", kind: "O", tag: "undead", distance: 2, challenge: "fight", window: 2,
    text: "Slain: the horde loses that necromancer's share of its current HP, us +1 Morale." },
  { id: "U3", name: "Abomination", kind: "T", tag: "undead", distance: 0, challenge: "fight", detachable: true,
    text: "A bone colossus or flesh golem. Us -2 HP a round until it's destroyed." },
  { id: "U4", name: "Wailing banshee", kind: "T", tag: "undead", distance: 1, challenge: "fight", detachable: false,
    text: "Us -1 Morale a round until it's silenced." },
  { id: "U5", name: "Dark ritual", kind: "T", tag: "undead", distance: 2, challenge: "fight", detachable: false, timer: 2,
    text: "Unless broken within 2 rounds, a full Fallen Rise happens (all the fallen, no Morale cost)." },
  { id: "U6", name: "Consecrate the ground", kind: "O", tag: "undead", distance: 0, challenge: "skill", window: null,
    text: "A cleric or paladin, skill challenge. Success: no rising for the rest of the battle." }
];

/**
 * What each result does, shown on the encounter card and in chat when the GM picks it.
 * Only encounters the party can take on (with a challenge) have them. Partial = half the effect, or the danger held off for a while.
 */
export const OUTCOMES = {
  T1: { success: "The brute is killed: the HP loss stops.", partial: "Driven back: no HP loss for 2 rounds, then it returns.", failure: "It keeps smashing: us -1 HP every round." },
  T2: { success: "The gate is retaken: the bonus is back.", partial: "Held for now: the bonus is back for 2 rounds, then the gate is lost again.", failure: "The gate stays breached: the bonus stays lost." },
  T3: { success: "The mine is collapsed: the wall is safe.", partial: "Slowed: the wall falls 2 rounds later.", failure: "They keep digging: when the timer runs out, the wall bonus is lost for good." },
  T4: { success: "The fire is out: no more Morale loss.", partial: "Partly controlled: it burns 1 round less.", failure: "It keeps burning: us -1 Morale a round." },
  T5: { success: "The ridge is cleared: the enemy's +2 ends.", partial: "Driven off for 2 rounds, then they're back.", failure: "The enemy keeps +2 on the HP contest." },
  T6: { success: "Intercepted: the enemy's +2 ends.", partial: "Held off for 2 rounds, then they're back.", failure: "The enemy keeps +2 on every HP contest." },
  T7: { success: "The banner is recovered: no loss.", partial: "Fought over: 2 more rounds to recover it.", failure: "If it isn't recovered in time: us -2 Morale and the standard's +1 is lost." },
  T8: { success: "The assassins are slain: the commander is safe.", partial: "Held off: they strike 2 rounds later.", failure: "If they aren't stopped in time, our commander is slain: us -2 Morale, the enemy +1, and the Charisma bonus is lost." },
  T9: { success: "Rescued: us +1 Morale.", partial: "Some are saved: no Morale change.", failure: "Still trapped: if they're left 2 rounds, us -1 Morale." },
  O1: { slay: "Slain: the enemy -2 Morale, us +1.", capture: "Captured: the enemy -1 Morale, and a prisoner for later.",
        success: "Slain: the enemy -2 Morale, us +1. Or captured: the enemy -1 Morale, and a prisoner.", partial: "Wounded and driven back: the enemy -1 Morale.", failure: "No result. The chance stays open while the window lasts." },
  O2: { success: "Destroyed: the enemy loses its siege bonus, and the gate and sapper threats can't come up.", partial: "Damaged: out of action for 3 rounds.", failure: "Still standing: try again." },
  O3: { success: "Burned: the enemy -2 Morale.", partial: "Partly burned: the enemy -1 Morale.", failure: "Still guarded: try again." },
  O4: { success: "The enemy -2 HP (-4 if they are undead).", partial: "The enemy -1 HP (-2 if they are undead).", failure: "No damage, and the gap may close." },
  O5: { success: "Us +1 Morale, and +2 on the next HP contest.", partial: "Us +1 on the next HP contest.", failure: "The troops don't answer the call." },
  O6: { success: "All the reinforcements arrive: us +HP (default 3).", partial: "Half of them arrive.", failure: "Not escorted in yet." },
  O7: { success: "Our champion wins: the enemy -2 Morale, us +1.", partial: "A hard-fought draw: the enemy -1 Morale.", failure: "Our champion loses: us -2 Morale." },
  W5: { success: "Dealt with: the HP loss stops.", partial: "Driven off for 2 rounds, then it returns.", failure: "It keeps attacking: -1 HP a round." },
  U1: { success: "Stopped: no rising this time.", partial: "Delayed 2 rounds.", failure: "When the timer runs out, the fallen rise." },
  U2: { success: "Slain: the horde loses that necromancer's share of its HP, us +1 Morale.", partial: "Wounded: the horde loses half that share.", failure: "The necromancer is still hidden in the horde." },
  U3: { success: "Destroyed: the HP loss stops.", partial: "Driven back for 2 rounds, then it returns.", failure: "Us -2 HP every round." },
  U4: { success: "Silenced: the Morale loss stops.", partial: "Quiet for 2 rounds, then it wails again.", failure: "Us -1 Morale a round." },
  U5: { success: "The ritual is broken.", partial: "Delayed 2 rounds.", failure: "When the timer runs out, a full Fallen Rise." },
  U6: { success: "No rising for the rest of the battle.", partial: "No rising for 3 rounds.", failure: "Not consecrated: try again." }
};
for (const e of ENCOUNTERS) if (OUTCOMES[e.id]) e.outcomes = OUTCOMES[e.id];

export const ENCOUNTER_BY_ID = Object.fromEntries(ENCOUNTERS.map(e => [e.id, e]));

/*
 * Custom encounters, made by the GM in the Encounters tab. Same fields as the built-ins, plus plain effects,
 * each { usHP, usMorale, themHP, themMorale }:
 *   now      when it comes up            ongoing  every round until it's dealt with
 *   rollMod  bonus to that side's d20 contests until it's dealt with (usHP = our HP contest, and so on)
 *   strike   when its timer runs out     results  { success, partial, failure } when the GM picks a result
 * duration: rounds it lasts on its own (null = until dealt with; with no challenge, timer or duration it's over at once).
 * Success and Partial end it; Failure applies its effects and leaves it on the board (a Threat goes on, an Opportunity stays open).
 */
export const EFFECT_KEYS = ["usHP", "usMorale", "themHP", "themMorale"];
const STATS = { usHP: ["us", "hp"], usMorale: ["us", "morale"], themHP: ["them", "hp"], themMorale: ["them", "morale"] };
export const effectTarget = key => STATS[key];
export const hasEffects = fx => !!fx && EFFECT_KEYS.some(k => Number(fx[k]));

/** A custom encounter with every field filled in (the GM's form may leave some out). */
export function normalizeCustom(d = {}) {
  const fx = o => Object.fromEntries(EFFECT_KEYS.map(k => [k, Math.trunc(Number(o?.[k]) || 0)]));
  const kind = ["T", "O", "W"].includes(d.kind) ? d.kind : "T";
  const num = (v, min) => (v === "" || v == null || !Number.isFinite(Number(v)) || Number(v) <= 0 ? null : Math.max(min, Math.trunc(Number(v))));
  const challenge = ["fight", "skill", "check"].includes(d.challenge) ? d.challenge : null;
  return {
    id: d.id, custom: true,
    name: String(d.name ?? "").trim() || "New encounter",
    kind,
    tag: ["any", "living", "undead", "siege"].includes(d.tag) ? d.tag : "any",
    distance: d.distance === "" || d.distance == null ? null : Math.max(0, Math.min(2, Math.trunc(Number(d.distance)) || 0)),
    challenge,
    detachable: !!d.detachable && !!challenge,
    window: kind === "O" ? num(d.window, 1) : null,
    timer: num(d.timer, 1),
    duration: num(d.duration, 1),
    text: String(d.text ?? ""),
    now: fx(d.now), ongoing: fx(d.ongoing), rollMod: fx(d.rollMod), strike: fx(d.strike),
    // Kept even with no challenge, so switching the challenge off and on again loses nothing.
    outcomes: { success: String(d.outcomes?.success ?? ""), partial: String(d.outcomes?.partial ?? ""), failure: String(d.outcomes?.failure ?? "") },
    results: { success: fx(d.results?.success), partial: fx(d.results?.partial), failure: fx(d.results?.failure) }
  };
}

/** An encounter's rules in this battle: a built-in, or one of the battle's own custom encounters. */
export const defOf = (b, id) => b?.customDefs?.[id] ?? ENCOUNTER_BY_ID[id];

/** The encounters this battle draws from: its encounter set, or every built-in. */
export const poolDefs = b => (Array.isArray(b?.pool) ? b.pool.map(id => defOf(b, id)).filter(Boolean) : ENCOUNTERS);

/** Starting weights by kind (percent). Within a kind every encounter is equally likely unless it has its own weight. */
export const KIND_WEIGHTS = { T: 45, O: 35, W: 20 };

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

export const ENCOUNTER_BY_ID = Object.fromEntries(ENCOUNTERS.map(e => [e.id, e]));

/** Starting weights by kind (percent). Within a kind every encounter is equally likely unless it has its own weight. */
export const KIND_WEIGHTS = { T: 45, O: 35, W: 20 };

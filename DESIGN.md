# Tides of Battle: design notes

A Foundry VTT module (v14, dnd5e) for running mass combat without rolling for every soldier. It is a standalone project, separate from Feudal Foundations (FF), that borrows FF's ideas but none of its code.

All game rules below were **Decided** by the GM on 21 Dec 2026. The Foundry and Feudal Foundations sections at the end are still plans.

## Where the idea comes from
Elvish Brew's YouTube Short "how to run mass combat in D&D" (youtube.com/shorts/Ak_io8gsWBE):
- Each army has two numbers, HP and Morale.
- Every round, two contested d20 rolls are made. The loser of each loses 1 HP or 1 Morale.
- Then the players roll on a battlefield encounter table of obstacles and opportunities, played as quick skirmishes. For example, capturing the enemy commander costs the enemy 1 Morale, and a troll breaking through costs 1 HP a round until it is killed.

## Core loop (Decided)
1. **HP contest:** each side rolls d20 + its HP bonuses. The lower total loses 1 HP.
2. **Morale contest:** each side rolls d20 + its Morale bonuses. The lower total loses 1 Morale.
3. **Ties:** nobody loses anything.
4. **Losses are always 1.** There's no extra loss for winning by a big margin.
5. **Half HP:** an army at half its starting HP or below loses **2** Morale when it loses the Morale contest.
6. **No AC or target numbers:** only the two opposed d20s plus bonuses.
7. **Then** the encounter step (see below).

**End of battle:** an army at 0 Morale breaks and flees. An army at 0 HP is destroyed.

## The role of HP and Morale (Decided: "Option A")
**Morale breaks armies, and HP counts the dead.** A simulation of 20,000 even battles showed that once HP is more than about 1.5× Morale, Morale ends nearly every battle. A big HP pool therefore doesn't make battles longer; it makes a big army hard to wipe out.

HP still matters in four ways:
- **Small armies** reach half HP and take the Morale penalty.
- **Casualties:** HP lost × militia per HP = soldiers dead. This could feed back into FF Population later.
- **Encounters can deal HP directly.**
- **Armies with no Morale** (undead) fight until their HP runs out.

Simulated even battles (same bonuses on both sides):

| HP | Morale | Average rounds | Battles ended by HP reaching 0 |
|---|---|---|---|
| 5 | 8 | 8 | 80% |
| 10 | 8 | 11 | 2% |
| 20 | 8 | 13.5 | 0% |
| 100 | 8 | 13.5 | 0% |

## Army HP from militia (Decided)
HP is worked out in **brackets**: each new group of soldiers adds HP more slowly than the group before, like tax brackets. Round down.

| Soldiers | HP rate |
|---|---|
| The first 20 | 1 HP per 2 |
| Soldiers 21–100 | 1 HP per 4 |
| Soldiers 101–500 | 1 HP per 6 |
| Soldiers 501 and up | 1 HP per 10 |

| Army size | 10 | 20 | 50 | 100 | 250 | 500 | 1,000 | 2,000 |
|---|---|---|---|---|---|---|---|---|
| HP | 5 | 10 | 17 | 30 | 55 | 96 | 146 | 246 |

## Troop types (Decided)
The tiers are **untrained militia**, **trained militia** and **specialists**, such as mages and cavalry. Specialists add HP and/or a d20 bonus.

Everyone counts as "militia equivalents" for the HP brackets.

| Type | Counts as (HP) | Bonus | Morale points (Decided) |
|---|---|---|---|
| Untrained militia | 1 | — | 1 per 5 |
| Trained militia | 2 | +1 HP contest if at least ⅓ of the army, +2 if at least ⅔ | 1 per 3 |
| Specialist | 4 each | Each **kind** gives its own bonus, the same however many there are | 1 per 2 |

Specialist bonuses:
- **Cavalry:** +2 HP contest. Possibly "pursuit": when the enemy loses a Morale contest, it also loses 1 HP.
- **Mages:** +1 HP contest and +1 Morale contest.
- **Later ideas:** archers, siege engineers, healers or priests (restore 1 HP once per battle).

## Morale (Decided)
Morale has two separate parts:
- **The Morale pool** (starting Morale): how much the army can take before it breaks. It is set once, before the battle.
- **The Morale roll bonus:** how steady the army is from round to round. It is added to the d20 in every Morale contest.

### 1. Starting Morale (the pool)
**Starting Morale = troop Morale (brackets) + situation modifiers + preparation**, with a minimum of 3.

**Goal (Decided):** before situation and preparation effects, a typical battle lasts **10–15 Clash rounds**. Preparation is allowed to push a well-prepared army past that.

**Step 1, Morale points (Decided):** each troop type gives points at its own rate:
- untrained, 1 per 5
- trained, 1 per 3
- specialists, 1 per 2

**Step 2, Morale brackets (Decided).** The points are turned into Morale through brackets, like HP:

| Morale points | Rate |
|---|---|
| The first 5 | 1 Morale per point |
| Points 6–15 | 1 Morale per 4 points |
| Points 16–65 | 1 Morale per 25 points |
| Points 66 and up | 1 Morale per 200 points |

Round down. The module does the maths.

Simulated even battles (two identical armies, before modifiers):

| Army | Points | Morale | HP | Average Clash rounds |
|---|---|---|---|---|
| 20 untrained | 4 | 4 | 10 | 6 |
| 20 cavalry | 10 | 6 | 25 | 10 |
| 50 untrained | 10 | 6 | 17 | 10 |
| 100 untrained | 20 | 7 | 30 | 12 |
| 60 untrained, 20 trained, 5 cavalry | 21 | 7 | 33 | 12 |
| 100 trained | 33 | 8 | 46 | 13.5 |
| 300 untrained | 60 | 9 | 63 | 15 |
| 200 untrained, 100 trained, 25 specialists | 86 | 9 | 96 | 15 |
| 1,000 untrained | 200 | 10 | 146 | 17 |
| 2,000 untrained | 400 | 11 | 246 | 19 |

Each extra point of Morale adds about 2 Clash rounds to an even battle. Small skirmishes are shorter, and only very large armies of 1,000 or more go past 15 rounds.

**Situation modifiers.** The GM ticks whichever apply:

| What they fight for | |
|---|---|
| Defending their homes and families | +2 |
| A sacred cause or sworn oath | +1 |
| Paid mercenaries, raiders after plunder | +0 |
| Pressed conscripts, slaves, unwilling levies | −1 |
| Mercenaries whose pay is late | −2 |

| Their condition | |
|---|---|
| Well supplied | +0 |
| Short rations | −1 |
| Starving | −2 |
| Exhausted (forced march, no sleep) | −1 |
| A recent victory | +1 |
| A recent defeat | −1 |

The supply line ties into FF's Food later.

**Preparation (Decided).** Preparation adds to starting Morale and can push it past the 10–15-round goal. These are things the party does before the battle. Each is +1 unless noted:

| Preparation | Starting Morale |
|---|---|
| Built a palisade / ditch | +1 |
| Built stone walls | +2 (replaces the palisade) |
| Stockpiled food and water | +1 |
| Drilled the militia (spent time training them) | +1 |
| Scouted the enemy (the army knows what is coming) | +1 |
| Evacuated the civilians to safety | +1 |
| Rites, blessings or a shrine dedicated before battle | +1 |
| A rousing speech before the battle (Charisma check; the GM sets the DC) | +1, or +2 on a high roll |

- Defences built during preparation also keep their bonus to the d20 (see Defences). Building walls helps twice: once by raising starting Morale, and again on every roll.
- **No limit (Decided):** a well-prepared army reaps every reward it earned.


### 2. The Morale roll bonus (each round)
- **Commander:** the commander's Charisma modifier. If the commander is slain, this bonus is lost along with the −2 Morale.
- **Defences:** keep +2, gatehouse +1, temple +1 (see Defences).
- **Specialists:** mages +1.
- **Standard:** +1 while the army's standard (banner) still flies. An encounter can take it away.
- **Army traits:** see below.

### 3. Army traits (optional tags the GM can give an army)
| Trait | Effect |
|---|---|
| **Mindless** (undead, constructs) | No Morale. Undead rules apply. |
| **Terrifying** (dragon-led, demons, a lich) | +2 to its Morale rolls (the enemy's nerve breaks) |
| **Disciplined** (veteran regulars) | +1 to Morale rolls |
| **Fanatical** (cultists, berserkers) | Ignores the half-HP double Morale loss |
| **Skittish** (peasant mob, pressed levies) | Loses 2 Morale, not 1, the first time it loses a Morale contest |

### 4. Morale changes during the battle (Decided, collected from other sections)
- Losing the Morale contest costs −1, or −2 at half HP or below.
- The Fallen Rise costs −1.
- Your general slain costs −2. Slaying the enemy's general gains +1.
- Your general captured costs −1.
- A necromancer slain gains +1.
- Encounters can also change Morale (see Encounters).
- Morale can never go above starting Morale.

## Other bonuses (Decided)
- **Outnumbering, on the HP contest:** 2:1 gives +1, 3:1 gives +2, 5:1 gives +3, 10:1 or more gives +4.
- **Cap:** at most about +8 of the difference between the two sides counts, so an underdog always has a chance.

## Defences (Decided)
Defences help the defender only.

| Defence | Bonus |
|---|---|
| Palisade / ditch | +2 HP contest |
| Stone walls (replace the palisade) | +4 HP contest |
| Gatehouse / towers | +1 HP contest, +1 Morale contest |
| Keep or fortified refuge | +2 Morale contest |
| Temple / shrine | +1 Morale contest |

Encounters can remove a defence for a while. For example, "The gate is breached!" removes the gatehouse bonus until the party retakes the gate.

## Undead and other armies without Morale (Decided)
- **Decided:** undead have no Morale, and they lose more than 1 HP per lost HP contest (see the middle path below).
- **Decided:** players can go after the **necromancers** who control them. Killing one "kills" a large share of the horde.
- **Decided:** the GM enters how many necromancers there are, and the module divides the horde evenly between them.
- **Decided:** killing a necromancer removes its share of the horde's **current** HP (current HP ÷ necromancers still alive). This way grinding and necromancer kills don't count the same zombies twice. When the last necromancer dies, the rest of the horde collapses.
- **Decided:** the "middle path": undead lose 2 HP per lost contest while any necromancer is alive, and 3 HP once all the necromancers are dead.
- **Decided:** the Morale contest stays against undead. Undead can't lose Morale, but the living can, because a relentless horde wears down their nerve.
- **Decided, "The Fallen Rise":** an entry on the encounter table. When it comes up, the living's HP lost since the last rising join the horde, 1 HP for 1 HP, and are shared among the necromancers still alive. The party can try to stop it in a skirmish, for example by burning the dead or killing the ghouls dragging them off.
  - **How many rise (Decided):** in proportion to the necromancers still alive (necromancers alive ÷ starting necromancers), rounded down. For example, with 3 necromancers: all 3 raise 100% of the fallen, 2 raise ⅔, and 1 raises ⅓. Every kill weakens the rising.
  - **Morale:** if the risen join the fight, the living lose **1 Morale**, because they are fighting their own friends. If none rise (nothing lost since the last rising, or too few necromancers left), no Morale is lost.
  - **Stops completely** once all the necromancers are dead.
- **Decided, "Decisive Blow":**
  - **A necromancer slain:** the army that killed them gains **+1 Morale**. Undead have no Morale to lose.
  - **An enemy leader or general slain:** the army that lost them loses **2 Morale**, and the army that killed them gains **+1 Morale**.
  - **An enemy leader or general captured:** the army that lost them loses **1 Morale**. The captors gain nothing, but they hold a prisoner to bargain with afterwards.
  - **Cap:** Morale can never go above the army's starting Morale.
- **Simulated effect of the Fallen Rise plus the Decisive Blow:**
  - **Conditions:** the Fallen Rise comes up 15% of rounds, the party never stops a rising, the fight is 100 v 100, and the defenders start with 8 Morale.

| Necromancers, killed every… | No rising | Rising, no boost | Rising, +1 per kill | Rising, +2 per kill |
|---|---|---|---|---|
| 3, never | 2% | 0% | 0% | 0% |
| 3, every 5 rounds | 62% | 29% | 62% | 88% |
| 3, every 3 rounds | 99% | 89% | 99% | 100% |
| 4, every 5 rounds | 38% | 10% | 43% | 78% |
| 2, every 5 rounds | 96% | 80% | 92% | 97% |

  The figures are the defenders' win rate. With +1, the boost roughly cancels the risings. With +2, a party that hunts the necromancers does better than if there were no risings at all.
- **Why it matters:** grinding alone can't beat a large horde. 1,000 zombies have 146 HP, so even at 3 HP per loss that takes about 100 rounds. The defenders would break long before then, so hunting the necromancers is the real way to win. That makes a strong reason for the party to go on missions.

## Reinforcements and saved armies (Decided, 21 Dec 2026)
The GM can save armies, then load them into a battle or bring them in mid-battle as reinforcements, whenever the story calls for it: an ally's troops arrive, or the enemy's second wave crests the hill. Either side can be reinforced.

- **HP: recount.** Work out HP as if the two armies had always been one (combined troops through the HP brackets). Then add the difference to both maximum and current HP, so damage already taken is kept. Because of the brackets, a big army gains less per soldier.
- **Morale: recount plus an arrival boost.** The side's maximum Morale rises by the difference in troop Morale (combined minus before). Current Morale rises by that difference **plus 1** for the sight of allies arriving, capped at the new maximum. Situation and preparation aren't counted again.
- **Bonuses** (trained share, specialists, outnumbering) follow from the combined troops from the next Clash on.
- **Leaders:** arriving officers join the side and can lead detachments. An arriving commander takes command only if the side has no commander standing (slain, captured or none). The new commander's Charisma bonus then applies.
- **Undead:** HP is recounted the same way, and there is no Morale. Arriving necromancers join the horde's count.
- **Saved armies** stay in the world, for the GM only. A saved army keeps its troops, commander, situation, preparation and traits. Defences belong to the place, not the army: loading an army into "Our army" keeps the current defences, and the enemy never has any.

Worked examples (the village of 60 untrained / 20 trained / 5 cavalry being reinforced):

| Arriving | HP | Morale maximum | Current Morale |
|---|---|---|---|
| 40 trained | +13 | +1 | +2 (capped) |
| 100 untrained | +17 | +1 | +2 (capped) |
| 20 cavalry | +13 | +1 | +2 (capped) |
| 300 untrained | +50 | +2 | +3 (capped) |

The O6 encounter (Reinforcements sighted) still works as written: the party escorts them in for a flat HP gain.

## Encounters (based on FF's encounter system)

### How they work
- **Timing (Decided): one Clash round = 2 rounds of normal combat** for the party. A skirmish of 4 combat rounds therefore spans 2 Clash rounds, and the battle keeps moving while the party fights.
- **One encounter per Clash round,** drawn after the Clash. The party can take on **one** encounter at a time.
  - **Decided:** Threats never expire. If the party is busy, a new Threat starts applying its penalty every Clash round and keeps going until the party (or something else) deals with it, as the troll does with −1 HP a round. That ongoing cost is the punishment for leaving it; the party never loses the chance to stop it.
  - **Decided:** each Opportunity has its own window, written on its entry (see the Opportunities table).
- **Three kinds:**
  - **Threat:** something bad that keeps happening, or happens soon, unless the party deals with it. An ignored Threat stays on the board, and its penalty applies until someone resolves it.
  - **Opportunity:** a chance to gain an advantage. Each has its own window. When the window closes, the chance is gone, but nothing worse happens.
  - **Twist:** changes the battle for everyone. There's often a choice to make, but not always a fight.
- **Starting weights:** about 45% Threats, 35% Opportunities, 20% Twists. The GM can edit the weights, as in FF's encounter editor.
- **Tags:** each encounter is tagged **Any**, **Living** (only against living enemies), **Undead** (only against undead) or **Siege** (only when there are walls). The module draws only encounters that fit the battle.
- **Flexibility:** each encounter suggests a fight or a skill challenge, but the GM picks the actual monsters. Later, each entry can link to an Actor so the module can place tokens on the scene.
- **In Foundry:** these become editable Roll Tables. Every draw and its result go in the Battle Ledger.

### The order of a round in Foundry (21–22 Dec 2026)
1. **Clash!** plays the two contests, then draws this round's encounter.
2. The party chooses, travels and plays out encounters. The GM marks the outcomes.
3. The **next Clash!** first ends the round: ongoing Threats strike, timers and Opportunity windows run, the party moves 1 round closer, and officers are ready again. Then it plays the next round.

So an Opportunity with a 1-round window drawn in round 3 can be chosen until the GM presses Clash! for round 4.

### Engaging an encounter (Decided)
1. **Choose:** the party picks **one** encounter to go after. Choosing is free, but reaching it is not instant.
2. **Travel:** each encounter has a **distance** on its entry, which sets how long the party takes to get there. The battle keeps going meanwhile: Threats keep ticking, and the Clash keeps rolling.

   | Distance | Examples | Time to reach |
   |---|---|---|
   | **Close** | A breach beside them, rallying the troops at their post | None: the challenge starts this Clash round |
   | **Across the field** | The far gate, archers on the ridge | 1 Clash round (2 combat rounds) |
   | **Behind enemy lines** | A necromancer in the horde, the enemy commander, the enemy camp | 2 Clash rounds |

   - **Shortcuts (optional):** a check or an ability can cut the travel time by 1 Clash round. Examples: Athletics to scale the wall, Stealth to slip between enemy units, horses, *Misty Step*, flying. The GM approves the method and sets the DC. A failed shortcut just means normal travel time.
   - **Opportunity windows:** the party must **set out** before the window closes. Once they're on the way, the target waits for them, so a 2-round window behind enemy lines is still reachable.
   - **Changing course:** the party can turn back or switch targets mid-journey, but the time already spent is lost.
   - **In Foundry:** the encounter card shows "Party en route: arrives in N rounds" and counts down each Clash round.
3. **Challenge:** one of three types, written on the entry:
   - **Fight:** a normal skirmish in Foundry's combat tracker. 2 combat rounds = 1 Clash round.
   - **Skill challenge:** collect a set number of successes before a set number of failures. Each PC makes one check per combat round, so it moves at the same pace as a fight. *Example:* Fire in the Village needs 4 successes before 3 failures, using Athletics, Survival, Water-themed spells, or Persuasion to organise a bucket line.
   - **Single check:** one roll, about one combat round. *Example:* Rally the Troops, Persuasion or Intimidation DC 15.

*Replaced:* the earlier "Approach" check idea is replaced by distance, travel time and shortcuts.

**What counts as Success, Partial or Failure (Decided)**

| Type | Success | Partial | Failure |
|---|---|---|---|
| **Fight** | The **objective** written on the entry is achieved (the troll is slain, the commander captured, the engine burned) | The foe is **driven off** but not beaten: it flees or is forced back. Or the objective is only half done (the commander escapes, but his guard is broken) | The party **withdraws** or is defeated, or the objective becomes impossible (the commander gets away clean) |
| **Skill challenge** | Reach the needed successes before the failure limit | The failure limit is reached, but at least **half** the needed successes were made | The failure limit is reached with fewer than half the successes |
| **Single check** | Meet or beat the DC | Miss the DC by 1–4 | Miss the DC by 5 or more |

- **Fights are judged by the objective, not by how many enemies die.** The GM marks the result when the fight ends. Each Fight entry states its objective and what counts as "driven off".
- **What a Partial does:** each entry lists its own. The default is **half the effect, rounded down**. For a Threat, the default is that it **stops for 2 Clash rounds, then comes back**. *Example:* the troll is driven off, and returns 2 rounds later unless someone finishes it.
- **What a Failure does:**
  - A Threat keeps applying.
  - An Opportunity's window keeps running, so the party can try again if there's time left.

**DCs:** use the 5e table (easy 10, medium 15, hard 20). The GM can change them on each entry.

**Splitting the party (Decided):** the party can split to take on two encounters at once. Each group fights its own skirmish. It's riskier, and it's the players' choice.

**Detachments (Decided).** Allowed only with an NPC officer to lead them.
- **Officers:** the GM lists named NPC officers in the army: a general, captains, a knight-commander. Each has an **Officer bonus** from +1 to +5 (a green sergeant +1, a veteran captain +3, a legendary general +5).
- **Sending a detachment (Decided):** an officer who isn't busy leads troops against an encounter the party isn't handling. The officer rolls **d20 + Officer bonus** against **DC 14**.
  - **Success:** the encounter is resolved as a **Partial**, and it costs **no HP**. Soldiers can't do what heroes do, but a win costs nothing.
  - **Failure:** the army loses **1 HP** (the soldiers sent), and nothing changes.
  - **Failure by 5 or more:** the officer is **wounded** and out of action for the rest of the battle. If the officer is the army's **general**, the Charisma bonus to Morale rolls is lost too, but it doesn't count as the general being slain.
- **One detachment per officer at a time.** An officer leading a detachment is busy until the next Clash round.
- **The GM decides which encounters a detachment can take.** Soldiers can hold off a troll, but can't reach a necromancer behind the horde, or win a duel of champions.
- **Why officers:** detachments are limited by how many officers the army has, so recruiting or protecting good NPC leaders matters. Later, in FF, officers could come from the settlement (the Steward, a War Band captain).

**In Foundry:**
- Each encounter card has an **Engage** button. The GM picks which PCs go.
- **Fight:** the module can place the creatures and start a normal combat. When the fight ends, the GM marks Success, Partial or Failure.
- **Skill challenge:** the module shows a success and failure tracker, and the GM ticks results as players roll.
- **Single check:** the GM marks the result.
- The module applies the outcome to the battle and writes it in the ledger.

### The encounter list (Decided, 21 Dec 2026)
All 27 encounters below were approved as written, with their distances, windows and effects. The GM can still edit any of them in the module.
"Us" is the party's army; "the enemy" is the army they fight.

**Distances.** Twists affect the whole battle, so they have no distance, except W5.
- **Close:**
  - T1 Breakthrough, T7 Standard falls
  - O4 Gap in the line, O5 Rally the troops
  - U3 Abomination, U6 Consecrate the ground
- **Across the field:**
  - T2 Gate breached, T3 Sappers, T4 Fire, T5 Archers on the ridge, T6 Flanking force, T8 Assassins, T9 Civilians
  - O6 Reinforcements, O7 Champion's duel
  - W5 Something wild
  - U1 The Fallen Rise, U4 Banshee
- **Behind enemy lines:**
  - O1 Enemy commander, O2 Siege engine, O3 Supply wagons
  - U2 Necromancer exposed, U5 Dark ritual

**Threats**
| # | Encounter | Tag | The party deals with it | Ignored or failed |
|---|---|---|---|---|
| T1 | **Breakthrough:** a troll, ogre or other brute smashes through the line | Any | The threat ends | Us −1 HP every round until it's killed |
| T2 | **The gate is breached** | Siege | The gate is retaken; the bonus comes back | Us lose the gatehouse bonus until it's retaken. With no gatehouse, the wall bonus is lost instead, until retaken |
| T3 | **Sappers at the wall:** miners are digging under the wall | Siege | The tunnel collapses | In 2 rounds, the wall bonus is lost for good |
| T4 | **Fire in the village** (skill challenge) | Siege | The fire is put out | Us −1 Morale a round for 2 rounds |
| T5 | **Archers on the ridge** | Any | The ridge is cleared | The enemy gets +2 on the HP contest until it's cleared |
| T6 | **Flanking force** | Any | Intercepted | The enemy gets +2 on **every** HP contest until it's intercepted (Decided, after test battle 1) |
| T7 | **The standard falls:** the banner bearer is cut down | Any | The banner is recovered | Us −2 Morale, and the standard's +1 is lost |
| T8 | **Assassins hunt the commander** | Living | The assassins are slain | Our commander is slain: us −2 Morale, the enemy +1, and the commander's Charisma bonus is lost |
| T9 | **Civilians trapped** (rescue) | Siege | Us +1 Morale | Us −1 Morale |

**Opportunities**
Each Opportunity has its own **window** (Decided): how many Clash rounds it stays open, counting the round it is drawn. "Until taken" means it stays open for the rest of the battle. A missed Opportunity simply closes; it costs nothing more.

| # | Encounter | Tag | Window | The party takes it | Effect |
|---|---|---|---|---|---|
| O1 | **Enemy commander spotted** | Living | 2 rounds | Captured | The enemy −1 Morale, and a prisoner for later |
| | | | | Slain | The enemy −2 Morale, us +1 |
| O2 | **Siege engine unguarded** | Siege | Until taken | Destroyed | The enemy loses its siege bonus. T2 and T3 can no longer come up |
| O3 | **Supply wagons** | Any | Until taken | Burned | The enemy −2 Morale (and "short rations" if the siege continues) |
| O4 | **A gap in the line** | Any | 1 round | The party strikes | The enemy −2 HP (−4 if they are undead) |
| O5 | **Rally the troops** (Persuasion or Intimidation, no fight) | Any | 1 round | Success | Us +1 Morale, and +2 on the next HP contest |
| O6 | **Reinforcements sighted** | Any | 2 rounds | Escorted in safely | Us +HP (the GM sets how many soldiers arrive) |
| O7 | **Enemy champion offers a duel** | Living | 1 round | One PC fights | Win: the enemy −2 Morale, us +1. Lose: us −2 Morale (opting in is the risk) |

**Twists**
| # | Encounter | Tag | Effect |
|---|---|---|---|
| W1 | **A lull in the fighting** | Any | No Clash next round. The party can take a short rest |
| W2 | **Storm or fog rolls in** | Any | Archers' and mages' bonuses are lost for 2 rounds |
| W3 | **Parley flag** | Living | The enemy offers terms. The GM roleplays it, and the battle can end here |
| W4 | **Deserters** | Living | The army with the lower Morale loses 1 more Morale |
| W5 | **Something wild arrives:** a monster drawn to the slaughter | Any | It attacks whichever side the GM chooses (−1 HP a round), until the party or that side deals with it |

**Undead only**
| # | Encounter | Kind | The party deals with it | Ignored or failed |
|---|---|---|---|---|
| U1 | **The Fallen Rise** (Decided) | Threat | The rising is stopped | The fallen rise, shared out by necromancers alive, and us −1 Morale (only if any rise) |
| U2 | **Necromancer exposed** (window: 2 rounds) | Opportunity | Slain: the horde loses its share of current HP, us +1 Morale | It slips away |
| U3 | **Abomination** (bone colossus, flesh golem) | Threat | The threat ends | Us −2 HP a round until it's destroyed |
| U4 | **Wailing banshee** | Threat | Silenced | Us −1 Morale a round until it's silenced |
| U5 | **Dark ritual:** the necromancers are working a ritual | Threat | The ritual is broken | In 2 rounds, a full Fallen Rise happens, and it doesn't cost a Morale |
| U6 | **Consecrate the ground** (a cleric or paladin, skill challenge; window: until taken) | Opportunity | No rising for the rest of the battle | — |

U5 as written: the full Fallen Rise it causes does **not** cost the extra −1 Morale.

## How it runs in Foundry (plan, see PLAN.md)
**Layer 1, the Tides of Battle window:**
- Its own round counter.
- Both armies' HP and Morale.
- Active effects and the encounter draw.
- A **Clash** button that posts results to chat.
- The ledger.
- A live, read-only view for players.
- The battle is saved in the world, so it can carry on across sessions.

**Layer 2, Foundry's normal combat tracker:** used for the skirmishes. An encounter can place its creatures on the scene. When the fight ends, the module offers to resolve the event, for example removing the troll's effect.

## Feudal Foundations elements to borrow (later)
- **Army from settlement stats:** Population sets the levy, Security sets Morale, Prosperity pays for gear, and the War Band joins the army.
- **Buildings:** they give battle bonuses or unlock specialists (Stables for cavalry, a Mage Tower for mages).
- **Sieges:** Food runs out during a siege. A Granary lets the town hold out longer.
- **Preparation:** the Treasury or Build Points pay for mercenaries and fortifications.
- **Aftermath:** casualties, losses and loot feed back into the settlement.

## Test battle 1 (21 Dec 2026)
- **The battle:** a village of 60 untrained, 20 trained and 5 cavalry, behind a palisade and defending their homes (HP 33, Morale 10), against 300 exhausted raiders (HP 63, Morale 8). The village has 2 officers: a captain (+3) and a sergeant (+1).
- **The simulator** is `tools/battle-sim.js`.
  - `node battle-sim.js log 7` prints one battle round by round. That battle's log is saved as `test-battle-1-log.txt`.
  - `node battle-sim.js stats 10000` runs 10,000 battles.
- **Party assumptions:** a Fight goes 70% Success, 20% Partial, 10% Failure. A skill challenge goes 60/25/15. A single check is +5 against DC 15. A shortcut succeeds 50% of the time.

Results over 10,000 battles:

| Setup | Village wins | Average Clash rounds | Village HP lost |
|---|---|---|---|
| Party + officers | 70% | 11.7 | 7.0 |
| Party, no officers | 68% | 11.6 | 5.2 |
| Officers, no party | 33% | 11.7 | 11.5 |
| Neither | 32% | 11.5 | 8.8 |

- 85% of battles last 9–16 rounds.
- Almost every battle ends by Morale breaking (Option A working as intended).

**Findings and decisions:**
1. **Flanking Force (T6) could never be stopped in time.** It hit "the next HP contest" but was Across the field. **Decided:** the enemy now gets +2 on every HP contest until the flanking force is intercepted.
2. **Detachments were weak.** **Decided:** DC 14, and a success costs no HP (only a failure costs 1 HP).
3. **Rally the Troops is wasted at full Morale.** **Decided: keep it that way.** An army at full Morale doesn't need rallying.

**Rerun after the changes:**
- Party + officers: 70.1% village wins, 11.7 rounds, 6.4 HP lost, about 3 detachments a battle.
- Party, no officers: 67.5% village wins, 5.3 HP lost.
- **Why detachments still add only about 2–3%:** the threats they handle mostly cost HP (the troll), and under Option A HP rarely decides the winner. Detachments mainly change the casualty count. A test where a loose troll also gave −1 on Morale rolls changed the win rate by only about 1.5%.

## What players see (Decided, 21 Dec 2026)
- Players see the **enemy** army only as descriptions, such as Steady, Wavering or Breaking, never exact numbers.
- The GM always sees the numbers.
- The draft thresholds are in PLAN.md §4; confirm them with the GM.

## Open questions
- None for the rules: everything was decided on 21 Dec 2026. Encounter weights start at 45% Threats, 35% Opportunities and 20% Twists, with every encounter equally likely within its kind; the GM can change them in the module.
- Module planning: see PLAN.md.

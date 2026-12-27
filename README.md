# Tides of Battle

Mass combat for Foundry VTT (v14, dnd5e) without rolling hundreds of dice.

Each army has **HP** (how much fighting it can take) and **Morale** (how long it will keep fighting). Each round, two opposed d20 contests decide who loses HP and who loses Morale. Meanwhile, battlefield **encounters** (Threats, Opportunities and Twists) give the party something to do that changes the course of the fight. An army breaks when its Morale reaches 0. Undead fight until they are destroyed.

**Contents:** [Install](#install) · [How To](#how-to) · [What's in this version](#whats-in-this-version-030) · [Troubleshooting](#troubleshooting)

## Install

Paste this manifest link into Foundry or The Forge:

```
https://github.com/devilish-cartography/Tides-of-Battle/releases/latest/download/module.json
```

1. On the **Setup** screen, open the **Add-on Modules** tab and click **Install Module**.
2. Paste the link into the **Manifest URL** box at the bottom, then click **Install**.
3. Launch your world and go to **Game Settings → Manage Modules**.
4. Tick **Tides of Battle**, then click **Save Module Settings**.

The module needs the **dnd5e** system and Foundry **v14**.

## How To

### 1. The two buttons

Click **Token Controls** in the left toolbar (the person icon at the top). Tides of Battle adds two buttons at the end of its tools. With many modules installed, the tools run onto a second column, and the shield can land at the top of it:

| Button | Who | What it opens |
|---|---|---|
| **Rook** (chess castle) | GM only | **Tides of Battle (GM)**, with three tabs. **Battle** is where you start the battle, press **Clash!**, bring in reinforcements and adjust. **Armies** is where you describe and save armies. **Encounters** is where you make your own encounters and group them into encounter sets. |
| **Shield** | Everyone | **The players' view**, read-only. Players see their own army in numbers and the enemy only in words. When the GM opens it, it shows exactly what players see. |

![The rook and shield buttons in the Token Controls](docs/images/toolbar.png)

The GM window can also be opened from **Game Settings → Configure Settings → Tides of Battle**.

### 2. Your armies (Armies tab)

Open the rook's **Armies** tab. It works like Foundry's journal list, in three parts:

- **Left: the list** of every army saved in your world.
  - **+ Add Army** at the top makes a new army and opens it for editing.
  - The **search box** under it finds an army by name.
  - Click an army's **name** to see it in the middle.
  - Each row has the same four icons as items on a dnd5e character sheet:
    - the **pen** edits it;
    - the **bin** deletes it, after asking;
    - the **expand arrows** show a short summary under the row (HP, Morale, the d20 bonuses and what players see);
    - **⋮** opens a menu: View, Edit, **Use as our army**, **Use as the enemy**, Duplicate and Delete. Right-clicking a row opens the same menu.
  - A green **Ours** or blue **Enemy** tag marks the armies picked for the next battle.
- **Middle: the chosen army.** At first it is shown read-only, with only what has been filled in. Click **Edit** (or the pen) to change it, and **Done** when you've finished. Every change is saved as you go.
- **Right: its numbers.** HP, Morale, soldiers and the d20 bonuses, updated as you edit.

With no armies yet, **Add the example armies** adds a worked example: a village against 300 raiders.

The army is laid out in three regions, both when you read it and when you edit it:

**The army:** who they are and how many.

| Section | What to enter |
|---|---|
| **Name, Army type** | Choose *Undead horde* for undead. It then asks for the number of **Necromancers**, and Morale disappears, because undead fight until they are destroyed. |
| **Troops** | How many of each kind fight. They set the army's HP and its Morale from troops. Untrained militia are farmers with spears. Trained militia are soldiers. Specialists (cavalry, mages, archers, siege engineers, healers) each add their own bonus to the contests. |
| **Commander** | Their name. (Their Charisma is under Morale.) |
| **Officers** | Named NPC officers who can lead detachments. They count when this army fights as our army. |
| **Defences** | Tick **We are defending this place** when the army holds a place. Its defences, under HP and Morale, count only then, and only when it fights as our army. |

**HP** (red): everything that changes HP.

| Section | What to enter |
|---|---|
| **Defences: HP contest** | Palisade / ditch, stone walls, gatehouse / towers. Each shows what it adds; the gatehouse adds to both contests. |

**Morale** (gold): everything that changes Morale.

| Section | What to enter |
|---|---|
| **Starting Morale** | Why they fight, how well fed they are, their condition, what they did before the battle (built walls, drilled, scouted…), and a rousing speech worth 0–2. Undead skip this. |
| **Morale contest** | The commander's Charisma, a keep or temple, and the Terrifying and Disciplined traits. Undead still roll this contest: winning it costs the other side Morale. |
| **Losing Morale** | Mindless, Fanatical or Skittish. |

![The Armies tab: the army list with its icons, the chosen army, and its numbers](docs/images/armies.png)

### 3. Read the numbers

The right-hand card shows the chosen army's:

- **HP, Morale and Soldiers.** HP is how much fighting the army can take. Morale is how long it will keep fighting: at 0 it breaks and flees. Soldiers is the head count.
- **Where the Morale comes from.** Click it to see the breakdown.
- **HP contest** and **Morale contest.** The bonus that army adds to its d20 in each contest, and what it's made of. **Outnumbering** depends on the enemy, so it is added when the battle starts.
- **Players see.** The words your players are shown instead of the numbers, for example *Strong · Steady* or *Battered · Wavering*.

### 4. Armies stay in your world

Every army in the list is saved in your world, so it's there next session, and players never see it. **Duplicate** (in the ⋮ menu) is handy for a variation, such as the same village with its walls finished.

Saved armies are also what you'll bring in as **reinforcements** mid-battle once the battle window arrives. When allies join a side:
- its HP is recounted as one bigger army, keeping the damage already taken;
- its maximum Morale rises by the recount;
- its current Morale rises by that, plus 1 for the sight of allies arriving.

### 5. Fight the battle (Battle tab)

Open the rook's **Battle** tab.

**Starting a battle (GM):**
1. Give the battle a name.
2. Choose **Our army** and **The enemy** from your armies. The armies picked with **Use as our army** / **Use as the enemy** are chosen already, and the battle's name follows your choices until you type your own. Our army brings its own defences and officers.
3. Choose **Encounters**: *All built-in encounters*, or one of your encounter sets (see "Your own encounters" below). The set picked with **Use for next battle** is chosen already.
4. Click **Start the battle**. The players' view opens on every player's screen.

![The Battle tab: Clash!, reinforcements, a commander falling, and an encounter's buttons](docs/images/battle.png)

**Each round (GM):**
- Press **Clash!** to play the round. It does four things:
  - rolls both contests with Foundry's dice (Dice So Nice shows them);
  - posts the result to chat, as a card in two columns (your army on the left, the enemy on the right):
    - the battle and round, and what happened as the last round ended (a rising, a Threat striking...);
    - both armies as the round starts;
    - the **HP Contest** and **Morale Contest**: each side's d20 + bonus = total, and who lost what;
    - the **Clash Outcome**: both armies now;
    - any encounter drawn, and the battle's end.

    The enemy always shows in words (*Strong*, *Steady*), never numbers;
  - moves the bars;
  - first ends the previous round, if it was played (see "How a round runs" below).

  Press it whenever you're ready, whether or not the party is in the middle of something.
- **Reinforce:** choose a saved army under either side, then click **Reinforce** to bring it in. That side's HP is recounted with the damage already taken kept, and its Morale rises by the recount plus 1. A chat card announces the arrival. For the enemy, it only names who arrived.
- **−1 / +1** beside HP and Morale change them by hand, for anything the rules don't cover.
- **Undo** takes back the last change (up to 10). Chat messages already posted stay in chat.
- **End battle** clears the battle for everyone. When one side breaks or is destroyed, the window says so and the button becomes **Close the battle**.
- **Battle ledger (GM only)** lists everything that has happened, with the numbers.

**What players see** (the shield button): the battle, read-only. They see their own army in numbers. The enemy appears only as words (*Strong*, *Bloodied*, *Battered*, *Crumbling* for HP; *Steady*, *Shaken*, *Wavering*, *Breaking* for Morale), and its bars only jump between those four steps. Chat cards follow the same rule.

### 6. Encounters

After each **Clash!**, an encounter is drawn: a **Threat**, an **Opportunity** or a **Twist**. It appears under **Encounters on the field** in both windows, and in chat. Each one shows:
- what it does;
- how far away it is (*Close*, *Across the field* or *Behind enemy lines*);
- the kind of challenge (a fight, a skill challenge or a single check);
- how long is left: when a Threat strikes, or by when the party must set out for an Opportunity.
- what **Success**, **Partial** and **Failure** each do, so players know what's at stake before they choose.

**Players** choose what the party goes after. In the shield window, they click **Go after this** on an encounter. The party sets out at once, and the chat says when they'll arrive. They can change their mind, but the time already spent is lost. The window also has a short **How this works** for them.

![The players' view: How this works, the enemy in words, and Go after this](docs/images/player.png)

**The GM** (rook window, Battle tab):
- **Go after this:** the same as the players' button, for when they tell you instead of clicking.
- **Shortcut:** you approved a check, a spell or horses, so the party arrives 1 round sooner.
- **Success / Partial / Failure:** play the encounter out (a fight, a skill challenge or a check), then mark how it went. The effect is applied, and the chat card names the result and says what it does (for example *Supply wagons: Success. Burned: the enemy -2 Morale.*).
  - **Enemy commander spotted:** a Success asks whether to slay or capture them.
  - **Reinforcements sighted:** asks how much HP arrives.
- **Send detachment:** an officer (set under *Officers* when editing the army) leads soldiers against an encounter the party isn't handling. It rolls d20 + Officer bonus against DC 14 (you can change it in the settings):
  - success counts as a Partial, with no losses;
  - failure costs 1 HP;
  - failing by 5 or more also wounds the officer.
- **Attack the other side** (Something wild arrives): switch which army the monster attacks.
- **✕** takes an encounter off the field with no effect.
- **Split the party** adds a second group, so the party can take on two encounters at once. When a group has nothing to do, the small button on its name (**Rejoin**) brings it back.
- **Draw an encounter after each Clash!** can be switched off. **Draw one now** and **Add** (a specific encounter) put more on the field whenever you like.

**How a round runs:**
1. **Clash!** plays the contests and draws the round's encounter.
2. The party chooses, travels and plays things out.
3. The next **Clash!** ends the round: ongoing Threats hit, timers and windows run out, and the party moves 1 round closer. Then it plays the next round.

### 7. Your own encounters (Encounters tab)

The rook's **Encounters** tab works like the Armies tab. Use it to make encounters that fit the battle you're planning, and to group them into **encounter sets** (for example *Hill fort siege* or *Undead raid*). The switch at the top of the list chooses between **Encounters** and **Sets**.

**Encounters:**
- The list holds the 27 built-in encounters (with a lock) and your own (tagged **Yours**), grouped into Threats, Opportunities and Twists. Click one to read it. The ⋮ menu (or a right-click) also offers **Add to a set…** and **Duplicate**.
- **Built-in encounters can't be changed:** some have special rules (the Fallen Rise, capturing the commander, losing the gate). Press **Duplicate** to get your own copy to edit. Its plain effects come with it; its special rules don't.
- **+ Add Encounter** starts a new one, opened for editing. Every change is saved straight away:

| Part | What you set |
|---|---|
| **The encounter** | Name, kind (Threat, Opportunity or Twist), when it can come up (any battle, only against a living or undead enemy, or only in a siege), the party's challenge (a fight, a skill challenge, a single check, or *Nothing to take on* for something that just happens), distance, whether an officer's detachment can take it on, and the text players read. |
| **Timing** | How many rounds an Opportunity stays open, a timer (it strikes after that many rounds unless dealt with), and how long it lasts on its own. Leave a box empty for none. |
| **Effects** | Changes to Our HP, Our Morale, Enemy HP and Enemy Morale: **when it comes up**, **every round** until it's dealt with, a **d20 bonus** to that army's contest rolls while it's on the field, and **when it strikes** (with a timer). -1 is a loss, +2 a gain. |
| **Results** | For **Success**, **Partial** and **Failure**: a few words (shown on the encounter card and in chat) and the changes to each army. Success and Partial end the encounter; Failure applies its numbers and leaves it on the field. |

**Sets:**
- **+ Add Set**, then tick the encounters it uses: built-in, your own, or both. **All built-in**, **All of mine** and **None** tick many at once.
- **Use for next battle** picks the set on the Battle tab. You can still choose another set (or *All built-in encounters*) when you start.
- Each round's encounter is drawn from the set, and only from those that fit the battle (a siege encounter needs walls, for example). **Add** on the Battle tab also lists only the set's encounters.
- A battle keeps its own copy of the set's encounters when it starts, so editing an encounter later doesn't change a battle you're already fighting.

Encounters and sets are saved in your world, like armies. Deleting one of your encounters also takes it out of every set.

### 8. Undead hordes and fallen leaders

Set an enemy's **Type** to **Undead horde** on the Armies tab and enter how many **Necromancers** lead it. The horde splits evenly between them.

**How undead fight:**
- They have no Morale. Their Morale bar reads *Relentless*, and they fight until their HP runs out.
- They lose 2 HP per lost HP contest while a necromancer lives, and 3 once all are dead.
- The Morale contest still counts against your army, because a horde that never stops wears down the living.

**Necromancer slain** (on the horde's card, GM only): use it when a necromancer dies outside an encounter card (a duel, a spell, your call).
- The horde loses that necromancer's share of its current HP, and your army gains 1 Morale.
- The last necromancer's death collapses the whole horde and wins the battle. The window asks before it does that.
- *Necromancer exposed* on the encounter list does the same on a Success.

**The Fallen Rise:** your army's dead join the horde. The horde's card shows you how many HP of your fallen are waiting and how many would rise now.
- The share that rises follows the necromancers still alive: all of them raise everything, 2 of 3 raise two thirds, and so on.
- When any rise, your army loses 1 Morale. If none rise, nothing is lost.
- The rising happens on its own when *The Fallen Rise* or *Dark ritual* strikes. The **The fallen rise** button raises them whenever you call it.
- *Consecrate the ground* stops the rising, for the rest of the battle on a Success or for 3 rounds on a Partial. Both windows show it.

**Commander falls** (on either army's card, GM only): their commander is slain or captured outside an encounter card.
- Slain: that army −2 Morale, the other +1.
- Captured: that army −1 Morale.
- Either way, their Charisma bonus is gone.

**What players see:** "Necromancers slain: N", never how many there were. Chat cards tell them what happens at the end of each round: the dead rising, a Threat striking, an Opportunity passing, the party arriving. The enemy is still never shown in numbers.

![An undead horde's card: Necromancer slain, the rising preview, and The fallen rise](docs/images/undead.png)

### 9. Skirmishes in the combat tracker

A **Fight** encounter can be played as a normal Foundry combat. Once the party has arrived, its card shows **Start skirmish**. It opens a small window where you choose who fights:
- the tokens you've selected on the scene (select them before clicking);
- **Add the player characters on this scene**;
- **Place creatures:** up to 3 kinds of NPC from your Actors, with how many of each. They're placed in the middle of your view.

**Start skirmish** makes the combat and links it to the encounter. Initiative isn't rolled and the combat isn't started: do that as usual. Your combat modules (Action Initiative, Monk's, Combat Booster) work the same as always. The card then shows "Skirmish under way: combat round N", to players too.

**While it runs:** the rules say 2 combat rounds = 1 Clash round, so every 2 combat rounds you're asked **"Play the next Clash! now?"** Answer **Clash!** or **Not yet**. You can change the number, or turn the question off with 0, in **Game Settings → Tides of Battle → Combat rounds per Clash**.

**When you end the combat:** you're asked how the encounter went: **Success**, **Partial**, **Failure**, or **Decide later**. Decide later leaves the encounter on the field, and you can mark it from the card whenever you like.

The questions go to the GM who started the skirmish. If they've left, they go to another GM.

![The Start a skirmish window](docs/images/skirmish.png)

### 10. Settings

**Game Settings → Configure Settings → Tides of Battle** (GM only):

| Setting | Default | What it does |
|---|---|---|
| Encounter odds: Threats / Opportunities / Twists | 45 / 35 / 20 | How often each kind is drawn after a Clash!. 0 = never draw that kind. Changes apply to the battle under way. |
| Detachment DC | 14 | What an officer's detachment rolls against. |
| Open the battle for players | On | Open the shield window on players' screens when a battle starts. |
| Combat rounds per Clash | 2 | During a skirmish, ask to press Clash! after this many combat rounds. 0 = never ask. |

The **How to** button at the top right of the GM window opens this guide.

![The Tides of Battle settings](docs/images/settings.png)

### 11. Use it from a macro (optional)

```js
game.modules.get("tides-of-battle").api.openGM("battle");   // or "armies"
game.modules.get("tides-of-battle").api.openBattle();       // the players' view
// Every saved army, and one as the rules engine's army input:
game.modules.get("tides-of-battle").api.armies.list();
game.modules.get("tides-of-battle").api.armies.get("Lord Aldric's Knights");
```

## What's in this version (0.8.0)

- **Your own encounters and encounter sets** (the new **Encounters** tab): make encounters with your own effects and results, duplicate a built-in to start from it, and group encounters into sets for different kinds of battle. Pick a set when you start a battle, and its encounters are the only ones drawn.
- **Every encounter shows what Success, Partial and Failure do**, on its card in both windows, so players know what's at stake.
- **The outcome chat card says what the result does**, for example *Supply wagons: Success. Burned: the enemy -2 Morale.*

### 0.7.3

- **The army is grouped by what each modifier changes:** *The army* (type, troops, commander, officers, defending), then **HP** (red) and **Morale** (gold). Each option says what it adds, for example *Gatehouse / towers (HP contest +1, Morale contest +1)*.
- The numbers on the right now show an undead army's Morale contest bonus too.

### 0.7.2

- **The module comes with no armies.** Moving the old Armies tab columns into the list now skips the worked example the old tab started with, unless you had changed it.

### 0.7.1

- **Fix:** the Armies tab's army list keeps the same width whether or not an army is chosen.

### 0.7.0

- **A new Armies tab:** a list of every army in your world, like Foundry's journals, with **+ Add Army**, a search box, and edit / delete / show details / ⋮ icons on each row as on a dnd5e character sheet. Click an army to see it; click the pen to edit it. Its HP, Morale and d20 bonuses show beside it.
- The ⋮ menu (or a right-click) can **Use as our army**, **Use as the enemy** or **Duplicate**.
- Every army can now have officers and defences; they count when it fights as our army.
- Whatever you had entered in the old two columns is saved to the list the first time you open the world.
- The Battle tab's battle name follows the armies you choose.

### 0.6.2

- **Fix:** the GM window's **Battle** and **Armies** tabs, and the **Go to the Armies tab** button, did nothing when clicked. They work again.

### 0.6.1

- **A new Clash card in chat:** two columns, your army on the left and the enemy on the right. It shows the armies at the start of the round, each contest's d20 + bonus, who lost what, and the Clash Outcome. The end-of-round news stays at the top, under the red banner. The card carries its own look, so it shows correctly even in a browser that hasn't reloaded since the update.

### 0.6.0

- **Settings:** the encounter odds, the detachment DC, and whether the players' window opens on its own.
- **Rejoin:** a split-off group can rejoin the party.
- **Help:** a **How to** button in the GM window, and a short **How this works** in the players' window.
- **This guide has screenshots,** taken in Foundry v14 with Fantasy RPG UI.
- **Tested with a real player:** choosing an encounter from the player's screen reaches the GM.

### 0.5.0

- **Skirmishes:** **Start skirmish** on a Fight encounter places creatures and makes a normal Foundry combat linked to it.
  - Every 2 combat rounds you're asked whether to press Clash!.
  - When the combat ends, you're asked how the encounter went.
- **New setting:** Combat rounds per Clash (2 by default; 0 = never ask).
- **Fix:** encounter cards said "at The party" when the party had arrived. They now say "The party is here."
- **Tested in a real Foundry v14** (dnd5e 6.1.2, with Fantasy RPG UI, Action Initiative, Monk's modules and Dice So Nice switched on).

### 0.4.0

- **Undead:** **Necromancer slain** and **The fallen rise** buttons on the horde's card, with a preview of how many of your fallen would rise.
- **Commander falls** (slain or captured) for either army, outside encounter cards.
- **Chat news** at the end of each round: the dead rising, Threats striking, Opportunities passing, the party arriving. Players read it with the enemy still in words only.
- **Consecrated ground** shows in both windows.
- **Rule fix:** a rising that raises nobody no longer costs your army 1 Morale.

### 0.3.0

- **Encounters:**
  - all 27 Threats, Opportunities and Twists, drawn after each Clash! (or added by hand);
  - players choose what the party goes after from the shield window;
  - travel and shortcuts, Success / Partial / Failure, officers' detachments, and splitting the party.
- **Officers** on the Armies tab (Our army), for detachments.
- **Clash!** now ends the previous round before playing the next, so the party has time to act in between.

### 0.2.1

- **One GM window** (the rook) with **Battle** and **Armies** tabs, in place of the separate Army Calculator and battle windows.
- **The shield** is now the players' read-only view. The GM can open it to see exactly what players see.

### 0.2.0

- **The battle window:**
  - Press **Clash!** each round: the dice are rolled in chat and the HP and Morale bars move, until one side breaks or is destroyed.
  - Bring in saved armies as reinforcements, adjust by hand, and use Undo.
  - Players watch live.
- **Saved armies:** save, load and delete armies, kept in your world.
- **The full rules engine**, available to macros as `game.modules.get("tides-of-battle").api.engine`.


## Looks

The windows use the colours and images of **Fantasy RPG UI** (by Mouse0270) when that theme is active, and a plain parchment look when it isn't.

## Troubleshooting

- **No shield or rook button:** make sure the module is ticked in **Manage Modules**, then click **Token Controls** first: both are among its tools. Only the GM sees the rook.
- **Looking for the Army Calculator?** It's now the **Armies** tab of the rook's window.
- **Players can't see the battle:** the battle window opens for them when the GM starts a battle. They can also open it with the shield button.
- **The window shows an error message:** press **F12**, open the **Console** tab, and copy any red lines that mention `tides-of-battle` into an issue on this repository.

## For developers

The rules live in `scripts/engine/` as plain JavaScript with no Foundry code. To test them, install Node 22 or newer and run `npm test`. The rules themselves are written up in `DESIGN.md`, and the build plan is in `PLAN.md`.

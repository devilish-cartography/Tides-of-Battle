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
| **Rook** (chess castle) | GM only | **Tides of Battle (GM)**, with two tabs. **Battle** is where you start the battle, press **Clash!**, bring in reinforcements and adjust. **Armies** is where you describe and save armies. |
| **Shield** | Everyone | **The players' view**, read-only. Players see their own army in numbers and the enemy only in words. When the GM opens it, it shows exactly what players see. |

![The rook and shield buttons in the Token Controls](docs/images/toolbar.png)

The GM window can also be opened from **Game Settings → Configure Settings → Tides of Battle**.

### 2. Describe both armies (Armies tab)

Open the rook's **Armies** tab. It has two columns, **Our army** (left) and **The enemy** (right). Fill in each one:

| Section | What to enter |
|---|---|
| **Name, Army type** | Choose *Undead horde* for undead. It then asks for the number of **Necromancers**, and Morale disappears, because undead fight until they are destroyed. |
| **Troops** | How many of each kind fight. Untrained militia are farmers with spears. Trained militia are soldiers. Specialists (cavalry, mages, archers, siege engineers, healers) each add their own bonus. |
| **Commander** | Their name and Charisma modifier. The Charisma modifier is added to every Morale roll while they stand. |
| **Situation** | Why they fight, how well fed they are, and their condition. Each choice shows what it does to Morale. |
| **Preparation** | What they did before the battle (built walls, drilled, scouted…), plus a rousing speech worth 0–2. Each adds to starting Morale. |
| **Defences** (our army only) | Tick **We are defending this place**, then the walls, gatehouse, keep or temple you have. |
| **Traits** | Special armies: Terrifying, Disciplined, Fanatical, Skittish or Mindless. |

![The Armies tab: the example, saving an army, and what players will see](docs/images/armies.png)

To see a worked example, click **Load the example battle** (a village against 300 raiders). **Clear both armies** starts again. The calculator remembers what you last entered.

### 3. Read the results

The right-hand side updates as you type. Each army gets a card showing:

- **HP, Morale and Soldiers.** HP is how much fighting the army can take. Morale is how long it will keep fighting: at 0 it breaks and flees. Soldiers is the head count.
- **Where the Morale comes from.** Click it to see the breakdown.
- **HP contest** and **Morale contest.** The bonus that army adds to its d20 in each contest, and what it's made of.
- **Players see.** The words your players are shown instead of the numbers, for example *Strong · Steady* or *Battered · Wavering*.

### 4. Save armies for later

At the top of each column is a **Saved armies** row:

- **Save** stores the army in that column under its **Name**. Saving again under the same name asks before replacing it.
- **Load:** choose a saved army from the list, then click **Load** to put it into that column.
- The **trash can** deletes the chosen saved army, after asking.

Saved armies stay in your world, so they're there next session, and players never see them. Defences belong to the place rather than the army: loading into **Our army** keeps the defences you've already ticked.

Saved armies are also what you'll bring in as **reinforcements** mid-battle once the battle window arrives. When allies join a side:
- its HP is recounted as one bigger army, keeping the damage already taken;
- its maximum Morale rises by the recount;
- its current Morale rises by that, plus 1 for the sight of allies arriving.

### 5. Fight the battle (Battle tab)

Open the rook's **Battle** tab.

**Starting a battle (GM):**
1. Give the battle a name.
2. Choose **Our army** and **The enemy**, either from what's on the Armies tab or from your saved armies. Defences always come from the Armies tab's *Our army* column, because they belong to the place being defended.
3. Click **Start the battle**. The players' view opens on every player's screen.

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

**Players** choose what the party goes after. In the shield window, they click **Go after this** on an encounter. The party sets out at once, and the chat says when they'll arrive. They can change their mind, but the time already spent is lost. The window also has a short **How this works** for them.

![The players' view: How this works, the enemy in words, and Go after this](docs/images/player.png)

**The GM** (rook window, Battle tab):
- **Go after this:** the same as the players' button, for when they tell you instead of clicking.
- **Shortcut:** you approved a check, a spell or horses, so the party arrives 1 round sooner.
- **Success / Partial / Failure:** play the encounter out (a fight, a skill challenge or a check), then mark how it went. The effect is applied, and the outcome goes to chat.
  - **Enemy commander spotted:** a Success asks whether to slay or capture them.
  - **Reinforcements sighted:** asks how much HP arrives.
- **Send detachment:** an officer (set under *Officers* on the Armies tab) leads soldiers against an encounter the party isn't handling. It rolls d20 + Officer bonus against DC 14 (you can change it in the settings):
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

### 7. Undead hordes and fallen leaders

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

### 8. Skirmishes in the combat tracker

A **Fight** encounter can be played as a normal Foundry combat. Once the party has arrived, its card shows **Start skirmish**. It opens a small window where you choose who fights:
- the tokens you've selected on the scene (select them before clicking);
- **Add the player characters on this scene**;
- **Place creatures:** up to 3 kinds of NPC from your Actors, with how many of each. They're placed in the middle of your view.

**Start skirmish** makes the combat and links it to the encounter. Initiative isn't rolled and the combat isn't started: do that as usual. Your combat modules (Action Initiative, Monk's, Combat Booster) work the same as always. The card then shows "Skirmish under way: combat round N", to players too.

**While it runs:** the rules say 2 combat rounds = 1 Clash round, so every 2 combat rounds you're asked **"Play the next Clash! now?"** Answer **Clash!** or **Not yet**. You can change the number, or turn the question off with 0, in **Game Settings → Tides of Battle → Combat rounds per Clash**.

**When you end the combat:** you're asked how the encounter went: **Success**, **Partial**, **Failure**, or **Decide later**. Decide later leaves the encounter on the field, and you can mark it from the card whenever you like.

The questions go to the GM who started the skirmish. If they've left, they go to another GM.

![The Start a skirmish window](docs/images/skirmish.png)

### 9. Settings

**Game Settings → Configure Settings → Tides of Battle** (GM only):

| Setting | Default | What it does |
|---|---|---|
| Encounter odds: Threats / Opportunities / Twists | 45 / 35 / 20 | How often each kind is drawn after a Clash!. 0 = never draw that kind. Changes apply to the battle under way. |
| Detachment DC | 14 | What an officer's detachment rolls against. |
| Open the battle for players | On | Open the shield window on players' screens when a battle starts. |
| Combat rounds per Clash | 2 | During a skirmish, ask to press Clash! after this many combat rounds. 0 = never ask. |

The **How to** button at the top right of the GM window opens this guide.

![The Tides of Battle settings](docs/images/settings.png)

### 10. Use it from a macro (optional)

```js
game.modules.get("tides-of-battle").api.openGM("battle");   // or "armies"
game.modules.get("tides-of-battle").api.openBattle();       // the players' view
// Every saved army, and one as the rules engine's army input:
game.modules.get("tides-of-battle").api.armies.list();
game.modules.get("tides-of-battle").api.armies.get("Lord Aldric's Knights");
```

## What's in this version (0.6.2)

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

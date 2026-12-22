# Tides of Battle

Mass combat for Foundry VTT (v14, dnd5e) without rolling hundreds of dice.

Each army has **HP** (how much fighting it can take) and **Morale** (how long it will keep fighting). Each round, two opposed d20 contests decide who loses HP and who loses Morale. Meanwhile, battlefield **encounters** (Threats, Opportunities and Twists) give the party something to do that changes the course of the fight. An army breaks when its Morale reaches 0. Undead fight until they are destroyed.

**Contents:** [Install](#install) · [How To](#how-to) · [What's in this version](#whats-in-this-version-020) · [Troubleshooting](#troubleshooting)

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

### 1. Open the Army Calculator

As the GM, click **Token Controls** in the left toolbar (the person icon at the top). Then click the **rook** (chess castle) button at the bottom of its tools.

<!-- Screenshot: docs/images/toolbar-button.png, with a red arrow on the rook. -->

You can also open it from **Game Settings → Configure Settings → Tides of Battle → Open the Army Calculator**.

Players don't see the button. The calculator is for the GM.

### 2. Describe both armies

The window has two columns, **Our army** (left) and **The enemy** (right). Fill in each one:

| Section | What to enter |
|---|---|
| **Name, Army type** | Choose *Undead horde* for undead. It then asks for the number of **Necromancers**, and Morale disappears, because undead fight until they are destroyed. |
| **Troops** | How many of each kind fight. Untrained militia are farmers with spears. Trained militia are soldiers. Specialists (cavalry, mages, archers, siege engineers, healers) each add their own bonus. |
| **Commander** | Their name and Charisma modifier. The Charisma modifier is added to every Morale roll while they stand. |
| **Situation** | Why they fight, how well fed they are, and their condition. Each choice shows what it does to Morale. |
| **Preparation** | What they did before the battle (built walls, drilled, scouted…), plus a rousing speech worth 0–2. Each adds to starting Morale. |
| **Defences** (our army only) | Tick **We are defending this place**, then the walls, gatehouse, keep or temple you have. |
| **Traits** | Special armies: Terrifying, Disciplined, Fanatical, Skittish or Mindless. |

<!-- Screenshot: docs/images/calculator.png, with red arrows on the two columns and the results. -->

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

### 5. Fight the battle

Click the **shield** button in the left toolbar, just above the rook, under **Token Controls**. That opens the battle window.

**Starting a battle (GM):**
1. Give the battle a name.
2. Choose **Our army** and **The enemy**, either from what's in the Army Calculator or from your saved armies. Defences always come from the Army Calculator's *Our army* column, because they belong to the place being defended.
3. Click **Start the battle**. The battle window opens on every player's screen.

<!-- Screenshot: docs/images/battle-window.png, with red arrows on Clash!, Reinforce and the bars. -->

**Each round (GM):**
- Press **Clash!** to play the round. It does four things:
  - rolls both contests with Foundry's dice (Dice So Nice shows them);
  - posts the result to chat;
  - moves the bars;
  - moves on to the next round.

  Press it whenever you're ready, whether or not the party is in the middle of something.
- **Reinforce:** choose a saved army under either side, then click **Reinforce** to bring it in. That side's HP is recounted with the damage already taken kept, and its Morale rises by the recount plus 1. A chat card announces the arrival. For the enemy, it only names who arrived.
- **−1 / +1** beside HP and Morale change them by hand, for anything the rules don't cover.
- **Undo** takes back the last change (up to 10). Chat messages already posted stay in chat.
- **End battle** clears the battle for everyone. When one side breaks or is destroyed, the window says so and the button becomes **Close the battle**.
- **Battle ledger (GM only)** lists everything that has happened, with the numbers.

**What players see:** the same window, read-only. They see their own army in numbers. The enemy appears only as words (*Strong*, *Bloodied*, *Battered*, *Crumbling* for HP; *Steady*, *Shaken*, *Wavering*, *Breaking* for Morale), and its bars only jump between those four steps. Chat cards follow the same rule.

### 6. Use it from a macro (optional)

```js
game.modules.get("tides-of-battle").api.openCalculator();
game.modules.get("tides-of-battle").api.openBattle();
// Every saved army, and one as the rules engine's army input:
game.modules.get("tides-of-battle").api.armies.list();
game.modules.get("tides-of-battle").api.armies.get("Lord Aldric's Knights");
```

## What's in this version (0.2.0)

- **The battle window:**
  - Press **Clash!** each round: the dice are rolled in chat and the HP and Morale bars move, until one side breaks or is destroyed.
  - Bring in saved armies as reinforcements, adjust by hand, and use Undo.
  - Players watch live.
- **Saved armies:** save, load and delete armies, kept in your world.
- **The Army Calculator**, with its own button in the left toolbar.
- **The full rules engine**, available to macros as `game.modules.get("tides-of-battle").api.engine`.
- **Coming next:** battlefield encounters for the party (Threats, Opportunities and Twists), drawn after each Clash.

## Looks

The windows use the colours and images of **Fantasy RPG UI** (by Mouse0270) when that theme is active, and a plain parchment look when it isn't.

## Troubleshooting

- **No shield or rook button:** make sure the module is ticked in **Manage Modules**, then click **Token Controls** first: both are among its tools. Only the GM sees the rook.
- **Players can't see the battle:** the battle window opens for them when the GM starts a battle. They can also open it with the shield button.
- **The window shows an error message:** press **F12**, open the **Console** tab, and copy any red lines that mention `tides-of-battle` into an issue on this repository.

## For developers

The rules live in `scripts/engine/` as plain JavaScript with no Foundry code. To test them, install Node 22 or newer and run `npm test`. The rules themselves are written up in `DESIGN.md`, and the build plan is in `PLAN.md`.

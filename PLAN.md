# Tides of Battle: module plan

The game rules are in `DESIGN.md`, and all of them are decided. This file is about how the Foundry module gets built.

- **Target:** Foundry VTT v14 (stable since 14.359; latest seen 14.370) with the dnd5e system.
- **Module id:** `tides-of-battle`

## 1. Building blocks

| Piece | What it is | Why |
|---|---|---|
| **Rules engine** (`scripts/engine/`) | Plain JavaScript with no Foundry code: brackets, Clash, Morale, encounters, travel, detachments, undead | It can be tested on its own with Node, like `tools/battle-sim.js`. The rules live in one place, so the window, chat cards and simulator all agree |
| **Battle record** | Each battle is saved as a **Journal page of a new "Battle" type**, which the module registers | Foundry saves it, syncs it to every player live, and handles who may see it. A battle survives between sessions, and several battles can exist at once |
| **Battle window** | The main window (Foundry's ApplicationV2): both armies' HP and Morale bars, a **Clash** button, active encounters with countdowns, the party's status, officers, and the ledger | The GM runs everything from here. Players get the same window, read-only |
| **Army setup** | A form: troop counts, situation, preparation, defences, traits, commander (linked to an Actor for Charisma), officers, necromancers | The module does all the brackets maths and shows the resulting HP and Morale with a breakdown |
| **Chat cards** | Each Clash posts both contests with real Foundry dice rolls. Encounters and outcomes get their own cards | Players see the dice. Dice So Nice and similar modules work automatically |
| **Encounter library** | The 27 decided encounters ship as editable entries, with kind, tag, distance, window, challenge type, effects and weight. The GM can add their own | Same idea as FF's encounter editor |
| **Skirmish link** | An encounter can place its creatures on the scene and start a normal Foundry combat. When that combat ends, the module asks the GM for Success, Partial or Failure. Every 2 combat rounds it offers to advance the Clash | This joins the two layers: the battle in the module window, and the heroics in the normal combat tracker |
| **Ledger** | Every roll, encounter, outcome and change, round by round | Recaps, and a record of what happened |

## 2. Build phases
Each phase ends with something you can try in Foundry.

**v0.7.3:** at the user's request, the army form and view are grouped by what each modifier changes: *The army* (name, type, troops, commander, officers, "defending"), **HP** (defences with hpRoll; the gatehouse adds to both, so it sits here with both effects in its label) and **Morale** (starting Morale: situation, preparation, speech; Morale contest: Charisma, keep, temple, Terrifying, Disciplined; losing Morale: Mindless, Fanatical, Skittish). Undead still roll the Morale contest, so its bonus shows on the right for them too.

**v0.8.0:** at the user's request (26 Dec 2026): (1) the players' window keeps its eye-icon line, because only the GM sees it; (2) every encounter the party can take on lists what Success, Partial and Failure do (`OUTCOMES` in `engine/encounters.js`), on its card in both windows, and the outcome chat card adds the chosen result's words; (3) a third GM tab, **Encounters**, laid out like Armies: the 27 built-ins (locked; **Duplicate** copies their plain effects) and the GM's own encounters (world setting `encounters`, shape `normalizeCustom`), plus **encounter sets** (world setting `encounterSets`) chosen when a battle starts. A battle stores `pool` (the ids it draws from, `null` = every built-in) and `customDefs` (copies of its custom encounters), and the engine looks encounters up with `defOf(b, id)`. Custom encounters use plain effects (now, every round, d20 bonus, strike, and per result); Success and Partial end them, Failure leaves them on the board.

**v0.7.2:** the user wants the released module to come with no armies. The module never stored any (the `armies` setting defaults to {}), but `moveOldColumns` would save the old tab's untouched example (Millbrook village / Raiders). It now skips a side whose name, troops and commander still match `exampleInput()`. Their test world keeps its three armies.

**v0.7.1:** the army list has a fixed width (260px), so it no longer widens when no army is chosen (the right-hand card is hidden then).

**Status (23 Dec 2026, v0.7.0): the Armies tab redesigned** at the user's request, like Foundry's journal list.
- **Left:** every saved army (world setting `armies`), + Add Army, a search box, and per row the dnd5e item-row icons: pen (edit), bin (delete), expand/compress (a short summary under the row) and ⋮ (a Foundry ContextMenu: View, Edit, Use as our army, Use as the enemy, Duplicate, Delete; right-click opens it too). "Ours" / "Enemy" tags show the picks.
- **Middle:** the chosen army, read-only (only what is filled in), or the edit form after the pen; changes save on every change. **Right:** its HP, Morale and d20 bonuses (`armyStats` in gm-window.js, worked out against an army of its own size, so outnumbering is left for the battle).
- **The old two columns are gone.** The client setting `calculator` is read once (`moveOldColumns` in module.js) and its armies saved to the list. The new world setting `picks` = { us, them } holds the armies chosen for the next battle; Start saves it.
- **Every army can have officers and defences**; they count when it fights as ours (toArmy still drops them for the enemy). The Battle tab no longer takes defences from a separate column.
- The Battle tab's battle name follows the two armies chosen until the GM types one.
- d20 bonuses of 0 read "+0".

**Status (23 Dec 2026, v0.6.2):**
- **Fix: the GM window's tabs didn't respond to clicks.** Foundry's ApplicationV2 treats `data-action="tab"` as its own built-in tab action (`_onClickTab`, which needs `data-group`) and never calls a module's handler of that name. The action is now `switchTab`. Earlier tests switched tabs by script, so they missed it. Test buttons with real mouse clicks. The other reserved names are `close` and `toggleControls`.

**Status (23 Dec 2026, v0.6.1):**
- **The Clash card was redesigned** to the user's mockup. `postClash(b, result, rolls, drawn, news, start)` in clash-card.js, where `start` = the armies at the start of the round (the Clash handler's `preview.sides`). The rows are:
  1. the red banner (rook icon, battle name and round), kept from the old card at the user's request;
  2. the end-of-round news (the user asked to keep it);
  3. both armies with "Vs.";
  4. each contest: a heading, d20 + bonus = total for each side, and the loser's line;
  5. Clash Outcome: HP, then Morale (the mockup's gap row was dropped at the user's request);
  6. the encounter drawn and the end banner.

  Green (ours) on the left, red (theirs) on the right. The enemy is always in words: the user confirmed the mockup's "#" for the enemy meant its status.

  **The card's look is inline** (the `CC` style strings in clash-card.js), not in tides.css. The user's Foundry window had an old copy of tides.css cached, and the card came out flat, in one column and twice as tall. Inline styles arrive with each card, so a stale stylesheet or a theme can't break it. Each army's HP and Morale share one line to keep the card short.
- **Phase 7 (FF import) is on hold:** the user hasn't designed it yet.

**Earlier status (23 Dec 2026, Phase 6 built, v0.6.0):**
- **Settings (world, in Game Settings):**
  - `weightThreat` / `weightOpportunity` / `weightTwist` (45/35/20), `detachmentDC` (14) and `openForPlayers` (on).
  - `battleSettings()` in battle-window.js copies the odds and DC onto the battle at Start and on every `change()`, so a settings change applies to the running battle.
  - The engine reads `b.detachmentDC` through `detachmentDC(b)`.
- **Rejoin:** `removePartyGroup(b, id)`: not "party", and not while busy. New group ids stay unique. A small button on the party chip.
- **Help:**
  - a **How to** link in the GM window's tab row (the GitHub README, #how-to);
  - a "How this works" `<details>` at the top of the players' view.
- **README screenshots** with red arrows, in `docs/images/` (not in the module zip). They were taken in the local Foundry by drawing an overlay of SVG arrows and labels on the page, then capturing a clipped screenshot (the local testing notes).
- **Tested in the local Foundry** with a temporary player user, deleted afterwards:
  - the players' window opened on its own;
  - **Go after this** went over the socket to the active GM (the user's own Gamemaster browser) and the party set out;
  - with the odds set to Threats only, 4 draws gave 4 Threats;
  - the DC setting was applied, and Rejoin worked.
- **Not done:** editable Roll Tables for encounters; per-encounter DCs; a module icon in the package list (Foundry's package `media`), since the toolbar icons are the rook and shield.

**Earlier status (23 Dec 2026, Phase 5 built, v0.5.0):**
- **`scripts/apps/skirmish.js`:**
  - **Start skirmish** (a Fight encounter, party there, no skirmish yet) uses DialogV2.prompt to collect:
    - selected tokens;
    - PCs on the scene (type character, or player-owned);
    - up to 3 NPC actors × count, placed with `actor.getTokenDocument` in rows of 5 at `canvas.stage.pivot`.
  - `Combat.create` then makes the combat, with flag `tides-of-battle.skirmish = {battleId, uid, gm}`, and Combatants. `e.skirmish` holds the combat id.
- **Hooks:**
  - `updateCombat` asks "Clash! now?" every `skirmishRounds` (a world setting, default 2) at rounds 3, 5, …, once per round.
  - `deleteCombat` asks Success / Partial / Failure / Decide later, after 1.2 s so it opens above Monk's XP and loot windows.
  - Only the GM who started the skirmish answers, or the active GM if they've left.
- **Never rolls initiative, starts or ends a combat.** It only reads combat state.
- `resolveOutcome(uid, outcome)` in battle-window.js is shared by the card buttons and the end-of-combat question.
- **Tested in the local Foundry** (see the local testing notes):
  - the dialog, placing 2 goblins and the combat with 4 combatants;
  - the Clash! question at combat round 3 and not before, with Clash! playing the round;
  - End Combat → Partial → the HP question → +2 HP;
  - Decide later.
  - Monk's Combat Details asked "Not all Initiative have been rolled" when starting: its own check, which is fine.
- **Not done:** an encounter's creatures remembered per encounter (the GM picks them each time); the players' side of the skirmish (no player user in the test world).

**Earlier status (22 Dec 2026, Phase 4 built, v0.4.0):**
- **Most undead rules were already in the engine** from Phase 1: mindless armies, necromancers splitting the horde, the middle-path HP loss, `fallenRise` and `killNecromancer`, and the Decisive Blow.
- **Phase 4 added:**
  - **News for chat:** `news(b, item)` collects what happened while `b.news` is an array. `change()` in battle-window.js sets it, then takes it and deletes it before saving. `newsLines`/`newsBlock` in clash-card.js word it for players.
    - The Clash card has an "As round N ends" block.
    - The items are: strike, rise, ongoing, expired, arrive, necro, commander and holy.
  - **`risingPreview(b)`** shows a rising without making it.
  - **GM buttons on the army cards:** Necromancer slain, The fallen rise (with the preview), and Commander falls (slain or captured).
  - **Players** see "Necromancers slain: N" and the consecrated-ground note.
  - **Rule fix (DESIGN.md updated):** a rising that raises 0 HP costs no Morale.
- **Not done:** undead on *our* side. The engine raises the dead only for "them", and the Armies tab still lets our side be undead. Ask the user if a necromancer-led party army is wanted.

**Earlier status (22 Dec 2026, Phase 3 built, v0.3.0):**
- **The round order** is in `playRound()`: it ends the last round (`advanceRound`), Clashes, and draws. The engine also has `takeShortcut` and `dismissEncounter`. All are tested (30 tests).
- **Encounters** show in both windows (`battle.hbs`). Players click **Go after this** in the PlayerView; the click goes over the module socket (`"socket": true`) to the active GM's browser, which runs `applyPlayerChoice`.
- **GM controls:** Go after this (for the party), Shortcut, Success / Partial / Failure, Send detachment (Foundry Roll, DC 14), Attack the other side (W5), Dismiss, Split the party, auto-draw on/off, Draw one now, and Add a specific encounter.
  - O1 asks slay or capture. O6 asks for the HP.
- **Officers:** 4 rows on the Armies tab (Our army).
- **Not done yet:**
  - encounter weights in settings (the defaults are 45/35/20);
  - editable Roll Tables;
  - the GM editing DCs per entry;
  - a "Rejoin" for split groups.

**Earlier status (22 Dec 2026):** v0.2.0 works on The Forge, and Fantasy RPG UI styles the ApplicationV2 windows. At the user's request, the windows were reorganised (v0.2.1):
- **Rook (GM only):** `GMWindow` in `scripts/apps/gm-window.js`, with a **Battle** tab (`battle.hbs`, `BATTLE_ACTIONS`) and an **Armies** tab (the old calculator).
- **Shield (everyone):** `PlayerView`, read-only. The GM sees the same view, as a preview.
- Army helpers are in `army-form.js`.
- **Phase 3:** the players' view lists the encounters and lets players choose which to go after. That needs a socket to send their choice to the GM, because players can't write world settings. Add `"socket": true` to module.json.

**Status (21 Dec 2026, later):** Phase 2 is built too (v0.2.0, not yet released or tried on The Forge).
- The battle window (`scripts/apps/battle-window.js`, `templates/battle.hbs`):
  - Setup chooses each side from the Army Calculator or the saved armies.
  - **Clash!** (the user's name for the round button) rolls 4 Foundry Rolls (`clash-card.js`), runs `clash()` then `endRound()`, and posts a chat card.
  - Also: Reinforce from saved armies, ±1 HP/Morale, Undo (10 steps, GM browser memory), End / Close.
- The battle lives in the world setting `battle`. Its onChange redraws every client and opens the window on players' screens when a new battle starts.
- Players see the enemy in words only. The enemy's bars snap to the word's band (100/75/50/25%).
- **Phase 3 note:** the encounter draw goes between `clash()` and `endRound()` in the Clash! handler.
- **Not yet done from Phase 2:** the "Battle" journal page type in PLAN §1. A world setting was used instead, for one battle at a time. Revisit it if the user wants several saved battles.

**Earlier status:** Phases 0 and 1 are built.
- The engine passes 22 Node tests.
- The Army Calculator window shows the engine at work in Foundry.
- Waiting on the user to install it on The Forge and try it.
- Next is Phase 2.

0. **Set-up**
   - A git repository for the project.
   - A test world in your Foundry install.
   - The module skeleton loads in Foundry and shows in the module list.
1. **Rules engine and tests**
   - Port the simulator's logic into the engine, with automatic tests for every rule in DESIGN.md.
   - No Foundry yet.
2. **A playable battle without encounters**
   - Create a battle and set up both armies.
   - Press **Clash** and see dice in chat and bars moving, until one side breaks or is destroyed.
   - Players watch live.
   - **Reinforcements:** an "Add reinforcements" button for either side, which picks a saved army and applies `reinforce()` (DESIGN.md "Reinforcements and saved armies"). Saving and loading armies already works in the Army Calculator (v0.2.0); the engine rule and its tests are done.
3. **Encounters**
   - The library, the draw after each Clash, and encounter cards.
   - Choosing a target, travel and shortcuts, and the three challenge types with Success, Partial or Failure.
   - Ongoing Threats, Opportunity windows, Twists, and officers with detachments.
4. **Undead**
   - Mindless armies, and necromancers that split the horde.
   - The middle-path HP loss, The Fallen Rise with its proportional rising, and the Decisive Blow.
5. **Skirmish link**
   - Place an encounter's creatures and start a combat from its card.
   - Combat ending leads to the outcome prompt, and every 2 combat rounds the module offers to advance the Clash.
6. **Polish and release**
   - Settings, the player view, help text and an icon.
   - A manifest URL so the module can be installed in Foundry like any other.
7. **Later:** import an army from a Feudal Foundations settlement, and send casualties and loot back.

## 3. Testing
- **The engine:** automatic tests in Node, plus the simulator for balance checks.
- **In Foundry:** if your Foundry runs on this PC, I can open it in a browser and click through each phase myself before telling you it's done. I'd use a separate test world, never your campaign world.

## 4. Questions for the GM before Phase 0
1. **Where does Foundry run? (answered 21 Dec 2026):** on **The Forge**. Since 23 Dec 2026 there's also a local Foundry v14 test server on this PC (see the local testing notes), and the user asked RoterTeufel to use it.
2. **Version control (answered 21 Dec 2026):** git, with a GitHub repo under devilish-cartography and a release workflow, like the user's other modules (Thesian Coin Conversion, Action Initiative).
3. **What players see (answered 21 Dec 2026):** players see the **enemy** army only as descriptions, never numbers. The GM always sees the numbers. Players see their own army's numbers. The thresholds are a first draft; confirm them with the user in Phase 2:

   | Enemy Morale left | Players see | Enemy HP left | Players see |
   |---|---|---|---|
   | over 75% | **Steady** | over 75% | **Strong** |
   | 51–75% | **Shaken** | 51–75% | **Bloodied** |
   | 26–50% | **Wavering** | 26–50% | **Battered** |
   | 25% or less | **Breaking** | 25% or less | **Crumbling** |

   - Undead show "**Relentless**" in place of Morale.
   - Chat cards shown to players must follow the same rule: show the dice, but give the enemy's result as a description, not a number.

4. **Other modules in use (answered 21 Dec 2026):**
   - Dice So Nice
   - Action Initiative
   - Monk's Combat Marker
   - Monk's Little Details
   - Baileywiki Mass Edit
   - Combat Booster: Turn Marker
   - Recent Actions and more
   - Crunch My Party!
   - BG3 Inspired HUD
   - a few others the user believes won't interact

   What this means:
   - **Dice So Nice:** use Foundry `Roll`s so the 3D dice show for every contest.
   - **Action Initiative, Monk's Combat Marker, Combat Booster:** these change the combat tracker, so test the skirmish link (Phase 5) with them switched on. Only *read* combat state through Foundry hooks; never replace or restyle the combat tracker.
   - **The others:** quickly check that the battle window and chat cards still look and work right with them switched on.

5. **Look and feel (answered 21 Dec 2026):** the UI must **match the user's custom theme, "Fantasy RPG UI" by Mouse0270**.
   - Before styling anything, look at that module's installed files (in Foundry's User Data → `modules/`) to learn its colours, fonts, borders and CSS variables. Then build the battle window, army setup and chat cards from those variables where possible, so they follow the theme automatically.
   - **Never edit that module's files.**
   - Check the look in Foundry with the theme switched on, and also confirm the module still looks reasonable without it.

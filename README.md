# Tides of Battle

Mass combat for Foundry VTT (v14, dnd5e) without rolling hundreds of dice.

Each army has **HP** (how much fighting it can take) and **Morale** (how long it will keep fighting). Each round, two opposed d20 contests decide who loses HP and who loses Morale. Meanwhile, battlefield **encounters** (Threats, Opportunities and Twists) give the party something to do that changes the course of the fight. An army breaks when its Morale reaches 0. Undead fight until they are destroyed.

## Install

In Foundry (or The Forge), open **Add-on Modules → Install Module** and paste this manifest link:

```
https://github.com/devilish-cartography/Tides-of-Battle/releases/latest/download/module.json
```

## What's in this version (0.1.1)

- **The Army Calculator.** Click the **rook** button in the left toolbar under **Token Controls** (GM only). It is also at **Game Settings → Configure Settings → Tides of Battle → Open the Army Calculator**. Describe both armies, and you'll see each army's:
  - HP, Morale and head count;
  - d20 bonus for the HP contest and for the Morale contest, with where each bonus comes from;
  - what your players will see of it (for example *Strong · Steady*).
- **The full rules engine**, available to macros as `game.modules.get("tides-of-battle").api.engine`. The battle window that uses it is coming next.

A macro to open the calculator:

```js
game.modules.get("tides-of-battle").api.openCalculator();
```

## Looks

The windows use the colours and images of **Fantasy RPG UI** (by Mouse0270) when that theme is active, and a plain parchment look when it isn't.

## For developers

The rules live in `scripts/engine/` as plain JavaScript with no Foundry code. To test them, install Node 22 or newer and run `npm test`. The rules themselves are written up in `DESIGN.md`, and the build plan is in `PLAN.md`.

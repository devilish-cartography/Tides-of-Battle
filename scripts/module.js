// Tides of Battle - Foundry entry point.
// The rules live in ./engine (plain JavaScript, no Foundry code, tested with Node).
import * as Engine from "./engine/index.js";
import { ArmyCalculator, savedArmies, toArmy } from "./apps/army-calculator.js";
import { BattleWindow } from "./apps/battle-window.js";

export const ID = "tides-of-battle";

/** Open the Army Calculator, or bring it to the front if it is already open. */
function openCalculator() {
  const open = foundry.applications.instances.get(ArmyCalculator.DEFAULT_OPTIONS.id);
  if (open) return open.bringToFront();
  return new ArmyCalculator().render({ force: true });
}

Hooks.once("init", () => {
  // Remembers what the GM last typed into the Army Calculator (this browser only).
  game.settings.register(ID, "calculator", { scope: "client", config: false, type: Object, default: {} });
  // Armies the GM has saved, kept in the world so they stay with the campaign.
  game.settings.register(ID, "armies", { scope: "world", config: false, type: Object, default: {} });
  // The battle being fought. Every client redraws when it changes; players' windows open when a new battle starts.
  let lastBattleId = null;
  game.settings.register(ID, "battle", {
    scope: "world", config: false, type: Object, default: {},
    onChange: value => {
      BattleWindow.refresh();
      if (value?.id && value.id !== lastBattleId && !game.user.isGM) BattleWindow.open();
      lastBattleId = value?.id ?? null;
    }
  });
  Hooks.once("ready", () => { lastBattleId = game.settings.get(ID, "battle")?.id ?? null; });

  game.settings.registerMenu(ID, "calculatorMenu", {
    name: "TIDES.Calculator.Title",
    label: "TIDES.Calculator.Open",
    hint: "TIDES.Calculator.Hint",
    icon: "fa-solid fa-chess-rook",
    type: ArmyCalculator,
    restricted: true
  });

  // For macros and other modules: game.modules.get("tides-of-battle").api
  game.modules.get(ID).api = {
    engine: Engine,
    openCalculator,
    openBattle: () => BattleWindow.open(),
    armies: {
      /** Every saved army: [{ id, name, side }]. */
      list: savedArmies,
      /** A saved army as the engine's army input (for buildArmy, createBattle or reinforce). */
      get: name => { const a = savedArmies().find(x => x.id === name || x.name === name); return a ? toArmy(a.side, false) : null; }
    }
  };
  console.log(`${ID} | Ready to turn the tide.`);
});

// Buttons in the left toolbar, under Token Controls: the battle (everyone) and the Army Calculator (GM only).
// v13+ passes the controls as an object keyed by name, each with its tools keyed by name.
Hooks.on("getSceneControlButtons", controls => {
  const tokens = controls?.tokens ?? (Array.isArray(controls) ? controls.find(c => c.name === "token") : null);
  if (!tokens) return;
  const tools = [
    // The battle: everyone (players get a read-only view).
    { name: "tides-of-battle-battle", title: "TIDES.Toolbar.Battle", icon: "fa-solid fa-shield-halved", order: 100, button: true, visible: true, onChange: () => BattleWindow.open() },
    // The Army Calculator: the GM only.
    { name: "tides-of-battle", title: "TIDES.Toolbar.Open", icon: "fa-solid fa-chess-rook", order: 101, button: true, visible: game.user.isGM, onChange: () => openCalculator() }
  ];
  for (const tool of tools) {
    if (Array.isArray(tokens.tools)) tokens.tools.push({ ...tool, onClick: tool.onChange });
    else tokens.tools[tool.name] = tool;
  }
});

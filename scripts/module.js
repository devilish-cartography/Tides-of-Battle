// Tides of Battle - Foundry entry point.
// The rules live in ./engine (plain JavaScript, no Foundry code, tested with Node).
import * as Engine from "./engine/index.js";
import { savedArmies, toArmy } from "./apps/army-form.js";
import { GMWindow } from "./apps/gm-window.js";
import { PlayerView, applyPlayerChoice, SOCKET } from "./apps/battle-window.js";
import { registerSkirmishHooks } from "./apps/skirmish.js";

export const ID = "tides-of-battle";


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
      GMWindow.refresh();
      foundry.applications.instances.get(PlayerView.DEFAULT_OPTIONS.id)?.render();
      if (value?.id && value.id !== lastBattleId && !game.user.isGM && game.settings.get(ID, "openForPlayers")) PlayerView.open();
      lastBattleId = value?.id ?? null;
    }
  });
  Hooks.once("ready", () => {
    lastBattleId = game.settings.get(ID, "battle")?.id ?? null;
    // Players choose encounters on their own screens; only the GM can change the battle, so their choice is sent here.
    // One GM (the active one) applies it.
    game.socket.on(SOCKET, msg => {
      if (msg?.type === "choose" && game.users.activeGM?.isSelf) applyPlayerChoice(msg);
    });
  });

  // Game Settings (world, GM only). They apply to the running battle too: the GM window reads them on every change.
  const odds = (key, def) => game.settings.register(ID, key, {
    name: `TIDES.Settings.${key}`, hint: `TIDES.Settings.WeightHint${key.replace("weight", "")}`,
    scope: "world", config: true, type: Number, default: def, range: { min: 0, max: 100, step: 5 }
  });
  odds("weightThreat", 45);
  odds("weightOpportunity", 35);
  odds("weightTwist", 20);
  game.settings.register(ID, "detachmentDC", {
    name: "TIDES.Settings.DetachmentDC", hint: "TIDES.Settings.DetachmentDCHint",
    scope: "world", config: true, type: Number, default: 14, range: { min: 5, max: 25, step: 1 }
  });
  game.settings.register(ID, "openForPlayers", {
    name: "TIDES.Settings.OpenForPlayers", hint: "TIDES.Settings.OpenForPlayersHint",
    scope: "world", config: true, type: Boolean, default: true
  });
  // Skirmishes: how many combat rounds make one Clash round (DESIGN.md: 2). 0 = never ask.
  game.settings.register(ID, "skirmishRounds", {
    name: "TIDES.Settings.SkirmishRounds", hint: "TIDES.Settings.SkirmishRoundsHint",
    scope: "world", config: true, type: Number, default: 2, range: { min: 0, max: 6, step: 1 }
  });
  registerSkirmishHooks();
  // Encounter cards show a running skirmish's combat round, so redraw them when combats change.
  const redraw = () => { GMWindow.refresh(); foundry.applications.instances.get(PlayerView.DEFAULT_OPTIONS.id)?.render(); };
  for (const hook of ["createCombat", "updateCombat", "deleteCombat"]) Hooks.on(hook, combat => { if (combat?.flags?.[ID]?.skirmish) redraw(); });

  game.settings.registerMenu(ID, "calculatorMenu", {
    name: "TIDES.Calculator.Title",
    label: "TIDES.Calculator.Open",
    hint: "TIDES.Calculator.Hint",
    icon: "fa-solid fa-chess-rook",
    type: GMWindow,
    restricted: true
  });

  // For macros and other modules: game.modules.get("tides-of-battle").api
  game.modules.get(ID).api = {
    engine: Engine,
    /** The GM window, on the Battle or Armies tab. */
    openGM: tab => GMWindow.open(tab),
    openCalculator: () => GMWindow.open("armies"),
    /** The players' view of the battle (read-only). */
    openBattle: () => PlayerView.open(),
    armies: {
      /** Every saved army: [{ id, name, side }]. */
      list: savedArmies,
      /** A saved army as the engine's army input (for buildArmy, createBattle or reinforce). */
      get: name => { const a = savedArmies().find(x => x.id === name || x.name === name); return a ? toArmy(a.side, false) : null; }
    }
  };
  console.log(`${ID} | Ready to turn the tide.`);
});

// Buttons in the left toolbar, under Token Controls: the rook (GM window) and the shield (the players' view).
// v13+ passes the controls as an object keyed by name, each with its tools keyed by name.
Hooks.on("getSceneControlButtons", controls => {
  const tokens = controls?.tokens ?? (Array.isArray(controls) ? controls.find(c => c.name === "token") : null);
  if (!tokens) return;
  const tools = [
    // The GM window: run the battle, set up armies. The GM only.
    { name: "tides-of-battle", title: "TIDES.Toolbar.GM", icon: "fa-solid fa-chess-rook", order: 100, button: true, visible: game.user.isGM, onChange: () => GMWindow.open() },
    // The players' view of the battle (read-only). The GM sees it too, as a preview.
    { name: "tides-of-battle-battle", title: "TIDES.Toolbar.Battle", icon: "fa-solid fa-shield-halved", order: 101, button: true, visible: true, onChange: () => PlayerView.open() }
  ];
  for (const tool of tools) {
    if (Array.isArray(tokens.tools)) tokens.tools.push({ ...tool, onClick: tool.onChange });
    else tokens.tools[tool.name] = tool;
  }
});

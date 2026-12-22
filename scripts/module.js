// Tides of Battle - Foundry entry point.
// The rules live in ./engine (plain JavaScript, no Foundry code, tested with Node).
import * as Engine from "./engine/index.js";
import { ArmyCalculator } from "./apps/army-calculator.js";

export const ID = "tides-of-battle";

Hooks.once("init", () => {
  // Remembers what the GM last typed into the Army Calculator (this browser only).
  game.settings.register(ID, "calculator", { scope: "client", config: false, type: Object, default: {} });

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
    openCalculator: () => new ArmyCalculator().render({ force: true })
  };
  console.log(`${ID} | Ready to turn the tide.`);
});

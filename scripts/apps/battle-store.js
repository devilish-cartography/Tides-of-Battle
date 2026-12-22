// Where the running battle is kept: one world setting, so every connected player sees changes live.
// Only the GM writes it. The rules engine works on a copy, which is then saved back.

const ID = "tides-of-battle";

/** The battle being fought, as a copy safe to change, or null when there is none. */
export function currentBattle() {
  const b = game.settings.get(ID, "battle");
  return b?.id ? foundry.utils.deepClone(b) : null;
}

/** Save the battle (GM only). Every client's battle window redraws from the setting's onChange. */
export async function saveBattle(b) {
  if (!game.user.isGM) return;
  await game.settings.set(ID, "battle", b ?? {});
}

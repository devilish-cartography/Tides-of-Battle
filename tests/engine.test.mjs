// Tides of Battle - rules engine tests. Run: npm test   (or: node --test tests/)
import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../scripts/engine/index.js";

const village = (extra = {}) => ({
  name: "Village", isDefender: true,
  troops: { untrained: 60, trained: 20, specialists: [{ kind: "cavalry", count: 5 }] },
  situation: ["homes"], preparation: ["builtPalisade"], defences: ["palisade"],
  commander: { name: "Mayor", cha: 2 }, officers: [{ name: "Captain Hale", bonus: 3 }, { name: "Sergeant Brin", bonus: 1 }],
  ...extra
});
const raiders = (extra = {}) => ({ name: "Raiders", troops: { untrained: 300 }, situation: ["paid", "exhausted"], commander: { name: "Warlord", cha: 1 }, ...extra });
const horde = (n = 300, necro = 3) => ({ name: "Horde", kind: "undead", troops: { untrained: n }, necromancers: necro });
const roll = (hpUs, hpThem, mUs, mThem) => ({ hp: { us: hpUs, them: hpThem }, morale: { us: mUs, them: mThem } });

test("HP brackets match the DESIGN.md table", () => {
  const table = { 10: 5, 20: 10, 50: 17, 100: 30, 250: 55, 500: 96, 1000: 146, 2000: 246 };
  for (const [size, hp] of Object.entries(table)) assert.equal(E.armyHP({ untrained: +size }), hp, `${size} militia`);
  assert.equal(E.armyHP({ untrained: 60, trained: 20, specialists: [{ kind: "cavalry", count: 5 }] }), 33);
});

test("Morale brackets match the DESIGN.md table", () => {
  const cases = [
    [{ untrained: 20 }, 4], [{ specialists: [{ kind: "cavalry", count: 20 }] }, 6], [{ untrained: 50 }, 6],
    [{ untrained: 100 }, 7], [{ untrained: 60, trained: 20, specialists: [{ kind: "cavalry", count: 5 }] }, 7],
    [{ trained: 100 }, 8], [{ untrained: 300 }, 9], [{ untrained: 200, trained: 100, specialists: [{ kind: "mages", count: 25 }] }, 9],
    [{ untrained: 1000 }, 10], [{ untrained: 2000 }, 11]
  ];
  for (const [troops, m] of cases) assert.equal(E.troopMorale(troops), m, JSON.stringify(troops));
});

test("Starting Morale: troops + situation + preparation, minimum 3, stone walls replace palisade", () => {
  assert.equal(E.buildArmy(village()).morale, 10); // 7 + homes 2 + palisade built 1
  assert.equal(E.buildArmy(raiders()).morale, 8); // 9 - exhausted 1
  assert.equal(E.buildArmy({ troops: { untrained: 5 }, situation: ["starving", "unpaid"] }).morale, 3);
  const walls = E.buildArmy({ troops: { untrained: 100 }, preparation: ["builtPalisade", "builtStoneWalls"], speech: 2 });
  assert.equal(walls.morale, 7 + 2 + 2);
  assert.equal(E.buildArmy(horde()).morale, null);
});

test("Roll bonuses: trained share, specialists, defences, outnumbering, standard, commander", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const { hp, morale } = E.clashBonuses(b);
  assert.equal(hp.us.total, 5); // trained +1 (40/120 = 1/3), cavalry +2, palisade +2
  assert.equal(hp.them.total, 2); // outnumbering 300:85 = 3.5 -> +2
  assert.equal(morale.us.total, 3); // CHA 2 + standard 1
  assert.equal(morale.them.total, 2); // CHA 1 + standard 1
  assert.equal(E.outnumberingBonus({ troops: { untrained: 1000 } }, { troops: { untrained: 99 } }), 4);
  assert.equal(E.outnumberingBonus({ troops: { untrained: 199 } }, { troops: { untrained: 100 } }), 0);
});

test("Bonus gap is capped at 8", () => {
  const b = E.createBattle({ us: { isDefender: true, troops: { trained: 100, specialists: [{ kind: "cavalry", count: 50 }, { kind: "mages", count: 5 }] }, defences: ["stoneWalls", "gatehouse"] }, them: { troops: { untrained: 10 } } });
  const { hp } = E.clashBonuses(b);
  assert.ok(hp.us.total > 8);
  assert.equal(hp.us.counted, hp.them.counted + 8);
});

test("Clash: lower total loses 1; ties lose nothing", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  E.clash(b, roll(10, 10, 10, 10)); // HP: 15 vs 12 -> them; Morale: 13 vs 12 -> them
  assert.equal(b.sides.them.hp, 62);
  assert.equal(b.sides.them.morale, 7);
  E.clash(b, roll(7, 10, 9, 10)); // HP: 12 vs 12 tie; Morale: 12 vs 12 tie
  assert.equal(b.sides.them.hp, 62);
  assert.equal(b.sides.us.hp, 33);
  assert.equal(b.sides.them.morale, 7);
});

test("At half HP or below, a lost Morale contest costs 2; Fanatical ignores it; Skittish's first loss costs 2", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  b.sides.us.hp = 16; // of 33
  E.clash(b, roll(20, 1, 1, 20));
  assert.equal(b.sides.us.morale, 8);
  const f = E.createBattle({ us: village({ traits: ["fanatical"] }), them: raiders() });
  f.sides.us.hp = 10;
  E.clash(f, roll(20, 1, 1, 20));
  assert.equal(f.sides.us.morale, 9);
  const s = E.createBattle({ us: village({ traits: ["skittish"] }), them: raiders() });
  E.clash(s, roll(20, 1, 1, 20));
  assert.equal(s.sides.us.morale, 8);
  E.clash(s, roll(20, 1, 1, 20));
  assert.equal(s.sides.us.morale, 7);
});

test("Battle ends when Morale hits 0 (broke) or HP hits 0 (destroyed)", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  b.sides.them.morale = 1;
  E.clash(b, roll(1, 20, 20, 1));
  assert.deepEqual(b.ended, { winner: "us", how: "Raiders broke" });
  assert.deepEqual(E.clash(b, roll(1, 1, 1, 1)), { skipped: "ended" });
});

test("Undead: no Morale, lose 2 HP while a necromancer lives and 3 after; living still lose Morale to them", () => {
  const b = E.createBattle({ us: village(), them: horde(300, 3) });
  E.clash(b, roll(20, 1, 20, 1));
  assert.equal(b.sides.them.hp, 61);
  assert.equal(b.sides.them.morale, null);
  E.clash(b, roll(20, 1, 1, 20));
  assert.equal(b.sides.us.morale, 9);
  const nn = E.createBattle({ us: village(), them: horde(300, 0) });
  E.clash(nn, roll(20, 1, 10, 10));
  assert.equal(nn.sides.them.hp, 60);
});

test("Necromancers: share of current HP, +1 Morale (capped), last one collapses the horde", () => {
  const b = E.createBattle({ us: village(), them: horde(300, 3) }); // HP 63
  b.sides.us.morale = 8;
  E.killNecromancer(b);
  assert.equal(b.sides.them.hp, 42);
  assert.equal(b.sides.us.morale, 9);
  E.killNecromancer(b);
  assert.equal(b.sides.them.hp, 21);
  E.killNecromancer(b);
  assert.equal(b.sides.them.hp, 0);
  assert.equal(b.sides.us.morale, 10); // capped at starting 10
  assert.equal(b.ended.winner, "us");
});

test("The Fallen Rise: proportional to necromancers alive, -1 Morale; Dark ritual is full with no Morale cost", () => {
  const b = E.createBattle({ us: village(), them: horde(300, 3) });
  E.changeHP(b, "us", -6, "test");
  E.fallenRise(b);
  assert.equal(b.sides.them.hp, 69);
  assert.equal(b.sides.us.morale, 9);
  E.changeHP(b, "us", -6, "test");
  b.sides.them.necromancers.alive = 2;
  E.fallenRise(b);
  assert.equal(b.sides.them.hp, 73); // floor(6 * 2/3) = 4
  E.changeHP(b, "us", -5, "test");
  b.sides.them.necromancers.alive = 1;
  E.fallenRise(b, { full: true });
  assert.equal(b.sides.them.hp, 78);
  assert.equal(b.sides.us.morale, 8);
  b.sides.them.necromancers.alive = 0;
  E.changeHP(b, "us", -3, "test");
  assert.equal(E.fallenRise(b), 0);
});

test("Decisive Blow: general slain -2 / +1, captured -1, Charisma bonus lost", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  b.sides.us.morale = 9;
  E.slayCommander(b, "them");
  assert.equal(b.sides.them.morale, 6);
  assert.equal(b.sides.us.morale, 10);
  assert.equal(E.moraleRollBonus(b.sides.them).total, 1); // standard only
  const c = E.createBattle({ us: village(), them: raiders() });
  E.captureCommander(c, "them");
  assert.equal(c.sides.them.morale, 7);
  assert.equal(c.sides.us.morale, 10);
});

test("Encounter draw respects tags: no living-only or siege encounters where they don't fit", () => {
  const vsUndead = E.createBattle({ us: { troops: { untrained: 100 } }, them: horde() });
  for (let i = 0; i < 200; i++) {
    const e = E.drawEncounter(vsUndead, Math.random(), Math.random());
    if (!e) continue;
    const def = E.ENCOUNTER_BY_ID[e.id];
    assert.notEqual(def.tag, "living", e.id);
    assert.notEqual(def.tag, "siege", e.id);
    e.status = "resolved";
  }
  const field = E.createBattle({ us: { troops: { untrained: 100 } }, them: raiders() });
  for (let i = 0; i < 200; i++) {
    const e = E.drawEncounter(field, Math.random(), Math.random());
    if (!e) continue;
    assert.ok(!["siege", "undead"].includes(E.ENCOUNTER_BY_ID[e.id].tag), e.id);
    e.status = "resolved";
  }
});

test("Travel: distance sets rounds to arrive, a shortcut cuts one, resolving before arrival is refused", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const e = E.addEncounter(b, "O1");
  E.engage(b, "party", e.uid);
  assert.equal(b.parties[0].travel, 2);
  assert.throws(() => E.resolveEncounter(b, e.uid, "success"));
  E.endRound(b);
  assert.equal(e.status, "engaged"); // window can't close once the party has set out
  E.endRound(b);
  assert.equal(b.parties[0].travel, 0);
  E.resolveEncounter(b, e.uid, "success");
  assert.equal(b.sides.them.morale, 6);
  const c = E.createBattle({ us: village(), them: raiders() });
  const g = E.addEncounter(c, "T5");
  E.engage(c, "party", g.uid, { shortcut: true });
  assert.equal(c.parties[0].travel, 0);
});

test("Opportunity windows close (counting the drawn round); Threats never expire", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const gap = E.addEncounter(b, "O4"); // window 1
  const cmd = E.addEncounter(b, "O1"); // window 2
  const wagons = E.addEncounter(b, "O3"); // until taken
  const troll = E.addEncounter(b, "T1");
  E.endRound(b);
  assert.equal(gap.status, "expired");
  assert.equal(cmd.status, "open");
  E.endRound(b);
  assert.equal(cmd.status, "expired");
  for (let i = 0; i < 5; i++) E.endRound(b);
  assert.equal(wagons.status, "open");
  assert.equal(troll.status, "open");
  assert.equal(b.sides.us.hp, 33 - 7); // troll: -1 HP every round
});

test("Threat partials: ongoing ones pause for 2 rounds, timed ones are delayed 2 rounds", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const archers = E.addEncounter(b, "T5");
  assert.equal(E.clashBonuses(b).hp.them.total, 4);
  E.resolveEncounter(b, archers.uid, "partial");
  assert.equal(E.clashBonuses(b).hp.them.total, 2);
  E.endRound(b); E.endRound(b);
  assert.equal(archers.status, "open");
  assert.equal(E.clashBonuses(b).hp.them.total, 4);
  const assassins = E.addEncounter(b, "T8"); // drawn round 3: strikes at end of round 5, delayed to 7
  E.resolveEncounter(b, assassins.uid, "partial");
  E.endRound(b); E.endRound(b); E.endRound(b); E.endRound(b);
  assert.equal(b.sides.us.commander.status, "active");
  E.endRound(b);
  assert.equal(b.sides.us.commander.status, "slain");
});

test("Timed threats strike: standard lost, sappers take the wall, gate breach suppresses the gatehouse", () => {
  const b = E.createBattle({ us: village({ defences: ["palisade", "gatehouse"] }), them: raiders() });
  E.addEncounter(b, "T7");
  E.endRound(b); E.endRound(b);
  assert.equal(b.sides.us.standard, false);
  assert.equal(b.sides.us.morale, 8);
  const gate = E.addEncounter(b, "T2");
  assert.ok(!E.activeDefences(b.sides.us).includes("gatehouse"));
  E.resolveEncounter(b, gate.uid, "success");
  assert.ok(E.activeDefences(b.sides.us).includes("gatehouse"));
  E.addEncounter(b, "T3"); // drawn round 3, strikes at end of round 5
  E.endRound(b); E.endRound(b);
  assert.ok(E.activeDefences(b.sides.us).includes("palisade"));
  E.endRound(b);
  assert.ok(!E.activeDefences(b.sides.us).includes("palisade"));
});

test("Detachments: DC 14, success = partial with no HP cost, failure -1 HP, failure by 5+ wounds the officer", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const troll = E.addEncounter(b, "T1");
  const [hale, brin] = b.sides.us.officers;
  assert.deepEqual(E.sendDetachment(b, hale.id, troll.uid, 14), { success: true });
  assert.equal(troll.status, "paused");
  assert.equal(b.sides.us.hp, 33);
  assert.throws(() => E.sendDetachment(b, hale.id, troll.uid, 20)); // busy
  const archers = E.addEncounter(b, "T5");
  E.sendDetachment(b, brin.id, archers.uid, 9);
  assert.equal(b.sides.us.hp, 32);
  assert.equal(brin.status, "wounded");
  E.endRound(b);
  assert.equal(hale.status, "ready");
  const std = E.addEncounter(b, "T7");
  assert.throws(() => E.sendDetachment(b, hale.id, std.uid, 20)); // not detachable
});

test("Twists: lull skips the next Clash, storm removes archers and mages, deserters hit the lower Morale", () => {
  const b = E.createBattle({ us: village({ troops: { untrained: 60, specialists: [{ kind: "mages", count: 5 }] } }), them: raiders() });
  E.addEncounter(b, "W1");
  assert.deepEqual(E.clash(b, roll(1, 20, 1, 20)), { skipped: "lull" });
  const before = E.clashBonuses(b).morale.us.total;
  E.addEncounter(b, "W2");
  E.endRound(b);
  assert.equal(E.clashBonuses(b).morale.us.total, before - 1);
  b.sides.them.morale = 5;
  E.addEncounter(b, "W4");
  assert.equal(b.sides.them.morale, 4);
});

test("Rally the troops: +1 Morale (wasted at full), +2 on the next HP contest only", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const r = E.addEncounter(b, "O5");
  E.resolveEncounter(b, r.uid, "success");
  assert.equal(b.sides.us.morale, 10);
  assert.equal(E.clashBonuses(b).hp.us.total, 7);
  E.clash(b, roll(10, 10, 10, 10));
  assert.equal(E.clashBonuses(b).hp.us.total, 5);
});

test("Descriptors for players", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  assert.deepEqual(E.describe(b.sides.them), { hp: "Strong", morale: "Steady" });
  b.sides.them.morale = 4; b.sides.them.hp = 20;
  assert.deepEqual(E.describe(b.sides.them), { hp: "Battered", morale: "Wavering" });
  b.sides.them.morale = 2;
  assert.equal(E.describe(b.sides.them).morale, "Breaking");
  assert.equal(E.describe(E.buildArmy(horde())).morale, "Relentless");
});

test("A full battle plays to a finish in a sensible number of rounds", () => {
  let rounds = 0, wins = 0;
  const N = 300;
  for (let i = 0; i < N; i++) {
    const b = E.createBattle({ us: village(), them: raiders() });
    const d = () => 1 + Math.floor(Math.random() * 20);
    while (!b.ended && b.round < 60) { E.clash(b, roll(d(), d(), d(), d())); E.endRound(b); }
    assert.ok(b.ended, "battle should end");
    rounds += b.round; if (b.ended.winner === "us") wins++;
  }
  const avg = rounds / N;
  assert.ok(avg > 6 && avg < 20, `average ${avg} rounds`);
});

test("Reinforcements: HP recounted with damage kept, Morale max rises by the recount, +1 arrival boost", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  b.sides.us.hp = 20; b.sides.us.morale = 6;
  const r = E.reinforce(b, "us", { name: "Lord Aldric's men", troops: { trained: 40 } });
  assert.deepEqual(r, { hpGain: 13, moraleGain: 2, maxGain: 1 });
  assert.equal(b.sides.us.hp0, 46);
  assert.equal(b.sides.us.hp, 33);
  assert.equal(b.sides.us.morale0, 11);
  assert.equal(b.sides.us.morale, 8);
  assert.equal(b.sides.us.troops.trained, 60);
});

test("Reinforcements: the arrival boost is capped at the new maximum", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  E.reinforce(b, "us", { troops: { untrained: 10 } });
  assert.equal(b.sides.us.morale, b.sides.us.morale0);
});

test("Reinforcements: specialists merge by kind and change the roll bonuses", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  E.reinforce(b, "us", { troops: { specialists: [{ kind: "cavalry", count: 20 }, { kind: "mages", count: 4 }] } });
  assert.deepEqual(b.sides.us.troops.specialists, [{ kind: "cavalry", count: 25 }, { kind: "mages", count: 4 }]);
  assert.equal(E.clashBonuses(b).morale.us.total, 4); // CHA 2 + standard 1 + mages 1
  assert.equal(E.clashBonuses(b).hp.them.total, 1); // 300 vs 109: outnumbering drops to +1
});

test("Reinforcements: officers join, a commander takes over only if none stands, undead gain HP and necromancers", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  E.reinforce(b, "us", { troops: { trained: 10 }, officers: [{ name: "Ser Vance", bonus: 4 }], commander: { name: "Lord Aldric", cha: 3 } });
  assert.equal(b.sides.us.officers.length, 3);
  assert.equal(b.sides.us.commander.name, "Mayor");
  E.slayCommander(b, "us");
  E.reinforce(b, "us", { troops: { trained: 10 }, commander: { name: "Lord Aldric", cha: 3 } });
  assert.equal(b.sides.us.commander.name, "Lord Aldric");
  assert.equal(b.sides.us.commander.status, "active");
  const u = E.createBattle({ us: village(), them: horde(300, 3) });
  const r = E.reinforce(u, "them", { troops: { untrained: 100 }, necromancers: 1 });
  assert.equal(r.moraleGain, 0);
  assert.equal(u.sides.them.morale, null);
  assert.equal(u.sides.them.hp, 63 + 17);
  assert.deepEqual(u.sides.them.necromancers, { start: 4, alive: 4 });
  u.ended = { winner: "us" };
  assert.throws(() => E.reinforce(u, "them", { troops: { untrained: 5 } }));
});

test("Clash! order: the round ends only when the next Clash! is pressed, so the party acts in between", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const first = E.playRound(b, roll(10, 10, 10, 10), null);
  assert.equal(b.round, 1);
  assert.equal(first.result.round, 1);
  const gap = E.addEncounter(b, "O4"); // a 1-round window, drawn in round 1
  assert.equal(gap.status, "open"); // still open: the party can choose it before the next Clash!
  E.engage(b, "party", gap.uid);
  E.resolveEncounter(b, gap.uid, "success");
  assert.equal(b.sides.them.hp, 62 - 2);
  const second = E.playRound(b, roll(10, 10, 10, 10), null);
  assert.equal(b.round, 2);
  assert.equal(second.result.round, 2);
});

test("Clash! draws this round's encounter after the contests; an unused window closes at the next Clash!", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const { drawn } = E.playRound(b, roll(10, 10, 10, 10), { kindRoll: 0.5, pickRoll: 0 }); // 0.5 = an Opportunity
  assert.equal(drawn.kind, "O");
  assert.equal(drawn.drawnRound, 1);
  const gap = E.addEncounter(b, "O4");
  E.playRound(b, roll(10, 10, 10, 10), null);
  assert.equal(gap.status, "expired");
});

test("A lull drawn this round skips the next Clash, and the round still moves on", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  E.playRound(b, roll(10, 10, 10, 10), null);
  E.addEncounter(b, "W1");
  const next = E.playRound(b, roll(1, 20, 1, 20), null);
  assert.equal(next.result.skipped, "lull");
  assert.equal(b.sides.us.hp, 33);
  assert.equal(b.round, 2);
  E.playRound(b, roll(1, 20, 1, 20), null);
  assert.equal(b.round, 3);
  assert.equal(b.sides.us.hp, 32);
});

test("Shortcuts cut travel by 1; dismissing an encounter clears its effect", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const cmd = E.addEncounter(b, "O1");
  E.engage(b, "party", cmd.uid);
  assert.equal(b.parties[0].travel, 2);
  E.takeShortcut(b, "party");
  assert.equal(b.parties[0].travel, 1);
  E.takeShortcut(b, "party");
  assert.throws(() => E.takeShortcut(b, "party"));
  const archers = E.addEncounter(b, "T5");
  assert.equal(E.clashBonuses(b).hp.them.total, 4);
  E.dismissEncounter(b, archers.uid);
  assert.equal(E.clashBonuses(b).hp.them.total, 2);
  E.dismissEncounter(b, cmd.uid);
  assert.equal(b.parties[0].target, null);
});

test("Rising preview: shows what would rise without changing anything; blocked by consecration or no necromancers", () => {
  const b = E.createBattle({ us: { troops: { untrained: 100 } }, them: horde() });
  E.changeHP(b, "us", -9, "test");
  assert.deepEqual(E.risingPreview(b), { lost: 9, amount: 9, blocked: null });
  b.sides.them.necromancers.alive = 2;
  assert.deepEqual(E.risingPreview(b), { lost: 9, amount: 6, blocked: null });
  assert.equal(E.risingPreview(b, { full: true }).amount, 9);
  assert.equal(b.sides.us.hpLostSinceRising, 9, "a preview changes nothing");
  b.noRiseUntil = b.round;
  assert.equal(E.risingPreview(b).blocked, "consecrated");
  b.noRiseUntil = 0;
  b.sides.them.necromancers.alive = 0;
  assert.equal(E.risingPreview(b).blocked, "none");
  const living = E.createBattle({ us: village(), them: raiders() });
  assert.equal(E.risingPreview(living).blocked, "none");
});

test("News for chat: the Fallen Rise striking at the end of a round, necromancers and commanders", () => {
  const b = E.createBattle({ us: { troops: { untrained: 100 } }, them: horde() });
  E.changeHP(b, "us", -6, "test");
  b.news = [];
  E.addEncounter(b, "U1");
  // Drawn in round 1 with a 1-round timer: it strikes at the end of round 2, when the third Clash! is pressed.
  E.playRound(b, roll(10, 10, 10, 10));
  E.playRound(b, roll(10, 10, 10, 10));
  assert.equal(b.news.length, 0);
  E.playRound(b, roll(10, 10, 10, 10));
  const types = b.news.map(n => n.type);
  assert.deepEqual(types.slice(0, 2), ["strike", "rise"]);
  const rise = b.news[1];
  assert.ok(rise.lost >= 6, "everything lost since the last rising counts");
  assert.equal(rise.amount, rise.lost, "all 3 necromancers alive: all the fallen rise");
  b.news = [];
  E.killNecromancer(b, "them");
  assert.deepEqual(b.news[0], { type: "necro", side: "them", alive: 2, start: 3, collapse: false });
  b.news = [];
  E.slayCommander(E.createBattle({ us: village(), them: raiders() }), "them"); // no news array: nothing collected, no error
  const v = E.createBattle({ us: village(), them: raiders() });
  v.news = [];
  E.captureCommander(v, "them");
  assert.deepEqual(v.news, [{ type: "commander", side: "them", status: "captured", name: "Warlord" }]);
});

test("Killing the last necromancer collapses the horde and ends the battle", () => {
  const b = E.createBattle({ us: { troops: { untrained: 100 } }, them: horde(300, 1) });
  b.news = [];
  E.killNecromancer(b, "them");
  assert.equal(b.sides.them.hp, 0);
  assert.equal(b.ended.winner, "us");
  assert.equal(b.news[0].collapse, true);
});

test("A rising with nobody to raise costs no Morale", () => {
  const b = E.createBattle({ us: village(), them: horde() });
  const m = b.sides.us.morale;
  assert.equal(E.fallenRise(b), 0);
  assert.equal(b.sides.us.morale, m);
  E.changeHP(b, "us", -1, "test");
  b.sides.them.necromancers.alive = 1; // 1 of 3: floor(1/3) = 0 rise
  assert.equal(E.fallenRise(b), 0);
  assert.equal(b.sides.us.morale, m);
});

test("Detachment DC: the battle's own DC replaces 14", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  b.detachmentDC = 10;
  const e = E.addEncounter(b, "T1");
  const hale = b.sides.us.officers[0];
  assert.equal(E.sendDetachment(b, hale.id, e.uid, 11).success, true); // 11 fails against 14, holds against 10
  assert.equal(E.detachmentDC(E.createBattle({ us: village(), them: raiders() })), 14);
});

test("Split groups rejoin when free; the party itself can't; new ids stay unique", () => {
  const b = E.createBattle({ us: village(), them: raiders() });
  const g2 = E.addPartyGroup(b, "Group 2");
  const g3 = E.addPartyGroup(b, "Group 3");
  const e = E.addEncounter(b, "O4");
  E.engage(b, g3, e.uid);
  assert.throws(() => E.removePartyGroup(b, g3), /busy/);
  assert.throws(() => E.removePartyGroup(b, "party"));
  E.removePartyGroup(b, g2);
  assert.deepEqual(b.parties.map(p => p.id), ["party", g3]);
  const g4 = E.addPartyGroup(b, "Group 4");
  assert.notEqual(g4, g3);
});

// ---------------------------------------------------------------- custom encounters and encounter sets

const custom = (over = {}) => E.normalizeCustom({ id: "c1", name: "Rockslide", kind: "T", challenge: "fight", distance: 0, ...over });

test("Every built-in the party can take on has Success / Partial / Failure text", () => {
  for (const d of E.ENCOUNTERS) {
    if (!d.challenge) continue;
    for (const k of ["success", "partial", "failure"]) assert.ok(d.outcomes?.[k], `${d.id} ${k}`);
  }
});

test("An encounter set limits the draw; custom encounters can be drawn and resolved", () => {
  const c = custom({ now: { usHP: -1 }, results: { success: { themMorale: -2 }, failure: { usMorale: -1 } } });
  const b = E.createBattle({ us: village(), them: raiders(), pool: ["c1", "O3"], customDefs: { c1: c } });
  for (let i = 0; i < 20; i++) {
    const e = E.drawEncounter(b, Math.random(), Math.random());
    if (e) { assert.ok(["c1", "O3"].includes(e.id), e.id); E.dismissEncounter(b, e.uid); }
  }
  const hp = b.sides.us.hp, m = b.sides.them.morale, um = b.sides.us.morale;
  const e = E.addEncounter(b, "c1");
  assert.equal(b.sides.us.hp, hp - 1, "now: us -1 HP");
  E.resolveEncounter(b, e.uid, "failure");
  assert.equal(b.sides.us.morale, um - 1, "failure: us -1 Morale");
  assert.equal(e.status, "open", "failure leaves it on the board");
  E.resolveEncounter(b, e.uid, "success");
  assert.equal(b.sides.them.morale, m - 2, "success: the enemy -2 Morale");
  assert.equal(e.status, "resolved");
});

test("Custom encounters: every-round effects, d20 bonuses, timers and duration", () => {
  const defs = {
    c1: custom({ ongoing: { usHP: -1 }, rollMod: { themHP: 2 } }),
    c2: custom({ id: "c2", name: "Dragon", timer: 1, strike: { usMorale: -3 } }),
    c3: custom({ id: "c3", name: "Fog", kind: "W", challenge: "", duration: 2, rollMod: { usMorale: -1, themMorale: -1 } }),
    c4: custom({ id: "c4", name: "Cheer", kind: "W", challenge: "", now: { usMorale: 1 } })
  };
  const b = E.createBattle({ us: village(), them: raiders(), pool: Object.keys(defs), customDefs: defs });
  const e1 = E.addEncounter(b, "c1");
  assert.equal(E.hpRollBonus(b.sides.them, b.sides.us).parts.find(p => p.label === "Rockslide")?.value, 2);
  const hp = b.sides.us.hp;
  E.endRound(b);
  assert.equal(b.sides.us.hp, hp - 1, "ongoing -1 HP");
  E.resolveEncounter(b, e1.uid, "partial");
  assert.ok(!b.sides.them.mods.some(m => m.key === e1.uid), "the bonus ends with it");

  const m = b.sides.us.morale;
  const e2 = E.addEncounter(b, "c2");
  E.endRound(b);
  assert.equal(e2.status, "open", "a 1-round timer strikes at the end of the next round");
  E.endRound(b);
  assert.equal(e2.status, "resolved");
  assert.equal(b.sides.us.morale, m - 3, "the strike");

  const e3 = E.addEncounter(b, "c3");
  assert.ok(b.sides.us.mods.some(x => x.key === e3.uid && x.moraleRoll === -1));
  E.endRound(b);
  assert.equal(e3.status, "open", "lasts 2 rounds");
  E.endRound(b);
  assert.equal(e3.status, "resolved");
  assert.ok(!b.sides.us.mods.some(x => x.key === e3.uid));

  const e4 = E.addEncounter(b, "c4");
  assert.equal(e4.status, "resolved", "a one-off Twist is over at once");
});

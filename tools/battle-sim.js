// Tides of Battle - test battle simulator (follows DESIGN.md rules)
// Usage: node battle.js log <seed>   |   node battle.js stats [N] [noParty] [noOfficers]
let seed = 1;
function rand() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
const d20 = () => 1 + Math.floor(rand() * 20);
const pick = a => a[Math.floor(rand() * a.length)];

function brk(x, b) { let h = 0, l = x; for (const [w, r] of b) { const t = Math.min(l, w); h += t / r; l -= t; if (l <= 0) break; } return Math.floor(h); }
const HPB = [[20, 2], [80, 4], [400, 6], [Infinity, 10]];
const MB = [[5, 1], [10, 4], [50, 25], [Infinity, 200]];
const armyHP = (u, t, s) => brk(u + 2 * t + 4 * s, HPB);
const armyMorale = (u, t, s) => Math.max(3, brk(u / 5 + t / 3 + s / 2, MB));

// Encounter definitions: kind T/O/W, dist 0/1/2, type fight/skill/check, window for O
const ENC = {
  T1: { name: 'Breakthrough (troll)', kind: 'T', dist: 0, type: 'fight', det: true },
  T2: { name: 'The gate is breached', kind: 'T', dist: 1, type: 'fight', det: true },
  T3: { name: 'Sappers at the wall', kind: 'T', dist: 1, type: 'fight', det: true },
  T4: { name: 'Fire in the village', kind: 'T', dist: 1, type: 'skill', det: true },
  T5: { name: 'Archers on the ridge', kind: 'T', dist: 1, type: 'fight', det: true },
  T6: { name: 'Flanking force', kind: 'T', dist: 1, type: 'fight', det: true },
  T7: { name: 'The standard falls', kind: 'T', dist: 0, type: 'fight', det: false },
  T8: { name: 'Assassins hunt the commander', kind: 'T', dist: 1, type: 'fight', det: false },
  T9: { name: 'Civilians trapped', kind: 'T', dist: 1, type: 'skill', det: true },
  O1: { name: 'Enemy commander spotted', kind: 'O', dist: 2, type: 'fight', win: 2 },
  O2: { name: 'Siege engine unguarded', kind: 'O', dist: 2, type: 'fight', win: 99 },
  O3: { name: 'Supply wagons', kind: 'O', dist: 2, type: 'fight', win: 99 },
  O4: { name: 'A gap in the line', kind: 'O', dist: 0, type: 'fight', win: 1 },
  O5: { name: 'Rally the troops', kind: 'O', dist: 0, type: 'check', win: 1 },
  O6: { name: 'Reinforcements sighted', kind: 'O', dist: 1, type: 'fight', win: 2 },
  O7: { name: 'Enemy champion offers a duel', kind: 'O', dist: 1, type: 'check', win: 1 },
  W1: { name: 'A lull in the fighting', kind: 'W' },
  W2: { name: 'Storm rolls in', kind: 'W' },
  W3: { name: 'Parley flag', kind: 'W' },
  W4: { name: 'Deserters', kind: 'W' },
  W5: { name: 'Something wild arrives', kind: 'W', dist: 1, type: 'fight', det: true },
};
const T_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9'], O_IDS = ['O1', 'O2', 'O3', 'O4', 'O5', 'O6', 'O7'], W_IDS = ['W1', 'W2', 'W3', 'W4', 'W5'];

// Outcome chances for the party
function partyOutcome(type) {
  const x = rand();
  if (type === 'fight') return x < 0.70 ? 'S' : x < 0.90 ? 'P' : 'F';
  if (type === 'skill') return x < 0.60 ? 'S' : x < 0.85 ? 'P' : 'F';
  const r = d20() + 5; return r >= 15 ? 'S' : r >= 11 ? 'P' : 'F'; // single check, +5 vs DC 15
}

function battle(opts = {}) {
  const log = opts.log ? (s => console.log(s)) : () => {};
  const usePartyAI = !opts.noParty, useOfficers = !opts.noOfficers;
  // --- Defenders: 60 untrained, 20 trained, 5 cavalry, palisade, defending homes ---
  const D = { name: 'Village', hp: armyHP(60, 20, 5), m: 0, commander: true, cha: 2, standard: true, palisade: true, gateOpen: false, rallyNext: 0 };
  D.hp0 = D.hp; D.m = armyMorale(60, 20, 5) + 2 /*homes*/ + 1 /*palisade built*/; D.m0 = D.m;
  // --- Raiders: 300 untrained, after plunder, exhausted ---
  const E = { name: 'Raiders', hp: armyHP(300, 0, 0), m: armyMorale(300, 0, 0) - 1, commander: true, cha: 1, standard: true, archers: false, flankNext: 0, siegeEngine: true };
  E.hp0 = E.hp; E.m0 = E.m;
  const officers = [{ name: 'Captain Hale', bonus: 3, busy: false, wounded: false }, { name: 'Sergeant Brin', bonus: 1, busy: false, wounded: false }];
  log(`SETUP\n  Village: 60 untrained, 20 trained, 5 cavalry, behind a palisade, defending their homes.`);
  log(`    HP ${D.hp} (120 militia equivalents). Morale ${D.m} = troops ${armyMorale(60, 20, 5)} + homes 2 + palisade built 1.`);
  log(`    HP roll bonus: palisade +2, trained +1, cavalry +2 = +5.  Morale roll bonus: commander CHA +2, standard +1 = +3.`);
  log(`    Officers: Captain Hale (+3), Sergeant Brin (+1).`);
  log(`  Raiders: 300 untrained after plunder, exhausted from a forced march.`);
  log(`    HP ${E.hp}. Morale ${E.m} = troops ${armyMorale(300, 0, 0)} - exhausted 1.`);
  log(`    HP roll bonus: outnumbering 3.5:1 +2.  Morale roll bonus: commander CHA +1, standard +1 = +2.\n`);

  let active = []; // {id, ...state}
  let party = null; // {enc, travel, work}
  let lull = false, round = 0, fireTicks = 0;
  const stats = { enc: {}, partyDone: [], detach: 0, risenNone: 0 };
  const capM = () => { D.m = Math.min(D.m, D.m0); E.m = Math.min(E.m, E.m0); };
  const loseM = (side, n, why) => { side.m -= n; log(`      ${side.name} -${n} Morale (${why}) -> ${side.m}`); };
  const loseHP = (side, n, why) => { side.hp -= n; log(`      ${side.name} -${n} HP (${why}) -> ${side.hp}`); };
  const over = () => D.hp <= 0 || D.m <= 0 || E.hp <= 0 || E.m <= 0;

  function resolve(a, out, by) {
    const id = a.id, n = ENC[id].name; const tag = by === 'party' ? 'The party' : by;
    const txt = { S: 'SUCCESS', P: 'PARTIAL', F: 'FAILURE' }[out];
    log(`    ${tag} resolves "${n}": ${txt}`);
    if (by === 'party') stats.partyDone.push(id + out);
    if (out === 'F') return; // threat stays / opportunity window keeps running
    a.done = true;
    switch (id) {
      case 'T1': case 'W5': if (out === 'P') { a.done = false; a.paused = 2; log('      Driven off - back in 2 rounds unless finished.'); } break;
      case 'T2': D.gateOpen = false; log('      Gate retaken: palisade bonus restored.'); break;
      case 'T3': if (out === 'P') { a.done = false; a.timer = (a.timer || 0) + 2; log('      Tunnel delayed 2 more rounds.'); } break;
      case 'T4': if (out === 'P') { a.done = false; a.ticks = Math.max(0, (a.ticks||0) - 1); if (!a.ticks) a.done = true; } break;
      case 'T5': E.archers = false; if (out === 'P') { a.done = false; a.paused = 2; a.rearm = true; } break;
      case 'T6': E.flank = false; if (out === 'P') { a.done = false; a.paused = 2; a.rearmFlank = true; } break;
      case 'T7': D.standard = true; break;
      case 'T8': break;
      case 'T9': if (out === 'S') { D.m += 1; capM(); log(`      Village +1 Morale -> ${D.m}`); } break;
      case 'O1': if (out === 'S') { loseM(E, 2, 'commander slain'); E.commander = false; D.m += 1; capM(); log(`      Village +1 Morale -> ${D.m}`); } else { loseM(E, 1, 'commander wounded and driven back (partial)'); } break;
      case 'O2': E.siegeEngine = false; log('      Siege engine burned: Gate Breached and Sappers can no longer come up.'); break;
      case 'O3': loseM(E, out === 'S' ? 2 : 1, 'supplies burned'); break;
      case 'O4': loseHP(E, out === 'S' ? 2 : 1, 'gap exploited'); break;
      case 'O5': D.m += out === 'S' ? 1 : 0; capM(); D.rallyNext = out === 'S' ? 2 : 1; log(`      Village rallied: Morale ${D.m}, +${D.rallyNext} on next HP contest`); break;
      case 'O6': D.hp += out === 'S' ? 3 : 1; log(`      Reinforcements arrive: Village HP -> ${D.hp}`); break;
      case 'O7': if (out === 'S') { loseM(E, 2, 'champion defeated'); D.m += 1; capM(); } else { loseM(D, 2, 'our champion lost the duel'); } break;
    }
  }

  while (!over() && round < 80) {
    round++;
    log(`ROUND ${round}   Village HP ${D.hp}/${D.hp0} Morale ${D.m}/${D.m0}   |   Raiders HP ${E.hp}/${E.hp0} Morale ${E.m}/${E.m0}`);
    // ---- Clash ----
    if (lull) { log('  Clash: none (lull).'); lull = false; }
    else {
      let dh = (D.palisade && !D.gateOpen ? 2 : 0) + 1 + 2 + D.rallyNext;
      let eh = 2 + (E.archers ? 2 : 0) + (E.flank ? 2 : 0);
      const cap = (a, b) => { if (a - b > 8) a = b + 8; if (b - a > 8) b = a + 8; return [a, b]; };
      [dh, eh] = cap(dh, eh);
      const a = d20(), b = d20();
      const A = a + dh, B = b + eh;
      let res = A > B ? 'Raiders -1 HP' : B > A ? 'Village -1 HP' : 'tie, nobody loses';
      log(`  HP contest:     Village ${a}+${dh}=${A}  vs  Raiders ${b}+${eh}=${B}  -> ${res}`);
      if (A > B) E.hp--; else if (B > A) D.hp--;
      D.rallyNext = 0; E.flankNext = 0;
      let dm = (D.commander ? D.cha : 0) + (D.standard ? 1 : 0), em = (E.commander ? E.cha : 0) + (E.standard ? 1 : 0);
      const c = d20(), e = d20(); const C = c + dm, F = e + em;
      let txt = 'tie, nobody loses';
      if (C > F) { const n = E.hp <= E.hp0 / 2 ? 2 : 1; E.m -= n; txt = `Raiders -${n} Morale`; }
      else if (F > C) { const n = D.hp <= D.hp0 / 2 ? 2 : 1; D.m -= n; txt = `Village -${n} Morale`; }
      log(`  Morale contest: Village ${c}+${dm}=${C}  vs  Raiders ${e}+${em}=${F}  -> ${txt}`);
    }
    if (over()) break;
    // ---- Encounter draw ----
    const x = rand();
    let pool = x < 0.45 ? T_IDS : x < 0.80 ? O_IDS : W_IDS;
    pool = pool.filter(id => !((id === 'T2' || id === 'T3') && !E.siegeEngine) && !(id === 'T8' && !D.commander) && !(id === 'O1' && !E.commander) && !(id === 'T7' && !D.standard) && !active.some(a => a.id === id && !a.done) && !(id === 'O2' && !E.siegeEngine));
    const id = pool.length ? pick(pool) : 'W3';
    stats.enc[id] = (stats.enc[id] || 0) + 1;
    const def = ENC[id];
    log(`  Encounter: ${def.name}` + (def.kind === 'O' ? ` (window ${def.win > 50 ? 'until taken' : def.win + ' rd'})` : ''));
    const A = { id, age: 0, done: false };
    if (def.kind === 'W') {
      if (id === 'W1') { lull = true; log('      No Clash next round; the party can catch its breath.'); }
      else if (id === 'W2') log('      No archers or mages on the field: no effect.');
      else if (id === 'W3') log('      The raiders offer terms; the GM plays it out (here: refused).');
      else if (id === 'W4') { const s = D.m < E.m ? D : E; loseM(s, 1, 'deserters'); }
      else if (id === 'W5') { A.target = rand() < 0.5 ? 'D' : 'E'; log(`      It falls on the ${A.target === 'D' ? 'Village' : 'Raiders'}.`); active.push(A); }
    } else {
      if (id === 'T2') { D.gateOpen = true; log('      Palisade bonus lost until the gate is retaken.'); }
      if (id === 'T3') A.timer = 2;
      if (id === 'T5') E.archers = true;
      if (id === 'T6') E.flank = true;
      if (id === 'T7') { A.timer = 1; }
      if (id === 'T8') A.timer = 2;
      if (id === 'T9') A.timer = 2;
      if (id === 'T4') A.ticks = 2;
      active.push(A);
    }
    if (over()) break;
    // ---- Party ----
    if (usePartyAI && !party) {
      const open = active.filter(a => !a.done && !a.paused && ENC[a.id].type && !(a.id === 'W5' && a.target === 'E') && !a.detached);
      const score = a => {
        const d = ENC[a.id];
        const base = { T8: 10, T7: 9, T1: 8, T2: 7, T5: 7, T3: 6, T4: 6, W5: 6, T6: 3, T9: 4, O1: 8, O3: 6, O2: 5, O4: 5, O5: 5, O6: 4, O7: 3 }[a.id] || 1;
        return base - d.dist * 1.5;
      };
      open.sort((a, b) => score(b) - score(a));
      if (open.length) {
        const t = open[0]; const d = ENC[t.id];
        let travel = d.dist;
        if (travel > 0 && rand() < 0.5) { travel--; log(`    Party sets out for "${d.name}" - shortcut succeeds, travel ${travel} rd`); }
        else log(`    Party sets out for "${d.name}" - travel ${travel} rd`);
        party = { a: t, travel, work: d.type === 'fight' ? (rand() < 0.5 ? 1 : 2) : 1 };
        t.engaged = true;
      }
    }
    // ---- Officers / detachments ----
    if (useOfficers) for (const o of officers) {
      if (o.wounded) continue;
      const t = active.find(a => !a.done && !a.paused && !a.engaged && !a.detached && ENC[a.id].det && !(a.id === 'W5' && a.target === 'E') && ['T1', 'T5', 'T6', 'W5', 'T4', 'T2'].includes(a.id));
      if (!t) break;
      t.detached = true; stats.detach++;
      const r = d20() + o.bonus;
      log(`    ${o.name} leads a detachment against "${ENC[t.id].name}": ${r} vs DC 14`);
      if (r >= 14) resolve(t, 'P', o.name);
      else { D.hp -= 1; log(`      The detachment fails (-1 HP -> ${D.hp}).`); if (r <= 9) { o.wounded = true; log(`      ${o.name} is wounded and out of the battle.`); } }
      t.detached = false;
    }
    // ---- Party progress ----
    if (party) {
      if (party.travel > 0) { party.travel--; if (party.travel === 0) log(`    Party arrives at "${ENC[party.a.id].name}".`); else log(`    Party en route to "${ENC[party.a.id].name}".`); }
      else {
        party.work--;
        if (party.work <= 0) {
          const out = party.a.done ? 'S' : partyOutcome(ENC[party.a.id].type);
          party.a.engaged = false;
          if (!party.a.done) resolve(party.a, out, 'party');
          party = null;
        } else log(`    Party fighting at "${ENC[party.a.id].name}".`);
      }
    }
    // ---- End of round: ongoing effects and timers ----
    for (const a of active) {
      if (a.done) continue;
      a.age++;
      if (a.paused) { a.paused--; if (!a.paused && a.rearmFlank) { E.flank = true; a.rearmFlank = false; log('      The flanking force is back.'); } if (!a.paused && a.rearm) { E.archers = true; a.rearm = false; log('      The archers are back on the ridge.'); } continue; }
      const id = a.id;
      if (id === 'T1') loseHP(D, 1, 'troll loose');
      if (id === 'W5') loseHP(a.target === 'D' ? D : E, 1, 'wild monster');
      if (id === 'T4' && a.ticks > 0) { a.ticks--; loseM(D, 1, 'village burning'); if (a.ticks === 0) a.done = true; }
      if (id === 'T3' && --a.timer <= 0) { D.palisade = false; a.done = true; log('      The sappers collapse the palisade: bonus lost for good.'); }
      if (id === 'T7' && --a.timer < 0) { D.standard = false; a.done = true; loseM(D, 2, 'the standard is lost'); }
      if (id === 'T8' && --a.timer <= 0) { D.commander = false; a.done = true; loseM(D, 2, 'commander assassinated'); E.m += 1; capM(); }
      if (id === 'T9' && --a.timer <= 0) { a.done = true; loseM(D, 1, 'civilians lost'); }
      if (ENC[id].kind === 'O' && !a.engaged && a.age >= ENC[id].win) { a.done = true; log(`      "${ENC[id].name}" window closes.`); }
    }
    if (party && party.a.done && party.a.id[0] === 'O' && false) party = null;
    log('');
  }
  let winner = E.hp <= 0 || E.m <= 0 ? 'Village' : 'Raiders';
  const how = E.hp <= 0 ? 'Raiders destroyed' : E.m <= 0 ? 'Raiders broke' : D.hp <= 0 ? 'Village destroyed' : 'Village broke';
  log(`RESULT after ${round} rounds: ${how}. Village lost ${D.hp0 - Math.max(D.hp, 0)} HP (~${Math.round((D.hp0 - Math.max(D.hp, 0)) * 120 / D.hp0 / (120 / 85))} soldiers).`);
  return { round, winner, how, stats, dLost: D.hp0 - Math.max(0, D.hp) };
}

const [, , mode, arg, ...flags] = process.argv;
if (mode === 'log') { seed = +arg || 1; battle({ log: true }); }
else {
  const N = +arg || 10000; const o = { noParty: flags.includes('noParty'), noOfficers: flags.includes('noOfficers') };
  let w = 0, r = 0, hows = {}, lens = {}, lost = 0, det = 0;
  for (let i = 0; i < N; i++) { seed = i * 7919 + 13; const b = battle(o); r += b.round; if (b.winner === 'Village') w++; hows[b.how] = (hows[b.how] || 0) + 1; const k = b.round <= 8 ? '1-8' : b.round <= 12 ? '9-12' : b.round <= 16 ? '13-16' : b.round <= 20 ? '17-20' : '21+'; lens[k] = (lens[k] || 0) + 1; lost += b.dLost; det += b.stats.detach; }
  console.log(JSON.stringify({ opts: o, villageWins: (100 * w / N).toFixed(1) + '%', avgRounds: (r / N).toFixed(1), how: Object.fromEntries(Object.entries(hows).map(([k, v]) => [k, (100 * v / N).toFixed(1) + '%'])), lengths: Object.fromEntries(Object.entries(lens).map(([k, v]) => [k, (100 * v / N).toFixed(0) + '%'])), avgVillageHPLost: (lost / N).toFixed(1), detachmentsPerBattle: (det / N).toFixed(2) }, null, 1));
}

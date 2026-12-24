import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname } from 'node:path';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { CREW, PHYSICS, WORLD } from '../../shared/constants.js';
import { MAX_TIER, raftLayout } from '../../shared/rafts.js';
import { THEMES, THEME_IDS } from '../../shared/themes.js';
import { SIGNATURE_IDS, WEAPONS, WEAPON_IDS, singleTargetDamage } from '../../shared/weapons.js';
import { BANDS } from './balanceBands.js';
import { runTask } from './balance/tasks.js';

// Usage: npm run test:balance [-- --out report.md]
// Every shot goes through server/sim/simulateShot.js, the code the game server runs.

const SHOTS_PER_LAYOUT = 8;
const STANDARD_SHOTS_PER_LAYOUT = 60; // one design stands in for nine
const TOWER_SHOTS = 25;
const STANDARD_MATCHES = 1200;
const KIT_MATCHES = 110;

async function runAll(tasks) {
  const results = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(availableParallelism(), 16) }, () =>
      new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url));
        const feed = () => {
          if (next >= tasks.length) return worker.terminate().then(resolve);
          const i = next++;
          worker.postMessage({ i, task: tasks[i] });
        };
        worker.on('message', ({ i, value }) => {
          results[i] = value;
          feed();
        });
        worker.on('error', reject);
        feed();
      }),
    ),
  );
  return results;
}

const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const sumOf = (rows) => rows.reduce((t, r) => Object.fromEntries(Object.keys(r).map((k) => [k, (t[k] ?? 0) + r[k]])), {});
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`;
const signed = (v) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;
const inBand = (v, [lo, hi]) => v >= lo && v <= hi;
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');

function designs() {
  const list = [{ theme: 'wizard', tier: 0 }];
  for (let tier = 1; tier <= MAX_TIER; tier++) for (const theme of THEME_IDS) list.push({ theme, tier });
  return list;
}

async function main() {
  const started = Date.now();
  const tasks = [];
  const pairs = THEME_IDS.flatMap((a, i) => THEME_IDS.slice(i + 1).map((b) => [a, b]));
  for (const [a, b] of pairs) tasks.push({ kind: 'matches', a, b, tier: 0, count: STANDARD_MATCHES, kit: false });
  for (const [a, b] of pairs) for (let tier = 0; tier <= MAX_TIER; tier++) tasks.push({ kind: 'matches', a, b, tier, count: KIT_MATCHES, kit: true });
  for (const weaponId of WEAPON_IDS) for (const d of designs()) tasks.push({ kind: 'shots', weaponId, ...d, shots: d.tier ? SHOTS_PER_LAYOUT : STANDARD_SHOTS_PER_LAYOUT });
  for (const d of designs()) {
    if (d.tier >= 2) tasks.push({ kind: 'tower', ...d, shots: TOWER_SHOTS });
    tasks.push({ kind: 'sides', ...d });
  }
  const values = await runAll(tasks);
  const pick = (test) => tasks.map((task, i) => ({ task, value: values[i] })).filter(({ task }) => test(task));

  const checks = [];
  const check = (group, name, ok, detail) => checks.push({ group, name, ok, detail });
  const sections = [];

  // --- (a) Standard Raft symmetry ---
  {
    const layouts = THEME_IDS.map((t) => JSON.stringify(raftLayout(t, 0)));
    check('a', 'Every character has the same Standard Raft, crew positions and hitboxes', new Set(layouts).size === 1, `${CREW.MAX_HP} HP, ${CREW.HALF_W * 2}x${CREW.HEIGHT} hitbox, ${WORLD.MODULE_W} deck`);
    const rows = pick((t) => t.kind === 'matches' && !t.kit).map((r) => r.value);
    const rates = rows.map((r) => r.winsA / (r.winsA + r.winsB));
    const games = rows.reduce((s, r) => s + r.games, 0);
    check('a', `Win rate of all ${rows.length} pairs is within ${BANDS.standard.pairWinRate.map((v) => pct(v, 0)).join(' to ')}`, rates.every((r) => inBand(r, BANDS.standard.pairWinRate)), `${pct(Math.min(...rates))} to ${pct(Math.max(...rates))}`);
    const mirrored = rows.reduce((s, r) => s + r.mirrored, 0);
    check('a', 'Swapping the two characters never changes a game', mirrored === rows.length * 12, `${mirrored}/${rows.length * 12} replays identical`);
    const first = rows.reduce((s, r) => s + r.firstWins, 0) / games;
    check('a', `Going first wins ${BANDS.standard.firstMoverWinRate.map((v) => pct(v, 0)).join(' to ')}`, inBand(first, BANDS.standard.firstMoverWinRate), pct(first));
    const cell = (a, b) => {
      const r = rows.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
      if (!r) return '-';
      const rate = r.winsA / (r.winsA + r.winsB);
      return pct(r.a === a ? rate : 1 - rate, 0);
    };
    sections.push(
      `## (a) Standard Raft 1v1\n\n${games.toLocaleString('en-US')} rounds with Tennis Balls, ${(rows.reduce((s, r) => s + r.shots, 0) / games).toFixed(1)} shots per round. Row's win rate against column:\n\n${table(['', ...THEME_IDS.map((t) => THEMES[t].name)], THEME_IDS.map((a) => [THEMES[a].name, ...THEME_IDS.map((b) => cell(a, b))]))}`,
    );
  }

  // --- (b) Weapon bands ---
  const shots = pick((t) => t.kind === 'shots');
  {
    const perShot = (rows) => {
      const s = sumOf(rows.map((r) => r.value));
      return { damage: s.damage / s.shots, knockoff: s.overboards / s.shots, impact: s.impact / s.shots, hit: s.hits / s.shots, shots: s.shots };
    };
    // Tiers count equally even though Tier 0 has a single design.
    const byTier = (weaponId) => Array.from({ length: MAX_TIER + 1 }, (_, tier) => perShot(shots.filter((r) => r.task.weaponId === weaponId && r.task.tier === tier)));
    const stat = Object.fromEntries(
      WEAPON_IDS.map((id) => {
        const tiers = byTier(id);
        const mean = (k) => avg(tiers.map((t) => t[k]));
        return [id, { tiers, damage: mean('damage'), knockoff: mean('knockoff'), impact: mean('impact'), hit: mean('hit') }];
      }),
    );
    const mean = avg(SIGNATURE_IDS.map((id) => stat[id].impact));
    const tierMeans = stat[SIGNATURE_IDS[0]].tiers.map((_, t) => avg(SIGNATURE_IDS.map((id) => stat[id].tiers[t].impact)));
    const B = BANDS.weapons;
    for (const [k, name, fmt] of [
      ['damage', 'Average damage per shot', (v) => v.toFixed(1)],
      ['knockoff', 'Knockoff chance per shot', (v) => pct(v)],
    ]) {
      const band = k === 'damage' ? B.damagePerShot : B.knockoffChance;
      const vals = SIGNATURE_IDS.map((id) => stat[id][k]);
      const bad = SIGNATURE_IDS.filter((id) => !inBand(stat[id][k], band));
      check('b', `${name} is ${band.map(fmt).join(' to ')} for all 18`, !bad.length, `${fmt(Math.min(...vals))} to ${fmt(Math.max(...vals))}${bad.length ? `; outside: ${bad.join(', ')}` : ''}`);
    }
    const dev = (id) => stat[id].impact / mean - 1;
    const off = SIGNATURE_IDS.filter((id) => Math.abs(dev(id)) > B.impactVsMean);
    const devs = SIGNATURE_IDS.map(dev);
    check('b', `Impact per shot is within ${pct(B.impactVsMean, 0)} of the average for all 18`, !off.length, `${signed(Math.min(...devs))} to ${signed(Math.max(...devs))}${off.length ? `; outside: ${off.join(', ')}` : ''}`);
    const tierDevs = SIGNATURE_IDS.flatMap((id) => stat[id].tiers.map((t, i) => ({ id, i, d: t.impact / tierMeans[i] - 1 })));
    const tierOff = tierDevs.filter((x) => Math.abs(x.d) > B.impactVsMeanPerTier);
    check('b', `Impact stays within ${pct(B.impactVsMeanPerTier, 0)} of the average at each raft tier`, !tierOff.length, `${signed(Math.min(...tierDevs.map((x) => x.d)))} to ${signed(Math.max(...tierDevs.map((x) => x.d)))}${tierOff.length ? `; outside: ${tierOff.map((x) => `${x.id} T${x.i} ${signed(x.d)}`).join(', ')}` : ''}`);
    sections.push(
      `## (b) Weapons\n\n${sumOf(shots.map((r) => r.value)).shots.toLocaleString('en-US')} measured shots at every raft design over 6 obstacle layouts, with crew in mid-round positions and human-like aim error. Impact is HP removed per shot, counting an overboard as all the HP it took. Average impact of the 18 signature weapons: ${mean.toFixed(1)}.\n\n${table(
        ['Weapon', 'Theme', 'Class', 'Hits', 'Damage/shot', 'Knockoff', 'Impact', 'vs average', 'T0', 'T1', 'T2', 'T3'],
        WEAPON_IDS.map((id) => {
          const s = stat[id];
          const w = WEAPONS[id];
          return [w.name, w.theme ? THEMES[w.theme].name : 'Everyone', w.class, pct(s.hit, 0), s.damage.toFixed(1), pct(s.knockoff), s.impact.toFixed(1), signed(dev(id)), ...s.tiers.map((t) => t.impact.toFixed(1))];
        }),
      )}`,
    );

    // --- damage vs utility scaling ---
    const utility = SIGNATURE_IDS.filter((id) => WEAPONS[id].class === 'utility');
    const power = SIGNATURE_IDS.filter((id) => WEAPONS[id].class !== 'utility');
    const single = (id) => singleTargetDamage(WEAPONS[id]);
    const heavy = ['dynamite_bundle', 'tectonic_boulder', 'supersonic_spitball', 'stalagmite_spear'];
    const S = BANDS.scaling;
    const worst = Math.max(...utility.map(single)) / Math.min(...heavy.map(single));
    check('scaling', `Hardest-hitting utility weapon is at most ${pct(S.maxUtilityVsMinPower, 0)} of the weakest named heavy weapon`, worst <= S.maxUtilityVsMinPower, pct(worst));
    const ratio = avg(utility.map(single)) / avg(heavy.map(single));
    check('scaling', `Utility weapons average at most ${pct(S.meanUtilityVsMeanPower, 0)} of the heavy weapons' single-target damage`, ratio <= S.meanUtilityVsMeanPower, pct(ratio));
    sections.push(`## Damage vs utility\n\nHighest single-target damage per projectile.\n\n${table(['Utility', 'Damage', 'Kinetic or explosive', 'Damage'], Array.from({ length: power.length }, (_, i) => [utility[i] ? WEAPONS[utility[i]].name : '', utility[i] ? single(utility[i]) : '', WEAPONS[power[i]].name, single(power[i])]))}`);
  }

  // --- (c) Raft parity ---
  {
    const B = BANDS.rafts;
    const rows = designs().map((d) => {
      const s = sumOf(shots.filter((r) => r.task.theme === d.theme && r.task.tier === d.tier).map((r) => r.value));
      const layout = raftLayout(d.theme, d.tier);
      const tower = pick((t) => t.kind === 'tower' && t.theme === d.theme && t.tier === d.tier)[0]?.value;
      const impact = s.impact / s.shots;
      return {
        ...d,
        layout,
        impact,
        knockoff: s.overboards / s.shots,
        toSink: (layout.crew.length * CREW.MAX_HP) / impact,
        tower: tower && tower.tower.impact / tower.tower.shots / (tower.deck.impact / tower.deck.shots),
        towerOff: tower && [tower.tower.overboards / tower.tower.shots, tower.deck.overboards / tower.deck.shots],
      };
    });
    const tierRows = (tier) => rows.filter((r) => r.tier === tier);
    const upgraded = rows.filter((r) => r.tier > 0);
    const boxed = upgraded.every((r) => r.layout.width === WORLD.MODULE_W && r.layout.parts.every((p) => p.x0 >= -WORLD.MODULE_W / 2 && p.x1 <= WORLD.MODULE_W / 2));
    check('c', 'All rafts share one deck width and nothing solid sticks out past it', boxed, `${WORLD.MODULE_W} units, knockoff edge at ±${WORLD.MODULE_W / 2}`);
    const impactMean = (t) => avg(tierRows(t).map((r) => r.impact));
    const koMean = (t) => avg(tierRows(t).map((r) => r.knockoff));
    const dImpact = upgraded.map((r) => ({ r, d: r.impact / impactMean(r.tier) - 1 }));
    const dKo = upgraded.map((r) => ({ r, d: r.knockoff - koMean(r.tier) }));
    const span = (xs) => `${signed(Math.min(...xs.map((x) => x.d)))} to ${signed(Math.max(...xs.map((x) => x.d)))}`;
    check('c', `Impact taken is within ${pct(B.impactVsTierMean, 0)} of the tier average for all 27 rafts`, dImpact.every((x) => Math.abs(x.d) <= B.impactVsTierMean), span(dImpact));
    check('c', `Knockoff chance is within ${pct(B.knockoffVsTierMean, 0)} points of the tier average for all 27 rafts`, dKo.every((x) => Math.abs(x.d) <= B.knockoffVsTierMean), span(dKo));
    const tiers = [1, 2, 3];
    const im = tiers.map(impactMean);
    const km = tiers.map(koMean);
    const acrossImpact = Math.max(...im.map((v) => Math.abs(v / avg(im) - 1)));
    const acrossKo = Math.max(...km.map((v) => Math.abs(v - avg(km))));
    check('c', `Tiers 1 to 3 take impact within ${pct(B.impactAcrossTiers, 0)} of each other's average`, acrossImpact <= B.impactAcrossTiers, im.map((v, i) => `T${i + 1} ${v.toFixed(1)}`).join(', '));
    check('c', `Tiers 1 to 3 have knockoff chances within ${pct(B.knockoffAcrossTiers, 0)} points of their average`, acrossKo <= B.knockoffAcrossTiers, km.map((v, i) => `T${i + 1} ${pct(v)}`).join(', '));
    const sink = [0, 1, 2, 3].map((t) => avg(tierRows(t).map((r) => r.toSink)));
    check('c', 'Each upgrade makes a raft harder to sink', sink.every((v, i) => !i || v > sink[i - 1]), sink.map((v, i) => `T${i} ${v.toFixed(1)} shots`).join(', '));
    const exposure = upgraded.filter((r) => r.tower);
    check('c', `Lobs at tower crew do ${B.towerVsDeckExposure.join(' to ')}x what they do to deck crew`, exposure.every((r) => inBand(r.tower, B.towerVsDeckExposure)), `${Math.min(...exposure.map((r) => r.tower)).toFixed(2)}x to ${Math.max(...exposure.map((r) => r.tower)).toFixed(2)}x`);
    const sides = pick((t) => t.kind === 'sides').map((r) => r.value);
    const worst = Math.max(...sides.map((s) => s.worst));
    check('c', 'Left and right rafts react identically to mirrored shots', worst <= 0.11, `largest difference ${worst.toFixed(2)} over ${sides.reduce((s, x) => s + x.shots, 0).toLocaleString('en-US')} shots`);
    sections.push(
      `## (c) Rafts\n\nAll 21 weapons fired at each design. "Tower" compares deliberate lobs at the third crew member with lobs at deck crew.\n\n${table(
        ['Raft', 'Theme', 'Tier', 'Impact taken', 'vs tier', 'Knockoff', 'Shots to sink', 'Tower vs deck', 'Tower / deck knockoff'],
        rows.map((r) => [
          r.tier ? THEMES[r.theme].rafts[r.tier] : 'Standard Raft',
          r.tier ? THEMES[r.theme].name : 'Everyone',
          r.tier,
          r.impact.toFixed(1),
          signed(r.impact / impactMean(r.tier) - 1),
          pct(r.knockoff),
          r.toSink.toFixed(1),
          r.tower ? `${r.tower.toFixed(2)}x` : '-',
          r.towerOff ? r.towerOff.map((v) => pct(v, 0)).join(' / ') : '-',
        ]),
      )}`,
    );
  }

  // --- Signature kit matchups ---
  {
    const rows = pick((t) => t.kind === 'matches' && t.kit).map((r) => r.value);
    const rate = (a, b) => {
      const mine = rows.filter((r) => (r.a === a && (!b || r.b === b)) || (r.b === a && (!b || r.a === b)));
      const wins = mine.reduce((s, r) => s + (r.a === a ? r.winsA : r.winsB), 0);
      return wins / mine.reduce((s, r) => s + r.winsA + r.winsB, 0);
    };
    const themeRates = THEME_IDS.map((t) => rate(t));
    const pairRates = pairs.map(([a, b]) => ({ a, b, r: rate(a, b) }));
    const K = BANDS.kits;
    check('kits', `Every theme wins ${K.themeWinRate.map((v) => pct(v, 0)).join(' to ')} using its own signature weapons`, themeRates.every((r) => inBand(r, K.themeWinRate)), `${pct(Math.min(...themeRates))} to ${pct(Math.max(...themeRates))}`);
    const bad = pairRates.filter((p) => !inBand(p.r, K.pairWinRate));
    check('kits', `Every pairing is within ${K.pairWinRate.map((v) => pct(v, 0)).join(' to ')}`, !bad.length, `${pct(Math.min(...pairRates.map((p) => p.r)))} to ${pct(Math.max(...pairRates.map((p) => p.r)))}${bad.length ? `; outside: ${bad.map((p) => `${p.a} v ${p.b} ${pct(p.r)}`).join(', ')}` : ''}`);
    sections.push(
      `## Signature kit matchups\n\n${rows.reduce((s, r) => s + r.games, 0).toLocaleString('en-US')} rounds at equal raft tiers (0 to 3), each side alternating its two signature weapons. Row's win rate against column:\n\n${table(['', ...THEME_IDS.map((t) => THEMES[t].name), 'Overall'], THEME_IDS.map((a, i) => [THEMES[a].name, ...THEME_IDS.map((b) => (a === b ? '-' : pct(rate(a, b), 0))), pct(themeRates[i])]))}`,
    );
  }

  const failed = checks.filter((c) => !c.ok);
  const summary = failed.length ? `**FAILED: ${failed.length} of ${checks.length} checks.**` : `**PASSED: all ${checks.length} checks.**`;
  const groups = { a: '(a) Standard Raft', b: '(b) Weapons', scaling: 'Damage vs utility', c: '(c) Rafts', kits: 'Kit matchups' };
  const report = [
    '# MINE Raft Wars balance report',
    `${summary} Generated by \`npm run test:balance\`. Every shot ran through the game server's own simulation (gravity ${PHYSICS.GRAVITY}, step 1/${Math.round(1 / PHYSICS.DT)} s). Limits are in \`server/scripts/balanceBands.js\`.`,
    `## Checks\n\n${table(['', 'Area', 'Check', 'Measured'], checks.map((c) => [c.ok ? 'PASS' : '**FAIL**', groups[c.group], c.name, c.detail]))}`,
    ...sections,
  ].join('\n\n');
  console.log(report);
  console.log(`\n${failed.length ? 'BALANCE FAILED' : 'BALANCE PASSED'}: ${checks.length - failed.length}/${checks.length} checks in ${((Date.now() - started) / 1000).toFixed(1)} s`);

  const out = process.argv.indexOf('--out');
  if (out > 0) {
    mkdirSync(dirname(process.argv[out + 1]), { recursive: true });
    writeFileSync(process.argv[out + 1], `${report}\n`);
  }
  process.exitCode = failed.length ? 1 : 0;
}

if (!isMainThread) {
  parentPort.on('message', ({ i, task }) => parentPort.postMessage({ i, value: runTask(task) }));
} else {
  await main();
}

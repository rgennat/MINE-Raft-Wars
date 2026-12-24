import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CREW, PHYSICS, WORLD } from '../../shared/constants.js';
import { buildObstacle } from '../../shared/obstacles.js';
import { WEAPONS, WEAPON_IDS } from '../../shared/weapons.js';
import { createBattle, tickZones } from '../sim/battle.js';
import { planShot, scoreShot, shoot } from '../scripts/balance/marksman.js';

const duel = (theme = 'wizard', tier = 0, obstacles = []) =>
  createBattle({ mode: 'ffa', obstacles, players: [{ id: 'A', theme: 'wizard', tier: 0 }, { id: 'B', theme, tier }] });
const enemy = (battle) => battle.rafts.find((r) => r.id === 'B');
const fire = (battle, weaponId, aim) => shoot(battle, 'A', 'B', 'A:0', weaponId, aim);
const ofType = (outcome, type) => outcome.result.events.filter((e) => e.type === type);

/** Search aims until one produces what the test is about. */
function find(battle, weaponId, wanted) {
  for (let angle = -5; angle <= 80; angle += 2.5) {
    for (let power = 20; power <= 100; power += 1.5) {
      const outcome = fire(battle, weaponId, { angle, power });
      if (wanted(outcome)) return { ...outcome, aim: { angle, power } };
    }
  }
  return assert.fail(`${weaponId} never did what the test needs`);
}

test('every weapon can hurt a raft at every tier', () => {
  for (const id of WEAPON_IDS) {
    for (const tier of [0, 1, 2, 3]) {
      const battle = duel('rock', tier);
      const plan = planShot(battle, 'A', 'B', 'A:0', id);
      assert.ok(scoreShot(battle, 'B', fire(battle, id, plan)).impact > 0, `${id} at tier ${tier}`);
    }
  }
});

test('a shot is deterministic and leaves its input alone', () => {
  const battle = duel('boot', 2);
  const before = JSON.stringify(battle);
  const a = fire(battle, 'dynamite_bundle', { angle: 50, power: 66 });
  const b = fire(battle, 'dynamite_bundle', { angle: 50, power: 66 });
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(battle), before);
});

test('obstacles stop flat shots that lobs clear', () => {
  for (const type of ['buoy', 'crates', 'sandbar']) {
    const blocked = duel('wizard', 0, [buildObstacle(type, 0, () => 0.9)]);
    const flat = find(duel(), 'rocket', (o) => ofType(o, 'hit').length && o.result.events[0].angle < 6);
    const outcome = fire(blocked, 'rocket', flat.aim);
    assert.equal(ofType(outcome, 'hit').length, 0, type);
    assert.equal(ofType(outcome, 'impact')[0].on, type);
    const lob = planShot(blocked, 'A', 'B', 'A:0', 'rocket', { angles: [60, 68] });
    assert.ok(ofType(fire(blocked, 'rocket', lob), 'hit').length, `${type}: lob gets over`);
  }
});

test('going over either edge is an instant elimination at any HP', () => {
  for (const x of [92, -92]) {
    const battle = duel();
    enemy(battle).crew[0].x = x;
    const { after } = find(battle, 'dynamite_bundle', (o) => ofType(o, 'overboard').some((e) => e.crewId === 'B:0'));
    const gone = enemy(after).crew[0];
    assert.deepEqual([gone.alive, gone.out], [false, 'overboard']);
  }
});

test('Magic Fireball burns whoever stands in the hit zone for one turn', () => {
  const { after } = find(duel(), 'magic_fireball', (o) => ofType(o, 'zone').length && enemy(o.after).crew.some((c) => c.alive && Math.abs(c.x - enemy(o.after).zones[0].x) < 40));
  const events = tickZones(enemy(after));
  assert.ok(events.some((e) => e.type === 'hit' && e.cause === 'burn' && e.by === 'A'));
  assert.equal(enemy(after).zones.length, 0);
});

test('Cosmic Orb drags crew toward the vortex before it detonates', () => {
  const o = find(duel(), 'cosmic_orb', (r) => ofType(r, 'vortex').length && Object.keys(r.result.crewTracks).length === 2);
  const { t, x } = ofType(o, 'vortex')[0];
  const boom = ofType(o, 'impact')[0].t;
  assert.ok(boom - t > 0.5);
  const centre = 350 - x;
  const [far] = Object.entries(o.result.crewTracks).sort(([, a], [, b]) => Math.abs(b[0][1] - centre) - Math.abs(a[0][1] - centre));
  const pulled = far[1].filter((k) => k[0] <= boom).at(-1);
  assert.ok(Math.abs(pulled[1] - centre) < Math.abs(far[1][0][1] - centre) - 10);
});

test('Seismic Boot Stomp flies steeper and knocks harder than a same-aim Tennis Ball', () => {
  assert.ok(WEAPONS.seismic_boot_stomp.gravity > 1);
  const best = (id) => {
    let far = 0;
    for (let power = 50; power < 90; power += 1) {
      const o = fire(duel(), id, { angle: 60, power });
      for (const track of Object.values(o.result.crewTracks)) far = Math.max(far, Math.abs(track.at(-1)[1] - track[0][1]));
    }
    return far;
  };
  assert.ok(best('seismic_boot_stomp') > best('tennis_ball'));
});

test('Ricochet Viking Axe bounces exactly once and hits crew behind cover', () => {
  const o = find(duel('boot', 1), 'ricochet_viking_axe', (r) => ofType(r, 'bounce').length && ofType(r, 'hit').length);
  assert.equal(ofType(o, 'bounce').length, 1);
  assert.ok(ofType(o, 'bounce')[0].t < ofType(o, 'hit')[0].t);
});

test('Corrosive Slime Glob leaves acid that hurts over time and makes the deck slippery', () => {
  const o = find(duel(), 'corrosive_slime_glob', (r) => ofType(r, 'zone').length && enemy(r.after).crew.every((c) => c.alive));
  const zone = enemy(o.after).zones[0];
  assert.ok(zone.ticks >= 2);
  const slid = (zones) => {
    const battle = duel();
    enemy(battle).zones = zones;
    return find(battle, 'tennis_ball', (r) => ofType(r, 'hit').length && enemy(r.after).crew.every((c) => c.alive));
  };
  const dry = slid([]);
  const battle = duel();
  enemy(battle).zones = [{ ...zone, x: 0, y: WORLD.DECK_Y, r: 100 }];
  const wet = fire(battle, 'tennis_ball', dry.aim);
  const id = ofType(dry, 'hit')[0].crewId;
  const moved = (r) => Math.abs(r.result.crewTracks[id].at(-1)[1] - r.result.crewTracks[id][0][1]);
  assert.ok(moved(wet) > moved(dry));
});

test('Banana Cluster Bomb splits into 3 at the top, or earlier on a tap', () => {
  const battle = duel();
  const aim = { angle: 60, power: 65 };
  const natural = fire(battle, 'banana_cluster_bomb', aim);
  assert.equal(natural.result.tracks.filter((t) => t.child).length, 3);
  const apex = ofType(natural, 'split')[0].t;
  assert.ok(apex > 0.6);
});

test('Harbor Torpedo skims the surface into the front hull', () => {
  const battle = duel();
  const o = fire(battle, 'harbor_torpedo', planShot(battle, 'A', 'B', 'A:0', 'harbor_torpedo'));
  assert.ok(ofType(o, 'skim').length && ofType(o, 'torpedo').length);
  assert.equal(ofType(o, 'torpedo')[0].x, WORLD.GAP / 2);
  const run = o.result.tracks[0].points.filter(([t]) => t > ofType(o, 'skim')[0].t + 0.05);
  assert.ok(run.every(([, , y]) => y > -10));
});

test('Buffalo Napalm scorches bunched crew harder', () => {
  const scorch = (spots) => {
    const battle = duel();
    enemy(battle).crew.forEach((c, i) => (c.x = spots[i]));
    const o = find(battle, 'buffalo_napalm', (r) => ofType(r, 'scorch')[0]?.count === (Math.abs(spots[0] - spots[1]) < 60 ? 2 : 1));
    return ofType(o, 'hit').find((e) => e.cause === 'scorch').damage;
  };
  assert.ok(scorch([10, -20]) > scorch([80, -85]));
});

test('Diamond Shatter and Stalagmite Spear go through front cover that stops a Rocket', () => {
  for (const id of ['diamond_shatter', 'stalagmite_spear']) {
    const o = find(duel('nuggets', 1), id, (r) => ofType(r, 'pierce').some((e) => e.through === 'cover') && ofType(r, 'hit').length);
    assert.ok(ofType(o, 'pierce')[0].t < ofType(o, 'hit')[0].t);
  }
  find(duel('nuggets', 1), 'rocket', (r) => ofType(r, 'impact')[0]?.on === 'front');
});

test('Stalagmite Spear carries on through the first crew member', () => {
  const battle = duel();
  const o = find(battle, 'stalagmite_spear', (r) => new Set(ofType(r, 'hit').filter((e) => e.cause === 'direct').map((e) => e.crewId)).size === 2);
  assert.ok(ofType(o, 'pierce').some((e) => e.through === 'crew'));
});

test('Supersonic Spitball is the fastest shot and hits a single target', () => {
  const others = WEAPON_IDS.filter((id) => id !== 'supersonic_spitball');
  assert.ok(others.every((id) => WEAPONS[id].speed < WEAPONS.supersonic_spitball.speed));
  assert.ok(WEAPONS.supersonic_spitball.gravity < 1);
  const o = find(duel(), 'supersonic_spitball', (r) => ofType(r, 'hit').length);
  assert.equal(new Set(ofType(o, 'hit').filter((e) => e.cause === 'direct').map((e) => e.crewId)).size, 1);
});

test('Wooly Bounce Bomb bounces twice before exploding', () => {
  const o = find(duel(), 'wooly_bounce_bomb', (r) => ofType(r, 'impact').length && ofType(r, 'bounce').length === 2);
  assert.ok(ofType(o, 'bounce')[1].t < ofType(o, 'impact')[0].t);
});

test('Dynamite Bundle has the largest blast of the plain explosives', () => {
  for (const id of ['grenade', 'rocket', 'salt_mortar', 'magic_fireball', 'seismic_boot_stomp']) {
    assert.ok(WEAPONS.dynamite_bundle.blast > WEAPONS[id].blast, id);
  }
});

test('Six-Shooter Fan fires three shots in a vertical spread', () => {
  const o = fire(duel(), 'six_shooter_fan', { angle: 30, power: 60 });
  const shots = ofType(o, 'launch');
  assert.equal(shots.length, 3);
  assert.equal(new Set(shots.map((s) => s.angle)).size, 3);
  assert.ok(shots[2].t > shots[0].t);
});

test('Bubble Lift raises crew, then drops them nearer an edge', () => {
  const o = find(duel(), 'bubble_lift', (r) => ofType(r, 'bubble').length && enemy(r.after).crew.every((c) => c.alive));
  const id = ofType(o, 'bubble')[0].crewId;
  const track = o.result.crewTracks[id];
  assert.ok(Math.min(...track.map((k) => k[2])) < WORLD.DECK_Y - 40);
  assert.ok(Math.abs(track.at(-1)[1]) > Math.abs(track[0][1]) + 10);
  assert.ok(ofType(o, 'bubble_pop').length);
});

test('Dense Smoke Cloud marks the target raft as smoked', () => {
  const o = find(duel('geebs', 2), 'dense_smoke_cloud', (r) => ofType(r, 'smoke').length);
  assert.equal(enemy(o.after).modules[0].smoked, true);
});

test('Tectonic Boulder crushes upper cover for the rest of the round', () => {
  const o = find(duel('wizard', 3), 'tectonic_boulder', (r) => ofType(r, 'crush').length);
  assert.deepEqual(enemy(o.after).modules[0].broken, ['upper']);
});

test('Grenade bounces once then explodes; Tennis Ball never explodes', () => {
  const g = find(duel(), 'grenade', (r) => ofType(r, 'bounce').length === 1 && ofType(r, 'impact').length);
  assert.equal(ofType(g, 'impact')[0].radius, WEAPONS.grenade.blast);
  assert.equal(WEAPONS.tennis_ball.blast, 0);
});

test('nothing on deck ever ends a shot floating or outside the raft alive', () => {
  for (const id of WEAPON_IDS) {
    for (let power = 40; power <= 100; power += 6) {
      const { after, result } = fire(duel('tugboat', 3), id, { angle: 48, power });
      assert.ok(result.duration < PHYSICS.MAX_SHOT_SECONDS);
      for (const c of enemy(after).crew.filter((m) => m.alive)) {
        assert.ok(Math.abs(c.x) <= WORLD.MODULE_W / 2, `${id} ${power}`);
        assert.ok(c.hp > 0 && c.hp <= CREW.MAX_HP);
      }
    }
  }
});

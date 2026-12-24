import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { ECONOMY, ROOM, TIMING } from '../../shared/constants.js';
import { attachGame } from '../sockets.js';

const FAST = {
  ...TIMING,
  TURN_MS: 1500,
  OFFLINE_TURN_MS: 120,
  OFFLINE_REPEAT_TURN_MS: 40,
  SHOP_MS: 1500,
  ROUND_INTRO_MS: 20,
  ROUND_END_MS: 30,
  SHOT_SETTLE_MS: 10,
  HOST_GRACE_MS: 150,
  FORFEIT_MS: 700,
  LOBBY_SEAT_MS: 300,
};

let server;
let game;
let url;
const sockets = new Set();

before(async () => {
  server = createServer();
  game = attachGame(server, { timing: FAST });
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

after(() => {
  for (const s of sockets) s.disconnect();
  game.rooms.dispose();
  game.io.close();
});

function client() {
  const socket = connect(url, { forceNew: true, transports: ['websocket'] });
  sockets.add(socket);
  const c = { socket, state: null, log: [], hostToken: null, waiters: [] };
  socket.onAny((event, data) => {
    c.log.push({ event, data });
    if (event === 'state') c.state = data;
    if (event === 'session') c.hostToken = data.hostToken;
    c.waiters = c.waiters.filter((w) => !w());
  });
  c.ask = (event, data = {}) => socket.timeout(2000).emitWithAck(event, data);
  c.host = (action, value) => c.ask('host_action', { action, value, hostToken: c.hostToken });
  c.until = (test, what = 'state', ms = 6000) =>
    new Promise((resolve, reject) => {
      if (c.state && test(c.state)) return resolve(c.state);
      const timer = setTimeout(() => reject(new Error(`timed out waiting for ${what}`)), ms);
      c.waiters.push(() => {
        if (!c.state || !test(c.state)) return false;
        clearTimeout(timer);
        resolve(c.state);
        return true;
      });
    });
  c.take = (reply) => {
    assert.equal(reply.ok, true, reply.error);
    Object.assign(c, { id: reply.playerId, code: reply.code, sessionId: reply.sessionId, hostToken: reply.hostToken });
    return c;
  };
  return c;
}

async function party(count, setup = async () => {}) {
  const host = client();
  host.take(await host.ask('create_room', { name: 'Host' }));
  const all = [host];
  for (let i = 1; i < count; i++) {
    const c = client();
    all.push(c.take(await c.ask('join_room', { code: host.code, name: `P${i}` })));
  }
  await setup(host, all);
  return all;
}

const roomOf = (c) => game.rooms.get(c.code);
const start = async (all) => {
  assert.deepEqual(await all[0].host('start'), { ok: true });
  await all[0].until((s) => s.phase === 'aim' || s.phase === 'target');
};
const shooterOf = (all) => all.find((c) => c.id === all[0].state.turn.shooterId);

/** End the round by sinking everyone but one side, through the real turn flow. */
function sink(room, winners) {
  for (const raft of room.battle.rafts) for (const c of raft.crew) if (!winners.includes(c.playerId)) c.alive = false;
  room.nextTurn();
}

test('room codes use the allowed alphabet and unknown rooms are reported', async () => {
  const [host] = await party(1);
  assert.match(host.code, new RegExp(`^[${ROOM.CODE_ALPHABET}]{4}$`));
  const c = client();
  assert.equal((await c.ask('join_room', { code: 'O0I1', name: 'X' })).error, 'not_found');
  assert.equal((await c.ask('join_room', { code: null, name: 'X' })).error, 'not_found');
});

test('nobody ever receives another player\'s sessionId or the host token', async () => {
  const all = await party(3);
  await start(all);
  for (const c of all) {
    const received = JSON.stringify(c.log);
    for (const other of all) assert.ok(!received.includes(other.sessionId), 'sessionId leaked');
    if (c !== all[0]) assert.ok(!received.includes(all[0].hostToken), 'hostToken leaked');
  }
});

test('only the host, with the right token, can use host actions', async () => {
  const [host, guest] = await party(2);
  assert.equal((await guest.host('start')).ok, false);
  assert.equal((await guest.ask('host_action', { action: 'start', hostToken: host.hostToken })).ok, false);
  assert.equal((await host.ask('host_action', { action: 'start', hostToken: 'nope' })).ok, false);
  assert.equal((await host.host('mode', 'constructor')).ok, false);
  assert.equal((await host.host('round_target', 99)).ok, false);
  assert.equal((await host.host('mode', 'clash')).ok, true);
  await guest.until((s) => s.mode === 'clash');
});

test('transferring host issues a new token and retires the old one', async () => {
  const [host, guest] = await party(2);
  const old = host.hostToken;
  assert.equal((await host.host('transfer', guest.id)).ok, true);
  await guest.until((s) => s.hostId === guest.id);
  assert.ok(guest.hostToken && guest.hostToken !== old);
  assert.equal((await host.ask('host_action', { action: 'round_target', value: 1, hostToken: old })).ok, false);
  assert.equal((await guest.host('round_target', 1)).ok, true);
});

test('themes are unique until the host allows duplicates; a tenth player is refused', async () => {
  const all = await party(9);
  assert.equal(new Set(all[8].state.players.map((p) => p.theme)).size, 9);
  const taken = all[0].state.players.find((p) => p.id === all[1].id).theme;
  assert.equal((await all[0].ask('update_me', { theme: taken })).ok, false);
  await all[0].host('duplicates', true);
  assert.equal((await all[0].ask('update_me', { theme: taken })).ok, true);
  await all[0].host('duplicates', false);
  assert.equal(new Set(roomOf(all[0]).seated.map((p) => p.theme)).size, 9);
  const extra = client();
  assert.match((await extra.ask('join_room', { code: all[0].code, name: 'Ten' })).error, /full/);
});

test('fire is validated: turn, turn id, ranges, ammo and target', async () => {
  const all = await party(3);
  await start(all);
  const me = shooterOf(all);
  const other = all.find((c) => c !== me);
  const turnId = all[0].state.turn.id;
  const good = { angle: 45, power: 60, weaponId: 'tennis_ball', turnId };
  assert.equal(all[0].state.phase, 'target');
  assert.equal((await me.ask('fire', good)).ok, false, 'no target yet');
  assert.equal((await me.ask('pick_target', { targetId: me.id })).ok, false);
  assert.equal((await me.ask('pick_target', { targetId: 'ghost' })).ok, false);
  assert.equal((await other.ask('pick_target', { targetId: me.id })).ok, false);
  assert.equal((await me.ask('pick_target', { targetId: other.id })).ok, true);
  assert.equal((await other.ask('fire', good)).ok, false);
  for (const bad of [{ angle: 200 }, { power: 101 }, { power: -5 }, { angle: 'x' }, { angle: null }, { turnId: turnId + 1 }, { weaponId: 'rocket' }, { weaponId: '__proto__' }]) {
    assert.equal((await me.ask('fire', { ...good, ...bad })).ok, false, JSON.stringify(bad));
  }
  assert.equal((await me.ask('fire', good)).ok, true);
  assert.equal((await me.ask('fire', good)).ok, false, 'one shot per turn');
  const seen = await Promise.all(all.map((c) => c.until((s) => s.phase === 'shot')));
  for (const s of seen) assert.deepEqual(s.shot.result, seen[0].shot.result);
});

test('live aim reaches the others but not the shooter, and bad values are dropped', async () => {
  const all = await party(2);
  await start(all);
  const me = shooterOf(all);
  const other = all.find((c) => c !== me);
  const { turn } = me.state;
  me.socket.emit('aim', { angle: 999, power: 50, weaponId: 'tennis_ball', turnId: turn.id });
  other.socket.emit('aim', { angle: 10, power: 50, weaponId: 'tennis_ball', turnId: turn.id });
  me.socket.emit('aim', { angle: 33, power: 44, weaponId: 'tennis_ball', turnId: turn.id });
  me.socket.emit('aim', { angle: 34, power: 45, weaponId: 'tennis_ball', turnId: turn.id, settled: true });
  await new Promise((r) => setTimeout(r, 120));
  const got = other.log.filter((l) => l.event === 'aim_update').map((l) => l.data);
  // The resting aim is guaranteed; the ones before it may be dropped.
  assert.deepEqual(got.at(-1), { turnId: turn.id, angle: 34, power: 45, weaponId: 'tennis_ball', settled: true });
  assert.ok(got.every((a) => [33, 34].includes(a.angle)));
  assert.ok(!me.log.some((l) => l.event === 'aim_update'));
});

test('a refresh restores the seat in the middle of aiming, a shot and the shop', async () => {
  const all = await party(2);
  await start(all);
  const me = shooterOf(all);
  const back = async () => {
    me.socket.disconnect();
    const again = client();
    const reply = await again.ask('join_room', { code: me.code, sessionId: me.sessionId });
    assert.equal(reply.playerId, me.id);
    again.take(reply);
    all[all.indexOf(all.find((c) => c.id === me.id))] = again;
    Object.assign(me, again);
    return again;
  };
  let c = await back();
  assert.equal((await c.until((s) => s.phase === 'aim')).turn.shooterId, me.id);
  assert.equal((await c.ask('fire', { angle: 60, power: 60, weaponId: 'tennis_ball', turnId: c.state.turn.id })).ok, true);
  c = await back();
  const mid = await c.until((s) => s.phase === 'shot');
  assert.ok(mid.shot.result.tracks.length && mid.shot.startedAt);
  await c.until((s) => s.phase === 'aim');
  sink(roomOf(c), [me.id]);
  await c.until((s) => s.phase === 'shop');
  assert.equal((await c.ask('buy', { item: 'grenade' })).ok, true);
  c = await back();
  const shop = await c.until((s) => s.phase === 'shop');
  assert.equal(shop.players.find((p) => p.id === me.id).ammo.grenade, 1);
});

test('the shop checks cash, stock and themes, and closes early once everyone is ready', async () => {
  const all = await party(2);
  assert.equal((await all[0].ask('buy', { item: 'tier' })).ok, false, 'closed outside the shop phase');
  await start(all);
  const room = roomOf(all[0]);
  sink(room, [all[0].id]);
  await all[0].until((s) => s.phase === 'shop');
  const p = room.players.get(all[0].id);
  assert.equal(p.cash, ECONOMY.ROUND_WIN + ECONOMY.ROUND_PAY);
  const foreign = p.theme === 'boot' ? 'cosmic_orb' : 'seismic_boot_stomp';
  for (const item of [foreign, 'tennis_ball', 'toString', null]) assert.equal((await all[0].ask('buy', { item })).ok, false);
  assert.equal((await all[0].ask('buy', { item: 'tier' })).ok, true);
  assert.equal(p.cash, 275 - ECONOMY.TIER_COST[1]);
  assert.equal((await all[0].ask('buy', { item: 'tier' })).error, 'Not enough cash.');
  await all[0].ask('ready');
  assert.equal(room.phase, 'shop');
  await all[1].ask('ready');
  const s = await all[0].until((x) => x.round === 2);
  assert.equal(s.battle.rafts.find((r) => r.id === all[0].id).modules[0].tier, 1);
});

test('a match ends at the round target and can go back to the lobby', async () => {
  const all = await party(2, (host) => host.host('round_target', 1));
  await start(all);
  sink(roomOf(all[0]), [all[1].id]);
  const s = await all[0].until((x) => x.phase === 'match_end');
  assert.equal(s.matchWinner, all[1].id);
  await all[0].host('lobby');
  const lobby = await all[1].until((x) => x.phase === 'lobby');
  assert.ok(lobby.players.every((p) => p.cash === 0 && p.wins === 0 && p.tier === 0));
});

test('an online player who does nothing is skipped, and the host can skip sooner', async () => {
  const all = await party(2);
  await start(all);
  const first = all[0].state.turn;
  assert.equal((await all[0].host('skip')).ok, true);
  const second = (await all[0].until((s) => s.turn && s.turn.id > first.id)).turn;
  assert.notEqual(second.shooterId, first.shooterId);
  const third = (await all[0].until((s) => s.turn && s.turn.id > second.id)).turn;
  assert.equal(third.shooterId, first.shooterId);
});

test('disconnecting mid-turn shortens it, then a long absence forfeits the round', async () => {
  const all = await party(3);
  await start(all);
  const me = shooterOf(all);
  const others = all.filter((c) => c !== me);
  me.socket.disconnect();
  const { turn } = await others[0].until((s) => s.turn && s.turn.shooterId !== me.id, 'the short turn', 1000);
  assert.ok(turn);
  const s = await others[0].until((x) => x.players.find((p) => p.id === me.id).benched, 'the forfeit');
  assert.ok(s.battle.rafts.find((r) => r.id === me.id).crew.every((c) => !c.alive));
});

test('the host role moves on after the grace period and the seat still comes back', async () => {
  const [host, guest] = await party(2);
  host.socket.disconnect();
  await guest.until((s) => s.hostId === guest.id);
  const again = client();
  const reply = await again.ask('join_room', { code: host.code, sessionId: host.sessionId });
  assert.equal(reply.playerId, host.id);
  assert.equal(reply.hostToken, null);
});

test('late joiners watch, then play the next round without breaking the match', async () => {
  const all = await party(2);
  await start(all);
  const late = client();
  late.take(await late.ask('join_room', { code: all[0].code, name: 'Late' }));
  const s = await late.until((x) => x.phase === 'aim');
  assert.equal(s.players.find((p) => p.id === late.id).inRound, false);
  assert.equal((await late.ask('fire', { angle: 45, power: 50, weaponId: 'tennis_ball', turnId: s.turn.id })).ok, false);
  sink(roomOf(late), [all[0].id]);
  await late.until((x) => x.phase === 'shop');
  for (const c of [...all, late]) await c.ask('ready');
  const next = await late.until((x) => x.round === 2 && x.battle);
  assert.equal(next.battle.rafts.length, 3);
});

test('players leaving mid-round end it, and the match waits for a second player', async () => {
  const all = await party(2);
  await start(all);
  assert.equal((await all[1].ask('leave_room')).ok, true);
  await all[0].until((s) => s.phase === 'shop');
  await all[0].ask('ready');
  await all[0].until((s) => s.phase === 'waiting');
  const late = client();
  late.take(await late.ask('join_room', { code: all[0].code, name: 'Late' }));
  await all[0].until((s) => s.phase === 'intro' || s.phase === 'aim');
});

test('uneven Team Clash alternates sides and gives the smaller squad more HP', async () => {
  const all = await party(5, async (host, c) => {
    await host.host('mode', 'clash');
    for (const [i, p] of c.entries()) await host.host('team', { playerId: p.id, team: i < 3 ? 'left' : 'right' });
  });
  await start(all);
  const [left, right] = all[0].state.battle.rafts;
  assert.deepEqual([left.width, right.width], [600, 400]);
  assert.deepEqual([left.crew[0].maxHp, right.crew[0].maxHp], [100, 150]);
  const teamOf = (s) => s.players.find((p) => p.id === s.turn.shooterId).team;
  const sides = [teamOf(all[0].state)];
  const shooters = [all[0].state.turn.shooterId];
  for (let i = 0; i < 5; i++) {
    const { id } = all[0].state.turn;
    await all[0].host('skip');
    const s = await all[0].until((x) => x.turn && x.turn.id > id);
    sides.push(teamOf(s));
    shooters.push(s.turn.shooterId);
  }
  assert.deepEqual(sides, ['left', 'right', 'left', 'right', 'left', 'right']);
  assert.equal(new Set(shooters).size, 5);
});

test('Team Clash needs both teams, and an empty side loses the round', async () => {
  const all = await party(2, (host) => host.host('mode', 'clash'));
  await all[0].host('team', { playerId: all[1].id, team: 'left' });
  await all[0].host('team', { playerId: all[0].id, team: 'left' });
  assert.match((await all[0].host('start')).error, /Both teams/);
  await all[0].host('shuffle_teams');
  await start(all);
  await all[1].ask('leave_room');
  const s = await all[0].until((x) => x.phase === 'round_end' || x.phase === 'shop');
  assert.equal(s.teamWins[s.players.find((p) => p.id === all[0].id).team], 1);
});

test('tapping mid-flight splits the Banana Cluster Bomb early for everyone', async () => {
  const all = await party(2, async (host, c) => {
    for (const p of c) if (roomOf(host).players.get(p.id).theme === 'tugboat') await p.ask('update_me', { theme: 'rock' });
    await host.ask('update_me', { theme: 'tugboat' });
  });
  await start(all);
  const room = roomOf(all[0]);
  room.players.get(all[0].id).ammo.banana_cluster_bomb = 1;
  if (all[0].state.turn.shooterId !== all[0].id) {
    const { id } = all[0].state.turn;
    await all[0].host('skip');
    await all[0].until((s) => s.turn?.id > id);
  }
  assert.equal((await all[0].ask('fire', { angle: 70, power: 90, weaponId: 'banana_cluster_bomb', turnId: all[0].state.turn.id })).ok, true);
  const { shot } = await all[0].until((s) => s.shot);
  await new Promise((r) => setTimeout(r, 600));
  assert.equal((await all[1].ask('split', { shotId: shot.id, at: 0.4 })).ok, false, 'only the shooter');
  assert.equal((await all[0].ask('split', { shotId: shot.id, at: 0.42 })).ok, true);
  assert.equal((await all[0].ask('split', { shotId: shot.id, at: 0.43 })).ok, false, 'only once');
  const seen = await all[1].until((s) => s.shot?.rev === 1);
  assert.ok(seen.shot.result.events.find((e) => e.type === 'split').t < 0.6);
  assert.equal(seen.shot.result.tracks.filter((t) => t.child).length, 3);
});

test('a second tab with the same session takes over the seat', async () => {
  const [host] = await party(2);
  const tab = client();
  tab.take(await tab.ask('join_room', { code: host.code, sessionId: host.sessionId }));
  await new Promise((r) => setTimeout(r, 60));
  assert.ok(host.log.some((l) => l.event === 'replaced'));
  assert.equal((await host.ask('update_me', { name: 'Ghost' })).ok, false);
  host.socket.disconnect();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(roomOf(tab).players.get(tab.id).connected, true);
});

test('a match freezes while nobody is online and picks up where it was', async () => {
  const all = await party(2);
  await start(all);
  const turn = all[0].state.turn;
  for (const c of all) c.socket.disconnect();
  await new Promise((r) => setTimeout(r, 1700));
  const again = client();
  again.take(await again.ask('join_room', { code: all[0].code, sessionId: all[0].sessionId }));
  const s = await again.until((x) => x.turn);
  assert.equal(s.turn.id, turn.id);
  assert.ok(s.phaseMs > 0);
});

test('rooms with nobody online are deleted after 24 hours, not before', async () => {
  const [host] = await party(1);
  host.socket.disconnect();
  await new Promise((r) => setTimeout(r, 60));
  const room = roomOf(host);
  game.rooms.sweep();
  assert.ok(roomOf(host));
  room.emptySince = Date.now() - FAST.ROOM_TTL_MS - 1;
  game.rooms.sweep();
  assert.equal(roomOf(host), undefined);
});

test('malformed payloads never crash the server', async () => {
  const [host] = await party(1);
  for (const event of ['create_room', 'join_room', 'peek_room', 'update_me', 'host_action', 'pick_target', 'fire', 'split', 'buy', 'ready']) {
    for (const junk of [null, 5, 'x', [], { a: 1 }]) assert.equal(typeof (await host.ask(event, junk)).ok, 'boolean');
    await new Promise((r) => setTimeout(r, 260));
  }
  host.socket.emit('aim', null);
  host.socket.emit('aim');
  assert.equal(host.socket.connected, true);
});

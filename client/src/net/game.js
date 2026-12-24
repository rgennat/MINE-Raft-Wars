import { io } from 'socket.io-client';
import { useSyncExternalStore } from 'react';
import { TIMING } from '../../../shared/constants.js';

// One connection and one store for the whole app. The seat (sessionId, and the
// hostToken when hosting) lives in sessionStorage under the room code: a refresh
// keeps it, a new tab or an Incognito window gets its own.

const seatKey = (code) => `raftwars:${code}`;
const NAME_KEY = 'raftwars:name';

function readSeat(code) {
  try {
    return JSON.parse(sessionStorage.getItem(seatKey(code)));
  } catch {
    return null;
  }
}
const writeSeat = (code, seat) => sessionStorage.setItem(seatKey(code), JSON.stringify(seat));
const clearSeat = (code) => sessionStorage.removeItem(seatKey(code));

export const hasSeat = (code) => Boolean(readSeat(code)?.sessionId);
export const savedName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
};
const saveName = (name) => {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // Private windows can refuse storage; the name just isn't remembered.
  }
};

const socket = io({ autoConnect: false, reconnectionDelay: 300, reconnectionDelayMax: 2500, timeout: 6000 });

let store = { connected: false, code: null, meId: null, state: null, replaced: false, lost: null, toast: null };
let hostToken = null;
let toastId = 0;
const listeners = new Set();
const set = (patch) => {
  store = { ...store, ...patch };
  for (const fn of listeners) fn();
};
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const useGame = () => useSyncExternalStore(subscribe, () => store);

/** Other players' live aim, kept apart so ten updates a second don't re-render the app. */
let liveAim = null;
const aimListeners = new Set();
const setLiveAim = (aim) => {
  liveAim = aim;
  for (const fn of aimListeners) fn(aim);
};
export const onAim = (fn) => {
  aimListeners.add(fn);
  return () => aimListeners.delete(fn);
};
export const useLiveAim = () => useSyncExternalStore(onAim, () => liveAim);

// The sample that spent the least time in transit gives the best clock offset.
const offsets = [];
const noteClock = (serverTime) => {
  offsets.push(serverTime - Date.now());
  if (offsets.length > 12) offsets.shift();
};
export const serverNow = () => Date.now() + (offsets.length ? Math.max(...offsets) : 0);

export function toast(text, tone = 'info') {
  const id = ++toastId;
  set({ toast: { id, text, tone } });
  setTimeout(() => store.toast?.id === id && set({ toast: null }), 3200);
}

function request(event, payload = {}, ms = 6000) {
  if (!socket.connected && !socket.active) socket.connect();
  return new Promise((resolve) => {
    socket.timeout(ms).emit(event, payload, (error, reply) => resolve(error ? { ok: false, error: 'No answer from the server.', timeout: true } : reply));
  });
}

/** Send an action and show the server's reason if it says no. */
export async function act(event, payload) {
  const reply = await request(event, payload);
  if (!reply.ok) toast(reply.error, 'bad');
  return reply;
}
export const hostAct = (action, value) => act('host_action', { action, value, hostToken });

function seated(reply, name) {
  hostToken = reply.hostToken;
  writeSeat(reply.code, { sessionId: reply.sessionId, hostToken });
  if (name) saveName(name);
  set({ code: reply.code, meId: reply.playerId, replaced: false, lost: null });
}

export async function createRoom(name) {
  const reply = await request('create_room', { name });
  if (reply.ok) seated(reply, name);
  return reply;
}

export async function joinRoom(code, name, theme) {
  const reply = await request('join_room', { code, name, theme });
  if (reply.ok) seated(reply, name);
  return reply;
}

export const peekRoom = (code) => request('peek_room', { code });

let resuming = null;
/** Take back the seat this tab already holds in a room. */
export function resume(code) {
  const seat = readSeat(code);
  if (!seat?.sessionId) return Promise.resolve({ ok: false, error: 'seat_gone' });
  resuming ??= (async () => {
    const reply = await request('join_room', { code, sessionId: seat.sessionId });
    resuming = null;
    if (reply.ok) seated(reply);
    else if (reply.error === 'seat_gone' || reply.error === 'not_found') {
      clearSeat(code);
      set({ code: null, meId: null, state: null, lost: reply.error });
    }
    return reply;
  })();
  return resuming;
}

export async function leaveRoom() {
  const { code } = store;
  await request('leave_room', {}, 2000);
  clearSeat(code);
  hostToken = null;
  set({ code: null, meId: null, state: null });
}

let aimTimer = null;
let aimNext = null;
let aimSentAt = 0;
let settleTimer = null;
/**
 * Share the shooter's aim about ten times a second. Those updates may be
 * dropped on a slow link, so the resting aim is sent once more, reliably.
 */
export function sendAim(aim) {
  aimNext = aim;
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => socket.connected && socket.emit('aim', { ...aim, settled: true }), TIMING.AIM_SETTLE_MS);
  if (aimTimer) return;
  aimTimer = setTimeout(
    () => {
      aimTimer = null;
      aimSentAt = Date.now();
      socket.volatile.emit('aim', aimNext);
    },
    Math.max(0, TIMING.AIM_EMIT_MS - (Date.now() - aimSentAt)),
  );
}
export const cancelAim = () => {
  clearTimeout(aimTimer);
  clearTimeout(settleTimer);
  aimTimer = null;
};

socket.on('connect', () => {
  offsets.length = 0;
  set({ connected: true });
  if (store.code && !store.replaced) resume(store.code);
});
socket.on('disconnect', () => set({ connected: false }));
socket.on('state', (state) => {
  noteClock(state.now);
  if (state.turn?.id !== store.state?.turn?.id) setLiveAim(state.turn?.aim ?? null);
  const said = state.notice && state.notice.id !== store.state?.notice?.id && store.state;
  set({ state });
  if (said) toast(state.notice.text);
});
socket.on('aim_update', (aim) => {
  if (aim.turnId === store.state?.turn?.id) setLiveAim(aim);
});
socket.on('session', ({ hostToken: token }) => {
  hostToken = token;
  const seat = store.code && readSeat(store.code);
  if (seat) writeSeat(store.code, { ...seat, hostToken: token });
});
socket.on('replaced', () => set({ replaced: true }));

export function connect() {
  if (!socket.active) socket.connect();
}

// Phones freeze background tabs and drop their sockets, often without a close
// event. On return, prove the connection is alive or replace it straight away.
let checking = false;
async function wake() {
  if (document.hidden || checking || (!store.code && !socket.active)) return;
  if (!socket.connected) {
    socket.disconnect().connect();
    return;
  }
  if (!store.code || store.replaced) return;
  checking = true;
  const reply = await request('peek_room', { code: store.code }, 1500);
  checking = false;
  if (reply.timeout) socket.disconnect().connect();
}
document.addEventListener('visibilitychange', wake);
window.addEventListener('pageshow', wake);
window.addEventListener('online', wake);

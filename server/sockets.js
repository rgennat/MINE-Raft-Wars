import { Server } from 'socket.io';
import { RoomManager } from './rooms.js';
import { isObject, rateLimiter } from './validate.js';

/** Attach the game protocol to an HTTP server. Returns { io, rooms }. */
export function attachGame(httpServer, options = {}) {
  const io = new Server(httpServer, { maxHttpBufferSize: 8 * 1024, pingInterval: 10_000, pingTimeout: 12_000, perMessageDeflate: { threshold: 2048 } });
  const rooms = new RoomManager({
    ...options,
    send: (socketId, event, data) => {
      const socket = io.sockets.sockets.get(socketId);
      if (event === 'aim_update' && !data.settled) socket?.volatile.emit(event, data);
      else socket?.emit(event, data);
    },
  });

  io.on('connection', (socket) => {
    let seat = null;
    const allowed = rateLimiter(40, 20);
    const allowedAim = rateLimiter(20, 20);
    const allowedNewSeat = rateLimiter(8, 0.2);

    const leaveSeat = () => {
      seat?.room.disconnect(seat.player, socket.id);
      seat = null;
    };

    const takeSeat = (room, player) => {
      if (seat && seat.player !== player) leaveSeat();
      seat = { room, player };
      const replaced = room.connect(player, socket.id);
      if (replaced) io.sockets.sockets.get(replaced)?.emit('replaced');
      return {
        ok: true,
        code: room.code,
        playerId: player.id,
        sessionId: player.sessionId,
        hostToken: player.id === room.hostId ? room.hostToken : null,
      };
    };

    const on = (event, handler) =>
      socket.on(event, (payload, ack) => {
        const reply = typeof ack === 'function' ? ack : () => {};
        if (!allowed()) return reply({ ok: false, error: 'Slow down a little.' });
        try {
          reply(handler(isObject(payload) ? payload : {}));
        } catch (error) {
          console.error(`${event} failed`, error);
          reply({ ok: false, error: 'Something went wrong.' });
        }
      });

    /** Events that need a seat; ignored from a tab whose seat moved to another tab. */
    const onSeat = (event, handler) =>
      on(event, (payload) => {
        if (!seat || seat.player.socketId !== socket.id) return { ok: false, error: 'You are not in this room.' };
        return handler(seat.room, seat.player, payload) ?? { ok: true };
      });

    on('create_room', (payload) => {
      if (!allowedNewSeat()) return { ok: false, error: 'Slow down a little.' };
      const room = rooms.create();
      if (!room) return { ok: false, error: 'The server is full. Try again soon.' };
      const joined = room.join(payload);
      if (!joined.ok) {
        rooms.rooms.delete(room.code);
        return joined;
      }
      return takeSeat(room, joined.player);
    });

    on('peek_room', (payload) => {
      const room = rooms.get(payload.code);
      if (!room) return { ok: false, error: 'not_found' };
      return {
        ok: true,
        code: room.code,
        phase: room.phase,
        mode: room.mode,
        players: room.seated.map((p) => ({ name: p.name, theme: p.theme })),
        allowDuplicates: room.allowDuplicates,
      };
    });

    on('join_room', (payload) => {
      const room = rooms.get(payload.code);
      if (!room) return { ok: false, error: 'not_found' };
      const known = room.bySession(payload.sessionId);
      if (known) return takeSeat(room, known);
      if (payload.sessionId && !payload.name) return { ok: false, error: 'seat_gone' };
      if (!allowedNewSeat()) return { ok: false, error: 'Slow down a little.' };
      const joined = room.join(payload);
      return joined.ok ? takeSeat(room, joined.player) : joined;
    });

    onSeat('leave_room', (room, player) => {
      seat = null;
      return room.leave(player);
    });
    onSeat('update_me', (room, player, payload) => room.updateMe(player, payload));
    onSeat('host_action', (room, player, payload) => room.hostAction(player, payload));
    onSeat('pick_target', (room, player, payload) => room.pickTarget(player, payload));
    onSeat('fire', (room, player, payload) => room.fire(player, payload));
    onSeat('split', (room, player, payload) => room.split(player, payload));
    onSeat('buy', (room, player, payload) => room.buy(player, payload));
    onSeat('ready', (room, player, payload) => room.setReady(player, payload));

    socket.on('aim', (payload) => {
      if (seat && seat.player.socketId === socket.id && allowedAim()) seat.room.aim(seat.player, payload);
    });
    socket.on('disconnect', leaveSeat);
  });

  return { io, rooms };
}

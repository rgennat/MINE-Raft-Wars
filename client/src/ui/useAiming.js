import { useCallback, useEffect, useRef, useState } from 'react';
import { AIM } from '../../../shared/constants.js';
import { WEAPONS, arsenalFor } from '../../../shared/weapons.js';
import { act, cancelAim, sendAim } from '../net/game.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ANGLE_PER_PX = 0.4;
const POWER_PER_PX = 0.42;
/** A click left over from the last screen must not fire the shot. */
const CLICK_GUARD_MS = 400;

const canUse = (me, id) => arsenalFor(me.theme).includes(id) && (WEAPONS[id].unlimited || (me.ammo[id] ?? 0) > 0);

/**
 * The shooter's aim. Touch drags are relative, so the finger can stay clear of
 * the action: up and down turns the launcher, sideways sets the power, and slow
 * movement is finer. Dragging never fires. With a mouse, point and click.
 */
export function useAiming({ state, me, myTurn, scene, canvas, panel }) {
  const memory = useRef({ angle: AIM.DEFAULT_ANGLE, power: AIM.DEFAULT_POWER, weaponId: 'tennis_ball' });
  const [aim, setAimState] = useState(null);
  const [drag, setDrag] = useState(null);
  const [undo, setUndo] = useState(null);
  const [firing, setFiring] = useState(false);
  const live = useRef({});
  const turnId = state.turn?.id;
  live.current = { ...live.current, turnId, myTurn, me, aim, firing };

  const update = useCallback(
    (patch, share = true) => {
      const { aim: old, turnId: id, myTurn: mine } = live.current;
      if (!mine || !old) return;
      const next = { ...old, ...patch };
      next.angle = clamp(next.angle, AIM.MIN_ANGLE, AIM.MAX_ANGLE);
      next.power = clamp(next.power, AIM.MIN_POWER, AIM.MAX_POWER);
      live.current.aim = next;
      memory.current = next;
      setAimState(next);
      scene.current?.setAim(next);
      if (share) sendAim({ ...next, turnId: id });
    },
    [scene],
  );

  // A new turn starts from the last aim, or from the server's copy after a refresh.
  useEffect(() => {
    setDrag(null);
    setUndo(null);
    setFiring(false);
    if (!myTurn) {
      live.current.aim = null;
      setAimState(null);
      return;
    }
    const start = { ...memory.current, ...(state.turn.aim ?? {}) };
    if (!canUse(me, start.weaponId)) start.weaponId = 'tennis_ball';
    live.current.aim = start;
    live.current.since = performance.now();
    update(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnId, myTurn, update]);

  const fire = useCallback(async () => {
    const { aim: now, myTurn: mine, firing: busy, turnId: id } = live.current;
    if (!mine || !now || busy) return;
    live.current.firing = true;
    setFiring(true);
    cancelAim();
    const reply = await act('fire', { angle: now.angle, power: now.power, weaponId: now.weaponId, turnId: id });
    if (!reply.ok) {
      live.current.firing = false;
      setFiring(false);
    }
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !myTurn) return undefined;
    let grip = null;
    const overPanel = (y) => y > (panel.current?.getBoundingClientRect().top ?? Infinity);
    const drop = (restore) => {
      if (!grip) return;
      if (restore) update(grip.before);
      else if (grip.moved) setUndo(grip.before);
      grip = null;
      setDrag(null);
    };
    const down = (e) => {
      if (scene.current?.panning) return;
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      if (grip) return drop(true);
      grip = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, before: { ...live.current.aim }, moved: false };
      el.setPointerCapture(e.pointerId);
      return undefined;
    };
    const move = (e) => {
      if (e.pointerType === 'mouse') {
        if (scene.current?.panning || live.current.firing || Math.hypot(e.movementX, e.movementY) < 1) return;
        const box = el.getBoundingClientRect();
        const next = scene.current?.aimFromPoint(e.clientX - box.left, e.clientY - box.top);
        if (next) update(next);
        return;
      }
      if (!grip || e.pointerId !== grip.id || live.current.firing) return;
      const dx = e.clientX - grip.x;
      const dy = e.clientY - grip.y;
      if (!grip.moved && Math.hypot(dx, dy) < 5) return;
      const speed = Math.hypot(dx, dy) / Math.max(1, e.timeStamp - grip.t);
      const gain = grip.moved ? clamp(0.3 + speed * 1.2, 0.3, 1) : 0;
      Object.assign(grip, { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: true });
      const dir = scene.current?.shooterSpot()?.dir ?? 1;
      const { angle, power } = live.current.aim;
      update({ angle: angle - dy * ANGLE_PER_PX * gain, power: power + dx * dir * POWER_PER_PX * gain });
      setDrag({ cancel: overPanel(e.clientY) });
    };
    const up = (e) => {
      if (e.pointerType === 'mouse') {
        if (e.button === 0 && performance.now() - live.current.since > CLICK_GUARD_MS && !scene.current?.panning) fire();
        return;
      }
      if (grip?.id === e.pointerId) drop(overPanel(e.clientY));
    };
    const lost = (e) => grip?.id === e.pointerId && drop(true);
    const block = (e) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', lost);
    el.addEventListener('contextmenu', block);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', lost);
      el.removeEventListener('contextmenu', block);
    };
  }, [canvas, panel, scene, myTurn, turnId, update, fire]);

  useEffect(() => {
    if (!myTurn) return undefined;
    const onKey = (e) => {
      if (e.target.closest?.('input, [role=dialog]') || e.ctrlKey || e.metaKey || e.altKey || !live.current.aim) return;
      const step = e.shiftKey ? 5 : 1;
      const { angle, power } = live.current.aim;
      if (e.key === 'ArrowUp') update({ angle: angle + step });
      else if (e.key === 'ArrowDown') update({ angle: angle - step });
      else if (e.key === 'ArrowRight') update({ power: power + step });
      else if (e.key === 'ArrowLeft') update({ power: power - step });
      else if (e.key === ' ') {
        if (!e.repeat) fire();
      } else if (/^[1-5]$/.test(e.key)) {
        const id = arsenalFor(live.current.me.theme)[e.key - 1];
        if (id && canUse(live.current.me, id)) update({ weaponId: id });
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [myTurn, update, fire]);

  return {
    aim,
    drag,
    firing,
    fire,
    canUndo: Boolean(undo),
    undo: () => {
      update(undo);
      setUndo(null);
    },
    nudge: (key, by) => update({ [key]: Math.round(live.current.aim[key]) + by }),
    pickWeapon: (weaponId) => update({ weaponId }),
  };
}

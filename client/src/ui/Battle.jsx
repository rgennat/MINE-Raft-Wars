import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TIMING } from '../../../shared/constants.js';
import { THEMES } from '../../../shared/themes.js';
import { WEAPONS, arsenalFor } from '../../../shared/weapons.js';
import { BattleScene } from '../game/scene.js';
import { act, hostAct, leaveRoom, onAim, serverNow, useGame, useLiveAim } from '../net/game.js';
import { Icon, Pips, Portrait, Sheet, Star, TimerBar, WeaponIcon, useSecondsLeft } from './kit.jsx';
import { Scoreboard } from './Scoreboard.jsx';
import { useAiming } from './useAiming.js';

const TEAM = { left: { name: 'Left Team', color: '#ff5a3c' }, right: { name: 'Right Team', color: '#2f7fe8' } };

/** The aiming hint goes away for good after the first drag or shot. */
let learned = false;
const HINT = matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to aim, then tap FIRE' : 'Point to aim, click to fire. Arrow keys fine-tune, Space fires, 1 to 5 pick a weapon.';

const crewOf = (battle, playerId) => battle.rafts.flatMap((r) => r.crew).filter((c) => c.playerId === playerId);
const health = (crew) => ({ alive: crew.filter((c) => c.alive).length, hp: crew.reduce((n, c) => n + (c.alive ? c.hp : 0), 0), max: crew.reduce((n, c) => n + c.maxHp, 0) });

export function Battle({ state, go }) {
  const { meId } = useGame();
  const canvas = useRef(null);
  const scene = useRef(null);
  const top = useRef(null);
  const panel = useRef(null);
  const [menu, setMenu] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const { phase, turn, battle, mode } = state;
  const me = state.players.find((p) => p.id === meId);
  const shooter = state.players.find((p) => p.id === turn?.shooterId);
  const mine = turn?.shooterId === meId;
  const myTurn = mine && phase === 'aim';

  useLayoutEffect(() => {
    scene.current = new BattleScene(canvas.current, { serverNow, meId });
    if (import.meta.env.DEV) window.__scene = scene.current;
    return () => scene.current.destroy();
  }, [meId]);
  useLayoutEffect(() => scene.current.setState(state), [state, meId]);
  useEffect(() => onAim((aim) => aim && scene.current.setAim(aim)), []);
  useLayoutEffect(() => {
    const read = () => scene.current?.setInsets(top.current.offsetHeight, panel.current.offsetHeight);
    const seen = new ResizeObserver(read);
    seen.observe(top.current);
    seen.observe(panel.current);
    read();
    return () => seen.disconnect();
  }, [meId]);
  useEffect(() => {
    // Safari ignores touch-action for pinches.
    const block = (e) => e.preventDefault();
    document.addEventListener('gesturestart', block);
    return () => document.removeEventListener('gesturestart', block);
  }, []);
  useEffect(() => setZoomed(false), [turn?.id]);
  useEffect(() => {
    scene.current.view = zoomed ? 'target' : 'auto';
  }, [zoomed]);

  const aiming = useAiming({ state, me, myTurn, scene, canvas, panel });
  if (aiming.drag || aiming.firing) learned = true;
  const hint = myTurn && !learned;
  const canSplit = useCanSplit(phase === 'shot' && state.shot.shooterId === meId ? state.shot : null);
  const split = () => act('split', { shotId: state.shot.id, at: (serverNow() - state.shot.startedAt) / 1000 });

  let controls;
  if (phase === 'target' && mine) controls = <TargetPicker state={state} meId={meId} />;
  else if (myTurn && aiming.aim) controls = <AimControls me={me} aiming={aiming} hint={hint} />;
  else if (canSplit) {
    controls = (
      <button type="button" className="btn w-full !min-h-14 !text-2xl" onPointerDown={split}>
        Tap to split!
      </button>
    );
  } else controls = <Watching state={state} shooter={shooter} me={me} />;

  return (
    <div className="screen overflow-hidden" data-phase={phase}>
      <canvas ref={canvas} data-testid="battlefield" className={`absolute inset-0 h-full w-full touch-none select-none ${myTurn ? 'cursor-crosshair' : ''}`} onPointerDown={canSplit ? split : undefined} />

      <div ref={top} className="safe-x safe-t pointer-events-none relative pb-1">
        <div className="flex items-center gap-2">
          <Score state={state} meId={meId} />
          <div className="hidden min-w-0 flex-1 justify-center short:flex wide:flex">
            <Roster state={state} />
          </div>
          <span className="flex-1 short:hidden wide:hidden" />
          {turn && phase !== 'shot' && <Seconds endsAt={turn.turnEndsAt} />}
          <button type="button" className="btn btn-plain btn-icon pointer-events-auto" aria-label="Scores and options" onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
        </div>
        <div className="mt-1.5 flex justify-center short:hidden wide:hidden">
          <Roster state={state} />
        </div>
        {turn && phase !== 'shot' ? <TimerBar endsAt={turn.turnEndsAt} totalMs={TIMING.TURN_MS} className="mt-1.5 short:mt-1" /> : <div className="mt-1.5 h-3.5 short:mt-1" />}
      </div>

      <div className="pointer-events-none relative flex min-h-0 flex-1 flex-col items-center">
        <Banner key={`${phase === 'shot' ? 'shot' : phase}:${turn?.id ?? state.round}`} state={state} shooter={shooter} mine={mine} meId={meId} />
        {hint && (
          <p className="outlined mt-1 hidden px-4 text-center text-base leading-snug short:block wide:block wide:text-lg">{HINT}</p>
        )}
        <div className="safe-x mt-auto flex w-full items-end justify-between pb-2 short:absolute short:inset-x-0 short:top-1">
          {myTurn && aiming.canUndo && !aiming.drag ? (
            <button type="button" className="btn btn-plain pointer-events-auto !px-3 !text-base" onClick={aiming.undo}>
              <Icon name="undo" size={18} /> Undo aim
            </button>
          ) : (
            <span />
          )}
          <span className="flex gap-2">
            {myTurn && scene.current?.fit < 0.62 && (
              <button type="button" className="btn btn-plain btn-icon pointer-events-auto" aria-pressed={zoomed} aria-label={zoomed ? 'Show the whole battle' : 'Zoom in on the enemy'} onClick={() => setZoomed(!zoomed)}>
                <Icon name="zoom" />
              </button>
            )}
            {myTurn && mode === 'ffa' && battle.rafts.filter((r) => r.crew.some((c) => c.alive)).length > 2 && <ChangeTarget state={state} meId={meId} />}
          </span>
        </div>
      </div>

      <div ref={panel} className="safe-x safe-b relative border-t-[3px] border-ink bg-paper pt-2 short:!pb-[max(0.4rem,env(safe-area-inset-bottom))] short:pt-1.5">
        <div className="mx-auto w-full max-w-4xl">{controls}</div>
        {aiming.drag && <div className={`absolute inset-0 flex items-center justify-center font-display text-xl ${aiming.drag.cancel ? 'bg-coral text-white' : 'bg-paper/95 text-muted'}`}>{aiming.drag.cancel ? 'Let go to cancel' : 'Drop here to cancel'}</div>}
      </div>

      {menu && (
        <Sheet title={`Round ${state.round}`} onClose={() => setMenu(false)}>
          <Scoreboard state={state} />
          <div className="mt-3 flex flex-col gap-2 pb-1">
            {state.hostId === meId && (
              <>
                {(phase === 'aim' || phase === 'target') && (
                  <button type="button" className="btn" onClick={() => { hostAct('skip'); setMenu(false); }}>
                    Skip {shooter?.id === meId ? 'my' : `${shooter?.name}'s`} turn
                  </button>
                )}
                <HostTransfer state={state} meId={meId} />
                <Confirm label="End match, back to lobby" sure="End the match for everyone?" onYes={() => hostAct('lobby')} />
              </>
            )}
            <Confirm label="Leave game" sure="Leave and give up your raft?" onYes={async () => { await leaveRoom(); go('/'); }} />
          </div>
        </Sheet>
      )}
    </div>
  );
}

/** True until the shot splits, whether tapped or by itself at the top of its arc. */
function useCanSplit(shot) {
  const at = shot && WEAPONS[shot.weaponId].split && shot.splitAt == null ? shot.startedAt + (shot.result.events.find((e) => e.type === 'split')?.t ?? 0) * 1000 : 0;
  const [spent, setSpent] = useState(0);
  useEffect(() => {
    if (!at) return undefined;
    const timer = setTimeout(() => setSpent(at), Math.max(0, at - serverNow()));
    return () => clearTimeout(timer);
  }, [at]);
  return at > 0 && spent !== at;
}

function HostTransfer({ state, meId }) {
  const [open, setOpen] = useState(false);
  const others = state.players.filter((p) => p.id !== meId && p.connected && !p.left);
  if (!others.length) return null;
  if (!open) {
    return (
      <button type="button" className="btn btn-plain" onClick={() => setOpen(true)}>
        Make someone else host
      </button>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {others.map((p) => (
        <button key={p.id} type="button" className="btn btn-blue min-w-0 !px-2 !text-base" onClick={() => { hostAct('transfer', p.id); setOpen(false); }}>
          <span className="truncate">{p.name}</span>
        </button>
      ))}
    </div>
  );
}

function Confirm({ label, sure, onYes }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn btn-plain" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-sand p-2">
      <span className="flex-1 pl-1 font-semibold leading-tight">{sure}</span>
      <button type="button" className="btn btn-plain" onClick={() => setAsking(false)}>
        No
      </button>
      <button type="button" className="btn btn-red" onClick={onYes}>
        Yes
      </button>
    </div>
  );
}

function Seconds({ endsAt }) {
  const left = useSecondsLeft(endsAt);
  return (
    <span className={`outlined text-3xl tabular-nums ${left <= 5 ? '!text-[#ff8b7a]' : ''}`} data-testid="turn-seconds">
      {left}
    </span>
  );
}

function Score({ state, meId }) {
  if (state.mode === 'clash') {
    return (
      <div className="flex items-center rounded-xl border-[3px] border-ink bg-white font-display text-xl leading-none">
        <span className="rounded-l-lg px-3 py-2 text-white" style={{ background: TEAM.left.color }} aria-label={`Left Team ${state.teamWins.left}`}>
          {state.teamWins.left}
        </span>
        <span className="px-2 text-sm">First to {state.roundTarget}</span>
        <span className="rounded-r-lg px-3 py-2 text-white" style={{ background: TEAM.right.color }} aria-label={`Right Team ${state.teamWins.right}`}>
          {state.teamWins.right}
        </span>
      </div>
    );
  }
  const me = state.players.find((p) => p.id === meId);
  return (
    <div className="flex h-11 items-center gap-1.5 rounded-xl border-[3px] border-ink bg-white px-2.5" aria-label={`Your round wins: ${me.wins} of ${state.roundTarget}`}>
      <span className="font-display text-sm">Round {state.round}</span>
      {Array.from({ length: state.roundTarget }, (_, i) => (
        <Star key={i} on={i < me.wins} size={18} />
      ))}
    </div>
  );
}

/** Everyone in the round, with crew health. Whoever is shooting is ringed. */
function Roster({ state }) {
  const { battle, turn } = state;
  const list = state.players.filter((p) => p.inRound);
  const groups = state.mode === 'clash' ? ['left', 'right'].map((t) => list.filter((p) => p.team === t)) : [list];
  return (
    <div className="flex gap-3" data-testid="roster">
      {groups.map((group, i) => (
        <ul key={i} className="flex gap-1">
          {group.map((p) => {
            const { alive, hp, max } = health(crewOf(battle, p.id));
            const active = turn?.shooterId === p.id;
            return (
              <li key={p.id} className={`rounded-lg border-[2.5px] p-px ${active ? 'border-sun bg-sun' : 'border-ink bg-ink'} ${alive ? '' : 'opacity-45 grayscale'}`} aria-label={`${p.name}: ${alive} crew, ${hp} health${p.connected ? '' : ', offline'}`}>
                <Portrait theme={p.theme} size={29} color={state.mode === 'clash' ? TEAM[p.team].color : THEMES[p.theme].color} className="!rounded-md" />
                <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-white/35">
                  <span className="block h-full rounded-full bg-[#5ed13c]" style={{ width: `${max ? (hp / max) * 100 : 0}%` }} />
                </span>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

function Banner({ state, shooter, mine, meId }) {
  const { phase, mode, lastRound, matchWinner } = state;
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (phase === 'round_end' || phase === 'target') return undefined;
    const timer = setTimeout(() => setGone(true), phase === 'intro' ? 2400 : 1500);
    return () => clearTimeout(timer);
  }, [phase]);
  if (gone || phase === 'shot') return null;
  let title;
  let detail = null;
  if (phase === 'intro') {
    title = `Round ${state.round}`;
    detail = mode === 'clash' ? 'Left Team vs. Right Team' : 'Last raft afloat wins';
  } else if (phase === 'round_end') {
    const { winner } = lastRound;
    if (winner === 'none') title = 'Everyone sank!';
    else if (mode === 'clash') title = `${TEAM[winner].name} wins the round!`;
    else title = winner === meId ? 'You win the round!' : `${state.players.find((p) => p.id === winner)?.name ?? 'Nobody'} wins the round!`;
    detail = matchWinner ? 'That settles the match' : 'Next stop, the shop';
  } else if (mine) title = phase === 'target' ? 'Pick your target' : 'Your shot!';
  else title = phase === 'target' ? `${shooter.name} is picking a target` : `${shooter.name}'s turn`;
  const big = phase === 'round_end' || phase === 'intro';
  // Portrait phones show the close-up windows here while aiming, so the banner sits under them.
  const gap = big ? 'mt-[8%] short:mt-2' : phase === 'aim' ? 'mt-1 max-sm:portrait:mt-[min(54vw,36dvh)]' : 'mt-1';
  return (
    <div className={`pop z-10 px-3 text-center ${gap}`} role="status">
      <p className={big ? 'logo text-[clamp(2.4rem,10vw,4.2rem)] short:text-5xl' : 'outlined text-2xl sm:text-3xl'}>{title}</p>
      {detail && <p className="outlined mt-1 text-lg">{detail}</p>}
    </div>
  );
}

function TargetPicker({ state, meId, onPicked }) {
  const targets = state.battle.rafts.filter((r) => r.id !== meId && r.crew.some((c) => c.alive));
  const wide = targets.length > 4;
  return (
    <div data-testid="targets" className={`grid grid-cols-2 gap-1.5 short:grid-cols-4 sm:grid-cols-4 ${wide ? '' : 'min-[30rem]:gap-2'}`}>
      {targets.map((r) => {
        const p = state.players.find((q) => q.id === r.id);
        const { alive, hp, max } = health(r.crew);
        const { theme, tier } = r.modules[0];
        return (
          <button key={r.id} type="button" className="flex min-h-[52px] min-w-0 items-center gap-2 rounded-xl border-[3px] border-ink bg-white p-1 pr-2 text-left active:bg-sun" onClick={async () => { const reply = await act('pick_target', { targetId: r.id }); if (reply.ok) onPicked?.(); }}>
            <Portrait theme={theme} size={42} color={THEMES[theme].color} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-semibold">{p?.name}</span>
              <span className="flex items-center justify-between gap-1 text-[13px]">
                <span>Tier {tier}</span>
                <Pips count={alive} max={r.crew.length} label={`${alive} crew left`} />
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-[13px]">
                <span className="h-2 flex-1 overflow-hidden rounded-full border-[1.5px] border-ink bg-white">
                  <span className="block h-full bg-[#5ed13c]" style={{ width: `${(hp / max) * 100}%` }} />
                </span>
                {hp}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ChangeTarget({ state, meId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-plain pointer-events-auto !px-3 !text-base" onClick={() => setOpen(true)}>
        <Icon name="aim" size={20} /> Target
      </button>
      {open && (
        <div className="pointer-events-auto fixed inset-0 z-40">
          <Sheet title="Change target" onClose={() => setOpen(false)}>
            <div className="pb-1">
              <TargetPicker state={state} meId={meId} onPicked={() => setOpen(false)} />
            </div>
          </Sheet>
        </div>
      )}
    </>
  );
}

function AimControls({ me, aiming, hint }) {
  const { aim, fire, firing, nudge, pickWeapon } = aiming;
  return (
    <div className="flex flex-col gap-1.5 short:flex-row short:items-stretch wide:flex-row wide:items-stretch">
      <div className="grid flex-1 grid-cols-5 gap-1.5" role="radiogroup" aria-label="Weapon">
        {arsenalFor(me.theme).map((id, i) => {
          const weapon = WEAPONS[id];
          const left = weapon.unlimited ? null : (me.ammo[id] ?? 0);
          const on = aim.weaponId === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} aria-label={`${weapon.name}, ${left == null ? 'unlimited' : `${left} left`}`} title={`${weapon.name} (${i + 1})`} disabled={left === 0} onClick={() => pickWeapon(id)} className={`relative flex min-h-[52px] items-center justify-center rounded-xl border-[3px] ${on ? 'border-ink bg-sun' : left === 0 ? 'border-ink/25 bg-[#ece9dc]' : 'border-ink bg-white'}`}>
              <WeaponIcon id={id} size={38} className={left === 0 ? 'opacity-30 grayscale' : ''} />
              <span className={`absolute right-0.5 bottom-0 font-display text-base leading-tight ${left === 0 ? 'text-muted' : ''}`}>{left ?? '∞'}</span>
            </button>
          );
        })}
      </div>
      <p className="text-center text-[14px] leading-none short:hidden wide:hidden">
        {hint ? (
          <b>{HINT}</b>
        ) : (
          <>
            <b className="font-display font-normal">{WEAPONS[aim.weaponId].name}.</b> {WEAPONS[aim.weaponId].blurb}
          </>
        )}
      </p>
      <div className="flex gap-1.5">
        <div className="flex min-w-0 flex-1 gap-1.5 max-[25rem]:flex-1 short:w-[19rem] short:flex-none wide:w-[22rem] wide:flex-none">
          <Stepper label="Angle" value={`${Math.round(aim.angle)}°`} onStep={(by) => nudge('angle', by)} />
          <Stepper label="Power" value={Math.round(aim.power)} fill={aim.power} onStep={(by) => nudge('power', by)} />
        </div>
        <button type="button" data-testid="fire" className="btn btn-red w-[27%] !min-h-[56px] !px-0 !text-2xl short:w-28 wide:w-36" disabled={firing} onClick={fire}>
          FIRE
        </button>
      </div>
    </div>
  );
}

/** Hold to keep stepping. */
function Stepper({ label, value, fill, onStep }) {
  const hold = useRef(null);
  const step = useRef(onStep);
  step.current = onStep;
  const stop = () => {
    clearTimeout(hold.current);
    hold.current = null;
  };
  useEffect(() => stop, []);
  const start = (by) => {
    stop();
    step.current(by);
    const repeat = (wait) => {
      hold.current = setTimeout(() => {
        step.current(by);
        repeat(55);
      }, wait);
    };
    repeat(380);
  };
  const button = (by, name) => (
    <button
      type="button"
      className="flex w-11 shrink-0 touch-none items-center justify-center"
      aria-label={`${label} ${by > 0 ? 'up' : 'down'}`}
      onPointerDown={(e) => { e.preventDefault(); start(by); }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && step.current(by)}
    >
      <Icon name={name} size={20} width={3.6} />
    </button>
  );
  return (
    <div className="relative flex min-w-0 flex-1 items-stretch justify-between overflow-hidden rounded-xl border-[3px] border-ink bg-white">
      {fill != null && <span className="absolute inset-y-0 left-0 bg-[#ffb52e]/55" style={{ width: `${fill}%` }} />}
      <span className="relative flex">{button(-1, 'minus')}</span>
      <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[12px] text-muted">{label}</span>
        <span className="font-display text-lg tabular-nums" data-testid={label.toLowerCase()}>
          {value}
        </span>
      </span>
      <span className="relative flex">{button(1, 'plus')}</span>
    </div>
  );
}

/** What everybody else sees: whose turn it is and their aim as it moves. */
function Watching({ state, shooter, me }) {
  const live = useLiveAim();
  const { phase, turn, shot } = state;
  const aim = shot ?? live ?? turn?.aim;
  const out = me.inRound && !crewOf(state.battle, me.id).some((c) => c.alive);
  if (phase !== 'aim' && phase !== 'shot') {
    return <p className="flex min-h-12 items-center justify-center text-center font-display text-lg">{!me.inRound ? 'You join in the next round' : phase === 'target' ? `${shooter?.name} is picking a target` : phase === 'intro' ? 'Get ready' : 'Round over'}</p>;
  }
  return (
    <div className="flex min-h-12 items-center gap-2.5" data-testid="watching">
      {aim ? <WeaponIcon id={aim.weaponId} size={40} /> : <Portrait theme={shooter.theme} size={40} color={THEMES[shooter.theme].color} />}
      <div className="min-w-0 flex-1">
        <p className="flex justify-between gap-2 leading-tight">
          <span className="truncate font-semibold">{shooter.id === me.id ? 'You' : shooter.name}{aim ? `: ${WEAPONS[aim.weaponId].name}` : ' is aiming'}</span>
          {aim && (
            <span className="shrink-0 font-display tabular-nums" data-testid="live-aim">
              {Math.round(aim.angle)}° / {Math.round(aim.power)}
            </span>
          )}
        </p>
        <div className="mt-1 h-3.5 overflow-hidden rounded-full border-[2.5px] border-ink bg-white" aria-label="Power">
          <div className="h-full bg-[#ffb52e]" style={{ width: `${aim?.power ?? 0}%`, transition: 'width 0.1s linear' }} />
        </div>
        {(out || !me.inRound) && <p className="mt-0.5 text-[13px] leading-tight text-muted">{out ? 'Your raft is sunk. You are back next round.' : 'You are watching. You join in the next round.'}</p>}
      </div>
    </div>
  );
}

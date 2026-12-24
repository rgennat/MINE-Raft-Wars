import { useState } from 'react';
import { MODES, ROOM } from '../../../shared/constants.js';
import { THEMES } from '../../../shared/themes.js';
import { WEAPONS } from '../../../shared/weapons.js';
import { act, hostAct, leaveRoom, toast, useGame } from '../net/game.js';
import { CrewGrid } from './CrewGrid.jsx';
import { Crown, Icon, Portrait, RaftArt, Sea, Segmented, Sheet, WeaponIcon, useSize } from './kit.jsx';

/** The phone's share sheet where there is one, otherwise the clipboard. */
async function invite(code) {
  const url = `${window.location.origin}/room/${code}`;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.share) {
    try {
      await navigator.share({ title: 'MINE Raft Wars', text: `Join my raft battle. Room ${code}`, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const box = document.createElement('textarea');
    box.value = url;
    box.style.cssText = 'position:fixed;opacity:0;font-size:16px';
    document.body.append(box);
    box.select();
    const copied = document.execCommand('copy');
    box.remove();
    if (!copied) return window.prompt('Copy this invite link', url);
  }
  toast('Invite link copied');
}

export function Lobby({ state, go }) {
  const { meId } = useGame();
  const [picked, setPicked] = useState(null);
  const me = state.players.find((p) => p.id === meId);
  if (!me) return null;
  const host = state.hostId === meId;
  const clash = state.mode === 'clash';
  const online = state.players.filter((p) => p.connected);
  const short = clash ? ['left', 'right'].some((t) => !online.some((p) => p.team === t)) : online.length < 2;
  const taken = state.allowDuplicates ? {} : Object.fromEntries(state.players.map((p) => [p.theme, p.name]));
  const selected = picked && state.players.find((p) => p.id === picked);

  return (
    <div className="screen">
      <Sea waterline={0.24} />
      <header className="safe-x safe-t relative mx-auto flex w-full max-w-6xl items-center gap-2 pb-2">
        <button type="button" className="btn btn-plain btn-icon" aria-label="Leave room" onClick={async () => { await leaveRoom(); go('/'); }}>
          <Icon name="back" />
        </button>
        <div className="min-w-0 flex-1 text-center wide:text-left">
          <p className="outlined text-sm leading-none short:hidden">Room code</p>
          <p className="logo text-[2.6rem] tracking-[0.08em] short:text-3xl" data-testid="room-code">
            {state.code}
          </p>
        </div>
        <button type="button" className="btn btn-green !px-3 sm:!px-5" onClick={() => invite(state.code)}>
          <Icon name="share" />
          <span className="text-left leading-[1.05] max-sm:text-base">
            Copy Invite <br className="sm:hidden" />
            Link
          </span>
        </button>
      </header>

      <main className="scroll safe-x relative mx-auto grid min-h-0 w-full max-w-6xl flex-1 auto-rows-max content-start gap-3 pb-3 short:grid-cols-2 wide:grid-cols-[1fr_1.15fr] wide:gap-5">
        <div className="flex flex-col gap-3">
          {!host && (
            <section className="panel px-3 py-2">
              <h2 className="font-display text-xl">
                {MODES[state.mode].name}, first to {state.roundTarget}
              </h2>
              <p className="text-[15px] leading-snug">{MODES[state.mode].blurb}</p>
            </section>
          )}
          {host && <section className="panel p-3">
            <Segmented label="Game mode" value={state.mode} onChange={(v) => hostAct('mode', v)} options={Object.values(MODES).map((m) => ({ value: m.id, label: m.name }))} />
            <p className="mt-1.5 px-1 text-[15px] leading-snug">{MODES[state.mode].blurb}</p>
            <div className="mt-2 items-center gap-3 sm:flex">
              <span className="font-semibold leading-tight">Round wins to win</span>
              <div className="flex-1 max-sm:mt-1">
                <Segmented label="Round wins to win" value={state.roundTarget} onChange={(v) => hostAct('round_target', v)} options={ROOM.ROUND_TARGETS.map((n) => ({ value: n, label: n }))} />
              </div>
            </div>
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#1b2a41]" checked={state.allowDuplicates} onChange={(e) => hostAct('duplicates', e.target.checked)} />
              Let players share the same crew
            </label>
          </section>}

          <section className="panel p-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">
                Players {state.players.length}/{ROOM.MAX_PLAYERS}
              </h2>
              {clash && host && (
                <button type="button" className="flex min-h-11 items-center gap-1.5 px-2 font-semibold text-deep" onClick={() => hostAct('shuffle_teams')}>
                  <Icon name="swap" size={18} /> Shuffle teams
                </button>
              )}
            </div>
            {clash ? (
              <div className="mt-1 grid grid-cols-2 gap-2">
                {[['left', 'Left Team', '#ff5a3c'], ['right', 'Right Team', '#2f7fe8']].map(([team, label, color]) => (
                  <div key={team} className="min-w-0 rounded-xl border-[3px] border-ink bg-white p-1.5">
                    <h3 className="rounded-lg py-1 text-center font-display text-white" style={{ background: color }}>
                      {label}
                    </h3>
                    <ul className="mt-1.5 flex flex-col gap-1">
                      {state.players.filter((p) => p.team === team).map((p) => (
                        <Player key={p.id} p={p} state={state} meId={meId} onPick={host ? setPicked : null} />
                      ))}
                    </ul>
                    {me.team !== team && (
                      <button type="button" className="mt-1 min-h-11 w-full rounded-lg border-[3px] border-dashed border-ink/40 font-semibold" onClick={() => act('update_me', { team })}>
                        Switch here
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <ul className="mt-1 grid grid-cols-2 gap-1.5">
                {state.players.map((p) => (
                  <Player key={p.id} p={p} state={state} meId={meId} onPick={host ? setPicked : null} />
                ))}
              </ul>
            )}
            {host && state.players.length > 1 && <p className="mt-2 text-[15px] text-muted">Tap a player to {clash ? 'move them or ' : ''}make them host.</p>}
          </section>
        </div>

        <section className="panel flex flex-col p-3">
          <h2 className="mb-2 font-display text-xl">Your crew</h2>
          <CrewGrid value={me.theme} taken={taken} onPick={(theme) => act('update_me', { theme })} />
          <CrewDetails theme={me.theme} />
        </section>
      </main>

      <footer className="safe-x safe-b relative border-t-[3px] border-ink bg-paper pt-2.5">
        <div className="mx-auto flex max-w-xl flex-col items-stretch">
          {host ? (
            <button type="button" className="btn btn-red w-full !min-h-14 !text-2xl short:!min-h-12" disabled={short} onClick={() => hostAct('start')}>
              {short ? (clash ? 'Each team needs a player' : 'Waiting for a second player') : 'Start match'}
            </button>
          ) : (
            <p className="flex min-h-12 items-center justify-center text-center font-display text-lg">Waiting for {state.players.find((p) => p.id === state.hostId)?.name} to start</p>
          )}
        </div>
      </footer>

      {selected && (
        <Sheet title={selected.name} onClose={() => setPicked(null)}>
          <div className="flex flex-col gap-2 pb-1">
            {clash && (
              <button type="button" className="btn btn-blue" onClick={() => { hostAct('team', { playerId: selected.id, team: selected.team === 'left' ? 'right' : 'left' }); setPicked(null); }}>
                Move to {selected.team === 'left' ? 'Right' : 'Left'} Team
              </button>
            )}
            {selected.id !== meId && (
              <button type="button" className="btn" disabled={!selected.connected} onClick={() => { hostAct('transfer', selected.id); setPicked(null); }}>
                Make host
              </button>
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Player({ p, state, meId, onPick }) {
  const inner = (
    <>
      <Portrait theme={p.theme} size={36} color={THEMES[p.theme].color} className={p.connected ? '' : 'opacity-40 grayscale'} />
      <span className="min-w-0 flex-1 text-left leading-tight">
        <span className="block truncate font-semibold">{p.name}</span>
        {(p.id === meId || !p.connected) && <span className="block text-[13px] text-muted">{p.connected ? 'You' : 'Offline'}</span>}
      </span>
      {p.id === state.hostId && <Crown />}
    </>
  );
  const look = `flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg pr-2 ${p.id === meId ? 'bg-sun/60' : 'bg-sand/70'}`;
  const canPick = onPick && (p.id !== meId || state.mode === 'clash');
  return (
    <li className="min-w-0">
      {canPick ? (
        <button type="button" className={look} onClick={() => onPick(p.id)}>
          {inner}
        </button>
      ) : (
        <div className={look}>{inner}</div>
      )}
    </li>
  );
}

function CrewDetails({ theme }) {
  const [tier, setTier] = useState(3);
  const [ref, { w }] = useSize();
  const t = THEMES[theme];
  return (
    <div className="mt-3 border-t-[3px] border-dashed border-ink/20 pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-xl">{t.name}</h3>
        <span className="text-[15px] text-muted">{t.tagline}</span>
      </div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 short:grid-cols-1">
        <div>
          <div ref={ref} className="overflow-hidden rounded-xl border-[3px] border-ink bg-gradient-to-b from-[#6cc4f5] to-[#d4f1ff]">
            {w > 0 && <RaftArt theme={theme} tier={tier} w={w} h={Math.min(210, Math.round(w * 0.8))} label={t.rafts[tier]} />}
          </div>
          <div className="mt-1.5">
            <Segmented label="Raft tier" value={tier} onChange={setTier} options={[0, 1, 2, 3].map((n) => ({ value: n, label: n ? `Tier ${n}` : 'Start' }))} />
          </div>
          <p className="mt-1 text-center font-semibold leading-tight">{t.rafts[tier]}</p>
        </div>
        <ul className="flex flex-col gap-2">
          {t.weapons.map((id) => (
            <li key={id} className="flex items-center gap-2.5 rounded-xl bg-sand/70 p-2">
              <WeaponIcon id={id} size={48} />
              <div className="leading-snug">
                <p className="font-display">{WEAPONS[id].name}</p>
                <p className="text-[15px]">{WEAPONS[id].blurb}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

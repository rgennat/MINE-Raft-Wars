import { useState } from 'react';
import { ECONOMY, TIMING } from '../../../shared/constants.js';
import { MAX_TIER, crewCount } from '../../../shared/rafts.js';
import { THEMES } from '../../../shared/themes.js';
import { WEAPONS, arsenalFor } from '../../../shared/weapons.js';
import { act, useGame } from '../net/game.js';
import { Icon, Pips, RaftArt, Sea, Sheet, TimerBar, WeaponIcon, money, useSecondsLeft, useSize } from './kit.jsx';
import { Scoreboard } from './Scoreboard.jsx';

const PERKS = [null, 'Themed raft with a light front cover', 'A third crew member on a raised perch', 'Full fortress with the most cover'];

export function Shop({ state }) {
  const { meId } = useGame();
  const [scores, setScores] = useState(false);
  const [art, { w, h }] = useSize();
  const left = useSecondsLeft(state.phaseEndsAt);
  const me = state.players.find((p) => p.id === meId);
  if (!me) return null;
  const theme = THEMES[me.theme];
  const next = me.tier + 1;
  const maxed = me.tier >= MAX_TIER;
  const cost = maxed ? 0 : ECONOMY.TIER_COST[next];
  const online = state.players.filter((p) => p.connected);
  const e = me.earnings;
  const parts = [['damage', e.damage], ['overboards', e.overboards], ['knockouts', e.knockouts], ['round win', e.win], ['round pay', e.pay]].filter(([, v]) => v);

  return (
    <div className="screen">
      <Sea waterline={0.3} />
      <header className="safe-x safe-t relative mx-auto w-full max-w-5xl pb-2">
        <div className="flex items-center gap-2">
          <h1 className="outlined flex-1 text-2xl sm:text-3xl">Upgrade Shop</h1>
          <span className="outlined text-3xl tabular-nums" data-testid="shop-seconds">
            {left}s
          </span>
          <span className="rounded-xl border-[3px] border-ink bg-leaf px-3 py-1 font-display text-2xl text-white tabular-nums" data-testid="cash">
            {money(me.cash)}
          </span>
        </div>
        <TimerBar endsAt={state.phaseEndsAt} totalMs={TIMING.SHOP_MS} className="mt-1.5" />
      </header>

      <main className="scroll safe-x relative mx-auto grid min-h-0 w-full max-w-5xl flex-1 auto-rows-max content-start gap-2.5 pb-2 md:content-center md:gap-4 short:content-start short:gap-2.5 short:grid-cols-[1fr_1.4fr] wide:grid-cols-[1fr_1.2fr] wide:content-center wide:gap-5">
        <button
          type="button"
          data-testid="buy-tier"
          disabled={maxed || me.cash < cost}
          onClick={() => act('buy', { item: 'tier' })}
          className={`panel flex min-w-0 items-stretch overflow-hidden text-left wide:flex-col short:flex-col ${maxed || me.cash < cost ? '' : 'active:translate-y-0.5'}`}
        >
          <div ref={art} className="h-[126px] w-[44%] md:h-72 shrink-0 bg-gradient-to-b from-[#6cc4f5] to-[#d4f1ff] short:!h-24 short:w-full wide:h-64 wide:w-full">
            {w > 0 && <RaftArt theme={me.theme} tier={maxed ? me.tier : next} w={w} h={h} />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-2.5 short:py-1.5 wide:p-4">
            <span className="text-[13px] font-semibold text-muted wide:text-base">{maxed ? 'Your raft' : `Tier ${next} raft`}</span>
            <span className="font-display text-lg leading-tight md:text-2xl short:!text-base">{theme.rafts[maxed ? me.tier : next]}</span>
            <span className="text-[14px] leading-tight md:text-lg short:hidden">{maxed ? 'Fully upgraded' : PERKS[next]}</span>
            {!maxed && <Price cost={cost} cash={me.cash} label={crewCount(next) > crewCount(me.tier) ? 'Upgrade, +1 crew' : 'Upgrade'} />}
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          {arsenalFor(me.theme).filter((id) => !WEAPONS[id].unlimited).map((id) => {
            const weapon = WEAPONS[id];
            const have = me.ammo[id] ?? 0;
            const full = have >= ECONOMY.MAX_AMMO;
            return (
              <button key={id} type="button" data-testid={`buy-${id}`} disabled={full || me.cash < weapon.cost} onClick={() => act('buy', { item: id })} className={`panel flex min-w-0 flex-col p-2 text-left wide:p-3 ${full || me.cash < weapon.cost ? '' : 'active:translate-y-0.5'}`}>
                <span className="flex w-full items-center gap-2">
                  <WeaponIcon id={id} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[15px] leading-[1.05] wide:text-lg">{weapon.name}</span>
                    <span className="mt-1 block">
                      <Pips count={have} max={ECONOMY.MAX_AMMO} label={`${have} of ${ECONOMY.MAX_AMMO} carried`} />
                    </span>
                  </span>
                </span>
                <span className="mt-1 mb-1.5 flex-1 text-[13px] leading-tight md:text-base short:hidden">{weapon.blurb}</span>
                {full ? <span className="py-1 text-center font-display text-muted">Full</span> : <Price cost={weapon.cost} cash={me.cash} label="Buy 1" />}
              </button>
            );
          })}
        </div>
        {parts.length > 0 && (
          <p className="rounded-xl bg-ink/70 px-3 py-1.5 text-center text-[14px] leading-snug text-white short:hidden wide:col-span-2 wide:text-base">
            Last round {money(e.total)}: {parts.map(([k, v]) => `${k} ${money(v)}`).join(', ')}
          </p>
        )}
      </main>

      <footer className="safe-x safe-b relative border-t-[3px] border-ink bg-paper pt-2.5">
        <div className="mx-auto flex max-w-xl gap-2">
          <button type="button" className="btn btn-plain" onClick={() => setScores(true)}>
            Scores
          </button>
          <button type="button" data-testid="ready" className={`btn flex-1 !min-h-14 short:!min-h-12 ${me.ready ? 'btn-green' : 'btn-red'}`} aria-pressed={me.ready} onClick={() => act('ready', { ready: !me.ready })}>
            {me.ready && <Icon name="check" />}
            <span>
              {me.ready ? 'Ready' : 'Ready to sail'}
              <span className="ml-2 opacity-80">
                {online.filter((p) => p.ready).length}/{online.length}
              </span>
            </span>
          </button>
        </div>
      </footer>
      {scores && (
        <Sheet title="Scores" onClose={() => setScores(false)}>
          <Scoreboard state={state} />
        </Sheet>
      )}
    </div>
  );
}

function Price({ cost, cash, label }) {
  const can = cash >= cost;
  return (
    <span className={`mt-auto flex w-full items-center justify-between gap-1 rounded-lg border-[2.5px] border-ink px-2 py-1 font-display text-base leading-tight ${can ? 'bg-sun' : 'bg-[#e4e2d8] text-muted'}`}>
      <span className="truncate">{can ? label : `Need ${money(cost - cash)} more`}</span>
      {can && <span>{money(cost)}</span>}
    </span>
  );
}

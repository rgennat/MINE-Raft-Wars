import { THEMES, THEME_IDS } from '../../../shared/themes.js';
import { WEAPONS } from '../../../shared/weapons.js';
import { Icon, RaftArt, WeaponIcon, useSize } from './kit.jsx';

export function Gallery({ go }) {
  const [ref, { w }] = useSize();
  const columns = w >= 760 ? 4 : 2;
  const cell = Math.floor((w - (columns - 1) * 8) / columns);
  return (
    <div className="screen bg-gradient-to-b from-[#2f9bf5] to-[#bfeaff]">
      <header className="safe-x safe-t flex items-center gap-3 border-b-[3px] border-ink bg-paper pb-2">
        <button type="button" className="btn btn-plain btn-icon" onClick={() => go('/')} aria-label="Back">
          <Icon name="back" />
        </button>
        <h1 className="font-display text-2xl">Crews and rafts</h1>
      </header>
      <main className="scroll safe-x safe-b min-h-0 flex-1 pt-3">
        <div ref={ref} className="mx-auto max-w-6xl">
          {w > 0 && THEME_IDS.map((id) => (
            <section key={id} className="mb-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h2 className="outlined text-2xl">{THEMES[id].name}</h2>
                {THEMES[id].weapons.map((weapon) => (
                  <span key={weapon} className="flex items-center gap-1.5 font-semibold">
                    <WeaponIcon id={weapon} size={30} />
                    {WEAPONS[weapon].name}
                  </span>
                ))}
              </div>
              <div className="mt-1 grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
                {[0, 1, 2, 3].map((tier) => (
                  <figure key={tier} className="flex flex-col justify-end">
                    <RaftArt theme={id} tier={tier} w={cell} h={Math.round(cell * 1.02)} label={THEMES[id].rafts[tier]} />
                    <figcaption className="px-1 pt-1 text-center text-[15px] leading-tight font-semibold">{THEMES[id].rafts[tier]}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

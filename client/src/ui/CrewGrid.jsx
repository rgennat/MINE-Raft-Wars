import { THEMES, THEME_IDS } from '../../../shared/themes.js';
import { Icon, Portrait } from './kit.jsx';

/** All nine crews. `taken` maps a theme to whoever has it. */
export function CrewGrid({ value, taken, onPick, disabled }) {
  return (
    <div className="grid grid-cols-3 gap-2 short:grid-cols-5 sm:grid-cols-5 wide:grid-cols-3" role="radiogroup" aria-label="Crew">
      {THEME_IDS.map((id) => {
        const { name, color } = THEMES[id];
        const mine = id === value;
        const owner = mine ? null : taken[id];
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mine}
            aria-label={owner ? `${name}, taken by ${owner}` : name}
            disabled={disabled || Boolean(owner)}
            onClick={() => onPick(id)}
            className={`relative flex min-h-[60px] min-w-0 flex-col items-center rounded-xl border-[3px] pt-1.5 pb-1 ${mine ? 'border-ink bg-sun' : owner ? 'border-ink/25 bg-white/50' : 'border-ink bg-white'}`}
          >
            <Portrait theme={id} size={54} color={color} className={owner ? 'opacity-40 grayscale' : ''} />
            <span className="mt-0.5 w-full truncate px-1 text-center font-display text-[15px] leading-tight short:text-xs">{name}</span>
            {owner && <span className="absolute top-6 max-w-[calc(100%-0.5rem)] truncate rounded-md bg-ink px-2 text-[13px] text-white">{owner}</span>}
            {mine && (
              <span className="absolute -top-2 -right-1.5 rounded-full border-[3px] border-ink bg-leaf p-0.5 text-white">
                <Icon name="check" size={14} width={4} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

import { THEMES } from '../../../shared/themes.js';
import { useGame } from '../net/game.js';
import { Portrait, Star, money } from './kit.jsx';

const rank = (a, b) => b.wins - a.wins || b.stats.overboards + b.stats.knockouts - a.stats.overboards - a.stats.knockouts || b.stats.damage - a.stats.damage;

export function Scoreboard({ state }) {
  const { meId } = useGame();
  const players = state.players.filter((p) => !p.left);
  const groups = state.mode === 'clash' ? [['Left Team', 'left', '#ff5a3c'], ['Right Team', 'right', '#2f7fe8']] : [[null, null, null]];
  return (
    <div className="flex flex-col gap-3">
      {groups.map(([label, team, color]) => (
        <table key={label ?? 'all'} className="w-full border-separate border-spacing-y-1 text-center" data-testid="scoreboard">
          <thead>
            <tr className="text-[13px] text-muted">
              <th className="pl-1 text-left font-semibold">
                {label ? (
                  <span className="rounded-md px-2 py-0.5 font-display text-base text-white" style={{ background: color }}>
                    {label}: {state.teamWins[team]}
                  </span>
                ) : (
                  'Player'
                )}
              </th>
              {!team && <th className="font-semibold">Wins</th>}
              <th className="font-semibold">Sunk</th>
              <th className="font-semibold">Damage</th>
              <th className="font-semibold">Hits</th>
              <th className="font-semibold">Cash</th>
            </tr>
          </thead>
          <tbody>
            {players.filter((p) => !team || p.team === team).sort(rank).map((p) => (
              <tr key={p.id} className={p.id === meId ? 'bg-sun/60' : 'bg-sand/60'}>
                <td className="max-w-0 rounded-l-lg text-left" style={{ width: '38%' }}>
                  <span className="flex items-center gap-1.5">
                    <Portrait theme={p.theme} size={36} color={THEMES[p.theme].color} className={p.connected ? '' : 'opacity-40 grayscale'} />
                    <span className="min-w-0 truncate font-semibold">{p.name}</span>
                  </span>
                </td>
                {!team && (
                  <td>
                    <span className="inline-flex items-center gap-0.5 font-display text-lg">
                      {p.wins}
                      <Star on size={15} />
                    </span>
                  </td>
                )}
                <td className="font-semibold">{p.stats.overboards + p.stats.knockouts}</td>
                <td className="font-semibold">{p.stats.damage}</td>
                <td className="font-semibold">
                  {p.stats.hits}/{p.stats.shots}
                </td>
                <td className="rounded-r-lg pr-1 font-semibold">{money(p.cash)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

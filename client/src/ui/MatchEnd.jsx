import { hostAct, leaveRoom, useGame } from '../net/game.js';
import { RaftArt, Sea } from './kit.jsx';
import { Scoreboard } from './Scoreboard.jsx';

export function MatchEnd({ state, go }) {
  const { meId } = useGame();
  const clash = state.mode === 'clash';
  const winners = state.players.filter((p) => (clash ? p.team === state.matchWinner : p.id === state.matchWinner));
  const won = winners.some((p) => p.id === meId);
  const title = clash ? `${state.matchWinner === 'left' ? 'Left' : 'Right'} Team wins!` : won ? 'You win!' : `${winners[0]?.name ?? 'Nobody'} wins!`;
  const size = Math.min(230, Math.floor((Math.min(window.innerWidth, 700) - 24) / Math.max(1, winners.length)));
  return (
    <div className="screen">
      <Sea waterline={0.42} />
      <div className="safe-x safe-t safe-b relative mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-2 short:max-w-5xl short:flex-row short:items-center">
        <div className="shrink-0 text-center short:flex-1">
          <h1 className="logo pop pt-2 text-[clamp(2.6rem,12vw,4.5rem)] short:text-5xl">{title}</h1>
          <div className="mt-1 flex items-end justify-center">
            {winners.map((p) => (
              <RaftArt key={p.id} theme={p.theme} tier={p.tier} w={size} h={Math.min(size, 190)} label={`${p.name}'s raft`} />
            ))}
          </div>
        </div>
        <div className="panel flex min-h-0 flex-col p-3 short:max-h-full short:flex-1">
          <div className="scroll min-h-0">
            <Scoreboard state={state} />
          </div>
          <div className="mt-3 flex shrink-0 gap-2">
            <button type="button" className="btn btn-plain flex-1" onClick={async () => { await leaveRoom(); go('/'); }}>
              Leave
            </button>
            {state.hostId === meId ? (
              <button type="button" className="btn btn-red flex-[2]" onClick={() => hostAct('lobby')}>
                Play again
              </button>
            ) : (
              <p className="flex flex-[2] items-center justify-center text-center font-semibold">Waiting for the host</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

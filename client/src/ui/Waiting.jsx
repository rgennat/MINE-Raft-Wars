import { hostAct, leaveRoom, useGame } from '../net/game.js';
import { Sea } from './kit.jsx';
import { Scoreboard } from './Scoreboard.jsx';

export function Waiting({ state, go }) {
  const { meId } = useGame();
  return (
    <div className="screen items-center justify-center p-3">
      <Sea waterline={0.5} />
      <div className="panel scroll relative max-h-full w-full max-w-lg p-4">
        <h1 className="text-center font-display text-2xl">Waiting for more players</h1>
        <p className="mb-3 text-center">The match carries on as soon as {state.mode === 'clash' ? 'both teams have someone' : 'a second player is'} here.</p>
        <Scoreboard state={state} />
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-plain flex-1" onClick={async () => { await leaveRoom(); go('/'); }}>
            Leave
          </button>
          {state.hostId === meId && (
            <button type="button" className="btn flex-1" onClick={() => hostAct('lobby')}>
              Back to lobby
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

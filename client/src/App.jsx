import { useEffect, useState } from 'react';
import { cleanCode } from './code.js';
import { connect, hasSeat, resume, useGame } from './net/game.js';
import { Battle } from './ui/Battle.jsx';
import { Gallery } from './ui/Gallery.jsx';
import { Join } from './ui/Join.jsx';
import { Sea } from './ui/kit.jsx';
import { Landing } from './ui/Landing.jsx';
import { Lobby } from './ui/Lobby.jsx';
import { MatchEnd } from './ui/MatchEnd.jsx';
import { Shop } from './ui/Shop.jsx';
import { Waiting } from './ui/Waiting.jsx';

const readPath = () => {
  const [, page, code] = window.location.pathname.split('/');
  if (page === 'room') return { page, code: cleanCode(code ?? ''), raw: code ?? '' };
  return { page: page === 'gallery' ? 'gallery' : 'home' };
};

export function App() {
  const [route, setRoute] = useState(readPath);
  const { connected, state, code, toast, replaced } = useGame();

  const go = (path, replace) => {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', path);
    setRoute(readPath());
  };
  useEffect(() => {
    const onPop = () => setRoute(readPath());
    window.addEventListener('popstate', onPop);
    if (route.page !== 'gallery') connect();
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inRoom = route.page === 'room' && route.code;
  const seatedHere = inRoom && code === route.code;
  useEffect(() => {
    document.title = inRoom ? `Room ${route.code} - MINE Raft Wars` : 'MINE Raft Wars';
    if (inRoom && !seatedHere && hasSeat(route.code)) resume(route.code);
  }, [inRoom, seatedHere, route.code]);

  let screen;
  if (route.page === 'gallery') screen = <Gallery go={go} />;
  else if (route.page === 'home') screen = <Landing go={go} />;
  else if (!seatedHere) screen = hasSeat(route.code) ? <Restoring /> : <Join key={route.raw} code={route.code} raw={route.raw} go={go} />;
  else if (!state) screen = <Restoring />;
  else screen = <Room state={state} go={go} />;

  return (
    <>
      {screen}
      {seatedHere && !connected && !replaced && (
        <div className="absolute inset-x-0 top-1/3 z-50 flex justify-center" role="status">
          <div className="panel px-5 py-3 font-display text-lg">Reconnecting...</div>
        </div>
      )}
      {seatedHere && replaced && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-ink/70 p-4">
          <div className="panel max-w-sm p-5 text-center">
            <h2 className="font-display text-2xl">Playing in another tab</h2>
            <p className="mt-1 mb-4">This seat was opened somewhere else.</p>
            <button type="button" className="btn w-full" onClick={() => resume(code)}>
              Play here instead
            </button>
          </div>
        </div>
      )}
      {toast && (
        <div className="pointer-events-none absolute inset-x-0 top-[max(6.5rem,calc(env(safe-area-inset-top)+6rem))] z-50 flex justify-center px-4 short:top-14" role="status">
          <div key={toast.id} className={`pop rounded-xl border-[3px] border-ink px-4 py-2 text-center font-semibold shadow-lg ${toast.tone === 'bad' ? 'bg-coral text-white' : 'bg-white'}`}>{toast.text}</div>
        </div>
      )}
    </>
  );
}

function Room({ state, go }) {
  if (state.phase === 'lobby') return <Lobby state={state} go={go} />;
  if (state.phase === 'shop') return <Shop state={state} go={go} />;
  if (state.phase === 'match_end') return <MatchEnd state={state} go={go} />;
  if (state.phase === 'waiting' || !state.battle) return <Waiting state={state} go={go} />;
  return <Battle state={state} go={go} />;
}

function Restoring() {
  return (
    <div className="screen items-center justify-center">
      <Sea waterline={0.6} />
      <p className="outlined relative text-3xl" role="status">
        Rowing back to your seat...
      </p>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { MODES, ROOM } from '../../../shared/constants.js';
import { THEMES } from '../../../shared/themes.js';
import { joinRoom, peekRoom, savedName, toast } from '../net/game.js';
import { CrewGrid } from './CrewGrid.jsx';
import { Portrait, Sea } from './kit.jsx';

export function Join({ code, raw, go }) {
  const [room, setRoom] = useState(null);
  const [name, setName] = useState(savedName);
  const [theme, setTheme] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!code) return setRoom({ missing: true });
    let live = true;
    const look = async () => {
      const reply = await peekRoom(code);
      if (!live) return;
      if (reply.ok) setRoom(reply);
      else if (reply.error === 'not_found') setRoom({ missing: true });
    };
    look();
    const timer = setInterval(look, 4000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [code]);

  const join = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      document.getElementById('name').focus();
      return toast('Enter your name first.', 'bad');
    }
    setBusy(true);
    const reply = await joinRoom(code, name.trim(), theme);
    setBusy(false);
    if (!reply.ok) toast(reply.error === 'not_found' ? 'That room has closed.' : reply.error, 'bad');
  };

  if (room?.missing) {
    return (
      <div className="screen items-center justify-center p-4">
        <Sea waterline={0.55} />
        <div className="panel relative w-full max-w-sm p-5 text-center">
          <h1 className="font-display text-2xl">No room {raw.toUpperCase().slice(0, 8)}</h1>
          <p className="mt-1 mb-4">Check the code, or start a new room and share its link.</p>
          <button type="button" className="btn w-full" onClick={() => go('/')}>
            Back to start
          </button>
        </div>
      </div>
    );
  }

  const taken = room && !room.allowDuplicates ? Object.fromEntries(room.players.map((p) => [p.theme, p.name])) : {};
  const full = room?.players.length >= ROOM.MAX_PLAYERS;
  const running = room && room.phase !== 'lobby' && room.phase !== 'match_end';
  return (
    <div className="screen">
      <Sea waterline={0.32} />
      <form onSubmit={join} className="safe-x safe-t safe-b relative mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-3 wide:justify-center short:max-w-5xl short:flex-row short:items-center">
        <h1 className="text-center short:order-2">
          <span className="outlined text-xl">Join room</span>
          <span className="logo block text-6xl tracking-wider short:text-4xl">{code}</span>
        </h1>
        <div className="panel scroll min-h-0 p-3 short:order-1 short:max-h-full short:flex-1">
          {room ? (
            <>
              <p className="font-semibold">
                {MODES[room.mode].name}
                {running && '. A match is running, so you will watch until the next round.'}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {room.players.map((p) => (
                  <li key={p.name} className="flex items-center gap-1.5 rounded-xl bg-sand pr-2.5 font-semibold">
                    <Portrait theme={p.theme} size={34} color={THEMES[p.theme].color} />
                    {p.name}
                  </li>
                ))}
              </ul>
              <h2 className="mt-3 mb-1.5 font-display text-lg">Pick your crew</h2>
              <CrewGrid value={theme} taken={taken} onPick={setTheme} />
            </>
          ) : (
            <p role="status">Looking for the room...</p>
          )}
        </div>
        <div className="panel mt-auto flex flex-col gap-2 p-3 sm:flex-row sm:items-end wide:mt-0 short:order-3 short:my-auto short:w-56 short:flex-col short:items-stretch">
          <label className="min-w-0 flex-1 font-semibold short:flex-none">
            Your name
            <input id="name" className="field mt-1" value={name} maxLength={ROOM.NAME_MAX} autoComplete="nickname" enterKeyHint="go" placeholder="Captain..." onChange={(e) => setName(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-red !min-h-[52px] !text-xl sm:w-48 short:w-full" disabled={!room || full || busy}>
            {full ? 'Room is full' : 'Climb aboard'}
          </button>
        </div>
      </form>
    </div>
  );
}

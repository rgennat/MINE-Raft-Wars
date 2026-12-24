import { useState } from 'react';
import { ROOM } from '../../../shared/constants.js';
import { typedCode } from '../code.js';
import { createRoom, savedName, toast, useGame } from '../net/game.js';
import { Sea } from './kit.jsx';

const PAIRS = [
  ['wizard', 'boot'], ['tugboat', 'nuggets'], ['lama', 'rock'], ['geebs', 'tumbleweed'], ['slug', 'wizard'],
];

export function Landing({ go }) {
  const { connected } = useGame();
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [pair] = useState(() => PAIRS[Math.floor(Math.random() * PAIRS.length)].map((theme) => ({ theme, tier: 3 })));

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      document.getElementById('name').focus();
      return toast('Enter your name first.', 'bad');
    }
    setBusy(true);
    const reply = await createRoom(name.trim());
    setBusy(false);
    if (!reply.ok) return toast(reply.error, 'bad');
    go(`/room/${reply.code}`);
  };
  const join = (e) => {
    e.preventDefault();
    if (code.length !== ROOM.CODE_LENGTH) return toast('Room codes have 4 characters.', 'bad');
    go(`/room/${code}`);
  };

  return (
    <div className="screen scroll">
      <Sea rafts={pair} waterline={(w, h) => (h > w ? Math.max(0.36, (h - 372) / h) : 0.72)} headroom={(w, h) => (h > w ? 96 : 0)} />
      <div className="safe-x safe-t safe-b relative flex min-h-full flex-col items-center justify-between gap-4 wide:justify-center wide:gap-7 short:flex-row short:justify-center short:gap-8">
        <h1 className="pt-3 text-center">
          <span className="logo block text-[clamp(1.7rem,8vw,3.4rem)] !text-white short:text-[2.2rem]">MINE</span>
          <span className="logo block text-[clamp(3.4rem,16.5vw,7rem)] short:text-[3.8rem]">RAFT WARS</span>
        </h1>
        <div className="panel w-full max-w-[25rem] p-4">
          <form onSubmit={create}>
            <label htmlFor="name" className="mb-1 block font-semibold">
              Your name
            </label>
            <input id="name" className="field" value={name} maxLength={ROOM.NAME_MAX} autoComplete="nickname" enterKeyHint="go" placeholder="Captain..." onChange={(e) => setName(e.target.value)} />
            <button type="submit" className="btn btn-red mt-3 w-full !min-h-14 !text-2xl" disabled={busy || !connected}>
              {connected ? 'Create a room' : 'Connecting...'}
            </button>
          </form>
          <form onSubmit={join} className="mt-4 border-t-[3px] border-dashed border-ink/20 pt-3">
            <label htmlFor="code" className="mb-1 block font-semibold">
              Got a room code?
            </label>
            <div className="flex gap-2">
              <input id="code" className="field !font-display text-center !text-2xl tracking-[0.25em] uppercase" value={code} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck="false" enterKeyHint="go" placeholder="ABCD" onChange={(e) => setCode(typedCode(e.target.value))} />
              <button type="submit" className="btn px-7" disabled={!connected}>
                Join
              </button>
            </div>
          </form>
          <button type="button" className="mt-2 -mb-2 flex min-h-11 w-full items-center justify-center font-semibold text-deep underline underline-offset-4" onClick={() => go('/gallery')}>
            See all 9 crews and their rafts
          </button>
        </div>
      </div>
    </div>
  );
}

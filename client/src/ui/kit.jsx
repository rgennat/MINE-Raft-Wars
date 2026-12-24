import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { raftLayout } from '../../../shared/rafts.js';
import { drawCrew } from '../art/crew.js';
import { drawRaft } from '../art/rafts.js';
import { drawIcon } from '../art/weapons.js';
import { drawCloud, drawIsland, drawSky, drawSun, drawWave } from '../art/world.js';
import { serverNow } from '../net/game.js';

const ratio = () => Math.min(window.devicePixelRatio || 1, 2.5);

/** A still drawing. `draw(ctx, w, h)` runs again only when `id` or the size changes. */
export function Art({ id, w, h, draw, className = '', label }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const k = ratio();
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    const ctx = canvas.getContext('2d');
    ctx.scale(k, k);
    draw(ctx, w, h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, w, h]);
  return <canvas ref={ref} className={`block shrink-0 ${className}`} style={{ width: w, height: h }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export function Portrait({ theme, slot = 0, size = 44, color, className = '' }) {
  return (
    <Art
      id={`${theme}:${slot}:${color}`}
      w={size}
      h={size}
      className={`rounded-lg ${className}`}
      draw={(ctx) => {
        ctx.fillStyle = color ?? '#bfe8ff';
        ctx.fillRect(0, 0, size, size);
        const k = size / 66;
        ctx.translate(size * 0.47, size * 1.24);
        ctx.scale(k, k);
        drawCrew(ctx, theme, slot, { mood: 'idle' });
      }}
    />
  );
}

export function RaftArt({ theme, tier, w, h, crew = true, className, label }) {
  return (
    <Art
      id={`${theme}:${tier}:${crew}`}
      w={w}
      h={h}
      className={className}
      label={label}
      draw={(ctx) => {
        const tall = [150, 165, 232, 292][tier];
        const k = Math.min(w / 226, h / tall);
        ctx.save();
        ctx.translate(w / 2, h - 16 * k);
        ctx.scale(k, k);
        drawRaft(ctx, theme, tier, 'back');
        if (crew) {
          raftLayout(theme, tier).crew.forEach((c, slot) => {
            ctx.save();
            ctx.translate(c.x, c.y);
            drawCrew(ctx, theme, slot, {});
            ctx.restore();
          });
        }
        if (tier) drawRaft(ctx, theme, tier, 'front');
        ctx.restore();
        drawWave(ctx, { w, h: h + 4, y: h - 14 * k, camX: 0, zoom: k, t: tier, length: 120, height: 4, speed: 1, color: '#2f93e2d9', crest: '#d9f3ff' });
      }}
    />
  );
}

export const WeaponIcon = ({ id, size = 40, className }) => <Art id={id} w={size} h={size} className={className} draw={(ctx) => drawIcon(ctx, id, size)} />;

const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  share: 'M12 15V4M7.5 8L12 3.5L16.5 8M6 12H5v8h14v-8h-1',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  check: 'M5 12.5l4.5 4.5L19 7',
  minus: 'M6 12h12',
  plus: 'M6 12h12M12 6v12',
  swap: 'M4 9h14l-4-4M20 15H6l4 4',
  aim: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11',
  zoom: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20M8 10.5h5M10.5 8v5',
  undo: 'M9 14L4 9l5-5M4 9h9a6 6 0 0 1 0 12h-3',
  back: 'M14 5l-7 7l7 7',
};
export const Icon = ({ name, size = 22, width = 2.8 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    <path d={PATHS[name]} />
  </svg>
);
export const Crown = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label="Host" className="shrink-0">
    <path d="M3 7l4.5 4L12 4l4.500 7L21 7l-2 12H5z" fill="#ffd22e" stroke="#1b2a41" strokeWidth="2.4" strokeLinejoin="round" />
  </svg>
);
export const Star = ({ on, size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
    <path d="M12 2.500l2.900 6.200l6.700.8l-5 4.600l1.400 6.700L12 17.500l-6 3.300l1.400-6.700l-5-4.600l6.700-.8z" fill={on ? '#ffd22e' : '#ffffff66'} stroke="#1b2a41" strokeWidth="2.300" strokeLinejoin="round" />
  </svg>
);

export const money = (n) => `$${Math.round(n)}`;

export function Pips({ count, max, color = '#43b52c', label }) {
  return (
    <span className="inline-flex gap-[3px]" role="img" aria-label={label}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="h-2.5 w-2.5 rounded-full border-2 border-ink" style={{ background: i < count ? color : '#fff' }} />
      ))}
    </span>
  );
}

export function Segmented({ options, value, onChange, disabled, label }) {
  return (
    <div className="flex rounded-[14px] border-[3px] border-ink bg-white p-[3px]" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          disabled={disabled}
          onClick={() => o.value !== value && onChange(o.value)}
          className={`min-h-11 min-w-0 flex-1 rounded-[9px] px-2 font-display text-base leading-none ${o.value === value ? 'bg-ink text-sun' : disabled ? 'text-muted' : 'text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Slides up from the bottom on phones and sits in the middle on larger screens. */
export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-ink/55 sm:items-center sm:p-6" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="panel rise safe-b flex max-h-[88dvh] w-full max-w-xl flex-col !rounded-b-none px-3 pt-2 sm:!rounded-b-[18px]">
        <div className="flex items-center justify-between gap-2 pb-2">
          <h2 className="pl-1 font-display text-2xl">{title}</h2>
          <button type="button" className="flex h-12 w-12 items-center justify-center" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="scroll min-h-0">{children}</div>
      </div>
    </div>
  );
}

/** Seconds left until a server timestamp, updated as they change. */
export function useSecondsLeft(endsAt) {
  const read = () => (endsAt == null ? null : Math.max(0, Math.ceil((endsAt - serverNow()) / 1000)));
  const [left, setLeft] = useState(read);
  useEffect(() => {
    setLeft(read());
    if (endsAt == null) return undefined;
    const timer = setInterval(() => setLeft(read()), 200);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt]);
  return left;
}

export function TimerBar({ endsAt, totalMs, className = '' }) {
  const left = useSecondsLeft(endsAt);
  const [start, setStart] = useState(null);
  useEffect(() => {
    // Restart from the server's clock whenever the tab comes back.
    const sync = () => !document.hidden && setStart({ key: `${endsAt}:${Date.now()}`, gone: totalMs - (endsAt - serverNow()) });
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [endsAt, totalMs]);
  if (endsAt == null || !start) return null;
  const urgent = left <= 5;
  return (
    <div className={`h-3.5 overflow-hidden rounded-full border-[2.5px] border-ink bg-ink/60 ${className}`} role="timer" aria-label={`${left} seconds left`}>
      <div key={start.key} className="h-full origin-left rounded-full" style={{ background: urgent ? '#ff5a3c' : '#ffd22e', animation: `drain ${totalMs}ms linear both`, animationDelay: `${-Math.max(0, start.gone)}ms` }} />
    </div>
  );
}

/** Sea and sky behind the menus. `rafts` puts two crews on the water, kept clear of `headroom` pixels at the top. */
export function Sea({ rafts, waterline = 0.5, headroom }) {
  const ref = useRef(null);
  const live = useRef({});
  live.current = { rafts, waterline, headroom };
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    let w = 0;
    let h = 0;
    let last = 0;
    let sprites = null;
    const size = new ResizeObserver(() => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * k;
      canvas.height = h * k;
      sprites = null;
      last = 0;
    });
    size.observe(canvas);
    const paint = (now) => {
      raf = requestAnimationFrame(paint);
      if (!w || (last && now - last < (calm ? 1000 : 30))) return;
      last = now;
      const t = calm ? 1 : now / 1000;
      const { rafts: list, waterline: level, headroom: top } = live.current;
      const y = h * (typeof level === 'function' ? level(w, h) : level);
      const zoom = Math.max(0.5, Math.min(1.5, w / 900, h / 560));
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawSky(ctx, w, h, y);
      drawSun(ctx, w * 0.86, 66 * zoom + 16, 34 * zoom);
      [[0.1, 0.16, 0], [0.55, 0.1, 1], [0.8, 0.34, 2], [0.32, 0.4, 1]].forEach(([x, up, kind], i) => {
        ctx.save();
        const span = w + 300;
        ctx.translate(((x * span + t * (4 + i * 2)) % span) - 150, y * up + 20);
        ctx.scale(zoom, zoom);
        drawCloud(ctx, kind);
        ctx.restore();
      });
      [[0.22, 0], [0.7, 1]].forEach(([x, kind]) => {
        ctx.save();
        ctx.translate(w * x, y - 10 * zoom);
        ctx.scale(zoom, zoom);
        drawIsland(ctx, kind);
        ctx.restore();
      });
      const wave = (o) => drawWave(ctx, { w, h, camX: 0, zoom, t, ...o, y: y + o.y * zoom });
      wave({ y: -11, length: 210, height: 5, speed: 0.9, color: '#4db4f2', crest: '#bfe8ff' });
      if (list) {
        const size2 = Math.min(1.35, w / 560, (y - (top?.(w, h) ?? 6)) / 300);
        sprites ??= list.map(({ theme, tier }) => {
          const c = document.createElement('canvas');
          c.width = 270 * size2 * k;
          c.height = 330 * size2 * k;
          const q = c.getContext('2d');
          q.scale(size2 * k, size2 * k);
          q.translate(135, 305);
          drawRaft(q, theme, tier, 'back');
          raftLayout(theme, tier).crew.forEach((p, slot) => {
            q.save();
            q.translate(p.x, p.y);
            drawCrew(q, theme, slot, { mood: slot ? 'idle' : 'cheer' });
            q.restore();
          });
          if (tier) drawRaft(q, theme, tier, 'front');
          return c;
        });
        sprites.forEach((c, i) => {
          ctx.save();
          ctx.translate(i ? w - Math.max(w * 0.13, 118 * size2) : Math.max(w * 0.13, 118 * size2), y + Math.sin(t * 1.5 + i * 2) * 4);
          ctx.rotate(Math.sin(t * 1.1 + i) * 0.014);
          ctx.scale(i ? -1 : 1, 1);
          ctx.drawImage(c, -135 * size2, -305 * size2, 270 * size2, 330 * size2);
          ctx.restore();
        });
      }
      wave({ y: 5, length: 150, height: 5, speed: 1.3, color: '#2f93e2d9', crest: '#d9f3ff' });
      wave({ y: 26, length: 230, height: 7, speed: -0.9, color: '#2380d2e6', crest: '#7cc6f5' });
      wave({ y: 64, length: 300, height: 8, speed: 0.7, color: '#1a6bbd', crest: '#4da3e4' });
    };
    raf = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}

/** Measured size of an element, for drawings that need real pixels. */
export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const read = () => setSize({ w: Math.floor(ref.current.clientWidth), h: Math.floor(ref.current.clientHeight) });
    const seen = new ResizeObserver(read);
    seen.observe(ref.current);
    read();
    return () => seen.disconnect();
  }, []);
  return [ref, size];
}

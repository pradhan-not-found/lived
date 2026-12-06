'use client';

import { useEffect, useState } from 'react';
import { type Mode, progress, shortDate } from './time';

/** Current time after mount (avoids a server/client mismatch), refreshed each 30 s. */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const COLS: Record<Mode, number> = { day: 6, month: 7, year: 15, life: 24 };

/** A dot grid as one SVG: passed dots, remaining dots and a breathing live dot. */
export function Dots({ mode, now, cols = COLS[mode], light = false }: { mode: Mode; now: Date | null; cols?: number; light?: boolean }) {
  const p = progress(mode, now ?? new Date(2026, 0, 1));
  const passed = now ? p.passed : 0;
  const rows = Math.ceil(p.total / cols);
  const pitch = 10;
  const r = mode === 'day' || mode === 'month' ? 3.3 : 3.1;
  const ink = light ? '#0a0a0b' : '#fff';
  const rest = light ? '#e6e6e9' : 'rgba(255, 255, 255, 0.16)';
  return (
    <svg viewBox={`0 0 ${cols * pitch} ${rows * pitch}`} className="dots" aria-hidden="true">
      {Array.from({ length: p.total }, (_, i) => (
        <circle
          key={i}
          cx={(i % cols) * pitch + pitch / 2}
          cy={Math.floor(i / cols) * pitch + pitch / 2}
          r={r}
          fill={i <= passed ? ink : rest}
          className={i === passed && now ? 'live' : undefined}
        />
      ))}
    </svg>
  );
}

function Status({ now }: { now: Date | null }) {
  const t = now ? `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}` : '9:41';
  return (
    <div className="status">
      <span>{t}</span>
      <span className="island" />
      <span className="sys">
        <i className="sig" />
        <i className="wifi" />
        <i className="bat" />
      </span>
    </div>
  );
}

export function Phone({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <div className="phone">
      <div className={`screen ${light ? 'screen-light' : ''}`}>{children}</div>
    </div>
  );
}

/** The app's main view, live. */
export function AppPhone({ mode, display = 'percent', light = false }: { mode: Mode; display?: 'percent' | 'count'; light?: boolean }) {
  const now = useNow();
  const p = progress(mode, now ?? new Date(2026, 0, 1));
  return (
    <Phone light={light}>
      <Status now={now} />
      <div className="app">
        <span className="more" aria-hidden="true">
          •••
        </span>
        <div className="app-head">
          <b>{now ? (display === 'percent' ? `${Math.floor(p.fraction * 100)}%` : p.left) : '–'}</b>
          <span>{p.caption}</span>
        </div>
        <div className={`app-grid app-grid-${mode}`}>
          <Dots mode={mode} now={now} light={light} />
        </div>
      </div>
    </Phone>
  );
}

/** Lock Screen with the inline widget above the clock. */
export function LockPhone() {
  const now = useNow();
  const p = progress('year', now ?? new Date(2026, 0, 1));
  const time = now ? `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}` : '9:41';
  const day = now ? shortDate(now).replace(',', '').split(' ').slice(0, 2).join(' ') : 'Mon 12';
  return (
    <Phone>
      <Status now={now} />
      <div className="lock">
        <p className="lock-line">
          {day}&nbsp;&nbsp;{Math.floor(p.fraction * 100)}% of the year passed
        </p>
        <p className="lock-time">{time}</p>
        <div className="lock-row">
          <div className="lock-ring" style={{ ['--p' as string]: p.fraction }}>
            <span>{Math.floor(p.fraction * 100)}</span>
          </div>
          <div className="lock-rect">
            <b>{Math.floor(p.fraction * 100)}%</b>
            <span>Year · {p.left}</span>
          </div>
        </div>
      </div>
    </Phone>
  );
}

/** Home Screen with a large widget. */
export function WidgetPhone() {
  const now = useNow();
  const p = progress('year', now ?? new Date(2026, 0, 1));
  return (
    <Phone>
      <Status now={now} />
      <div className="home">
        <div className="widget">
          <div className="widget-head">
            <b>{now ? `${Math.floor(p.fraction * 100)}%` : '–'}</b>
            <span>Year</span>
          </div>
          <Dots mode="year" now={now} cols={24} />
        </div>
        <div className="apps" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
    </Phone>
  );
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The hero: a Lock Screen with the Lived line above a tall clock and a dots widget in a glass shelf. */
export function HeroPhone() {
  const now = useNow();
  const p = progress('year', now ?? new Date(2026, 0, 1));
  const h = now ? now.getHours() % 12 || 12 : 9;
  const m = now ? String(now.getMinutes()).padStart(2, '0') : '41';
  return (
    <div className="phone hero-phone">
      <div className="screen hero-screen">
        <Status now={now} />
        <div className="hl">
          <p className="hl-date">{now ? `${DAYS[now.getDay()]} ${now.getDate()} · ${Math.floor(p.fraction * 100)}% of the year passed` : ' '}</p>
          <p className="hl-time">
            {h}:{m}
          </p>
        </div>
        <div className="hl-shelf">
          <div className="hl-head">
            <b>{now ? `${Math.floor(p.fraction * 100)}%` : '–'}</b>
            <span>{now ? p.left : ''}</span>
          </div>
          <Dots mode="year" now={now} cols={25} />
        </div>
        <span className="hl-btn hl-btn-l" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
            <path d="M8 2h8v3l-2 3v12a2 2 0 0 1-4 0V8L8 5z" />
          </svg>
        </span>
        <span className="hl-btn hl-btn-r" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
            <path d="M4 7h3l2-2h6l2 2h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm8 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
          </svg>
        </span>
        <span className="hl-home" aria-hidden="true" />
      </div>
    </div>
  );
}

/** "2026 · 93% lived" with a thin aura progress line, live. */
export function YearLine() {
  const now = useNow();
  const p = progress('year', now ?? new Date(2026, 0, 1));
  const pct = now ? Math.floor(p.fraction * 100) : 0;
  return (
    <div className="yl">
      <div className="yl-text">
        <span>{now ? now.getFullYear() : ' '}</span>
        <span>{now ? `${pct}% lived · ${p.left}` : ' '}</span>
      </div>
      <div className="yl-track">
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Interactive: switch the view and the % / # display like the app. */
export function Playground() {
  const [mode, setMode] = useState<Mode>('year');
  const [display, setDisplay] = useState<'percent' | 'count'>('percent');
  const [light, setLight] = useState(false);
  return (
    <div className="play">
      <div className="play-controls" role="group" aria-label="Try it">
        <div className="seg">
          {(['life', 'year', 'month', 'day'] as Mode[]).map((m) => (
            <button key={m} className={m === mode ? 'on' : ''} onClick={() => setMode(m)} aria-pressed={m === mode}>
              {m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
        <div className="seg">
          <button className={display === 'percent' ? 'on' : ''} onClick={() => setDisplay('percent')} aria-pressed={display === 'percent'}>
            %
          </button>
          <button className={display === 'count' ? 'on' : ''} onClick={() => setDisplay('count')} aria-pressed={display === 'count'}>
            #
          </button>
        </div>
        <div className="seg">
          <button className={!light ? 'on' : ''} onClick={() => setLight(false)} aria-pressed={!light}>
            Dark
          </button>
          <button className={light ? 'on' : ''} onClick={() => setLight(true)} aria-pressed={light}>
            Light
          </button>
        </div>
      </div>
      <div className="stage">
        <AppPhone mode={mode} display={display} light={light} />
      </div>
    </div>
  );
}

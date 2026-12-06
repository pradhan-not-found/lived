'use client';

import { useEffect, useState } from 'react';
import { HeroDots } from './GLEffects';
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

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The hero: a black Lock Screen with the year as dots and what is left below. */
export function HeroPhone() {
  const now = useNow();
  const p = progress('year', now ?? new Date(2026, 0, 1));
  const time = now ? `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}` : '9:41';
  const date = now ? `${DAYS[now.getDay()]} ${now.getDate()} ${MON[now.getMonth()]}` : '';
  const passed = now ? p.passed : -1;
  const cols = 15;
  const pitch = 10;
  const rows = Math.ceil(p.total / cols);
  return (
    <div className="phone hero-phone">
      <div className="screen hero-screen">
        <div className="status">
          <span />
          <span className="island" />
          <span className="sys">
            <i className="sig" />
            <i className="wifi" />
            <i className="bat" />
          </span>
        </div>
        <p className="hs-top">
          <b>{time}</b>
          <span>{date}</span>
        </p>
        <div className="hs-grid">
          <div className="hs-dots">
          <svg viewBox={`0 0 ${cols * pitch} ${rows * pitch}`} aria-hidden="true" overflow="visible">
            <defs>
              <filter id="hs-glow" x="-200%" y="-200%" width="500%" height="500%">
                <feGaussianBlur stdDeviation="2.4" />
              </filter>
            </defs>
            {Array.from({ length: p.total }, (_, i) => (
              <circle
                key={i}
                cx={(i % cols) * pitch + pitch / 2}
                cy={Math.floor(i / cols) * pitch + pitch / 2}
                r={3.3}
                fill={i <= passed ? '#fff' : '#262628'}
              />
            ))}
            {passed >= 0 && passed < p.total ? (
              <circle
                className="hs-halo"
                cx={(passed % cols) * pitch + pitch / 2}
                cy={Math.floor(passed / cols) * pitch + pitch / 2}
                r={5.2}
                fill="#fff"
                filter="url(#hs-glow)"
              />
            ) : null}
          </svg>
          <HeroDots cols={cols} total={p.total} passed={passed} />
          </div>
          <p className="hs-foot">
            {now ? (
              <>
                <span>{p.total - p.passed} days left</span>
                <i aria-hidden="true" />
                <b>{Math.floor(p.fraction * 100)}%</b>
              </>
            ) : (
              ' '
            )}
          </p>
        </div>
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

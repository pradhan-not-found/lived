import { HeroPhone } from '@/components/Live';

const REPO = 'https://github.com/pradhan-not-found/lived';
/** Straight to the APK of the newest release: the browser downloads it, no GitHub page in between. */
const ANDROID_URL = process.env.NEXT_PUBLIC_ANDROID_URL ?? `${REPO}/releases/latest/download/lived.apk`;

const APPLE =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';

/** The Lived mark: a white tile with three glossy dots in citron, stone and sky. */
const DOTS = [
  ['#B5AA17', '#E9DF4F'],
  ['#6E6B63', '#A29F96'],
  ['#2C8BC9', '#5DB5EC'],
];
function Mark({ size = 28, id = 'm' }: { size?: number; id?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="mark" aria-hidden="true">
      <defs>
        {DOTS.map(([dark, light], i) => (
          <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={dark} />
            <stop offset="1" stopColor={light} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}g`} cx=".5" cy=".28" r=".5">
          <stop offset="0" stopColor="#fff" stopOpacity=".32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x=".5" y=".5" width="99" height="99" rx="26" fill="#fff" stroke="#0b0b0f" strokeOpacity=".07" />
      {DOTS.map((_, i) => (
        <g key={i}>
          <circle cx={24 + i * 26} cy="51.5" r="10" fill="#0b0b0f" opacity=".07" />
          <circle cx={24 + i * 26} cy="50" r="10" fill={`url(#${id}${i})`} />
          <circle cx={24 + i * 26} cy="50" r="9.4" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth=".9" />
          <ellipse cx={24 + i * 26} cy="45.5" rx="6" ry="3.6" fill={`url(#${id}g)`} />
        </g>
      ))}
    </svg>
  );
}

export default function Home() {
  return (
    <div className="page">
      <header className="bar">
        <a href="#" className="brand">
          <Mark />
          Lived
        </a>
        <a href={`${REPO}/releases`} className="bar-link">
          Releases
        </a>
      </header>

      <main className="main">
        <section className="copy">
          <h1>
            Every dot{' '}
            <br />
            is a day{' '}
            <br />
            you lived.
          </h1>
          <div className="dls">
            <a className="dl" href={ANDROID_URL} download>
              <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
                <path d="M2 18.5a10 10 0 0 1 20 0z" />
                <path d="M6.2 9.6 4.4 6.6M17.8 9.6l1.8-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="7.6" cy="14.6" r="1.15" className="eye" />
                <circle cx="16.4" cy="14.6" r="1.15" className="eye" />
              </svg>
              Download for Android
            </a>
            <span className="dl dl-soon" aria-disabled="true">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
                <path d={APPLE} />
              </svg>
              iPhone &nbsp;·&nbsp; Coming soon
            </span>
          </div>
        </section>

        <section className="stage" aria-label="Lived on the Lock Screen">
          <HeroPhone />
        </section>
      </main>
    </div>
  );
}

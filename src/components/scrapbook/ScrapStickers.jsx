// Die-cut stickers for the scrapbook. Each draws in base page units and gets a white cut line from the stroke.
const CUT = { stroke: '#fff', strokeWidth: 5, strokeLinejoin: 'round', paintOrder: 'stroke' }

function Star() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 5l7.6 16.9 18.4 2-13.7 12.4 3.9 18.1L32 45.1 15.8 54.4l3.9-18.1L6 23.9l18.4-2z" fill="var(--color-primary)" {...CUT} />
      <path d="M27 18l-3 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

function Heart() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 55S7 40.5 7 23.5C7 14.8 13.6 9 21 9c5 0 8.8 2.6 11 6.4C34.2 11.6 38 9 43 9c7.4 0 14 5.8 14 14.5C57 40.5 32 55 32 55z" fill="var(--color-primary)" {...CUT} />
      <path d="M17 20c1-3 3-5 6-5.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.7" />
    </svg>
  )
}

function Smile() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 57S5 41.5 5 23C5 13.6 12.2 7 20.4 7c5.4 0 9.3 2.8 11.6 6.8C34.3 9.8 38.2 7 43.6 7 51.8 7 59 13.6 59 23c0 18.5-27 34-27 34z" fill="#c9d1ff" {...CUT} />
      <path d="M5 23c0 18.5 27 34 27 34s27-15.5 27-34" fill="none" stroke="var(--color-primary)" strokeWidth="2.5" />
      <circle cx="23" cy="25" r="2.6" fill="var(--color-primary)" />
      <circle cx="41" cy="25" r="2.6" fill="var(--color-primary)" />
      <path d="M21 35c6 3 16 3 22-1" stroke="var(--color-primary)" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  )
}

function Flower() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g {...CUT} fill="#fff" stroke="#fff">
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="32" cy="17" rx="9" ry="13" transform={`rotate(${a} 32 32)`} />)}
      </g>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="32" cy="17" rx="8" ry="12" transform={`rotate(${a} 32 32)`} fill="#e3e7ff" stroke="var(--color-primary)" strokeWidth="2" />
      ))}
      <circle cx="32" cy="32" r="7" fill="var(--color-primary)" />
    </svg>
  )
}

function Sparkle() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 4c2.5 15 6 19 22 28-16 9-19.5 13-22 28-2.5-15-6-19-22-28 16-9 19.5-13 22-28z" fill="var(--color-primary)" {...CUT} />
    </svg>
  )
}

function Koi() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 34c6-12 20-18 32-14 4 1 7 3 9 5l9-8-3 15 3 15-9-8c-2 2-5 4-9 5-12 4-26-2-32-10z" fill="#fff" {...CUT} />
      <path d="M8 34c6-12 20-18 32-14 4 1 7 3 9 5l9-8-3 15 3 15-9-8c-2 2-5 4-9 5-12 4-26-2-32-10z" fill="#fff" stroke="var(--color-primary)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M22 24c4 3 5 8 3 13M32 22c3 4 3 10 0 15" fill="none" stroke="var(--color-primary)" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
      <circle cx="15" cy="31" r="1.8" fill="var(--color-primary)" />
    </svg>
  )
}

function OkStamp() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="scrap-sticker-ink">
      <circle cx="32" cy="32" r="27" fill="none" stroke="var(--color-primary)" strokeWidth="3" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="var(--color-primary)" strokeWidth="1.2" strokeDasharray="2 3" />
      <text x="32" y="38" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="15" fontWeight="700" fill="var(--color-primary)">OK!</text>
    </svg>
  )
}

function Check() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="8" y="8" width="48" height="48" rx="12" fill="var(--color-primary)" {...CUT} />
      <path d="M20 33l8 8 16-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function NameLabel() {
  return <span className="scrap-sticker-label">lydia</span>
}

function Tape() {
  return <span className="scrap-tape scrap-tape--gingham scrap-sticker-tape" />
}

const ART = {
  star: Star,
  heart: Heart,
  smile: Smile,
  flower: Flower,
  sparkle: Sparkle,
  koi: Koi,
  ok: OkStamp,
  check: Check,
  label: NameLabel,
  tape: Tape,
}

export function StickerArt({ kind }) {
  const Art = ART[kind]
  return Art ? <Art /> : null
}

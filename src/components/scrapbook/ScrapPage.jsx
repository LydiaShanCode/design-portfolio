import { useContext } from 'react'
import { ArrowOutIcon, SoundIcon } from '../PlayIcons'
import ItemMedia from '../book/ItemMedia'
import { ITEMS, LAST_PAGE, itemPage, pad, pageAt } from '../../data/playBookPages'
import { StickerArt } from './ScrapStickers'
import { STICKER_SIZES } from '../../data/scrapStickers'
import { ScrapContext } from './ScrapContext'

// Deterministic jitter so every spread looks hand-placed but renders the same each time
function seeded(seed) {
  let t = seed * 9301 + 49297
  return (min, max) => {
    t = (t * 16807) % 2147483647
    return min + ((t % 10000) / 10000) * (max - min)
  }
}

function Barcode({ seed, width = 120, height = 30 }) {
  const rand = seeded(seed + 7)
  const bars = []
  let x = 0
  while (x < width) {
    const w = rand(0.8, 3.4)
    if (rand(0, 1) > 0.38) bars.push(<rect key={x} x={x} y="0" width={w} height={height} />)
    x += w + rand(0.6, 2.2)
  }
  return (
    <svg className="scrap-barcode" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <g fill="currentColor">{bars}</g>
    </svg>
  )
}

const at = (left, top, rotate, extra) => ({ left, top, transform: `rotate(${rotate}deg)`, ...extra })

const DECOR = ['star', 'heart', 'flower', 'sparkle', 'smile', 'check', 'koi', 'ok']
const POSTERS = ITEMS.map((item) => item.modalVideo?.poster).filter(Boolean)

function TextSpread({ item, number, live, sound, onToggleSound }) {
  const rand = seeded(number)
  const flip = number % 2 === 0
  const decor = DECOR[number % DECOR.length]
  const stop = (event) => event.stopPropagation()
  const actions = live && (item.href || item.sourceUrl || item.audio) && (
    <div className="scrap-actions">
      {item.audio && (
        <button
          type="button"
          className="scrap-action"
          aria-pressed={sound}
          onClick={(event) => {
            event.stopPropagation()
            onToggleSound()
          }}
          data-hoverable
        >
          <SoundIcon on={sound} />
          {sound ? 'Sound on' : 'Sound off'}
        </button>
      )}
      {(item.href || item.sourceUrl) && (
        <a
          className="scrap-action"
          href={item.href || item.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={stop}
          data-cursor-link-out=""
          data-hoverable
        >
          {item.href ? 'Open' : 'View original'}
          <ArrowOutIcon />
        </a>
      )}
    </div>
  )

  return (
    <>
      <div className="scrap-stub" style={at(flip ? 24 : 354, flip ? 232 : 214, flip ? rand(-7, -3) : rand(3, 7))}>
        <span className="scrap-stub-year">{item.year}</span>
        <span className="scrap-stub-label">Keep this stub</span>
      </div>
      <div className="scrap-ticket" style={at(flip ? 140 : 24, flip ? 60 : 42, flip ? rand(1.5, 4) : rand(-4, -1.5), { width: 300 })}>
        <span className="scrap-ticket-top">
          <span>Admit one</span>
          <span>No. {pad(number)}</span>
        </span>
        <h2 className="scrap-ticket-title">{item.title}</h2>
        <span className="scrap-ticket-foot">
          <span>{item.year}</span>
          <span>Playground</span>
        </span>
      </div>
      <span className="scrap-tape scrap-tape--vellum" style={at(flip ? 340 : 222, flip ? 52 : 36, rand(8, 16), { width: 92 })} />

      <div className="scrap-stamp" style={at(flip ? 34 : 318, flip ? 40 : 34, flip ? rand(-8, -3) : rand(3, 8))}>
        <span className="scrap-stamp-inner">
          <span className="scrap-stamp-value">{pad(number)}</span>
          <span className="scrap-stamp-label">{item.typeLabel}</span>
        </span>
      </div>

      <div className="scrap-note" style={at(flip ? 104 : 36, flip ? 262 : 236, rand(-1.6, 1.6), { width: 318 })}>
        {item.blurb && <p className="scrap-note-text">{item.blurb}</p>}
        {actions}
      </div>
      <span className="scrap-tape scrap-tape--gingham" style={at(flip ? 210 : 150, flip ? 246 : 218, rand(-6, -2), { width: 104 })} />

      <div className="scrap-label" style={at(flip ? 40 : 290, flip ? 496 : 488, flip ? rand(2, 5) : rand(-6, -2))}>
        <Barcode seed={number} />
        <span>PLAY-{String(number).padStart(4, '0')}</span>
      </div>
      <span className="scrap-dymo" style={at(flip ? 300 : 42, 530, rand(-3, 2))}>{item.typeLabel}</span>
      <div className="scrap-decor" style={at(flip ? 360 : 300, flip ? 420 : 420, rand(-14, 14), { width: STICKER_SIZES[decor] })}>
        <StickerArt kind={decor} />
      </div>
    </>
  )
}

function MediaSpread({ item, number, live, sound }) {
  const rand = seeded(number + 31)
  const portrait = item.portrait || item.type === 'koi'
  const frameW = portrait ? 272 : 384
  const left = (460 - frameW) / 2 + rand(-12, 12)
  const decor = DECOR[(number + 3) % DECOR.length]
  return (
    <>
      <span className="scrap-dymo" style={at(36, 38, rand(-3, 1))}>Fig. {pad(number)}</span>
      {number % 2 ? (
        <span className="scrap-gingham" style={at(left + frameW - 90, portrait ? 330 : 300, rand(6, 12), { width: 150, height: 130 })} />
      ) : (
        <span className="scrap-envelope" style={at(left - 40, portrait ? 300 : 290, rand(-10, -5), { width: 170, height: 120 })} />
      )}
      <figure className={`scrap-polaroid${portrait ? ' scrap-polaroid--portrait' : ''}`} style={at(left, portrait ? 92 : 118, rand(-3, 3), { width: frameW })}>
        <div className="scrap-polaroid-media">
          <ItemMedia item={item} live={live} sound={sound} />
        </div>
        <figcaption className="scrap-polaroid-caption">{item.title}, {item.year}</figcaption>
      </figure>
      <span className="scrap-tape scrap-tape--stripe" style={at(left - 18, portrait ? 80 : 106, rand(-34, -24), { width: 90 })} />
      <span className="scrap-tape scrap-tape--stripe" style={at(left + frameW - 70, portrait ? 80 : 106, rand(24, 34), { width: 90 })} />
      <div className="scrap-tag" style={at(portrait ? 22 : 40, portrait ? 300 : 432, rand(-14, -6))}>
        <svg className="scrap-tag-chain" viewBox="0 0 20 60" aria-hidden="true">
          <path d="M10 2v56" stroke="#b9bfd6" strokeWidth="3" strokeDasharray="3 2.4" strokeLinecap="round" />
        </svg>
        <span className="scrap-tag-no">No. {pad(number)}</span>
        <span className="scrap-tag-type">{item.typeLabel}</span>
        <Barcode seed={number + 90} width={70} height={16} />
      </div>
      <div className="scrap-decor" style={at(left + frameW - 34, portrait ? 470 : 418, rand(-16, 16), { width: STICKER_SIZES[decor] })}>
        <StickerArt kind={decor} />
      </div>
    </>
  )
}

function TitleSpread() {
  const clips = ITEMS.filter((item) => item.type === 'clip').length
  const toys = ITEMS.filter((item) => item.type === 'iframe' || item.type === 'shader-experiment').length
  const motion = ITEMS.length - clips - toys
  return (
    <>
      <div className="scrap-receipt" style={at(44, 50, -2.5, { width: 236 })}>
        <span className="scrap-receipt-head">Lydia&rsquo;s Playground</span>
        <span className="scrap-receipt-sub">small experiments, sketches, and playful artifacts</span>
        <span className="scrap-receipt-rule" />
        <span className="scrap-receipt-row"><span>Video sketches</span><span>{pad(clips)}</span></span>
        <span className="scrap-receipt-row"><span>Web toys</span><span>{pad(toys)}</span></span>
        <span className="scrap-receipt-row"><span>Animations</span><span>{pad(motion)}</span></span>
        <span className="scrap-receipt-rule" />
        <span className="scrap-receipt-row scrap-receipt-total"><span>Total</span><span>{ITEMS.length} pcs</span></span>
        <span className="scrap-receipt-row"><span>Dates</span><span>2025&ndash;2026</span></span>
        <Barcode seed={404} width={180} height={34} />
        <span className="scrap-receipt-sub">thank you for looking</span>
      </div>
      <span className="scrap-tape scrap-tape--gingham" style={at(120, 36, 3, { width: 110 })} />
      {POSTERS[0] && (
        <figure className="scrap-polaroid scrap-polaroid--small" style={at(262, 250, 6, { width: 170 })}>
          <div className="scrap-polaroid-media">
            <img src={POSTERS[0]} alt="" draggable="false" />
          </div>
          <figcaption className="scrap-polaroid-caption">the first one</figcaption>
        </figure>
      )}
      <span className="scrap-tape scrap-tape--vellum" style={at(312, 236, -8, { width: 80 })} />
      <span className="scrap-dymo" style={at(276, 520, 2)}>Playground</span>
      <div className="scrap-decor" style={at(392, 196, 12, { width: 56 })}><StickerArt kind="star" /></div>
    </>
  )
}

function ContentsSpread({ live, onJump }) {
  return (
    <>
      <div className="scrap-index" style={at(34, 30, -1.5, { width: 268 })}>
        <span className="scrap-index-title">Index</span>
        <ol className="scrap-index-list">
          {ITEMS.map((entry, i) => (
            <li key={entry.id}>
              <button
                type="button"
                className="scrap-index-row"
                tabIndex={live ? 0 : -1}
                onClick={(event) => {
                  event.stopPropagation()
                  onJump?.(i)
                }}
              >
                <span className="scrap-index-name">{entry.title}</span>
                <span className="scrap-index-page">/ {pad(itemPage(i))}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="scrap-card" style={at(306, 84, 5, { width: 128 })}>
        <span className="scrap-card-small">this book belongs to</span>
        <span className="scrap-card-name">Lydia</span>
      </div>
      <span className="scrap-tape scrap-tape--stripe" style={at(330, 70, -10, { width: 76 })} />
      <div className="scrap-decor" style={at(338, 300, -8, { width: 58 })}><StickerArt kind="ok" /></div>
      <div className="scrap-decor" style={at(360, 470, 10, { width: 66 })}><StickerArt kind="koi" /></div>
    </>
  )
}

function Cover({ back }) {
  return (
    <div className="scrap-plush">
      {!back && (
        <>
          <span className="scrap-ribbon scrap-ribbon--a" />
          <span className="scrap-ribbon scrap-ribbon--b" />
          <span className="scrap-charm" aria-hidden="true">
            <svg viewBox="0 0 40 64">
              <circle cx="20" cy="8" r="5.5" fill="none" stroke="#dfe3f2" strokeWidth="2.4" />
              <path d="M20 14v8" stroke="#dfe3f2" strokeWidth="2" />
              <path d="M20 58S4 48 4 36.5C4 30.7 8.3 27 13 27c3.2 0 5.6 1.7 7 4.1 1.4-2.4 3.8-4.1 7-4.1 4.7 0 9 3.7 9 9.5C36 48 20 58 20 58z" fill="#fff" stroke="#c7cde6" strokeWidth="1.6" />
              <path d="M11 35c.6-2 2-3.3 4-3.6" stroke="#c7cde6" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            </svg>
          </span>
        </>
      )}
      <span className={`scrap-woven${back ? ' scrap-woven--back' : ''}`}>{back ? 'fin.' : 'lydia\u2019s playground book'}</span>
    </div>
  )
}

function PlacedStickers({ index, live }) {
  const { stickers, selected } = useContext(ScrapContext)
  const list = stickers[index]
  if (!list?.length) return null
  return list.map((sticker) => (
    <div
      key={sticker.id}
      className={`scrap-sticker${live && selected === sticker.id ? ' is-selected' : ''}`}
      data-sticker-id={live ? sticker.id : undefined}
      data-sticker-page={live ? index : undefined}
      style={{
        left: sticker.x,
        top: sticker.y,
        width: STICKER_SIZES[sticker.kind] ?? 56,
        transform: `translate(-50%, -50%) rotate(${sticker.r}deg) scale(${sticker.s})`,
      }}
    >
      <StickerArt kind={sticker.kind} />
    </div>
  ))
}

// Scraps tucked between the pages, poking out of the book block. Laid out for the right-hand block and mirrored for the left.
const STUFFING = [
  { type: 'photo', poster: 18, x: 262, y: -42, w: 150, h: 112, r: 5 },
  { type: 'tape', variant: 'stripe', x: 64, y: -18, w: 96, r: -3 },
  { type: 'tape', variant: 'gingham', x: 420, y: 64, w: 76, r: -10 },
  { type: 'ticket', x: 402, y: 148, w: 84, h: 172, r: 4 },
  { type: 'envelope', x: 384, y: 336, w: 112, h: 150, r: -4 },
  { type: 'gingham', x: 326, y: 518, w: 132, h: 112, r: 9 },
  { type: 'photo', poster: 2, x: 148, y: 546, w: 140, h: 98, r: -4 },
]

const STUFFING_LEFT = [
  { type: 'photo', poster: 20, x: 70, y: -34, w: 128, h: 96, r: -4 },
  { type: 'tape', variant: 'vellum', x: 250, y: -16, w: 88, r: 4 },
  { type: 'card', x: -36, y: 90, w: 96, h: 130, r: -5 },
  { type: 'tape', variant: 'stripe', x: -40, y: 300, w: 80, r: 8 },
  { type: 'photo', poster: 15, x: -30, y: 380, w: 110, h: 150, r: 3 },
  { type: 'gingham', x: 30, y: 540, w: 120, h: 96, r: -7 },
  { type: 'ticket', x: 210, y: 556, w: 150, h: 60, r: 2 },
]

export function ScrapStuffing({ side, scale }) {
  const pieces = side === 'left' ? STUFFING_LEFT : STUFFING
  return (
    <div className="scrap-stuffing" style={{ transform: `translateZ(-1px) scale(${scale})` }} aria-hidden="true">
      {pieces.map((piece, i) => {
        const style = at(piece.x, piece.y, piece.r, { width: piece.w, height: piece.h })
        switch (piece.type) {
          case 'photo':
            return POSTERS.length ? (
              <span key={i} className="scrap-stuff-photo" style={style}>
                <img src={POSTERS[piece.poster % POSTERS.length]} alt="" draggable="false" />
              </span>
            ) : null
          case 'tape':
            return <span key={i} className={`scrap-tape scrap-tape--${piece.variant}`} style={style} />
          case 'ticket':
            return (
              <span key={i} className={`scrap-stuff-ticket${piece.h > piece.w ? ' is-vertical' : ''}`} style={style}>
                <span>Received</span>
              </span>
            )
          case 'envelope':
            return <span key={i} className="scrap-envelope" style={style} />
          case 'gingham':
            return <span key={i} className="scrap-gingham" style={style} />
          default:
            return <span key={i} className="scrap-stuff-card" style={style} />
        }
      })}
    </div>
  )
}

function ScrapPage({ index, side, live, scale, width, height, sound, onToggleSound, onJump }) {
  const page = pageAt(index)
  if (!page) return null
  const { kind, item, number } = page

  let body
  if (kind === 'cover' || kind === 'back') body = <Cover back={kind === 'back'} />
  else if (kind === 'title') body = <TitleSpread />
  else if (kind === 'contents') body = <ContentsSpread live={live} onJump={onJump} />
  else if (kind === 'text') body = <TextSpread item={item} number={number} live={live} sound={sound} onToggleSound={onToggleSound} />
  else body = <MediaSpread item={item} number={number} live={live} sound={sound} />

  const folio = index > 0 && index < LAST_PAGE
  return (
    <div className={`book-page book-page--${kind} book-page--${side} scrap-page`} style={{ width, height }}>
      <div className="book-page-inner" style={{ transform: `scale(${scale})` }}>
        {body}
        <PlacedStickers index={index} live={live} />
        {folio && <span className="book-folio">{index}</span>}
      </div>
    </div>
  )
}

export default ScrapPage

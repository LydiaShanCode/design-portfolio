import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowOutIcon, SoundIcon } from './PlayIcons'
import ItemMedia from './book/ItemMedia'
import { BASE_H, BASE_W, FIRST_ITEM_PAGE, ITEMS, LAST_PAGE, LAST_SPREAD, itemPage, pad, pageAt } from '../data/playBookPages'
import paperTexture from '../assets/cardboard texture blue.webp'
import ScrapPage, { ScrapStuffing } from './scrapbook/ScrapPage'
import { ScrapContext } from './scrapbook/ScrapContext'
import { StickerArt } from './scrapbook/ScrapStickers'
import { STICKER_SIZES } from '../data/scrapStickers'
import '../styles/play-book.css'
import '../styles/scrapbook.css'

// The turning leaf is a chain of hinged strips; bending them is what makes the paper curl
const STRIPS = 12
// Degrees of curl at mid-turn. Above ~57° the free edge would swing past flat before landing.
const BEND = 46
const TURN_MS = 680
const QUICK_TURN_MS = 360
const SINGLE_PAGE_QUERY = '(max-width: 767px)'
const PANEL_QUERY = '(min-width: 1100px)'
const SKINS = {
  flip: { tiltX: 24, tiltZ: -1.5 },
  scrapbook: { tiltX: 11, tiltZ: -0.8 },
}
const ZOOMS = [0.8, 1, 1.2, 1.4]
const STICKER_STORE = 'playground-scrapbook-stickers'

const STRIP_WEIGHTS = (() => {
  const total = ((STRIPS - 1) * STRIPS) / 2
  return Array.from({ length: STRIPS }, (_, i) => i / total)
})()

const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
const easeOut = (k) => 1 - (1 - k) ** 3
const clamp01 = (v) => Math.min(1, Math.max(0, v))

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Chromium hit-tests content inside the tilted 3D book unreliably (whole bands of a page go dead),
// so page links and buttons are pointer-events: none and resolved from their projected screen rects.
function actionAt(root, x, y) {
  if (!root) return null
  let best = null
  let bestDistance = Infinity
  for (const el of root.querySelectorAll('.book-slot .book-page a[href], .book-slot .book-page button')) {
    const r = el.getBoundingClientRect()
    if (x < r.left - 2 || x > r.right + 2 || y < r.top - 2 || y > r.bottom + 2) continue
    const distance = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2)
    if (distance < bestDistance) {
      best = el
      bestDistance = distance
    }
  }
  return best
}

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

// In spread mode a position is a spread (left page 2s-1, right page 2s); in single mode it is a page index
const restPages = (single, pos) => (single ? { right: pos } : { left: pos * 2 - 1, right: pos * 2 })

function turnPages(single, { from, to, dir }) {
  if (single) {
    return dir > 0
      ? { right: to, front: from, back: null }
      : { right: from, front: to, back: null }
  }
  return dir > 0
    ? { left: from * 2 - 1, right: to * 2, front: from * 2, back: to * 2 - 1 }
    : { left: to * 2 - 1, right: from * 2, front: to * 2, back: from * 2 - 1 }
}

function BookPage({ index, side, live, scale, width, height, sound, onToggleSound, onJump }) {
  const page = pageAt(index)
  if (!page) return null
  const { kind, item, number } = page
  const stop = (event) => event.stopPropagation()

  let body
  if (kind === 'cover' || kind === 'back') {
    body = kind === 'cover' ? (
      <>
        <span className="book-cover-eyebrow">Lydia</span>
        <h2 className="book-cover-title">Playground</h2>
        <p className="book-cover-sub">Small experiments, sketches, and playful artifacts</p>
        <span className="book-cover-foot">2025 — 2026</span>
      </>
    ) : (
      <span className="book-cover-foot book-cover-foot--back">Playground · Lydia</span>
    )
  } else if (kind === 'title') {
    body = (
      <div className="book-title-page">
        <h2 className="book-title-page-name">Playground</h2>
        <p className="book-title-page-sub">Small experiments, sketches, and playful artifacts.</p>
        <span className="book-title-page-by">{ITEMS.length} pieces · 2025 — 2026</span>
      </div>
    )
  } else if (kind === 'contents') {
    body = (
      <>
        <h2 className="book-contents-title">Contents</h2>
        <ol className="book-contents-list">
          {ITEMS.map((entry, i) => (
            <li key={entry.id}>
              <button
                type="button"
                className="book-contents-row"
                tabIndex={live ? 0 : -1}
                onClick={(event) => {
                  event.stopPropagation()
                  onJump?.(i)
                }}
              >
                <span className="book-contents-num">{pad(i + 1)}</span>
                <span className="book-contents-name">{entry.title}</span>
                <span className="book-contents-page">{itemPage(i)}</span>
              </button>
            </li>
          ))}
        </ol>
      </>
    )
  } else if (kind === 'text') {
    body = (
      <>
        <header className="book-running-head">
          <span>Playground</span>
          <span>No. {pad(number)}</span>
        </header>
        <div className="book-text">
          <span className="book-text-num">{pad(number)}</span>
          <h2 className="book-text-title">{item.title}</h2>
          <p className="book-text-meta">
            {item.year}
            {item.typeLabel && <><span aria-hidden="true"> · </span>{item.typeLabel}</>}
          </p>
          {item.blurb && <p className="book-text-blurb">{item.blurb}</p>}
          {live && (item.href || item.sourceUrl || item.audio) && (
            <div className="book-text-actions">
              {item.audio && (
                <button
                  type="button"
                  className="play-modal-try-link"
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
                  className="play-modal-try-link"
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
          )}
        </div>
      </>
    )
  } else {
    body = (
      <>
        <header className="book-running-head">
          <span>Fig. {pad(number)}</span>
          <span>{item.typeLabel}</span>
        </header>
        <figure className="book-figure">
          <div className="book-figure-media">
            <ItemMedia item={item} live={live} sound={sound} />
          </div>
          <figcaption className="book-figure-caption">{item.title}, {item.year}</figcaption>
        </figure>
      </>
    )
  }

  const folio = index > 0 && index < LAST_PAGE
  return (
    <div
      className={`book-page book-page--${kind} book-page--${side}`}
      style={{ width, height, '--paper': `url("${paperTexture}")` }}
    >
      <div className="book-page-inner" style={{ transform: `scale(${scale})` }}>
        {body}
        {folio && <span className="book-folio">{index}</span>}
      </div>
    </div>
  )
}

const sideOf = (single, index) => (single ? 'single' : index % 2 ? 'left' : 'right')

function Leaf({ Page, single, front, back, pageW, pageH, scale, stripRefs }) {
  const stripW = pageW / STRIPS
  const renderStrip = (i) => (
    <div
      key={i}
      ref={(el) => { stripRefs.current[i] = el }}
      className="book-leaf-strip"
      style={{ width: stripW, left: i === 0 ? 0 : stripW }}
    >
      <div className="book-leaf-face">
        <div className="book-leaf-slice" style={{ transform: `translateX(${-i * stripW}px)` }}>
          <Page index={front} side={sideOf(single, front)} scale={scale} width={pageW} height={pageH} />
        </div>
        <div className="book-leaf-shade book-leaf-shade--front" />
      </div>
      <div className="book-leaf-face book-leaf-face--back">
        <div className="book-leaf-slice" style={{ transform: `translateX(${-(STRIPS - 1 - i) * stripW}px)` }}>
          {back === null
            ? <div className="book-page book-page--blank" style={{ width: pageW, height: pageH, '--paper': `url("${paperTexture}")` }} />
            : <Page index={back} side={sideOf(single, back)} scale={scale} width={pageW} height={pageH} />}
        </div>
        <div className="book-leaf-shade book-leaf-shade--back" />
      </div>
      {i < STRIPS - 1 && renderStrip(i + 1)}
    </div>
  )
  return <div className="book-leaf" style={{ left: single ? 0 : pageW, height: pageH }}>{renderStrip(0)}</div>
}

function ArrowIcon({ dir }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d={dir < 0 ? 'M14.5 9h-11M7.5 4.5 3 9l4.5 4.5' : 'M3.5 9h11M10.5 4.5 15 9l-4.5 4.5'}
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PlayBook({ variant = 'flip' }) {
  const scrap = variant === 'scrapbook'
  const skin = SKINS[variant] ?? SKINS.flip
  const Page = scrap ? ScrapPage : BookPage
  const single = useMedia(SINGLE_PAGE_QUERY)
  const withPanel = useMedia(PANEL_QUERY)
  const stageRef = useRef(null)
  const bookRef = useRef(null)
  const stripRefs = useRef([])
  const leftShadowRef = useRef(null)
  const rightShadowRef = useRef(null)

  const [size, setSize] = useState({ w: 0, h: 0 })
  const [position, setPosition] = useState(0)
  const [turn, setTurn] = useState(null)
  const [sound, setSound] = useState(false)
  const [turned, setTurned] = useState(false)
  const [mode, setMode] = useState('turn')
  const [zoom, setZoom] = useState(1)
  const [stickers, setStickers] = useState(() => {
    if (!scrap) return {}
    try {
      return JSON.parse(localStorage.getItem(STICKER_STORE)) || {}
    } catch {
      return {}
    }
  })
  const [selected, setSelected] = useState(null)
  const [ghost, setGhost] = useState(null)

  const positionRef = useRef(0)
  const turnRef = useRef(null)
  const progressRef = useRef(0)
  const rafRef = useRef(0)
  const pendingRef = useRef(null)
  const dragRef = useRef(null)
  const hoverActionRef = useRef(null)
  const leftSlotRef = useRef(null)
  const rightSlotRef = useRef(null)
  const shiftRef = useRef(0)
  const tiltRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0 })
  const orbitRef = useRef({ x: 0, y: 0 })
  const ghostRef = useRef(null)
  const singleRef = useRef(single)

  const last = single ? LAST_PAGE : LAST_SPREAD

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ w: width, h: height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { pageW, pageH, scale, offsetX } = useMemo(() => {
    const panel = withPanel && !single && !scrap ? 280 : 0
    // The scrapbook leaves room around the block for the scraps poking out of it
    const marginW = scrap ? (single ? 90 : 220) : single ? 40 : 96
    const marginH = scrap ? (single ? 320 : 350) : single ? 280 : 250
    const availW = Math.max(size.w - panel - marginW, 200)
    const availH = Math.max(size.h - marginH, 240)
    const fromH = availH * (BASE_W / BASE_H)
    const w = Math.round(single ? Math.min(availW, fromH, 420) : Math.min(availW / 2, fromH, 520))
    return { pageW: w, pageH: Math.round(w * (BASE_H / BASE_W)), scale: w / BASE_W, offsetX: panel / 2 }
  }, [size, single, withPanel, scrap])

  const shiftFor = useCallback((pos) => {
    if (singleRef.current) return 0
    if (pos === 0) return -pageW / 2
    if (pos === LAST_SPREAD) return pageW / 2
    return 0
  }, [pageW])

  const writeBookTransform = useCallback(() => {
    const book = bookRef.current
    if (!book) return
    const { x, y } = tiltRef.current
    const tiltX = singleRef.current ? skin.tiltX * 0.55 : skin.tiltX
    book.style.transform = `rotateX(${tiltX + y}deg) rotateY(${x}deg) rotateZ(${skin.tiltZ}deg) translateX(${shiftRef.current}px)`
  }, [skin])

  const applyProgress = useCallback((p) => {
    const t = turnRef.current
    if (!t) return
    const e = t.dir > 0 ? p : 1 - p
    const bend = BEND * Math.sin(Math.PI * e)
    let angle = -180 * e
    stripRefs.current.forEach((el, i) => {
      if (!el) return
      const own = i === 0 ? angle : -bend * STRIP_WEIGHTS[i]
      if (i > 0) angle += own
      el.style.transform = i === 0 ? `translateZ(1px) rotateY(${own}deg)` : `rotateY(${own}deg)`
      const light = Math.abs(Math.sin((angle * Math.PI) / 180))
      el.style.setProperty('--shade-front', (light * 0.2).toFixed(3))
      el.style.setProperty('--shade-back', (light * 0.14).toFixed(3))
    })
    const cast = (Math.sin(Math.PI * e) * 0.5).toFixed(3)
    const shadowTarget = t.dir > 0 || singleRef.current ? rightShadowRef.current : leftShadowRef.current
    const otherShadow = shadowTarget === rightShadowRef.current ? leftShadowRef.current : rightShadowRef.current
    if (shadowTarget) shadowTarget.style.opacity = cast
    if (otherShadow) otherShadow.style.opacity = '0'
    shiftRef.current = shiftFor(t.from) + (shiftFor(t.to) - shiftFor(t.from)) * p
    writeBookTransform()
  }, [shiftFor, writeBookTransform])

  const finishTurn = useCallback((completed) => {
    const t = turnRef.current
    turnRef.current = null
    progressRef.current = 0
    if (completed && t) {
      positionRef.current = t.to
      setPosition(t.to)
      setSound(false)
    }
    shiftRef.current = shiftFor(positionRef.current)
    writeBookTransform()
    setTurn(null)
  }, [shiftFor, writeBookTransform])

  const animateTo = useCallback((target, duration, ease) => {
    cancelAnimationFrame(rafRef.current)
    const from = progressRef.current
    const start = performance.now()
    const step = (now) => {
      const k = duration ? Math.min(1, (now - start) / duration) : 1
      const p = from + (target - from) * ease(k)
      progressRef.current = p
      applyProgress(p)
      if (k < 1) rafRef.current = requestAnimationFrame(step)
      else finishTurn(target === 1)
    }
    rafRef.current = requestAnimationFrame(step)
  }, [applyProgress, finishTurn])

  const startTurn = useCallback((to, { drag = false, quick = false } = {}) => {
    const from = positionRef.current
    if (turnRef.current || to === from || to < 0 || to > (singleRef.current ? LAST_PAGE : LAST_SPREAD)) return false
    setTurned(true)
    if (prefersReducedMotion()) {
      positionRef.current = to
      setPosition(to)
      setSound(false)
      shiftRef.current = shiftFor(to)
      writeBookTransform()
      return true
    }
    const t = { from, to, dir: to > from ? 1 : -1, drag, duration: quick ? QUICK_TURN_MS : TURN_MS }
    turnRef.current = t
    progressRef.current = 0
    setTurn(t)
    return true
  }, [shiftFor, writeBookTransform])

  useLayoutEffect(() => {
    if (!turn) return
    applyProgress(progressRef.current)
    if (!turn.drag) animateTo(1, turn.duration, easeInOut)
  }, [turn, applyProgress, animateTo])

  const go = useCallback((dir) => {
    if (turnRef.current) {
      pendingRef.current = dir
      return
    }
    startTurn(positionRef.current + dir)
  }, [startTurn])

  useEffect(() => {
    if (turn || pendingRef.current === null) return
    const dir = pendingRef.current
    pendingRef.current = null
    startTurn(positionRef.current + dir, { quick: true })
  }, [turn, startTurn])

  const jumpToItem = useCallback((i) => {
    const page = itemPage(i)
    startTurn(singleRef.current ? page : (page + 1) / 2)
  }, [startTurn])

  useEffect(() => {
    if (singleRef.current === single) return
    cancelAnimationFrame(rafRef.current)
    turnRef.current = null
    setTurn(null)
    const pos = positionRef.current
    const next = single ? Math.min(Math.max(pos * 2, 0), LAST_PAGE) : Math.ceil(pos / 2)
    singleRef.current = single
    positionRef.current = next
    setPosition(next)
  }, [single])

  useLayoutEffect(() => {
    if (turnRef.current) return
    shiftRef.current = shiftFor(positionRef.current)
    writeBookTransform()
  }, [pageW, position, single, shiftFor, writeBookTransform])

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    cancelAnimationFrame(tiltRef.current.raf)
  }, [])

  const settleTilt = useCallback(() => {
    const tilt = tiltRef.current
    if (tilt.raf) return
    let last = performance.now()
    const step = (now) => {
      const k = 1 - 0.92 ** (Math.min(now - last, 64) / 16.7)
      last = now
      tilt.x += (tilt.tx - tilt.x) * k
      tilt.y += (tilt.ty - tilt.y) * k
      writeBookTransform()
      if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.01) {
        tilt.raf = requestAnimationFrame(step)
      } else {
        tilt.raf = 0
      }
    }
    tilt.raf = requestAnimationFrame(step)
  }, [writeBookTransform])

  const updateSticker = useCallback((page, id, patch) => {
    setStickers((all) => ({
      ...all,
      [page]: (all[page] ?? []).map((item) => (item.id === id ? { ...item, ...(typeof patch === 'function' ? patch(item) : patch) } : item)),
    }))
  }, [])

  const removeSticker = useCallback((page, id) => {
    setStickers((all) => ({ ...all, [page]: (all[page] ?? []).filter((item) => item.id !== id) }))
    setSelected(null)
  }, [])

  const restackSticker = (page, id, dir) => {
    setStickers((all) => {
      const list = [...(all[page] ?? [])]
      const i = list.findIndex((item) => item.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return all
      ;[list[i], list[j]] = [list[j], list[i]]
      return { ...all, [page]: list }
    })
  }

  const addSticker = useCallback((kind, page, x, y) => {
    const id = `${Date.now().toString(36)}${Math.round(Math.random() * 1e4)}`
    const r = Math.round(Math.random() * 28 - 14)
    setStickers((all) => ({ ...all, [page]: [...(all[page] ?? []), { id, kind, x, y, r, s: 1 }] }))
    setSelected({ page, id })
  }, [])

  useEffect(() => {
    if (!scrap) return
    try {
      localStorage.setItem(STICKER_STORE, JSON.stringify(stickers))
    } catch {
      // Private mode or full storage: stickers just won't persist
    }
  }, [scrap, stickers])

  useEffect(() => {
    if (!ghost) return
    const place = (event) => {
      if (ghostRef.current) ghostRef.current.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -50%) rotate(-6deg)`
    }
    const drop = (event) => {
      setGhost(null)
      const slot = slotAtRef.current(event.clientX, event.clientY)
      if (!slot) return
      const x = ((event.clientX - slot.rect.left) / slot.rect.width) * BASE_W
      const y = ((event.clientY - slot.rect.top) / slot.rect.height) * BASE_H
      addSticker(ghost.kind, slot.index, x, y)
    }
    const cancel = () => setGhost(null)
    window.addEventListener('pointermove', place)
    window.addEventListener('pointerup', drop)
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('pointermove', place)
      window.removeEventListener('pointerup', drop)
      window.removeEventListener('pointercancel', cancel)
    }
  }, [ghost, addSticker])

  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (selected && (event.key === 'Delete' || event.key === 'Backspace')) removeSticker(selected.page, selected.id)
      else if (selected && event.key === 'Escape') setSelected(null)
      else if (event.key === 'ArrowRight') go(1)
      else if (event.key === 'ArrowLeft') go(-1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, selected, removeSticker])

  const placeStickerFromKeyboard = (kind) => {
    const slot = slotAtRef.current
    const rect = (rightSlotRef.current ?? leftSlotRef.current)?.getBoundingClientRect()
    if (!rect) return
    const hit = slot(rect.left + rect.width / 2, rect.top + rect.height / 2)
    if (hit) addSticker(kind, hit.index, BASE_W * (0.3 + Math.random() * 0.4), BASE_H * (0.3 + Math.random() * 0.4))
  }

  const changeMode = (next) => {
    setMode(next)
    setSelected(null)
    stageRef.current?.classList.remove('is-over-page', 'is-over-sticker', 'is-over-action')
  }

  const resetView = () => {
    orbitRef.current = { x: 0, y: 0 }
    tiltRef.current.tx = 0
    tiltRef.current.ty = 0
    settleTilt()
    setZoom(1)
  }

  const closeBook = () => {
    if (turnRef.current || positionRef.current === 0) return
    startTurn(0)
  }

  const stepZoom = (dir) => {
    setZoom((current) => {
      const i = ZOOMS.indexOf(current)
      return ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + dir))]
    })
  }

  const setHoveredAction = (el) => {
    const prev = hoverActionRef.current
    if (prev === el) return
    prev?.classList.remove('is-hover', 'is-pressed')
    el?.classList.add('is-hover')
    hoverActionRef.current = el
    stageRef.current?.classList.toggle('is-over-action', !!el)
    window.dispatchEvent(new CustomEvent('cursor:retarget', { detail: el || stageRef.current }))
  }

  const onStagePointerMove = (event) => {
    const drag = dragRef.current
    if (drag?.orbit) {
      const orbit = orbitRef.current
      orbit.x = Math.max(-50, Math.min(50, drag.ox + (event.clientX - drag.x) * 0.25))
      orbit.y = Math.max(-28, Math.min(48, drag.oy - (event.clientY - drag.y) * 0.2))
      tiltRef.current.tx = orbit.x
      tiltRef.current.ty = orbit.y
      settleTilt()
      return
    }
    if (drag?.sticker) {
      const dx = (event.clientX - drag.x) * drag.k
      const dy = (event.clientY - drag.y) * drag.k
      if (!drag.moved && Math.hypot(dx, dy) < 3) return
      drag.moved = true
      drag.nx = drag.sx + dx
      drag.ny = drag.sy + dy
      drag.el.style.left = `${drag.nx}px`
      drag.el.style.top = `${drag.ny}px`
      return
    }
    if (drag?.action) {
      if (Math.abs(event.clientX - drag.x) > 8 || Math.abs(event.clientY - drag.y) > 8) {
        drag.action.classList.remove('is-pressed')
        dragRef.current = null
      }
      return
    }
    if (drag) {
      const dx = event.clientX - drag.x
      if (!drag.active) {
        if (Math.abs(dx) < 8) return
        const dir = single ? (dx < 0 ? 1 : -1) : drag.side === 'right' ? 1 : -1
        if ((dir > 0 && dx > 0) || (dir < 0 && dx < 0)) {
          dragRef.current = null
          return
        }
        if (!startTurn(positionRef.current + dir, { drag: true })) {
          dragRef.current = null
          return
        }
        drag.active = true
        drag.dir = dir
      }
      const p = clamp01((Math.abs(dx) - 8) / (pageW * (single ? 1.1 : 1.5)))
      drag.velocity = (event.clientX - drag.lastX) / Math.max(event.timeStamp - drag.lastT, 1)
      drag.lastX = event.clientX
      drag.lastT = event.timeStamp
      progressRef.current = p
      applyProgress(p)
      return
    }
    if (event.pointerType !== 'mouse' || mode === 'orbit') return
    const stage = stageRef.current
    stage?.classList.toggle('is-over-page', mode === 'turn' && !!slotAt(event.clientX, event.clientY))
    stage?.classList.toggle('is-over-sticker', mode === 'stick' && !!stickerAt(event.clientX, event.clientY))
    setHoveredAction(turnRef.current ? null : actionAt(stage, event.clientX, event.clientY))
    if (prefersReducedMotion()) return
    const rect = stage.getBoundingClientRect()
    tiltRef.current.tx = orbitRef.current.x + ((event.clientX - rect.left) / rect.width - 0.5) * 3
    tiltRef.current.ty = orbitRef.current.y - ((event.clientY - rect.top) / rect.height - 0.5) * 2
    settleTilt()
  }

  // Same hit-testing problem as actionAt: the page under the pointer is found from projected rects
  const slotAt = (x, y) => {
    let best = null
    let bestDistance = Infinity
    for (const [side, el, index] of [['left', leftSlotRef.current, view.left], ['right', rightSlotRef.current, view.right]]) {
      if (!el || !pageAt(index)) continue
      const rect = el.getBoundingClientRect()
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) continue
      const distance = Math.abs(x - (rect.left + rect.right) / 2)
      if (distance < bestDistance) {
        best = { side, rect, index }
        bestDistance = distance
      }
    }
    return best
  }
  const slotAtRef = useRef(slotAt)
  slotAtRef.current = slotAt

  const stickerAt = (x, y) => {
    let hit = null
    for (const el of stageRef.current?.querySelectorAll('.book-slot [data-sticker-id]') ?? []) {
      const r = el.getBoundingClientRect()
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) hit = el
    }
    return hit
  }

  const onStagePointerDown = (event) => {
    if (event.button !== 0) return
    const { clientX: x, clientY: y } = event
    if (mode === 'orbit') {
      event.currentTarget.setPointerCapture?.(event.pointerId)
      dragRef.current = { orbit: true, x, y, ox: orbitRef.current.x, oy: orbitRef.current.y }
      return
    }
    if (turnRef.current) return
    if (mode === 'stick') {
      const el = stickerAt(x, y)
      const page = Number(el?.dataset.stickerPage)
      const sticker = el && stickers[page]?.find((item) => item.id === el.dataset.stickerId)
      if (sticker) {
        event.currentTarget.setPointerCapture?.(event.pointerId)
        const slotRect = el.closest('.book-slot').getBoundingClientRect()
        setSelected({ page, id: sticker.id })
        dragRef.current = { sticker: { page, id: sticker.id }, el, x, y, sx: sticker.x, sy: sticker.y, k: BASE_W / slotRect.width }
        return
      }
    }
    const slot = slotAt(x, y)
    if (!slot) {
      if (mode === 'stick') setSelected(null)
      return
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const action = actionAt(stageRef.current, x, y)
    if (action) {
      action.classList.add('is-pressed')
      dragRef.current = { action, x, y }
      return
    }
    if (mode === 'stick') {
      setSelected(null)
      return
    }
    dragRef.current = {
      side: slot.side,
      x: event.clientX,
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
      active: false,
      tapX: event.clientX - slot.rect.left,
      tapW: slot.rect.width,
    }
  }

  const onPagePointerUp = () => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag || drag.orbit) return
    if (drag.sticker) {
      if (drag.moved) updateSticker(drag.sticker.page, drag.sticker.id, { x: drag.nx, y: drag.ny })
      return
    }
    if (drag.action) {
      drag.action.classList.remove('is-pressed')
      drag.action.click()
      return
    }
    if (!drag.active) {
      if (single) go(drag.tapX < drag.tapW * 0.3 ? -1 : 1)
      else go(drag.side === 'right' ? 1 : -1)
      return
    }
    const towards = drag.dir > 0 ? -drag.velocity : drag.velocity
    const complete = progressRef.current > 0.4 || towards > 0.45
    const remaining = complete ? 1 - progressRef.current : progressRef.current
    animateTo(complete ? 1 : 0, Math.max(160, TURN_MS * remaining), easeOut)
  }

  const onStagePointerLeave = () => {
    stageRef.current?.classList.remove('is-over-page')
    setHoveredAction(null)
    tiltRef.current.tx = orbitRef.current.x
    tiltRef.current.ty = orbitRef.current.y
    settleTilt()
  }

  const view = turn ? turnPages(single, turn) : restPages(single, position)
  const activeItem = (() => {
    const page = single ? position : position * 2 - 1
    if (page < FIRST_ITEM_PAGE || page > LAST_PAGE - 1) return -1
    return Math.floor((page - FIRST_ITEM_PAGE) / 2)
  })()

  // Page-block thickness under each side, a few hairlines deep
  const stack = (count, dir) => {
    const layers = Math.min(6, Math.ceil(count / 8))
    return Array.from({ length: layers }, (_, i) => {
      const d = i + 1
      return `${dir * d}px ${d}px 0 ${i % 2 ? 'var(--book-paper)' : 'var(--book-page-edge)'}`
    }).join(', ') || 'none'
  }
  const leftCount = single ? 0 : Math.max(position * 2 - 1, 0)
  const rightCount = single ? LAST_PAGE - position : LAST_PAGE - position * 2

  const pageProps = { scale, width: pageW, height: pageH, sound, onToggleSound: () => setSound((on) => !on), onJump: jumpToItem }

  const label = (() => {
    if (single) return position === 0 ? 'Cover' : position === LAST_PAGE ? 'Back' : `${position} / ${LAST_PAGE - 1}`
    if (position === 0) return 'Cover'
    if (position === LAST_SPREAD) return 'Back'
    return `${position * 2 - 1}–${Math.min(position * 2, LAST_PAGE - 1)} / ${LAST_PAGE - 1}`
  })()

  const slotDecor = (side, index) => scrap && pageAt(index) && (
    <>
      <ScrapStuffing side={side === 'left' ? 'left' : 'right'} scale={scale} />
      {index !== 0 && index !== LAST_PAGE && <div className={`scrap-board scrap-board--${side === 'left' ? 'left' : 'right'}`} aria-hidden="true" />}
    </>
  )

  const selectedSticker = selected && stickers[selected.page]?.find((item) => item.id === selected.id)
  const scrapContext = useMemo(() => ({ stickers, selected: selected?.id ?? null }), [stickers, selected])

  const hint = (() => {
    if (mode === 'stick') return 'Drag a sticker onto the page. Drag a placed one to move it.'
    if (mode === 'orbit') return 'Drag anywhere to turn the book around'
    if (position === 0) return single ? 'Tap the cover to open' : 'Drag the cover to open'
    return single ? 'Swipe or tap to turn' : 'Drag a page or use ← →'
  })()

  return (
    <section
      id="play"
      className={`book-view${single ? ' book-view--single' : ''}${scrap ? ' book-view--scrap' : ''}`}
      aria-roledescription={scrap ? 'scrapbook' : 'flip book'}
      aria-label="Playground"
    >
      {withPanel && !single && !scrap && (
        <nav className="book-panel" aria-label="Contents">
          <span className="book-panel-title">Contents</span>
          <ol className="book-panel-list">
            {ITEMS.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`book-panel-row${i === activeItem ? ' is-active' : ''}`}
                  aria-current={i === activeItem ? 'page' : undefined}
                  onClick={() => jumpToItem(i)}
                  data-hoverable
                >
                  <span className="book-panel-num">{pad(i + 1)}</span>
                  <span className="book-panel-name">{item.title}</span>
                  <span className="book-panel-page">{itemPage(i)}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {scrap && (
        <header className="scrap-header">
          <h1 className="scrap-title">Lydia&rsquo;s playground book</h1>
          {selectedSticker ? (
            <div className="scrap-toolbar" role="toolbar" aria-label="Selected sticker">
              <button type="button" className="scrap-text-button" onClick={() => updateSticker(selected.page, selected.id, (item) => ({ r: item.r - 15 }))}>↺ rotate</button>
              <button type="button" className="scrap-text-button" onClick={() => updateSticker(selected.page, selected.id, (item) => ({ r: item.r + 15 }))}>rotate ↻</button>
              <button type="button" className="scrap-text-button" onClick={() => updateSticker(selected.page, selected.id, (item) => ({ s: Math.max(0.4, item.s * 0.85) }))}>smaller</button>
              <button type="button" className="scrap-text-button" onClick={() => updateSticker(selected.page, selected.id, (item) => ({ s: Math.min(2.6, item.s * 1.18) }))}>larger</button>
              <button type="button" className="scrap-text-button" onClick={() => restackSticker(selected.page, selected.id, 1)}>forward</button>
              <button type="button" className="scrap-text-button" onClick={() => restackSticker(selected.page, selected.id, -1)}>backward</button>
              <button type="button" className="scrap-text-button" onClick={() => removeSticker(selected.page, selected.id)}>remove</button>
            </div>
          ) : (
            <p className="scrap-hint">{hint}</p>
          )}
        </header>
      )}

      <ScrapContext.Provider value={scrapContext}>
        <div
          ref={stageRef}
          className={`book-stage${scrap ? ` is-${mode}` : ''}`}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={onPagePointerUp}
          onPointerCancel={onPagePointerUp}
          onPointerLeave={onStagePointerLeave}
        >
          {pageW > 0 && (
            <div className="book-scene" style={{ transform: `translateX(${offsetX}px) scale(${zoom})` }}>
              <div
                ref={bookRef}
                className="book"
                style={{ width: single ? pageW : pageW * 2, height: pageH }}
              >
                {!single && (
                  <div
                    ref={leftSlotRef}
                    className="book-slot book-slot--left"
                    style={{ width: pageW, height: pageH, boxShadow: pageAt(view.left) ? stack(leftCount, -1) : 'none' }}
                  >
                    {pageAt(view.left) && <div className="book-floor-shadow" aria-hidden="true" />}
                    {slotDecor('left', view.left)}
                    <Page key={view.left} index={view.left} side="left" live {...pageProps} />
                    <div ref={leftShadowRef} className="book-slot-shadow book-slot-shadow--left" />
                  </div>
                )}
                <div
                  ref={rightSlotRef}
                  className="book-slot book-slot--right"
                  style={{ left: single ? 0 : pageW, width: pageW, height: pageH, boxShadow: pageAt(view.right) ? stack(rightCount, 1) : 'none' }}
                >
                  {pageAt(view.right) && <div className="book-floor-shadow" aria-hidden="true" />}
                  {slotDecor('right', view.right)}
                  <Page key={view.right} index={view.right} side={single ? 'single' : 'right'} live {...pageProps} />
                  <div ref={rightShadowRef} className="book-slot-shadow book-slot-shadow--right" />
                </div>
                {turn && (
                  <Leaf
                    Page={Page}
                    single={single}
                    front={view.front}
                    back={view.back}
                    pageW={pageW}
                    pageH={pageH}
                    scale={scale}
                    stripRefs={stripRefs}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </ScrapContext.Provider>

      {scrap ? (
        <>
          {mode === 'stick' && (
            <div className="scrap-tray" role="toolbar" aria-label="Stickers">
              {Object.keys(STICKER_SIZES).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className="scrap-tray-item"
                  aria-label={`Add ${kind} sticker`}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return
                    event.preventDefault()
                    setGhost({ kind, x: event.clientX, y: event.clientY })
                  }}
                  onClick={(event) => {
                    if (event.detail === 0) placeStickerFromKeyboard(kind)
                  }}
                >
                  <span><StickerArt kind={kind} /></span>
                </button>
              ))}
            </div>
          )}
          <nav className="scrap-modes" aria-label="Book controls">
            {['turn', 'stick', 'orbit'].map((name) => (
              <button key={name} type="button" className="scrap-text-button" aria-pressed={mode === name} onClick={() => changeMode(name)}>
                {name}
              </button>
            ))}
            <span className="scrap-modes-gap" aria-hidden="true" />
            <button type="button" className="scrap-text-button" aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => stepZoom(-1)}>−</button>
            <button type="button" className="scrap-text-button" aria-label="Zoom in" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => stepZoom(1)}>+</button>
            <span className="scrap-modes-gap" aria-hidden="true" />
            <button type="button" className="scrap-text-button" onClick={resetView}>front</button>
            <button type="button" className="scrap-text-button" disabled={position === 0 && !turn} onClick={closeBook}>close</button>
          </nav>
          {ghost && (
            <div
              ref={ghostRef}
              className="scrap-ghost"
              style={{ width: STICKER_SIZES[ghost.kind] * scale * zoom, transform: `translate(${ghost.x}px, ${ghost.y}px) translate(-50%, -50%) rotate(-6deg)` }}
              aria-hidden="true"
            >
              <StickerArt kind={ghost.kind} />
            </div>
          )}
          <span className="sr-only" aria-live="polite">{label}</span>
        </>
      ) : (
        <>
          <div className="book-controls" style={{ transform: `translateX(${offsetX}px)` }}>
            <button
              type="button"
              className="book-arrow"
              onClick={() => go(-1)}
              disabled={position === 0 && !turn}
              aria-label="Previous page"
              data-hoverable
            >
              <ArrowIcon dir={-1} />
            </button>
            <span className="book-count" aria-live="polite">{label}</span>
            <button
              type="button"
              className="book-arrow"
              onClick={() => go(1)}
              disabled={position === last && !turn}
              aria-label="Next page"
              data-hoverable
            >
              <ArrowIcon dir={1} />
            </button>
          </div>
          <p className={`book-hint${turned ? ' is-hidden' : ''}`} style={{ transform: `translateX(${offsetX}px)` }} aria-hidden="true">
            {single ? 'Swipe or tap to turn' : 'Drag a page or use ← →'}
          </p>
        </>
      )}
    </section>
  )
}

export default PlayBook

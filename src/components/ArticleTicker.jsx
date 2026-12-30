import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Tick length by distance from the focused tick, as a fraction of the full bar
const TAPER = [1, 0.76, 0.54, 0.38]
const REST = 0.23
const HEADING_REST = 0.38

function readBlocks(body, title) {
  let section = title
  const elements = [...body.children]
  return elements.map((element, i) => {
    const isHeading = element.tagName === 'H2'
    if (isHeading) section = element.textContent
    const source = isHeading ? elements[i + 1] : element
    return {
      element,
      isHeading,
      section,
      text: source?.textContent ?? '',
      image: source?.querySelector('img'),
    }
  })
}

/*
 * The reading line slides from the top of the viewport to the bottom as the article scrolls,
 * so the first and last blocks both get their turn whatever the screen height.
 */
function readingGeometry(body) {
  const rect = body.getBoundingClientRect()
  const start = rect.top + window.scrollY
  const range = Math.max(1, start + rect.height - window.innerHeight)
  return { range, slope: 1 + window.innerHeight / range }
}

/** One tick per block of the article in `bodyRef`: shows its length, your place, and a preview on hover. */
function ArticleTicker({ bodyRef, title }) {
  const [blocks, setBlocks] = useState([])
  const [active, setActive] = useState(0)
  const [peeked, setPeeked] = useState(null)
  const frame = useRef(0)

  useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const nextBlocks = readBlocks(body, title)
    setBlocks(nextBlocks)

    const update = () => {
      frame.current = 0
      const { range, slope } = readingGeometry(body)
      const line = Math.min(window.scrollY, range) * slope - window.scrollY
      const passed = nextBlocks.findLastIndex(({ element }) => element.getBoundingClientRect().top <= line + 1)
      setActive(Math.max(0, passed))
    }
    const schedule = () => {
      if (!frame.current) frame.current = requestAnimationFrame(update)
    }

    update()
    const observer = new ResizeObserver(schedule)
    observer.observe(body)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [bodyRef, title])

  const goTo = ({ element }) => {
    // On narrower screens the preview would cover the section it just jumped to
    setPeeked(null)
    const { slope } = readingGeometry(bodyRef.current)
    const top = element.getBoundingClientRect().top + window.scrollY
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: Math.ceil(top / slope), behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  if (!blocks.length) return null

  const focus = peeked ?? active
  const peek = blocks[peeked]

  return (
    <div className="article-ticker">
      <nav
        className="article-ticker-rail"
        style={{ '--count': blocks.length }}
        aria-label="Article sections"
        onPointerLeave={() => setPeeked(null)}
      >
        {blocks.map((block, i) => {
          const scale = TAPER[Math.abs(i - focus)] ?? (block.isHeading ? HEADING_REST : REST)
          return (
            <button
              key={i}
              type="button"
              className={`article-tick${i === active ? ' is-active' : ''}${i === peeked ? ' is-peeked' : ''}${block.isHeading ? ' is-heading' : ''}`}
              style={{ '--scale': scale }}
              onClick={() => goTo(block)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPeeked(i) }}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setPeeked(i) }}
              onBlur={() => setPeeked(null)}
              // Only headings are keyboard stops; tabbing through every paragraph would bury the article
              {...(block.isHeading ? { 'aria-label': block.section } : { tabIndex: -1, 'aria-hidden': true })}
              data-hoverable
            />
          )
        })}

        <AnimatePresence>
          {peek && (
            <motion.div
              className="article-peek"
              style={{ '--index': peeked }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              aria-hidden="true"
            >
              <p className="article-peek-title">{peek.section}</p>
              {peek.image
                ? <img src={peek.image.currentSrc || peek.image.src} alt="" className="article-peek-img" />
                : <p className="article-peek-text">{peek.text}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </div>
  )
}

export default ArticleTicker

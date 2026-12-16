import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import KoiFish from './KoiFish'
import TextScrub from './TextScrub'
import Video from './Video'
import IframePreview from './IframePreview'
import { ArrowOutIcon, SoundIcon } from './PlayIcons'
import { useDesignVersion } from './design-versions/DesignVersionProvider'
import { pinnedItem, postItems, restItems } from '../data/playItems'

const PlayBook = lazy(() => import('./PlayBook'))

const PLAY_VERSIONS = [
  { key: 'v1', label: 'Grid', note: 'Bento grid of cards; clips open in a modal' },
  { key: 'v2', label: 'Flip book', note: 'Every experiment is a spread in a 3D book you page through' },
  { key: 'v3', label: 'Scrapbook', note: 'A stuffed blue journal: collaged spreads, stickers to place, orbit and zoom' },
]

// Every row adds up to the 12-column grid: upright clips take the narrow slot, landscape ones the wide
function packRows(items) {
  const rows = []
  let i = 0
  while (i < items.length) {
    const [a, b, c] = items.slice(i, i + 3)
    if (!b) {
      rows.push({ ...a, size: 'full' })
      i += 1
    } else if (a.portrait && b.portrait && c) {
      rows.push({ ...a, size: 'small' }, { ...b, size: 'small' }, { ...c, size: 'small' })
      i += 3
    } else if (a.portrait === b.portrait) {
      rows.push({ ...a, size: 'wide' }, { ...b, size: 'wide' })
      i += 2
    } else {
      rows.push({ ...a, size: a.portrait ? 'small' : 'large' }, { ...b, size: b.portrait ? 'small' : 'large' })
      i += 2
    }
  }
  return rows
}

function PlayGrid() {
  const playItems = useMemo(() => [pinnedItem, ...packRows(postItems), ...restItems], [])
  const [activeItem, setActiveItem] = useState(null)
  const [soundOn, setSoundOn] = useState(false)

  useEffect(() => setSoundOn(false), [activeItem])

  const openHrefInNewTab = (url) => {
    const a = document.createElement('a')
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.click()
  }

  const handleCardClick = (item) => {
    if (item.type === 'iframe' && item.href) {
      openHrefInNewTab(item.href)
      return
    }
    setActiveItem(item)
  }

  useEffect(() => {
    if (!activeItem) {
      document.body.style.overflow = ''
      return
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setActiveItem(null)
      }
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeItem])

  const renderPreview = (item) => {
    switch (item.type) {
      case 'koi':
        return (
          <div className="play-card-koi">
            <KoiFish />
          </div>
        )
      case 'text-scrub':
        return (
          <div className="play-card-text-scrub">
            <TextScrub />
          </div>
        )
      case 'shader-experiment':
        return (
          <div className="play-card-video">
            <Video media={item.video} />
          </div>
        )
      case 'clip':
        return (
          <div className="play-card-video">
            <Video media={item.video} preload="none" />
          </div>
        )
      case 'image':
        return <img src={item.previewSrc} alt={item.title} />
      case 'video':
        return (
          <div className="play-placeholder">
            <span>{item.previewNote || 'Video preview'}</span>
          </div>
        )
      case 'code':
        return (
          <pre className="play-code-preview">
            <code>{item.previewCode}</code>
          </pre>
        )
      case 'iframe':
        return <IframePreview src={item.href} title={item.title} />
      case 'link':
        return (
          <div className="play-link-preview">
            <span>{item.href}</span>
          </div>
        )
      default:
        return null
    }
  }

  const renderModalContent = (item) => {
    switch (item.type) {
      case 'koi':
        return (
          <div className="play-modal-koi">
            <KoiFish />
          </div>
        )
      case 'text-scrub':
        return (
          <div className="play-modal-text-scrub">
            <TextScrub />
          </div>
        )
      case 'shader-experiment':
        return (
          <div className="play-modal-shader">
            <Video media={item.modalVideo} preload="auto" className="play-modal-video" />
          </div>
        )
      case 'clip':
        return (
          <div className="play-modal-shader">
            <Video
              media={item.modalVideo}
              preload="auto"
              muted={!soundOn}
              className="play-modal-video play-modal-video--clip"
            />
          </div>
        )
      case 'image':
        return <img src={item.fullSrc || item.previewSrc} alt={item.title} />
      case 'video':
        return (
          <div className="play-placeholder play-placeholder--modal">
            <span>{item.previewNote || 'MP4 goes here'}</span>
          </div>
        )
      case 'code':
        return (
          <pre className="play-code-full">
            <code>{item.code}</code>
          </pre>
        )
      case 'iframe':
        return (
          <div className="play-modal-iframe">
            <iframe
              src={item.href}
              title={item.title}
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        )
      case 'link':
        return (
          <div className="play-link-full">
            <p>Open the experiment in a new tab.</p>
            <a href={item.href} target="_blank" rel="noreferrer">
              {item.href}
            </a>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <section id="play" className="play-section">
      <div className="play-inner">
        <div className="play-grid">
          {playItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`play-card play-card--${item.size}`}
              onClick={() => handleCardClick(item)}
              aria-label={
                item.type === 'iframe' && item.href
                  ? `${item.title}, opens in a new tab`
                  : undefined
              }
              data-cursor-link-out={item.type === 'iframe' && item.href ? '' : undefined}
            >
              <div className="play-card-preview">{renderPreview(item)}</div>
              <div className="play-card-hover-badge">
                <span className="play-card-hover-badge-title">{item.title}</span>
                {item.year && <span className="play-card-hover-badge-year">{item.year}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>
      {activeItem && (
        <div className="play-modal" onClick={() => setActiveItem(null)}>
          <div className="play-modal-card" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="play-modal-close"
              onClick={() => setActiveItem(null)}
              aria-label="Close modal"
            >
              ✕
            </button>
            <div className="play-modal-body scrollbar-hide">
              <div className="play-modal-header">
                <div className="play-modal-title">
                  {activeItem.year && <span className="play-modal-title-year">{activeItem.year}</span>}
                  <span className="play-modal-title-name">
                    {activeItem.title}
                    {activeItem.typeLabel && <><span className="play-modal-title-dot">·</span>{activeItem.typeLabel}</>}
                  </span>
                </div>
                {activeItem.audio && (
                  <button
                    type="button"
                    className="play-modal-try-link"
                    onClick={() => setSoundOn((on) => !on)}
                    aria-pressed={soundOn}
                    data-hoverable
                  >
                    <SoundIcon on={soundOn} />
                    {soundOn ? 'Sound on' : 'Sound off'}
                  </button>
                )}
                {activeItem.sourceUrl && (
                  <a
                    className="play-modal-try-link"
                    href={activeItem.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor-link-out=""
                    data-hoverable
                  >
                    View original
                    <ArrowOutIcon />
                  </a>
                )}
              </div>
              <div className="play-modal-content">{renderModalContent(activeItem)}</div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function Play() {
  const version = useDesignVersion('playground-layout', PLAY_VERSIONS, { label: 'Playground' })
  if (version === 'v1') return <PlayGrid />
  return (
    <Suspense fallback={null}>
      <PlayBook variant={version === 'v3' ? 'scrapbook' : 'flip'} />
    </Suspense>
  )
}

export default Play

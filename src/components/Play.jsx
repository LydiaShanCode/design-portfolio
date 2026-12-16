import { useEffect, useMemo, useRef, useState } from 'react'
import KoiFish from './KoiFish'
import TextScrub from './TextScrub'
import Video from './Video'
import { getVideo } from '../data/media'
import { afterLoadIdle } from '../lib/afterLoad'
import playgroundPosts from '../data/playground-posts.json'

const SHADER_SOURCE = 'Playground-page/shader-experiment-one/Shader-experiment-one.mov'
const POSTS_DIR = 'Playground-page/posts'

const postItems = playgroundPosts.posts
  .filter((post) => !post.hidden && post.card && post.hero)
  .map((post) => {
    const file = `${POSTS_DIR}/${post.id}.mp4`
    return {
      id: `post-${post.id}`,
      title: post.title,
      year: post.postedAt.slice(0, 4),
      type: 'clip',
      typeLabel: post.typeLabel,
      video: getVideo(file, 'card', post),
      modalVideo: getVideo(file, 'hero', post),
      audio: Boolean(post.audio),
      sourceUrl: `https://x.com/${playgroundPosts.username}/status/${post.id}`,
      portrait: post.card.height / post.card.width > 0.9,
    }
  })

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

function SoundIcon({ on }) {
  return (
    <svg className={`play-sound-icon${on ? ' is-on' : ''}`} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5z" fill="currentColor" />
      <path className="play-sound-icon-wave" d="M10.4 5.6a3.4 3.4 0 0 1 0 4.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path className="play-sound-icon-wave play-sound-icon-wave--outer" d="M12.3 3.8a6 6 0 0 1 0 8.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path className="play-sound-icon-slash" d="M10.5 5.5l4 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function ArrowOutIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Embedded apps fall apart at phone widths (and iOS sizes iframes inconsistently),
// so narrow cards render the iframe at this width and scale it down as a thumbnail.
const IFRAME_MIN_WIDTH = 720

function IframePreview({ src, title }) {
  const wrapRef = useRef(null)
  const [frame, setFrame] = useState(null)
  // Third-party apps (audio, WebGL runtimes) would otherwise compete with the page's own first paint
  const [mounted, setMounted] = useState(false)

  useEffect(() => afterLoadIdle(() => setMounted(true)), [])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (!width || width >= IFRAME_MIN_WIDTH) {
        setFrame(null)
        return
      }
      const scale = width / IFRAME_MIN_WIDTH
      setFrame({ scale, height: height / scale })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapRef} className="play-card-iframe">
      {mounted && (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin"
          style={frame ? {
            width: IFRAME_MIN_WIDTH,
            height: frame.height,
            transform: `scale(${frame.scale})`,
          } : undefined}
        />
      )}
    </div>
  )
}

function Play() {
  const playItems = useMemo(() => {
    const [pinned, ...rest] = [
      {
        id: 'listening-room',
        title: 'Listening Room',
        year: '2026',
        type: 'iframe',
        size: 'full',
        typeLabel: 'Three.js Experiment',
        href: 'https://chute-tint-71818613.figma.site/',
      },
      {
        id: 'dj-simulator',
        title: 'DJ Simulator',
        year: '2026',
        type: 'iframe',
        size: 'large',
        typeLabel: 'Interactive',
        href: 'https://djae.vercel.app/',
      },
      {
        id: 'shader-experiment',
        title: 'Shader Experiment One',
        year: '2026',
        type: 'shader-experiment',
        size: 'small',
        typeLabel: 'Shader',
        href: 'https://shush-manage-12467479.figma.site/',
        video: getVideo(SHADER_SOURCE, 'card'),
        modalVideo: getVideo(SHADER_SOURCE, 'hero'),
      },
      {
        id: 'text-scrub',
        title: 'Text Scrub Animation',
        year: '2025',
        type: 'text-scrub',
        size: 'wide',
        typeLabel: 'Interaction',
        previewNote: 'Hover reveal',
      },
      {
        id: 'koi',
        title: 'Koi Fish',
        year: '2025',
        type: 'koi',
        size: 'tall',
        typeLabel: 'Animation',
        previewNote: 'ASCII fish',
      },
    ]
    return [pinned, ...packRows(postItems), ...rest]
  }, [])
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
          {playItems.map((item, index) => (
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

export default Play

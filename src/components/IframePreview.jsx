import { useEffect, useRef, useState } from 'react'
import { afterLoadIdle } from '../lib/afterLoad'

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

export default IframePreview

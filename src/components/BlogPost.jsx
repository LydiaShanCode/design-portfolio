import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Markdown from 'react-markdown'
import ArticleTicker from './ArticleTicker'
import Lightbox from './Lightbox'
import Picture from './Picture'
import blogPosts, { resolveBlogImage } from '../data/blogPosts'
import { largestUrl } from '../data/projectAssets'
import { usePageTitle } from '../hooks/usePageTitle'

const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
)

function Figure({ image, placeholder, alt = '', caption, priority, onZoom }) {
  return (
    <figure className="blog-figure">
      <button
        type="button"
        className="blog-figure-zoom"
        onClick={() => onZoom({ src: largestUrl(image), alt })}
        aria-label={alt ? `Enlarge image: ${alt}` : 'Enlarge image'}
        data-hoverable
      >
        <Picture image={image} placeholder={placeholder} sizes="(min-width: 600px) 540px, 100vw" alt={alt} priority={priority} className="blog-figure-img" />
      </button>
      {caption && <figcaption className="blog-caption">{caption}</figcaption>}
    </figure>
  )
}

const isLoneImage = (node) => {
  const children = node?.children?.filter((child) => child.type !== 'text' || child.value.trim())
  return children?.length === 1 && children[0].tagName === 'img'
}

function buildMarkdownComponents(slug, onZoom) {
  return {
    // Markdown wraps images in <p>, which can't legally hold a <figure>
    p({ node, children }) {
      return isLoneImage(node) ? <>{children}</> : <p>{children}</p>
    },
    img({ src, alt, title }) {
      return <Figure {...resolveBlogImage(slug, src)} alt={alt} caption={title} onZoom={onZoom} />
    },
    a({ href, children }) {
      if (href?.startsWith('/')) return <Link to={href} className="blog-link" data-hoverable>{children}</Link>
      return <a href={href} target="_blank" rel="noopener noreferrer" className="blog-link" data-hoverable>{children}</a>
    },
  }
}

function BlogPost() {
  const { slug } = useParams()
  const post = blogPosts.find((item) => item.slug === slug)
  const bodyRef = useRef(null)
  const [zoomed, setZoomed] = useState(null)
  const closeZoom = useCallback(() => setZoomed(null), [])
  const components = useMemo(() => buildMarkdownComponents(slug, setZoomed), [slug])
  usePageTitle(post?.title)

  if (!post) {
    return (
      <main className="blog-page">
        <div className="blog-column">
          <p>Post not found. <Link to="/blog" className="blog-link" data-hoverable>See all posts</Link></p>
        </div>
      </main>
    )
  }

  return (
    <>
      <AnimatePresence>
        {zoomed && <Lightbox {...zoomed} onClose={closeZoom} />}
      </AnimatePresence>
      <main className="blog-page">
        <ArticleTicker key={slug} bodyRef={bodyRef} title={post.title} />
        <article className="blog-column">
          <header className="blog-post-header">
            <h1 className="blog-post-title">{post.title}</h1>
            <time dateTime={post.date} className="blog-date">{post.dateLabel}</time>
          </header>
          <div ref={bodyRef} className="blog-prose">
            {post.cover && <Figure {...post.cover} alt={post.coverAlt} priority onZoom={setZoomed} />}
            <Markdown components={components}>{post.content}</Markdown>
          </div>
          {post.xUrl && (
            <a href={post.xUrl} target="_blank" rel="noopener noreferrer" className="blog-x-button" data-hoverable>
              <XIcon />
              View on X
            </a>
          )}
        </article>
      </main>
    </>
  )
}

export default BlogPost

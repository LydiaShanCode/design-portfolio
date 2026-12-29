import { useCallback, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Markdown from 'react-markdown'
import Lightbox from './Lightbox'
import Picture from './Picture'
import blogPosts, { resolveBlogImage } from '../data/blogPosts'
import { largestUrl } from '../data/projectAssets'
import { usePageTitle } from '../hooks/usePageTitle'

const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
)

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
    img({ src, alt }) {
      const { image, placeholder } = resolveBlogImage(slug, src)
      return (
        <figure className="blog-figure">
          <button
            type="button"
            className="blog-figure-zoom"
            onClick={() => onZoom({ src: largestUrl(image), alt })}
            aria-label={`Enlarge image: ${alt}`}
            data-hoverable
          >
            <Picture image={image} placeholder={placeholder} sizes="(min-width: 960px) 880px, 100vw" alt={alt} className="blog-figure-img" />
          </button>
        </figure>
      )
    },
    a({ href, children }) {
      return <a href={href} target="_blank" rel="noopener noreferrer" className="blog-link" data-hoverable>{children}</a>
    },
  }
}

function BlogPost() {
  const { slug } = useParams()
  const post = blogPosts.find((item) => item.slug === slug)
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
        <article className="blog-post">
          <header className="blog-column blog-post-header">
            <time dateTime={post.date} className="blog-date">{post.dateLabel}</time>
            <h1 className="blog-post-title">{post.title}</h1>
          </header>
          <Picture {...post.cover} alt={post.coverAlt} sizes="(min-width: 1200px) 1040px, 100vw" priority className="blog-post-cover" />
          <div className="blog-column blog-prose">
            <Markdown components={components}>{post.content}</Markdown>
          </div>
          {post.xUrl && (
            <div className="blog-column">
              <a href={post.xUrl} target="_blank" rel="noopener noreferrer" className="blog-x-button" data-hoverable>
                <XIcon />
                View on X
              </a>
            </div>
          )}
        </article>
      </main>
    </>
  )
}

export default BlogPost

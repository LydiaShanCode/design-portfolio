import { Link } from 'react-router-dom'
import Picture from './Picture'
import blogPosts from '../data/blogPosts'
import { usePageTitle } from '../hooks/usePageTitle'

function Blog() {
  usePageTitle('Blog')

  return (
    <main className="blog-page">
      <div className="blog-index">
        <h1 className="blog-index-title">Blog</h1>
        <ul className="blog-list">
          {blogPosts.map((post, i) => (
            <li key={post.slug}>
              <Link to={`/blog/${post.slug}`} className="blog-card" data-hoverable>
                <div className="blog-card-media">
                  <Picture {...post.cover} sizes="(min-width: 1024px) 600px, 100vw" priority={i === 0} className="blog-card-img" />
                </div>
                <div className="blog-card-text">
                  <time dateTime={post.date} className="blog-date">{post.dateLabel}</time>
                  <h2 className="blog-card-title">{post.title}</h2>
                  <p className="blog-card-description">{post.description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

export default Blog

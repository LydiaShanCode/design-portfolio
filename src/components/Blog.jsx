import { Link } from 'react-router-dom'
import blogPosts from '../data/blogPosts'
import { usePageTitle } from '../hooks/usePageTitle'

function Blog() {
  usePageTitle('Blog')

  return (
    <main className="blog-page">
      <div className="blog-column">
        <h1 className="blog-index-title">Blog</h1>
        <ul className="blog-list">
          {blogPosts.map((post) => (
            <li key={post.slug}>
              <Link to={`/blog/${post.slug}`} className="blog-row" data-hoverable>
                <span>{post.title}</span>
                <time dateTime={post.date} className="blog-date">{post.dateLabel}</time>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

export default Blog

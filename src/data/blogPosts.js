import { parseFrontmatter } from '../lib/frontmatter'

const markdown = import.meta.glob('../assets/blog/*/post.md', { query: '?raw', import: 'default', eager: true })
const images = import.meta.glob('../assets/blog/*/*.{png,jpg,jpeg}', {
  eager: true, import: 'default', query: { responsive: '' },
})
const placeholders = import.meta.glob('../assets/blog/*/*.{png,jpg,jpeg}', {
  eager: true, import: 'default', query: { lqip: '' },
})

/** Resolves a `./relative` image path inside a post folder. */
export function resolveBlogImage(slug, src = '') {
  const key = `../assets/blog/${slug}/${decodeURIComponent(src.replace(/^\.\//, ''))}`
  return { image: images[key] || src, placeholder: placeholders[key] }
}

// Dates are calendar days, so format in UTC to keep them from shifting by timezone
const formatDate = (date) => new Date(date).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
})

const blogPosts = Object.entries(markdown)
  .map(([file, raw]) => {
    const slug = file.split('/').at(-2)
    const { data, content } = parseFrontmatter(raw)
    return {
      ...data,
      slug,
      content: content.replace(/<!--[\s\S]*?-->/g, '').trim(),
      dateLabel: formatDate(data.date),
      cover: data.cover && resolveBlogImage(slug, data.cover),
    }
  })
  .sort((a, b) => b.date.localeCompare(a.date))

export default blogPosts

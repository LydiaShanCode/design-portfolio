/* eslint-env node */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { parseFrontmatter } from '../src/lib/frontmatter.js'

const SITE = 'https://www.lydiashan.com'
const POSTS = path.resolve('src/assets/blog')
const OG_SIZE = { width: 1200, height: 630 }

const escapeHtml = (text) => String(text)
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function withMeta(html, { type, url, title, description, image, imageAlt }) {
  const meta = {
    description,
    'og:type': type,
    'og:url': url,
    'og:title': title,
    'og:description': description,
    'twitter:title': title,
    'twitter:description': description,
    ...(image && {
      'og:image': image,
      'og:image:type': 'image/jpeg',
      'og:image:alt': imageAlt,
      'twitter:image': image,
    }),
  }
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)} — Lydia Shan</title>`)
  // The homepage video would play over the post's own cover
  if (image) out = out.replace(/\s*<meta property="og:video[^>]*>/g, '')
  for (const [key, value] of Object.entries(meta)) {
    const tag = new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*(")`)
    if (!tag.test(out)) throw new Error(`index.html has no "${key}" meta tag to replace`)
    out = out.replace(tag, (_, open, close) => `${open}${escapeHtml(value)}${close}`)
  }
  return out
}

// Link-preview crawlers don't run JS, so each blog route gets a copy of index.html with its own meta tags
export function blogSharePages() {
  let outDir
  return {
    name: 'blog-share-pages',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const html = await readFile(path.join(outDir, 'index.html'), 'utf8')
      const writePage = async (route, meta) => {
        const dir = path.join(outDir, route)
        await mkdir(dir, { recursive: true })
        await writeFile(path.join(dir, 'index.html'), withMeta(html, { ...meta, url: `${SITE}/${route}` }))
      }

      await writePage('blog', {
        type: 'website',
        title: 'Blog',
        description: 'Writing by Lydia Shan, a product designer.',
      })

      const slugs = (await readdir(POSTS, { withFileTypes: true })).filter((entry) => entry.isDirectory())
      for (const { name: slug } of slugs) {
        const { data } = parseFrontmatter(await readFile(path.join(POSTS, slug, 'post.md'), 'utf8'))
        await writePage(`blog/${slug}`, {
          type: 'article',
          title: data.title,
          description: data.description,
          ...(data.cover && { image: `${SITE}/blog/${slug}/og.jpg`, imageAlt: data.coverAlt ?? data.title }),
        })
        if (!data.cover) continue
        await sharp(path.join(POSTS, slug, data.cover))
          .resize({ ...OG_SIZE, fit: 'cover' })
          .jpeg({ quality: 82 })
          .toFile(path.join(outDir, 'blog', slug, 'og.jpg'))
      }
    },
  }
}

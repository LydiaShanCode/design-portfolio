#!/usr/bin/env node
/* eslint-env node */
// Starts a blog post from src/assets/blog/_post-template.md:
//   npm run blog:new "Your post title"
import fs from 'node:fs'
import path from 'node:path'

const BLOG = path.resolve('src/assets/blog')

const title = process.argv.slice(2).join(' ').trim()
const slug = title
  .normalize('NFKD')
  .toLowerCase()
  .replace(/[\u0300-\u036f'’]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')

if (!slug) {
  console.error('Usage: npm run blog:new "Your post title"')
  process.exit(1)
}

const file = path.join(BLOG, slug, 'post.md')
if (fs.existsSync(file)) {
  console.error(`${path.relative(process.cwd(), file)} already exists`)
  process.exit(1)
}

const now = new Date()
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const post = fs.readFileSync(path.join(BLOG, '_post-template.md'), 'utf8')
  .replace(/^title: .*$/m, () => `title: ${JSON.stringify(title)}`)
  .replace(/^date: .*$/m, () => `date: "${today}"`)

fs.mkdirSync(path.dirname(file), { recursive: true })
fs.writeFileSync(file, post)
console.log(`${path.relative(process.cwd(), file)}  →  /blog/${slug}`)

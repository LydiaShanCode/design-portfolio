#!/usr/bin/env node
/* eslint-env node */
// Adds every new X post with a video to the Playground: encodes it like the rest of the
// site's media (card loop, modal clip, poster) and records it in src/data/playground-posts.json.
// Already-listed posts are never touched, so hand edits to titles, labels and `hidden` stick.
//   X_BEARER_TOKEN=... npm run posts:sync
//   node scripts/sync-x-videos.mjs --from-file response.json   (a saved GET /2/users/:id/tweets response)
// Requires ffmpeg/ffprobe with libx264 + libsvtav1 + libwebp.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { encodeVariant, hasAudibleAudio, writePoster } from './lib/media-encode.mjs'

const DATA = path.resolve('src/data/playground-posts.json')
const ASSETS = path.resolve('src/assets')
const POSTS_DIR = 'Playground-page/posts'
const API = 'https://api.x.com/2'
const DEFAULT_TYPE_LABEL = 'Sketch'
const TRAILING_FILLER = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'for', 'to', 'and', 'with', 'my', 'that', 'is', 'i', 'so'])

const VARIANTS = {
  card: { maxW: 720, maxH: 1280, fps: 30, maxSeconds: 30, h264Crf: 28, av1Crf: 42 },
  // The modal tops out at 1100px wide, and these clips are already compressed once by X
  hero: { maxW: 1600, maxH: 1600, fps: 30, maxSeconds: null, h264Crf: 26, av1Crf: 38, maxrate: '3M', av1Maxrate: 1200 },
}

const compareIds = (a, b) => (a.length - b.length) || (a < b ? -1 : a > b ? 1 : 0)

const fromFileArg = () => {
  const i = process.argv.indexOf('--from-file')
  return i === -1 ? null : process.argv[i + 1]
}

async function fetchPosts(userId, sinceId) {
  const token = process.env.X_BEARER_TOKEN
  if (!token) throw new Error('X_BEARER_TOKEN is not set')
  const pages = []
  let next
  do {
    const params = new URLSearchParams({
      max_results: '100',
      exclude: 'replies,retweets',
      expansions: 'attachments.media_keys',
      'media.fields': 'type,variants,width,height,duration_ms,preview_image_url',
      'tweet.fields': 'created_at,attachments,text',
    })
    if (sinceId) params.set('since_id', sinceId)
    if (next) params.set('pagination_token', next)
    const res = await fetch(`${API}/users/${userId}/tweets?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error(`X API ${res.status}: ${(await res.text()).slice(0, 400)}`)
    const page = await res.json()
    pages.push(page)
    next = page.meta?.next_token
  } while (next)
  return pages
}

const collect = (pages) => {
  const media = new Map()
  const posts = []
  for (const page of pages) {
    for (const m of page.includes?.media ?? []) media.set(m.media_key, m)
    posts.push(...(page.data ?? []))
  }
  return posts.map((post) => {
    const clip = (post.attachments?.media_keys ?? [])
      .map((key) => media.get(key))
      .find((m) => m && (m.type === 'video' || m.type === 'animated_gif'))
    return { post, clip }
  })
}

// Highest-quality MP4 that is still a sensible source; X also lists 2.9K masters at 25 Mbps
const pickSource = (clip) => {
  const mp4s = (clip.variants ?? []).filter((v) => v.content_type === 'video/mp4')
  const longEdge = (v) => {
    const m = v.url.match(/\/(\d+)x(\d+)\//)
    return m ? Math.max(Number(m[1]), Number(m[2])) : 0
  }
  const sorted = [...mp4s].sort((a, b) => (b.bit_rate ?? 0) - (a.bit_rate ?? 0))
  return (sorted.find((v) => longEdge(v) <= 2048) ?? sorted[0])?.url
}

const deriveTitle = (text = '') => {
  const firstLine = text
    .replace(/https?:\/\/\S+/g, '')
    .split('\n')
    .map((line) => line.replace(/[@#]\w+/g, '').replace(/\s+/g, ' ').trim())
    .find(Boolean) ?? ''
  const sentence = firstLine.split(/(?<=[.!?:])\s/)[0].replace(/[.!?:,;)\s]+$/, '')
  const words = sentence.split(' ').slice(0, 5)
  while (words.length > 1 && TRAILING_FILLER.has(words.at(-1).toLowerCase())) words.pop()
  const title = words.join(' ').replace(/[,;:]+$/, '')
  return title ? title[0].toUpperCase() + title.slice(1) : 'Untitled'
}

async function download(url, file) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`download ${res.status} for ${url}`)
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
}

async function addPost({ post, clip }, tmp) {
  const src = path.join(tmp, `${post.id}.mp4`)
  await download(pickSource(clip), src)
  const base = path.join(ASSETS, POSTS_DIR, post.id)
  const label = `${POSTS_DIR}/${post.id}`
  console.log(`${post.id}  ${deriveTitle(post.text)}`)

  const audio = clip.type === 'video' && hasAudibleAudio(src)
  const card = encodeVariant(src, base, 'card', VARIANTS.card, { label })
  const hero = encodeVariant(src, base, 'hero', { ...VARIANTS.hero, audio }, { label })
  for (const [name, dims] of [['card', card], ['hero', hero]]) {
    if (dims.av1 === false) fs.rmSync(`${base}.${name}.av1.mp4`)
  }
  await writePoster(`${base}.hero.mp4`, `${base}.poster.webp`)

  return {
    id: post.id,
    title: deriveTitle(post.text),
    typeLabel: DEFAULT_TYPE_LABEL,
    postedAt: post.created_at,
    ...(audio ? { audio: true } : {}),
    card,
    hero,
  }
}

async function main() {
  const data = JSON.parse(fs.readFileSync(DATA, 'utf8'))
  const fromFile = fromFileArg()
  const pages = fromFile
    ? [JSON.parse(fs.readFileSync(fromFile, 'utf8'))]
    : await fetchPosts(data.userId, data.sinceId)

  const known = new Set(data.posts.map((p) => p.id))
  const fresh = collect(pages)
    .filter(({ post, clip }) => clip && !known.has(post.id))
    .sort((a, b) => compareIds(a.post.id, b.post.id))

  if (!fresh.length) {
    console.log('No new video posts.')
    return
  }

  fs.mkdirSync(path.join(ASSETS, POSTS_DIR), { recursive: true })
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'playground-posts-'))
  const added = []
  const failed = []
  try {
    for (const item of fresh) {
      try {
        added.push(await addPost(item, tmp))
      } catch (error) {
        failed.push(item.post.id)
        console.error(`Skipped ${item.post.id}: ${error.message}`)
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
  if (!added.length) process.exit(1)

  // since_id is exclusive, so stopping just below the first failure retries it next run
  const newest = failed.length
    ? (BigInt(failed[0]) - 1n).toString()
    : pages.flatMap((page) => page.data ?? []).map((p) => p.id).sort(compareIds).at(-1)
  data.posts = [...added, ...data.posts].sort((a, b) => compareIds(b.id, a.id))
  if (!data.sinceId || compareIds(newest, data.sinceId) > 0) data.sinceId = newest
  fs.writeFileSync(DATA, `${JSON.stringify(data, null, 2)}\n`)
  console.log(`Added ${added.length} post${added.length === 1 ? '' : 's'} to ${path.relative(process.cwd(), DATA)}`)
}

await main()

#!/usr/bin/env node
// Generates web-ready video variants next to each source in src/assets and writes
// src/assets/media-manifest.json (dimensions for layout reservation).
// Requires ffmpeg/ffprobe with libx264 + libsvtav1 + libwebp. Re-run after adding videos:
//   npm run media
import fs from 'node:fs'
import path from 'node:path'
import { encodeVariant, isFresh, probe, writePoster } from './lib/media-encode.mjs'

const ASSETS = path.resolve('src/assets')

// card:  small looping preview inside a ~340px card (2x DPR), trimmed so the loop stays short
// hero:  full-width player on project pages and in the preview modal (content max 1200px, 2x DPR)
const VARIANTS = {
  card: { maxW: 720, maxH: 1280, fps: 30, maxSeconds: 30, h264Crf: 28, av1Crf: 42 },
  // maxrate keeps long recordings streamable; sources are already ~1.6 Mbps, so CRF alone barely shrinks them
  // av1Maxrate (kbps) caps CRF on long, busy recordings, where uncapped AV1 can outgrow the H.264
  hero: { maxW: 1920, maxH: 1600, fps: 60, maxSeconds: null, h264Crf: 26, av1Crf: 36, maxrate: '3M', av1Maxrate: 1200 },
}

const SOURCES = [
  { file: 'projects/payouts-uplift/payouts uplift final video.MP4', variants: ['card', 'hero'] },
  { file: 'projects/payouts-uplift/payouts uplift audit video compressed.mp4', variants: ['hero'] },
  { file: 'projects/design-system/Design System Final Video.MP4', variants: ['card', 'hero'] },
  { file: 'projects/smart-markets/International Commerce Final video.MP4', variants: ['card', 'hero'] },
  { file: 'projects/shop-balance/Shop Balance final video.MP4', variants: ['card', 'hero'] },
  { file: 'projects/Listening Room/Listening Room final video.MP4', variants: ['card', 'hero'] },
  { file: 'projects/level-up-aicc/Framebuilder video.mov', variants: ['card', 'hero'] },
  { file: 'projects/core-workflows/Core workflows.mov', variants: ['card', 'hero'] },
  { file: 'Playground-page/shader-experiment-one/Shader-experiment-one.mov', variants: ['card', 'hero'] },
  { file: 'projects/shop-balance/Video 1.mov', variants: ['hero'] },
  { file: 'projects/shop-balance/video 2.MOV', variants: ['hero'] },
  { file: 'projects/shop-balance/video 3.MOV', variants: ['hero'] },
  { file: 'projects/shop-balance/video 4.MOV', variants: ['hero'] },
  { file: 'projects/shop-balance/video 5.MOV', variants: ['hero'] },
]

const manifest = {}
for (const { file, variants } of SOURCES) {
  const src = path.join(ASSETS, file)
  const base = src.replace(/\.[^.]+$/, '')
  console.log(file)
  const entry = { source: probe(src) }
  for (const name of variants) {
    entry[name] = encodeVariant(src, base, name, VARIANTS[name], { label: path.relative(ASSETS, base) })
  }
  const poster = `${base}.poster.webp`
  const posterFrom = `${base}.${variants.includes('hero') ? 'hero' : 'card'}.mp4`
  if (!isFresh(poster, src)) {
    console.log(`  webp ${path.relative(ASSETS, poster)}`)
    await writePoster(posterFrom, poster)
  }
  manifest[file] = entry
}

fs.writeFileSync(path.join(ASSETS, 'media-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log('wrote src/assets/media-manifest.json')

/* eslint-env node */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import sharp from 'sharp'

export const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr.slice(-800)}`)
  return r.stdout
}

export const probe = (file) => {
  const out = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file]))
  return { width: out.streams[0].width, height: out.streams[0].height, duration: Number(out.format.duration) }
}

// Phone and screen recordings often carry a silent track; only treat it as sound if something is audible
export const hasAudibleAudio = (file) => {
  const streams = run('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', file])
  if (!streams.trim()) return false
  const r = spawnSync('ffmpeg', ['-v', 'info', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' })
  const max = r.stderr.match(/max_volume:\s*(-?[\d.]+) dB/)
  return Boolean(max) && Number(max[1]) > -45
}

// An interrupted encode leaves a newer-but-truncated file behind, so freshness also checks length
const expectedSeconds = (src, v) => Math.min(probe(src).duration, v.maxSeconds ?? Infinity)
export const isComplete = (out, src, v) => Math.abs(probe(out).duration - expectedSeconds(src, v)) < 1
export const isFresh = (out, src, v) => fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs
  && (!v || isComplete(out, src, v))

const scaleFilter = ({ maxW, maxH, fps }) => [
  `scale=w='min(${maxW},iw)':h='min(${maxH},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos`,
  fps ? `fps=${fps}` : null,
].filter(Boolean).join(',')

/** v.audio keeps the soundtrack (AAC for H.264, Opus for AV1); every other variant is silent. */
export const encode = (src, out, v, codec, { label = out } = {}) => {
  if (isFresh(out, src, v)) return
  const common = ['-y', '-v', 'error', '-i', src, ...(v.maxSeconds ? ['-t', String(v.maxSeconds)] : []),
    '-vf', scaleFilter(v), '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
  const audioArgs = !v.audio ? ['-an']
    : codec === 'av1' ? ['-c:a', 'libopus', '-b:a', '96k'] : ['-c:a', 'aac', '-b:a', '128k']
  const codecArgs = codec === 'av1'
    ? ['-c:v', 'libsvtav1', '-preset', '10', '-crf', String(v.av1Crf), '-g', '240',
        ...(v.av1Maxrate ? ['-svtav1-params', `mbr=${v.av1Maxrate}`] : [])]
    : ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(v.h264Crf), '-profile:v', 'high',
        ...(v.maxrate ? ['-maxrate', v.maxrate, '-bufsize', `${parseInt(v.maxrate) * 2}M`] : [])]
  console.log(`  ${codec.padEnd(4)} ${label}`)
  run('ffmpeg', [...common, ...audioArgs, ...codecArgs, out])
  if (!isComplete(out, src, v)) {
    fs.rmSync(out)
    throw new Error(`${label} came out shorter than its source; deleted it`)
  }
}

/** Encodes H.264 + AV1 for one variant and returns its manifest entry. */
export const encodeVariant = (src, base, name, v, opts) => {
  encode(src, `${base}.${name}.mp4`, v, 'h264', opts && { label: `${opts.label}.${name}.mp4` })
  encode(src, `${base}.${name}.av1.mp4`, v, 'av1', opts && { label: `${opts.label}.${name}.av1.mp4` })
  const { width, height } = probe(`${base}.${name}.mp4`)
  // Already-compressed screen recordings can come out larger in AV1; browsers pick the first playable source
  const av1Smaller = fs.statSync(`${base}.${name}.av1.mp4`).size < fs.statSync(`${base}.${name}.mp4`).size
  return { width, height, ...(av1Smaller ? {} : { av1: false }) }
}

export const writePoster = async (from, poster) => {
  const frame = spawnSync('ffmpeg', ['-v', 'error', '-i', from, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { maxBuffer: 64 * 1024 * 1024 })
  if (frame.status !== 0) throw new Error(`poster frame failed for ${from}`)
  await sharp(frame.stdout).webp({ quality: 78 }).toFile(poster)
}

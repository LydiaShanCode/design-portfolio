import { getVideo } from './media'
import playgroundPosts from './playground-posts.json'

const SHADER_SOURCE = 'Playground-page/shader-experiment-one/Shader-experiment-one.mov'
const LISTENING_ROOM_SOURCE = 'projects/Listening Room/Listening Room final video.MP4'
const POSTS_DIR = 'Playground-page/posts'

export const pinnedItem = {
  id: 'listening-room',
  title: 'Listening Room',
  year: '2026',
  type: 'iframe',
  size: 'full',
  typeLabel: 'Three.js Experiment',
  blurb: 'Leave little orbs of music for others to find. Explore and compose snippets drawn from mesh gradients.',
  href: 'https://chute-tint-71818613.figma.site/',
  modalVideo: getVideo(LISTENING_ROOM_SOURCE, 'hero'),
}

export const postItems = playgroundPosts.posts
  .filter((post) => !post.hidden && post.card && post.hero)
  .map((post) => {
    const file = `${POSTS_DIR}/${post.id}.mp4`
    return {
      id: `post-${post.id}`,
      title: post.title,
      year: post.postedAt.slice(0, 4),
      type: 'clip',
      typeLabel: post.typeLabel,
      blurb: post.blurb,
      video: getVideo(file, 'card', post),
      modalVideo: getVideo(file, 'hero', post),
      audio: Boolean(post.audio),
      sourceUrl: `https://x.com/${playgroundPosts.username}/status/${post.id}`,
      portrait: post.card.height / post.card.width > 0.9,
    }
  })

export const restItems = [
  {
    id: 'dj-simulator',
    title: 'DJ Simulator',
    year: '2026',
    type: 'iframe',
    size: 'large',
    typeLabel: 'Interactive',
    blurb: 'A small DJ app and my first time working with APIs. Made to be projected on a wall at a party.',
    href: 'https://djae.vercel.app/',
  },
  {
    id: 'shader-experiment',
    title: 'Shader Experiment One',
    year: '2026',
    type: 'shader-experiment',
    size: 'small',
    typeLabel: 'Shader',
    blurb: 'A first study in shaders.',
    href: 'https://shush-manage-12467479.figma.site/',
    video: getVideo(SHADER_SOURCE, 'card'),
    modalVideo: getVideo(SHADER_SOURCE, 'hero'),
  },
  {
    id: 'text-scrub',
    title: 'Text Scrub Animation',
    year: '2025',
    type: 'text-scrub',
    size: 'wide',
    typeLabel: 'Interaction',
    blurb: 'Letters that reveal themselves as you hover across them.',
    previewNote: 'Hover reveal',
  },
  {
    id: 'koi',
    title: 'Koi Fish',
    year: '2025',
    type: 'koi',
    size: 'tall',
    typeLabel: 'Animation',
    blurb: 'Two ASCII koi circling the pond.',
    previewNote: 'ASCII fish',
  },
]

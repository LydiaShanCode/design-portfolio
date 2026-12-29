import { parseFrontmatter } from '../lib/frontmatter'

const modules = import.meta.glob('../assets/projects/*/project.md', {
  query: '?raw',
  eager: true,
})

const projects = Object.values(modules)
  .map((mod) => {
    const raw = typeof mod === 'string' ? mod : mod.default
    const { data, content } = parseFrontmatter(raw)
    const stripped = content.replace(/<!--[\s\S]*?-->/g, '')
    return { ...data, content: stripped.trim() }
  })
  .sort((a, b) => a.id - b.id)

// The home fan is built for exactly five cards; slot 2 is the top card on both desktop and mobile
export const featuredProjects = projects
  .filter((project) => !project.archived)
  .sort((a, b) => (a.featuredOrder ?? a.id) - (b.featuredOrder ?? b.id))
export default projects

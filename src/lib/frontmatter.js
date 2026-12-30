import yaml from 'js-yaml'

export function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, content: raw }
  const data = yaml.load(match[1]) || {}
  const content = match[2]
  return { data, content }
}

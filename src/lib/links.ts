import { hastToHtml, htmlToHast, type HastNode } from 'satteri'

export const newTab = {
  target: '_blank',
  rel: 'noopener',
  'aria-description': 'Opens in a new tab',
} as const

// Inline HTML and Markdown links are both elements after Astro renders the slot.
// Parsing raw HTML earlier would strip the file and line annotations used by Shiki.
export function externalLinks(html: string, base: URL) {
  if (!/<a\s/i.test(html)) return html

  const tree = htmlToHast(html, { fragment: true })
  let changed = false
  function visit(node: HastNode) {
    if (node.type !== 'root' && node.type !== 'element') return
    if (node.type === 'root' || node.tagName !== 'a') {
      for (const child of node.children) visit(child)
      return
    }

    const { href, rel } = node.properties
    if (typeof href !== 'string') return
    const url = URL.parse(href, base)
    if (!url || !/^https?:$/.test(url.protocol) || url.origin === base.origin) return

    const relations = Array.isArray(rel)
      ? rel
      : String(rel ?? '')
          .split(/\s+/)
          .filter(Boolean)
    Object.assign(node.properties, newTab, {
      rel: [...new Set([...relations, newTab.rel])],
      dataExternalLink: '',
    })
    changed = true
  }
  visit(tree)
  return changed ? hastToHtml(tree) : html
}

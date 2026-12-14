import type {} from '@astrojs/markdown-satteri'
import type { HastNode, HastPluginDefinition } from 'satteri'

type Element = Extract<HastNode, { type: 'element' }>

// Run in a second pass so a captioned image already has its figure parent.
// The page renders these slots with Astro's asset pipeline once imports resolve.
export const articleImages: HastPluginDefinition = {
  name: 'article-images',
  before(_, ctx) {
    const astro = ctx.data.astro
    if (astro && ['article', 'note'].includes(astro.frontmatter.kind))
      astro.frontmatter.pictures = []
  },
  element: {
    filter: ['img'],
    visit(node, ctx) {
      const astro = ctx.data.astro
      if (!astro || !['article', 'note'].includes(astro.frontmatter.kind)) return
      const { src, alt } = node.properties
      if (typeof src !== 'string' || !/\.(?:png|jpe?g)$/i.test(src)) return
      const path = decodeURI(src)
      if (!astro.localImagePaths.has(path)) return
      const parent = ctx.parent(node)
      const wide = parent.type === 'element' && parent.tagName === 'figure'
      const index = astro.frontmatter.pictures.push({ src: path, alt: String(alt ?? ''), wide }) - 1
      return { type: 'comment', value: 'article-picture:' + index }
    },
  },
}

function element(
  tagName: string,
  children: Element['children'] | string,
  properties: Element['properties'] = {},
): Element {
  return {
    type: 'element',
    tagName,
    properties,
    children: typeof children === 'string' ? [{ type: 'text', value: children }] : children,
  }
}

// Runs after syntax highlighting and before Astro resolves local images.
export const articleMarkup: HastPluginDefinition = {
  name: 'article-markup',
  element: {
    filter: ['h2', 'p', 'pre', 'blockquote'],
    visit(node, ctx) {
      const kind = ctx.data.astro?.frontmatter.kind
      if (kind !== 'article' && kind !== 'note') return

      if (node.tagName === 'h2') {
        const { id } = node.properties
        if (typeof id !== 'string' || !id) return
        const link = element('a', '#', {
          href: '#' + encodeURIComponent(id),
          ariaLabel: 'Link to ' + ctx.textContent(node),
          dataSectionLink: '',
        })
        return element('div', [link, node], { dataSectionHeading: '' })
      }

      if (node.tagName === 'p') {
        const [image] = node.children
        if (node.children.length !== 1 || image?.type !== 'element' || image.tagName !== 'img')
          return
        const { title, ...properties } = image.properties
        if (typeof title !== 'string' || !title.trim()) return
        return element('figure', [{ ...image, properties }, element('figcaption', title)])
      }

      if (node.tagName === 'blockquote') {
        const paragraph = node.children.find((child) => child.type === 'element')
        const first = paragraph?.children[0]
        if (first?.type === 'element' && first.tagName === 'strong') {
          const label = ctx.textContent(first)
          if (['Note', 'Important', 'Key takeaway'].includes(label))
            ctx.setProperty(node, 'data-callout', label)
        }
        return
      }

      const lines = ctx.textContent(node).trimEnd().split('\n').length
      const file = node.properties.dataFile
      const title = typeof file === 'string' ? file : String(node.properties.dataLanguage ?? 'Code')
      const header = element('div', [element('span', title)], { dataToolbar: '' })
      const example = element('div', [header, node], { dataExample: '' })
      if (lines <= 30) return example
      return element('details', [
        element('summary', 'Full example · ' + title + ' · ' + lines + ' lines'),
        example,
      ])
    },
  },
}

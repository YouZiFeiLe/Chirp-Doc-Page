import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import { defineConfig, type DefaultTheme, type HeadConfig } from 'vitepress'
import { enNav, enSidebar, zhNav, zhSidebar } from './navigation'
import upstream from '../../upstream.json'
import bookmarks from './data/bookmarks.json'
import { indexOptions } from './search'

import { siteUrl } from './assistant'
import { referenceFiles } from './knowledge'

const sourceUrl = 'https://github.com/' + upstream.repository + '/'
const pageLastMod = new Map<string, string>()

const autoLanguageScript = `;(function(){try{if(navigator.webdriver||/bot|crawl|spider|slurp|mediapartners|adsbot|bingpreview|lighthouse|pagespeed|headless/i.test(navigator.userAgent))return;var p=location.pathname;if(p==='/en'||p.indexOf('/en/')===0)return;var s=localStorage.getItem('chirp-doc-lang');if(s==='zh-Hans')return;var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';if(s==='en'||!/^zh\\b/i.test(l)){var t='/en'+(p==='/'?'/':p);location.replace(t+location.search+location.hash);}}catch(e){}})();`

function parseDocTimestamp(value: unknown): number | undefined {
  if (value instanceof Date) {
    const ms = value.getTime()
    return Number.isFinite(ms) ? ms : undefined
  }
  if (typeof value !== 'string') return undefined
  const raw = value.trim()
  if (!raw) return undefined
  let normalized = raw.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)/, '$1T$2')
  normalized = normalized.replace(/\s+([+-]\d{2}:?\d{2}|Z)$/i, '$1')
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    normalized += 'T00:00:00+08:00'
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(normalized)) {
    normalized += '+08:00'
  }
  const ms = Date.parse(normalized)
  return Number.isFinite(ms) ? ms : undefined
}

function toCleanPath(relativePath: string): string {
  const cleaned = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
  return '/' + cleaned
}

function stripMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function truncateDescription(text: string, maxLength = 160): string {
  if (text.length <= maxLength) return text
  const slice = text.slice(0, maxLength - 3)
  const isMostlyAscii = /^[\x00-\x7F]+$/.test(slice.slice(-20))
  const boundary = isMostlyAscii ? slice.lastIndexOf(' ') : -1
  const clipped = boundary > maxLength * 0.6 ? slice.slice(0, boundary) : slice
  return clipped.trimEnd() + '...'
}

function extractDescription(markdown: string): string {
  const body = markdown
    .replace(/^---[\s\S]*?---\s*/, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
  const paragraphs: string[] = []
  let current: string[] = []
  let inCode = false
  let divDepth = 0

  const flush = () => {
    if (current.length) {
      paragraphs.push(current.join(' '))
      current = []
    }
  }

  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim()
    if (/^```|^~~~/.test(line)) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    if (/^<div\b/i.test(line)) {
      divDepth++
      continue
    }
    if (/^<\/div>/i.test(line)) {
      divDepth = Math.max(0, divDepth - 1)
      continue
    }
    if (divDepth > 0) continue
    if (
      !line ||
      /^:::\s*\w+/.test(line) ||
      line === ':::' ||
      /^#+\s/.test(line) ||
      /^<[A-Z][A-Za-z0-9]*[^>]*\/>$/.test(line) ||
      /^\|/.test(line) ||
      /^>\s*\[!/.test(line) ||
      /^---+$/.test(line)
    ) {
      flush()
      continue
    }
    if (/^[-*]\s/.test(line) || /^\d+\.\s/.test(line)) {
      if (paragraphs.length && /[:：]$/.test(paragraphs[paragraphs.length - 1])) {
        paragraphs[paragraphs.length - 1] += ' ' + line.replace(/^([-*]|\d+\.)\s+/, '')
      } else {
        flush()
      }
      continue
    }
    current.push(line.replace(/^>\s?/, ''))
  }
  flush()

  for (const paragraph of paragraphs) {
    const cleaned = stripMarkdown(paragraph)
    if (cleaned.length >= 20 && !/^项目：|^Project:/i.test(cleaned)) {
      return truncateDescription(cleaned)
    }
  }
  return ''
}

function findBreadcrumbs(
  sidebar: DefaultTheme.SidebarItem[],
  targetPath: string,
  homeLabel: string,
  homePath: string,
): Array<{ name: string; item: string }> {
  const crumbs = [{ name: homeLabel, item: siteUrl + homePath }]
  for (const group of sidebar) {
    if (group.link === targetPath) {
      crumbs.push({ name: group.text ?? targetPath, item: siteUrl + targetPath })
      return crumbs
    }
    const child = group.items?.find((item) => item.link === targetPath)
    if (child) {
      if (group.text) {
        const groupTarget = group.items?.[0]?.link ?? homePath
        crumbs.push({ name: group.text, item: siteUrl + groupTarget })
      }
      crumbs.push({ name: child.text ?? targetPath, item: siteUrl + targetPath })
      return crumbs
    }
  }
  return crumbs
}

export default defineConfig({
  title: 'Chirp Docs',
  cleanUrls: true,
  async buildEnd({ outDir }) {
    await Promise.all(Object.entries(referenceFiles()).map(([name, data]) => writeFile(join(outDir, name), data)))
  },
  vite: {
    plugins: [{
      // These two built-in menus otherwise send a missing path to a second 404.
      name: 'chirp:locale-menus',
      enforce: 'pre',
      transform(code, id) {
        if (!/\/theme-default\/components\/VPNavBar(?:Extra|Translations)\.vue$/.test(id)) return
        return code
          .replace('const { localeLinks, currentLang }', 'const { page, lang } = useData()\nconst { localeLinks, currentLang }')
          .replace(':item="locale"', `:item="page.isNotFound ? { ...locale, link: lang.startsWith('en') ? '/' : '/en/' } : locale"`)
          .replace('label="extra navigation"', `:label="lang.startsWith('en') ? 'More options' : '更多选项'"`)
      },
    }, {
      name: 'chirp:reference-files',
      configureServer(server) {
        const files = new Map(Object.entries(referenceFiles()))
        server.middlewares.use((req, res, next) => {
          const name = req.url?.split('?')[0].slice(1) ?? ''
          const body = files.get(name)
          if (!body) return next()
          res.setHeader('Content-Type', (name.endsWith('.txt') ? 'text/plain' : 'application/json') + '; charset=utf-8')
          res.end(body)
        })
      },
    }],
    resolve: {
      alias: [
        // Keep the VitePress layout and use a single native button for each
        // disclosure. VitePress 1.6 nests two keyboard targets in each group.
        { find: './VPSidebarGroup.vue', replacement: join(process.cwd(), 'docs/.vitepress/theme/components/SidebarGroups.vue') },
        { find: './VPLocalNavOutlineDropdown.vue', replacement: join(process.cwd(), 'docs/.vitepress/theme/components/LocalOutline.vue') },
        { find: './VPNavBarHamburger.vue', replacement: join(process.cwd(), 'docs/.vitepress/theme/components/MobileMenu.vue') },
        { find: './VPNavScreenTranslations.vue', replacement: join(process.cwd(), 'docs/.vitepress/theme/components/MobileLanguage.vue') },
        { find: './VPNavBarSearch.vue', replacement: join(process.cwd(), 'docs/.vitepress/theme/components/SearchButton.vue') },
      ],
    },
  },
  lastUpdated: false,
  sitemap: {
    hostname: siteUrl,
    transformItems(items) {
      return items.map((item) => {
        const normalized = '/' + item.url.replace(/^\/+/, '')
        const clean = normalized.length > 1 ? normalized.replace(/\/$/, '') : '/'
        const lastmod = pageLastMod.get(normalized) ?? pageLastMod.get(clean) ?? pageLastMod.get(clean + '/')
        return lastmod ? { ...item, lastmod } : item
      })
    },
  },
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/chirp.png' }],
    ['meta', { name: 'theme-color', content: '#095EB5' }],
    ['script', {}, autoLanguageScript],
  ],
  transformPageData(pageData) {
    const filePath = join(process.cwd(), 'docs', pageData.relativePath)
    const updatedMs = parseDocTimestamp(pageData.frontmatter.updatedAt)
    pageData.lastUpdated = updatedMs
    if (updatedMs !== undefined) {
      pageLastMod.set(toCleanPath(pageData.relativePath), new Date(updatedMs).toISOString())
    }
    const isHome = pageData.relativePath === 'index.md' || pageData.relativePath === 'en/index.md'
    if (!pageData.frontmatter.description && !isHome && pageData.relativePath !== '404.md') {
      try {
        const extracted = extractDescription(readFileSync(filePath, 'utf8'))
        if (extracted) pageData.description = extracted
      } catch {
        // Fallback to locale description when file read fails.
      }
    }
  },
  transformHead({ pageData, title, description }) {
    if (pageData.relativePath === '404.md') {
      return [['meta', { name: 'robots', content: 'noindex, nofollow' }]]
    }

    const cleanPath = toCleanPath(pageData.relativePath)
    const canonicalUrl = siteUrl + cleanPath
    const isEn = pageData.relativePath === 'en/index.md' || pageData.relativePath.startsWith('en/')
    const zhRel = isEn ? pageData.relativePath.slice(3) : pageData.relativePath
    const enRel = isEn ? pageData.relativePath : 'en/' + pageData.relativePath
    const hasZh = existsSync(join(process.cwd(), 'docs', zhRel))
    const hasEn = existsSync(join(process.cwd(), 'docs', enRel))

    const isHome = pageData.relativePath === 'index.md' || pageData.relativePath === 'en/index.md'
    const siteName = isEn ? 'Chirp Docs' : 'Chirp 文档'
    const socialImage = siteUrl + (isEn ? '/social-preview-en.png' : '/social-preview.png')
    const imageAlt = isEn
      ? 'Chirp V6 Documentation. A gull glides over a wave beside three animal avatars. Make your first call or host your own site.'
      : 'Chirp V6 知识库。海鸥飞过浪花，左下角是狐狸、企鹅和小猫的头像。从第一次语音通话，到搭建自己的站点。'

    const tags: HeadConfig[] = [
      ['link', { rel: 'canonical', href: canonicalUrl }],
      ['meta', { property: 'og:site_name', content: siteName }],
      ['meta', { property: 'og:type', content: isHome ? 'website' : 'article' }],
      ['meta', { property: 'og:locale', content: isEn ? 'en_US' : 'zh_CN' }],
      ['meta', { property: 'og:locale:alternate', content: isEn ? 'zh_CN' : 'en_US' }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: canonicalUrl }],
      ['meta', { property: 'og:image', content: socialImage }],
      ['meta', { property: 'og:image:width', content: '1280' }],
      ['meta', { property: 'og:image:height', content: '640' }],
      ['meta', { property: 'og:image:alt', content: imageAlt }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
      ['meta', { name: 'twitter:image', content: socialImage }],
      ['meta', { name: 'twitter:image:alt', content: imageAlt }],
    ]

    if (hasZh && hasEn) {
      const zhUrl = siteUrl + toCleanPath(zhRel)
      const enUrl = siteUrl + toCleanPath(enRel)
      tags.push(
        ['link', { rel: 'alternate', hreflang: 'zh-Hans', href: zhUrl }],
        ['link', { rel: 'alternate', hreflang: 'en', href: enUrl }],
        ['link', { rel: 'alternate', hreflang: 'x-default', href: zhUrl }],
      )
    }

    const inLanguage = isEn ? 'en' : 'zh-Hans'
    const homeUrl = siteUrl + (isEn ? '/en/' : '/')
    const webSiteNode = {
      '@type': 'WebSite',
      '@id': `${homeUrl}#website`,
      name: siteName,
      url: homeUrl,
      inLanguage,
      description,
      image: socialImage,
      sameAs: [
        'https://github.com/YouZiFeiLe/Chirp',
        'https://github.com/YouZiFeiLe/Chirp-Doc-Page',
      ],
    }

    if (isHome) {
      tags.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({ '@context': 'https://schema.org', ...webSiteNode }),
      ])
    } else {
      const breadcrumbs = findBreadcrumbs(
        isEn ? enSidebar : zhSidebar,
        cleanPath,
        isEn ? 'Overview' : '文档首页',
        isEn ? '/en/' : '/',
      )
      const createdMs = parseDocTimestamp(pageData.frontmatter.createdAt)
      const modifiedMs =
        parseDocTimestamp(pageData.frontmatter.updatedAt) ?? pageData.lastUpdated
      const publishedIso = createdMs ? new Date(createdMs).toISOString() : undefined
      const modifiedIso = modifiedMs ? new Date(modifiedMs).toISOString() : undefined
      const graph: Record<string, unknown>[] = [
        {
          '@type': 'TechArticle',
          headline: pageData.title || title,
          description,
          url: canonicalUrl,
          inLanguage,
          image: socialImage,
          ...(publishedIso ? { datePublished: publishedIso } : {}),
          ...(modifiedIso ? { dateModified: modifiedIso } : {}),
          isPartOf: { '@id': `${homeUrl}#website`, '@type': 'WebSite', name: siteName, url: homeUrl },
        },
      ]
      if (breadcrumbs.length > 1) {
        graph.push({
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs.map((crumb, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: crumb.name,
            item: crumb.item,
          })),
        })
      }
      tags.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
      ])
    }

    return tags
  },
  markdown: {
    config(md) {
      // Keep title permalinks valid when the reader changes language.
      md.core.ruler.before('anchor', 'page-top', ({ tokens }) => {
        const title = tokens.find(t => t.type === 'heading_open' && t.tag === 'h1')
        title?.attrSet('id', 'top')
        // The original byline prints the author's name beside the same avatar.
        // Keep the manuscript intact and announce the name just once.
        const byline = tokens.find(t => t.type === 'html_block' && t.content.includes('class="coast-note-author"'))
        if (byline) byline.content = byline.content.replace('alt="YouZiFeiLe"', 'alt=""')
      })

      // Keep old fragments in the HTML so bookmarks work without JavaScript.
      // For topics moved to a separate guide, "section>/path#id" names the
      // nearby fallback on this page and the exact section in the new guide.
      const aliases: Record<string, Record<string, string[]>> = bookmarks
      md.renderer.rules.heading_open = (tokens, i, options, env, renderer) => {
        const heading = tokens[i].attrGet('id')
        const path = toCleanPath((env.relativePath || '').replace(/^en\//, ''))
        let html = renderer.renderToken(tokens, i, options)
        for (const [target, ids] of Object.entries(aliases[path] ?? {})) {
          const [here, moved] = target.split('>')
          if (here !== heading) continue
          const jump = moved ? ' data-moved="' + md.utils.escapeHtml(moved) + '"' : ''
          for (const id of ids) {
            html += '<span class="old-bookmark" aria-hidden="true" id="' + md.utils.escapeHtml(id) + '"' + jump + '></span>'
          }
        }
        return html
      }

      md.core.ruler.push('inject-doc-updated-meta', (state) => {
        const tokens = state.tokens
        for (let i = 0; i < tokens.length; i++) {
          if (tokens[i].type === 'heading_close' && tokens[i].tag === 'h1') {
            const metaToken = new state.Token('html_block', '', 0)
            metaToken.content = '<DocUpdatedMeta />\n'
            tokens.splice(i + 1, 0, metaToken)
            break
          }
        }
      })

      // Keep the native header cells. At narrow widths each value can also show
      // its column label without an extra copy of the table in the search index.
      md.core.ruler.push('responsive-tables', ({ tokens }) => {
        let headings: string[] = []
        let column = 0
        tokens.forEach((token, i) => {
          if (token.type === 'table_open') {
            headings = []
            token.attrJoin('class', 'doc-grid')
          } else if (token.type === 'th_open') {
            token.attrSet('scope', 'col')
            const inline = tokens[i + 1]
            headings.push(inline?.children?.map(({ content }) => content).join('') || inline?.content || '')
          } else if (token.type === 'tr_open') {
            column = 0
          } else if (token.type === 'td_open') {
            token.attrSet('data-label', headings[column++] ?? '')
          }
        })
      })

      md.renderer.rules.table_open = (tokens, index, options, _, renderer) =>
        renderer.renderToken(tokens, index, options)

      const renderFence = md.renderer.rules.fence!
      md.renderer.rules.fence = (...args) =>
        renderFence(...args).replace('<button title="Copy Code" class="copy"></button>', '<CodeCopy />')

      const renderLink = md.renderer.rules.link_open
      md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
        const token = tokens[index]
        if (token.attrGet('class') === 'header-anchor') {
          const title = token.attrGet('aria-label')?.match(/^Permalink to "(.+)"$/)?.[1]
          if (title) {
            const label = title.replace(/\s*\{#[^}]+\}$/, '').replace(/`/g, '')
            token.attrSet('aria-label', env.relativePath?.startsWith('en/')
              ? 'Permalink to “' + label + '”' : '链接到「' + label + '」')
          }
        }
        const href = token.attrGet('href')
        if (href?.startsWith(sourceUrl)) {
          const path = href.slice(sourceUrl.length)
          const pinned = path.replace(/^(blob|tree)\/main(?=\/|#|$)/, '$1/' + upstream.revision)
          token.attrSet('href', sourceUrl + pinned)
        }
        return renderLink
          ? renderLink(tokens, index, options, env, renderer)
          : renderer.renderToken(tokens, index, options)
      }
    },
    theme: { light: 'github-light', dark: 'github-dark' },
    image: { lazyLoading: true },
  },
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-Hans',
      title: 'Chirp 文档',
      titleTemplate: ':title · Chirp 文档',
      description: '使用 Chirp V6 和朋友通话、聊天、传文件。学习安装客户端、搭建自己的站点，以及端到端加密的工作原理。',
      themeConfig: {
        sidebar: zhSidebar,
        socialLinks: [{ icon: 'github', link: 'https://github.com/YouZiFeiLe/Chirp', ariaLabel: 'Chirp 在 GitHub 上的源码' }],
        nav: zhNav,
        outline: { label: '本页目录', level: [2, 3] },
        docFooter: { prev: '上一篇', next: '下一篇' },
        lastUpdated: {
          text: '最后更新于',
          formatOptions: {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Asia/Shanghai',
          },
        },
        sidebarMenuLabel: '文档目录',
        returnToTopLabel: '回到顶部',
        langMenuLabel: '切换语言',
        darkModeSwitchLabel: '外观',
        darkModeSwitchTitle: '切换至深色',
        lightModeSwitchTitle: '切换至浅色',
        skipToContentLabel: '跳到正文',
        notFound: {
          title: '找不到这篇文档',
          quote: '可以从文档首页重新选择，或用搜索查找主题。',
          linkLabel: '返回文档首页',
          linkText: '返回文档首页',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      title: 'Chirp Docs',
      titleTemplate: ':title · Chirp Docs',
      description:
        'Install Chirp V6, join a friend’s room or host your own site. See how end-to-end encryption protects calls, messages and files.',
      themeConfig: {
        sidebar: enSidebar,
        nav: enNav,
        outline: { label: 'On this page', level: [2, 3] },
        docFooter: { prev: 'Previous', next: 'Next' },
        lastUpdated: {
          text: 'Last updated',
          formatOptions: {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'UTC',
          },
        },
        sidebarMenuLabel: 'Docs menu',
        returnToTopLabel: 'Back to top',
        langMenuLabel: 'Language',
        darkModeSwitchLabel: 'Appearance',
        darkModeSwitchTitle: 'Switch to dark mode',
        lightModeSwitchTitle: 'Switch to light mode',
        skipToContentLabel: 'Skip to content',
      },
    },
  },
  themeConfig: {
    siteTitle: 'Chirp',
    logo: { src: '/chirp.png', alt: '' },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/YouZiFeiLe/Chirp', ariaLabel: 'Chirp Source Repository' },
    ],
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: indexOptions },
        // The local indexer strips tags. Keep paragraph boundaries so a result
        // never starts with a toolbar, a table header or a shell command.
        _render(source, env, md) {
          const html = md.render(source, env)
          if (env.frontmatter?.search === false) return ''
          return html.replace(/<p>([\s\S]*?)<\/p>/g, (_, body: string) => {
            const prose = body.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, '').replace(/[\s·|]/g, '')
            return prose ? '\x1e' + body + '\x1f\n' : body + '\n'
          })
        },
      },
    },
  },
})

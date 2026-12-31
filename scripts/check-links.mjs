import { readFile, readdir, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, join } from 'node:path'
import { parse } from 'parse5'

const output = fileURLToPath(new URL('../docs/.vitepress/dist/', import.meta.url))
const docsDir = fileURLToPath(new URL('../docs/', import.meta.url))
const origin = 'https://chirp.youzifeile.com'
const upstream = JSON.parse(await readFile(new URL('../upstream.json', import.meta.url), 'utf8'))
const pages = new Map()
const failures = []
const bookmarks = JSON.parse(await readFile(join(docsDir, '.vitepress/data/bookmarks.json'), 'utf8'))

function parseDocTimestamp(raw) {
  if (!raw) return undefined
  const value = raw.trim().replace(/^['"]|['"]$/g, '').trim()
  if (!value) return undefined
  let normalized = value.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)/, '$1T$2')
  normalized = normalized.replace(/\s+([+-]\d{2}:?\d{2}|Z)$/i, '$1')
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    normalized += 'T00:00:00+08:00'
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(normalized)) {
    normalized += '+08:00'
  }
  const ms = Date.parse(normalized)
  return Number.isFinite(ms) ? ms : undefined
}

async function checkDocTimestamps(directory, prefix = '') {
  let count = 0
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + item.name
    const file = join(directory, item.name)
    if (item.isDirectory()) {
      if (item.name === '.vitepress' || item.name === 'public') continue
      count += await checkDocTimestamps(file, relative + '/')
    } else if (item.name.endsWith('.md') && relative !== '404.md') {
      count++
      const text = await readFile(file, 'utf8')
      const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
      if (!fm) {
        failures.push(`docs/${relative}（缺少 YAML frontmatter 的 createdAt / updatedAt）`)
        continue
      }
      const createdRaw = fm[1].match(/^\s*createdAt\s*:\s*(.+)$/m)?.[1]
      const updatedRaw = fm[1].match(/^\s*updatedAt\s*:\s*(.+)$/m)?.[1]
      const createdMs = parseDocTimestamp(createdRaw)
      const updatedMs = parseDocTimestamp(updatedRaw)
      if (createdMs === undefined) {
        failures.push(`docs/${relative}（缺少或无效的 createdAt）`)
      }
      if (updatedMs === undefined) {
        failures.push(`docs/${relative}（缺少或无效的 updatedAt）`)
      }
      if (createdMs !== undefined && updatedMs !== undefined && updatedMs < createdMs) {
        failures.push(`docs/${relative}（updatedAt 早于 createdAt）`)
      }
    }
  }
  return count
}

async function readPages(directory, prefix = '') {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + item.name
    const file = join(directory, item.name)
    if (item.isDirectory()) {
      await readPages(file, relative + '/')
    } else if (item.name.endsWith('.html')) {
      const tree = parse(await readFile(file, 'utf8'))
      const page = { name: relative, ids: new Set(), headings: new Set(), references: [], meta: {} }
      collect(tree, page)
      pages.set('/' + relative, page)
    }
  }
}

function collect(node, page, state = { inCode: false, strongDepth: 0, emDepth: 0 }) {
  const attrs = Object.fromEntries((node.attrs ?? []).map((attr) => [attr.name, attr.value]))
  if (attrs.id) {
    if (page.ids.has(attrs.id)) failures.push(`${page.name}（重复的 id ${attrs.id}）`)
    page.ids.add(attrs.id)
    if (/^h[1-6]$/.test(node.tagName)) page.headings.add(attrs.id)
  }
  if (node.tagName === 'meta' && attrs.content) {
    const key = attrs.property || attrs.name
    page.meta[key] = attrs.content
    if (key === 'og:image' || key === 'twitter:image') page.references.push(attrs.content)
  }
  if (node.tagName === 'img' && attrs.alt === undefined) failures.push(`${page.name}（图片缺少 alt ${attrs.src}）`)
  if ((node.tagName === 'a' || node.tagName === 'link') && attrs.href) {
    page.references.push(attrs.href)
  }
  if ((node.tagName === 'img' || node.tagName === 'script') && attrs.src) {
    page.references.push(attrs.src)
  }
  const tag = node.tagName
  const nextState = {
    inCode: state.inCode || tag === 'pre' || tag === 'code' || tag === 'script' || tag === 'style',
    strongDepth: state.strongDepth + (tag === 'strong' ? 1 : 0),
    emDepth: state.emDepth + (tag === 'em' ? 1 : 0),
  }
  if (!nextState.inCode && tag === 'strong' && nextState.strongDepth > 1) {
    failures.push(`${page.name}（检测到嵌套 <strong>，可能是中文标点紧邻 ** 导致渲染异常）`)
  }
  if (!nextState.inCode && tag === 'em' && nextState.emDepth > 1) {
    failures.push(`${page.name}（检测到嵌套 <em>，可能是强调语法渲染异常）`)
  }
  if (!nextState.inCode && node.nodeName === '#text' && typeof node.value === 'string') {
    if (/<<<\s*@\//.test(node.value)) {
      failures.push(`${page.name}（代码片段没有展开，请检查引用前的空行）`)
    }
    if (node.value.includes('**')) {
      failures.push(`${page.name}（检测到未渲染的 ** 语法：${node.value.trim().slice(0, 60)}）`)
    }
    if (node.value.includes(':::')) {
      failures.push(`${page.name}（检测到未渲染的 ::: 容器语法：${node.value.trim().slice(0, 60)}）`)
    }
  }
  for (const child of node.childNodes ?? []) collect(child, page, nextState)
}

await readPages(output)
const assetCache = new Map()
async function isAsset(pathname) {
  if (!assetCache.has(pathname)) {
    assetCache.set(
      pathname,
      await stat(join(output, pathname))
        .then((s) => s.isFile())
        .catch(() => false),
    )
  }
  return assetCache.get(pathname)
}

for (const [path, page] of pages) {
  const base = new URL(path.replace(/\/index\.html$/, '/').replace(/\.html$/, ''), origin)
  const english = path.startsWith('/en/')
  if (path !== '/404.html') {
    const twin = pages.get(english ? path.slice(3) : '/en' + path)
    if (!twin) failures.push(`${page.name}（缺少对应的另一语言页面）`)
    if (twin) {
      for (const id of page.headings) {
        if (!twin.headings.has(id)) failures.push(`${page.name}#${id}（切换语言后章节丢失）`)
      }
    }
    for (const key of ['og:image', 'twitter:image']) {
      const expected = origin + (english ? '/social-preview-en.png' : '/social-preview.png')
      if (page.meta[key] !== expected || !page.meta[key + ':alt']) failures.push(`${page.name}（${key} 缺图或缺说明）`)
    }
  }
  for (const ref of new Set(page.references)) {
    const url = new URL(ref, base)
    if (url.origin !== origin) continue
    const pathname = decodeURIComponent(url.pathname)
    const destination =
      pages.get(pathname) ??
      pages.get(pathname + '.html') ??
      pages.get(pathname.replace(/\/?$/, '/') + 'index.html')
    if (destination) {
      const id = decodeURIComponent(url.hash.slice(1))
      if (id && !destination.ids.has(id)) failures.push(`${page.name} → ${ref}（缺少标题或锚点）`)
    } else if (!extname(pathname) || !(await isAsset(pathname))) {
      failures.push(`${page.name} → ${ref}（缺少文件）`)
    }
  }
}
// Old shared links should resolve in either edition, even after translation.
let oldFragments = 0
for (const [route, entries] of Object.entries(bookmarks)) {
  for (const prefix of ['', '/en']) {
    const path = prefix + route
    const from = pages.get(path + (path.endsWith('/') ? 'index.html' : '.html'))
    if (!from) failures.push(path + '（旧链接缺少原页面）')
    for (const [target, ids] of Object.entries(entries)) {
      const [section, moved] = target.split('>')
      if (!from?.headings.has(section)) failures.push(path + '#' + section + '（旧链接缺少对应标题）')
      if (moved) {
        const [next, id] = moved.split('#')
        const dest = pages.get(prefix + next + (next.endsWith('/') ? 'index.html' : '.html'))
        if (!/^\/[a-z0-9/-]+#[a-z0-9-]+$/.test(moved) || !dest?.headings.has(id) || next === route) {
          failures.push(path + ' → ' + moved + '（旧链接的迁移目标错误）')
        }
      }
      for (const id of ids) {
        if (!from?.ids.has(id)) failures.push(path + '#' + id + '（旧书签丢失）')
        oldFragments++
      }
    }
  }
}
console.log('Checked ' + oldFragments + ' bookmark targets in both editions')

// Check every link sent to a reader that cannot run JavaScript, including
// the fragments for common tasks and the exact source revision.
for (const prefix of ['/', '/en/']) {
  const file = prefix + 'llms.txt'
  const body = await readFile(join(output, file), 'utf8')
  const listed = new Set()
  for (const [, ref] of body.matchAll(/\]\((https:\/\/[^\s)]+)\)/g)) {
    const url = new URL(ref)
    if (url.origin !== origin) continue
    const path = url.pathname
    const page = pages.get(path + (path.endsWith('/') ? 'index.html' : '.html'))
    if (page) {
      listed.add(path)
      if (url.hash && !page.ids.has(decodeURIComponent(url.hash.slice(1)))) failures.push(file + ' → ' + ref)
    } else if (!await isAsset(path)) failures.push(file + ' → ' + ref)
  }
  const expected = [...pages.keys()].filter(p => p !== '/404.html' && p.startsWith('/en/') === (prefix === '/en/'))
  for (const path of expected) {
    const clean = path.replace(/\/index\.html$/, '/').replace(/\.html$/, '')
    if (!listed.has(clean)) failures.push(file + '（目录遗漏 ' + clean + '）')
  }
  if (!body.includes(upstream.revision)) failures.push(file + '（缺少对应的源码提交）')
}
for (const name of ['routes', 'errors']) {
  const data = JSON.parse(await readFile(join(output, 'reference', name + '.json'), 'utf8'))
  const catalog = JSON.parse(await readFile(join(docsDir, '.vitepress', 'data', name + '.json'), 'utf8'))
  if (data.revision !== upstream.revision || JSON.stringify(data[name]) !== JSON.stringify(catalog)) {
    failures.push(name + '.json（与站内数据或源码版本不符）')
  }
}
const checkedDocs = await checkDocTimestamps(docsDir)
if (failures.length) throw new Error('站内链接与文档时间检查失败\n' + failures.join('\n'))
console.log(`已检查 ${pages.size} 个 HTML 页面的链接、锚点、静态资源、分享图与双语目录，并核验 ${checkedDocs} 篇文档的 createdAt / updatedAt。`)

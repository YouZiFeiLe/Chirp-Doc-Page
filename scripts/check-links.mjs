import { readFile, readdir, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, join } from 'node:path'
import { parse } from 'parse5'

const output = fileURLToPath(new URL('../docs/.vitepress/dist/', import.meta.url))
const docsDir = fileURLToPath(new URL('../docs/', import.meta.url))
const origin = 'https://docs.local'
const pages = new Map()
const failures = []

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
      const page = { name: relative, ids: new Set(), references: [] }
      collect(tree, page)
      pages.set('/' + relative, page)
    }
  }
}

function collect(node, page, state = { inCode: false, strongDepth: 0, emDepth: 0 }) {
  const attrs = Object.fromEntries((node.attrs ?? []).map((attr) => [attr.name, attr.value]))
  if (attrs.id) page.ids.add(attrs.id)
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
const checkedDocs = await checkDocTimestamps(docsDir)
if (failures.length) throw new Error('站内链接与文档时间检查失败\n' + failures.join('\n'))
console.log(`已检查 ${pages.size} 个 HTML 页面的站内链接、锚点及静态资源，并核验 ${checkedDocs} 篇文档的 createdAt / updatedAt。`)

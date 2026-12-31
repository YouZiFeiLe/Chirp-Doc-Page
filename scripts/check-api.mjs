// Compare the bilingual route index to the Go dispatch code in the documented build.
// This is a drift check. Review field semantics, handlers and error cases separately.
import assert from 'node:assert/strict'
import { projectFile, sourceText as load, upstream as version } from './upstream.mjs'

const groups = JSON.parse(await projectFile('docs/.vitepress/data/routes.json'))
const routes = groups.flatMap(g => g.items)

function capture(text, pattern) {
  const value = text.match(pattern)?.[1]
  assert.ok(value, 'Review upstream dispatch, could not find ' + pattern)
  return value
}

const sources = new Set([
  'internal/httpapi/server.go', 'internal/httpapi/sessions.go', 'internal/httpapi/sas.go',
  'internal/httpapi/signal.go', 'internal/adminhttp/admin.go', 'internal/httpapi/transfers.go',
  'internal/httpserver/tunnel.go', 'internal/httpserver/home.go',
])
for (const row of routes) {
  assert.match(row.source, /^internal\/[\w/]+\.go#L[1-9]\d*$/)
  sources.add(row.source.split('#')[0])
}
const files = Object.fromEntries(await Promise.all([...sources].map(async path => [path, await load(path)])))
const api = files['internal/httpapi/server.go']
const transfers = files['internal/httpapi/transfers.go']
const handlers = [api, files['internal/httpapi/sessions.go'], files['internal/httpapi/sas.go'], files['internal/adminhttp/admin.go']].join('\n')
const paths = new Set([...handlers.matchAll(/"(\/[\w-]+(?:\/[\w-]+)*)"/g)].map(m => m[1]))
const room = capture(handlers, /CutPrefix\(path, "\/room\/group\/"\)([\s\S]*?)default:/)
for (const [, op] of room.matchAll(/"([a-z-]+)"/g)) paths.add('/room/group/' + op)
for (const [, op] of transfers.matchAll(/if op == "([a-z-]+)"/g)) paths.add('/files/' + op)
for (const [, list] of transfers.matchAll(/case ("[a-z-]+"(?:,\s*"[a-z-]+")*):/g)) {
  for (const [, op] of list.matchAll(/"([a-z-]+)"/g)) paths.add('/files/' + op)
}
assert.deepEqual(routes.map(r => r.path).sort(), [...paths].sort(), 'Missing, duplicate or unexpected route')

// Parse positive literals, sums and left shifts. Reject unfamiliar expressions.
function byteLimit(expr) {
  return expr.replace(/[() ]/g, '').split('+').reduce((sum, term) => {
    const m = /^(\d+)(?:<<(\d+))?$/.exec(term)
    assert.ok(m, 'Review limit expression ' + expr)
    return sum + Number(m[1]) * 2 ** Number(m[2] || 0)
  }, 0)
}
const defaultBytes = byteLimit(capture(api, /limit := int64\(([^)]+)\)/))
const exceptions = capture(api, /limit := int64\([^)]+\)\s*switch r.URL.Path \{([\s\S]+?)\n\s*\}/)
const limits = new Map([
  ['/session/profile', Number(capture(api, /const profileBytes = (\d+)/))],
  ['/room/signal', byteLimit(capture(files['internal/httpapi/signal.go'], /maxSignalSize\s*=\s*([\d< ]+)/))],
])
let parsed = 0
for (const [, list, op, value] of exceptions.matchAll(/case ([^:]+):\s*limit (\+?=) ([^/\n]+)/g)) {
  parsed++
  for (const [, path] of list.matchAll(/"(\/[^"]+)"/g)) {
    assert.ok(paths.has(path), 'Unknown limit override for ' + path)
    limits.set(path, (op === '+=' ? defaultBytes : 0) + byteLimit(value))
  }
}
assert.equal(parsed, exceptions.match(/\bcase /g)?.length, 'Check new size override syntax')
for (const route of routes) {
  const { path, limit, fields, zh, en, source } = route
  assert.ok(fields && zh && en && zh !== en, 'Incomplete route ' + path)
  assert.equal(limit, limits.get(path) ?? defaultBytes, 'Wrong limit for ' + path)
  const [file, line] = source.split('#L')
  const code = files[file].split('\n')[Number(line) - 1]?.trim()
  const op = path.split('/').at(-1)
  const marker = ({
    '/session/profile': 'declareProfile', '/events': 'lobbyEvents', '/room/events': 'roomEvents',
    '/files/events': 'fileEvents', '/room/signal': 'proxySignal', '/room/group/report': 'Report(',
  })[path] ?? op + '"'
  assert.ok(code?.includes(marker), 'Review source link for ' + path + ' at ' + source + ' (' + code + ')')
}
const gateway = files['internal/httpserver/tunnel.go']
const home = files['internal/httpserver/home.go']
const publicPaths = new Set([...gateway.matchAll(/"(\/(?:[\w.-]+\/)*[\w.-]+)"/g)].map(m => m[1]))
for (const [, path] of home.matchAll(/"(\/(?:assets\/[\w.-]+)?)"/g)) publicPaths.add(path)
const prefix = capture(transfers, /TrimPrefix\(r.URL.Path, "([^"]+)"\)/)
const part = capture(transfers, /path\[1\] != "([^"]+)"/)
assert.ok(gateway.includes('"' + prefix + '"'))
publicPaths.add(prefix + '{transfer_id}/' + part + '/{index}')
for (const locale of ['', 'en/']) {
  const apiPage = await projectFile('docs/' + locale + 'reference/api.md')
  for (const path of publicPaths) {
    const mentioned = [...apiPage.matchAll(/`(?:(?:GET|HEAD|PUT) )?([^`\n]+)`/g)].some(m => m[1] === path)
    assert.ok(mentioned, 'Missing public route ' + path + ' in ' + locale + 'reference/api.md')
  }
}
console.log(version.revision.slice(0, 8) + ' • ' + routes.length + ' inner routes, size limits and source anchors • ' + publicPaths.size + ' public paths in both languages')

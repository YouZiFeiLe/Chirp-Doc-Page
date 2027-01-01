// Exercise the actual, serialized VitePress indexes with the same code as the dialog.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { resolveConfig } from 'vitepress'
import { createSearch } from '../docs/.vitepress/search-runtime.mjs'
import { menuLinks } from '../docs/.vitepress/shortcuts.mjs'

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8')
const { site } = await resolveConfig('docs', 'build')
const chunks = new URL('../docs/.vitepress/dist/assets/chunks/', import.meta.url)
const files = await readdir(chunks)
const codes = JSON.parse(await read('docs/.vitepress/data/errors.json')).map(r => r.code)
const paths = JSON.parse(await read('docs/.vitepress/data/routes.json')).flatMap(g => g.items.map(r => r.path))
const queries = [
  ['/', '什么是 Chirp', 'What is Chirp?'],
  ['/#ask-ai', '复制提示词', 'copy prompt'],
  ['/#ask-ai', '复制 AI 提示词', 'copy AI prompt'],
  ['/#ask-ai', '纯文本目录', 'Plain-text index'],
  ['/guide/first-call', '首次语音通话', 'first phone call'],
  ['/guide/first-call', '首次通话', 'How to make your first call'],
  ['/guide/clients', '下载客户端', 'download'],
  ['/guide/rooms-and-friends#join', '如何加入房间', 'How do I join a room?'],
  ['/guide/help#sound', '听不到声音', 'microphone not working'],
  ['/guide/devices#pair', '我要换手机', 'change phones'],
  ['/guide/devices#recover', '账号丢了', 'How do I recover my account?'],
  ['/guide/devices#missing', '密码忘了', 'forgot password'],
  ['/guide/devices#delete-account', '删除账号', 'delete account'],
  ['/hosting/', '部署指南', 'deployment guide'],
  ['/hosting/', '部署服务器', 'setup'],
  ['/hosting/', '怎么初始化', 'quick start'],
  ['/hosting/', 'Docker', 'Docker'],
  ['/hosting/verification#invite', '怎么生成邀请链接', 'invite link'],
  ['/hosting/verification#bootstrap', '首位管理员', 'first administrator'],
  ['/hosting/renewal', '服务器续期', 'annual renewal'],
  ['/hosting/maintenance#restore', '恢复备份', 'restore from backup'],
  ['/hosting/admin-console#maintenance', '维护', 'maintenance'],
  ['/reference/formal-verification', '形式化验证', 'formal verification'],
  ['/reference/api#public', '公网接口', 'public routes'],
  ['/reference/api', '接口文档', 'API'],
  ['/reference/error-codes', '错误码', 'error codes'],
]
const failures = []

for (const locale of ['root', 'en']) {
  const english = locale === 'en'
  const prefix = english ? '/en' : ''
  const { sidebar, nav } = site.locales[locale].themeConfig
  const menu = menuLinks(sidebar, nav, english)
  const candidates = files.filter(name => name.startsWith('@localSearchIndex' + locale + '.') && name.endsWith('.js'))
  assert.equal(candidates.length, 1, 'Build the docs before checking search')
  const { default: serialized } = await import(new URL(candidates[0], chunks))
  const search = createSearch(serialized, menu)
  const test = (query, expected, get = row => row?.id) => {
    const actual = get(search(query)[0])
    if (actual !== expected) failures.push(`${locale} "${query}" → ${actual}, expected ${expected}`)
  }
  for (const item of menu) test(item.text, item.link)
  for (const [path, zh, en] of queries) {
    test(english ? en : zh, prefix + path, row => path.includes('#') ? row?.id : row?.id.split('#')[0])
  }
  for (const code of codes) {
    test(code, code, row => row?.lookup?.value)
    if (!code.includes('_')) continue
    test(code.toLowerCase(), code, row => row?.lookup?.value)
    const stub = code.slice(0, -1)
    if (!search(stub).some(r => r.lookup?.value === code)) failures.push(`${locale} missing ${code} for ${stub}`)
  }
  for (const prefix of new Set(codes.filter(code => code.includes('_')).map(code => code.split('_')[0] + '_'))) {
    const actual = new Set(search(prefix).map(row => row.lookup?.value))
    for (const code of codes.filter(code => code.startsWith(prefix))) assert.ok(actual.has(code), 'Omitted ' + code)
  }
  test('PICKUP_EXPIRED', 'CLIENT_PICKUP_EXPIRED', row => row?.lookup?.value)
  test('UNEXPECTED', 'CLIENT_UNEXPECTED', row => row?.lookup?.value)
  test('/files/', true, row => row?.prefix)
  test('PUT /v6/', '/v6/transfers/{transfer_id}/chunks/{index}', row => row?.path)
  for (const path of paths) {
    test(path, path, row => row?.lookup?.value)
    test('POST ' + path, path, row => row?.lookup?.value)
  }
  const api = await read('docs' + prefix + '/reference/api.md')
  const section = api.split('{#public}')[1].split('\n## ')[0]
  const external = [...section.matchAll(/`(?:(GET|HEAD|PUT) )?(\/[^`\n]*)`/g)]
  const publicPaths = new Set(external.map(([, , path]) => path))
  assert.ok(publicPaths.size > 0)
  for (const [, method, path] of external) {
    test(path, prefix + '/reference/api#public')
    test((method || 'GET') + ' ' + path, path, row => row?.path)
    if (path.startsWith('/assets/')) test('HEAD ' + path, true, row => row?.method.includes('HEAD'))
    assert.ok(search(path)[0]?.method?.split(' / ').includes(method || 'GET'), 'Missing method for ' + path)
  }
  for (const row of Object.values(JSON.parse(serialized).storedFields)) {
    if (row.summary) assert.doesNotMatch(row.summary, /(?:&#?\w+;|^sh(?:cd|bash|python)|\x1e|\x1f)/)
  }
  console.log(`${locale} • ${menu.length} labels, ${queries.length} questions, ${codes.length} codes, ${paths.length} inner and ${publicPaths.size} public paths`)
}

assert.equal(failures.length, 0, failures.join('\n'))

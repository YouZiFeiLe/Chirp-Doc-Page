import { readFile, writeFile } from 'node:fs/promises'
import { sourceText, upstream } from './upstream.mjs'
import { parseFragment } from 'parse5'

const check = process.argv.includes('--check')
const file = new URL('../docs/.vitepress/data/errors.json', import.meta.url)

const read = path => sourceText('Client/' + path)

function add(messages, key, value, file) {
  if (!/^[A-Z][A-Z0-9_]+$/.test(key) || !value || messages.has(key)) {
    throw new Error(file + ' invalid or duplicate entry ' + key)
  }
  messages.set(key, value)
}

function apple(text, file) {
  const messages = new Map()
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('//')) continue
    const row = line.match(/^\s*"([A-Z0-9_]+)"\s*=\s*("(?:\\.|[^"\\])*")\s*;\s*$/)
    if (!row) throw new Error('Unexpected line in ' + file + ' ' + line)
    add(messages, row[1], JSON.parse(row[2]), file)
  }
  return messages
}

function android(text, file) {
  const messages = new Map()
  const arrays = [...text.matchAll(/<string-array name="client_error_messages">([\s\S]*?)<\/string-array>/g)]
  if (arrays.length !== 1) throw new Error('Missing or repeated client_error_messages in ' + file)
  for (const node of parseFragment(arrays[0][1]).childNodes) {
    if (node.nodeName === '#comment' || (node.nodeName === '#text' && !node.value.trim())) continue
    if (node.nodeName !== 'item' || node.childNodes.length !== 1 || node.childNodes[0].nodeName !== '#text') {
      throw new Error('Unexpected Android error resource structure in ' + file)
    }
    const entry = node.childNodes[0].value
    const split = entry.indexOf('=')
    // Stop if Android introduces formatting or new escape rules in this array.
    if (split < 1 || /\\[^nr't"\\]|%\d*\$?[sdf]/.test(entry)) throw new Error('Review Android resource ' + entry)
    const value = entry.slice(split + 1).replace(/\\([nr't"\\])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t' })[c] ?? c)
    add(messages, entry.slice(0, split), value, file)
  }
  return messages
}

function windows(text) {
  const messages = new Map()
  const block = text.match(/Error\(string code\) => code switch\s*\{([\s\S]*?)_ => SharedCopy\.Error\(code,\s*english\)\s*\};/)
  if (!block) throw new Error('Review Windows error dispatch and shared fallback')
  for (const line of block[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('//')) continue
    const row = line.match(/^\s*("[A-Z0-9_]+"(?: or "[A-Z0-9_]+")*) => T\(("(?:\\.|[^"\\])*"), ("(?:\\.|[^"\\])*")\),\s*$/)
    if (!row) throw new Error('Unexpected Windows mapping ' + line)
    for (const key of row[1].split(' or ')) {
      add(messages, JSON.parse(key), [JSON.parse(row[2]), JSON.parse(row[3])], 'WindowsErrors.cs')
    }
  }
  return messages
}

function pair(zh, en, label) {
  if (!zh.size || zh.size !== en.size) throw new Error('Missing translations for ' + label)
  const out = new Map()
  for (const [code, text] of zh) {
    if (!en.has(code)) throw new Error(label + ' missing English ' + code)
    out.set(code, [text, en.get(code)])
  }
  return out
}

const [swift, appleZh, appleEn, androidZh, androidEn, win, shared, project] = await Promise.all([
  'apple/Shared/ClientError.swift',
  'apple/Shared/Resources/zh-Hans.lproj/Errors.strings',
  'apple/Shared/Resources/en.lproj/Errors.strings',
  'android/app/src/main/res/values-zh-rCN/strings.xml',
  'android/app/src/main/res/values/strings.xml',
  'windows/Chirp/WindowsErrors.cs',
  'windows/Chirp/SharedCopy.cs',
  'windows/Chirp/Chirp.csproj',
].map(read))

const catalogs = {
  apple: pair(apple(appleZh, 'zh-Hans'), apple(appleEn, 'en'), 'Apple'),
  windows: windows(win),
  android: pair(android(androidZh, 'values-zh-rCN'), android(androidEn, 'values'), 'Android'),
}
const cases = [...swift.matchAll(/^\s*case\s+\w+\s*=\s*"([A-Z0-9_]+)"/gm)].map(m => m[1])
if (new Set(cases).size !== cases.length || cases.length !== catalogs.apple.size || cases.some(k => !catalogs.apple.has(k))) {
  throw new Error('ClientError.swift and Errors.strings differ')
}
if (!shared.includes('messages.GetValueOrDefault(code) ?? messages.GetValueOrDefault("CLIENT_" + code)')
    || ['zh-Hans', 'en'].some(locale => !project.includes(locale + '.lproj\\Errors.strings'))) {
  throw new Error('Review the Windows shared error lookup in the app and documentation')
}
const codes = [...new Set(Object.values(catalogs).flatMap(m => [...m.keys()]))].sort()
const lines = codes.map(code => JSON.stringify({ code, ...Object.fromEntries(
  Object.entries(catalogs).map(([platform, messages]) => [platform, messages.get(code)])
)}))
const result = '[\n  ' + lines.join(',\n  ') + '\n]\n'
if (check) {
  if (result !== await readFile(file, 'utf8')) throw new Error('Outdated catalog. Run npm run sync:errors')
} else {
  await writeFile(file, result)
}
console.log(upstream.revision.slice(0, 8), 'Apple', cases.length, 'Windows overrides', catalogs.windows.size, 'Android', catalogs.android.size, 'distinct keys', codes.length)

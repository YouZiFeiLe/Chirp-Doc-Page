import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export const projectFile = path => readFile(new URL('../' + path, import.meta.url), 'utf8')
export const upstream = JSON.parse(await projectFile('upstream.json'))
const base = 'https://raw.githubusercontent.com/' + upstream.repository + '/' + upstream.revision + '/'

// Use the same source tree for the Go handlers, deployment files and all clients.
// Keep original bytes for checksums. Never run downloaded code.
export async function sourceBytes(path) {
  const source = process.env.CHIRP_SOURCE_DIR
  if (source) return readFile(resolve(source, path))
  const result = await fetch(base + path, { signal: AbortSignal.timeout(30000) })
  if (!result.ok) throw new Error(path + ' (' + result.status + ')')
  return Buffer.from(await result.arrayBuffer())
}
export const sourceText = async path => (await sourceBytes(path)).toString('utf8')

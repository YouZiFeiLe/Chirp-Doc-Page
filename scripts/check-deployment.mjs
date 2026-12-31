// Check the instructions as written. No Docker daemon, credentials or live site required.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { projectFile, sourceBytes, upstream } from './upstream.mjs'

const { repository, revision, snapshot, imageDigest } = upstream
const snippet = name => projectFile('docs/.vitepress/snippets/' + name)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const image = 'docker.io/youzifeile/chirp-server:' + snapshot
const helper = await readFile(new URL('../docs/public/tools/renew-online.py', import.meta.url))
const inputs = ['compose.yaml', 'deploy/start.sh', 'deploy/site.sh']
const download = await snippet('get-site.sh')
assert.match(revision, /^[0-9a-f]{40}$/)
assert.match(imageDigest, /^sha256:[0-9a-f]{64}$/)
assert.equal(download.match(/^\s*base=(\S+)$/m)?.[1], 'https://raw.githubusercontent.com/' + repository + '/' + revision)
assert.equal(download.match(/for file in (.+?); do/)?.[1], inputs.join(' '))
const checksums = download.match(/<<'SUMS'\n([\s\S]*?)\nSUMS\b/)?.[1].split('\n')
assert.equal(checksums?.length, inputs.length, 'Review file checksums in get-site.sh')
const pulls = ['pull.sh', 'pull-app.sh', 'upgrade-pull.sh', 'upgrade-check.sh', 'offline-image.sh', 'offline-init.sh', 'rotate-restore.sh']
const templates = ['http-01.env', 'dns-01.env', 'existing-nginx.env']
const docs = {}
for (const name of [...pulls, ...templates, 'review-init.sh', 'build-app.sh']) {
  const text = docs[name] = await snippet(name)
  if (pulls.includes(name)) {
    assert.equal(text.match(/^\s*(?:image|ref)=(\S+)$/m)?.[1], image, name)
    assert.deepEqual(text.match(/sha256:[a-f0-9]{64}/g), [imageDigest], name)
  } else if (templates.includes(name)) {
    assert.deepEqual(text.match(/^CHIRP_IMAGE=.*$/gm), ['CHIRP_IMAGE=' + image], name)
  } else {
    const tags = text.match(/chirp-local:[\w.-]+/g)
    assert.ok(tags?.every(tag => tag === 'chirp-local:' + snapshot), name)
  }
}
assert.ok(docs['build-app.sh'].includes('test "$(git rev-parse HEAD)" = ' + revision + '\n'))
assert.ok(docs['build-app.sh'].includes('test "$(cat VERSION)" = ' + snapshot + '\n'))
for (const lang of ['', 'en/']) {
  const hosting = name => projectFile('docs/' + lang + 'hosting/' + name + '.md')
  const renewal = await hosting('renewal')
  assert.ok(renewal.includes('href="/tools/renew-online.py"'), 'Missing helper download')
  assert.deepEqual(renewal.match(/^[0-9a-f]{64}$/gm), [hash(helper)], lang + 'renewal.md')
  const manual = await hosting('manual')
  assert.ok(manual.includes('git switch --detach ' + revision + ' &&\n'))
  assert.ok(manual.includes('test "$(git rev-parse HEAD)" = ' + revision + ' &&\n'))
  assert.ok((await hosting('maintenance')).includes('CHIRP_IMAGE=' + image))
  for (const page of ['index', 'existing-nginx', 'http-01', 'dns-01']) {
    assert.ok((await hosting(page)).includes(snapshot), lang + page + ' version check')
  }
}
console.log(snapshot + ' • ' + templates.length + ' .env templates, ' + pulls.length + ' image references, renewal tool and both guides')

if (process.argv.includes('--registry')) {
  const url = 'https://hub.docker.com/v2/namespaces/youzifeile/repositories/chirp-server/tags/' + encodeURIComponent(snapshot)
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error('Docker Hub (' + response.status + ')')
  const tag = await response.json()
  assert.equal(tag.name, snapshot)
  assert.equal(tag.digest, imageDigest, 'Review image and published digest before changing any pin')
  assert.ok(tag.images.some(i => i.os === 'linux' && i.architecture === 'amd64' && i.digest === imageDigest),
    'Review target architecture and manifest format')
  console.log(image + ' • linux/amd64 • ' + imageDigest)
} else if (!process.argv.includes('--docs-only')) {
  const [version, ...files] = await Promise.all(['VERSION', ...inputs].map(sourceBytes))
  assert.equal(version.toString().trim(), snapshot, 'VERSION')
  assert.deepEqual(checksums, files.map((bytes, i) => hash(bytes) + '  ' + inputs[i]), 'Check files and line endings')
  const compose = files[0].toString()
  assert.ok(compose.includes('CHIRP_IMAGE:-' + image.split(':')[0] + ':latest}'))
  const [livekit, swag] = [...compose.matchAll(/^\s*image: (docker.io\/\S+)$/gm)].map(m => m[1])
  assert.ok(livekit?.startsWith('docker.io/livekit/livekit-server:'))
  assert.ok(swag?.startsWith('docker.io/linuxserver/swag:'))
  for (const name of ['pull.sh', 'pull-app.sh', 'upgrade-pull.sh', 'upgrade-check.sh', 'review-init.sh']) {
    assert.ok(docs[name].includes(livekit), 'Check LiveKit version in ' + name)
  }
  for (const name of ['pull.sh', 'upgrade-pull.sh', 'upgrade-check.sh']) {
    assert.ok(docs[name].includes(swag), 'Check SWAG version in ' + name)
  }
  for (const lang of ['', 'en/']) {
    assert.ok((await projectFile('docs/' + lang + 'hosting/dns-01.md')).includes('image=' + swag + '\n'))
  }
  for (const name of templates) {
    for (const [, key] of docs[name].matchAll(/^(CHIRP_\w+)=/gm)) {
      assert.ok(compose.includes('$' + '{' + key + ':'), 'Unknown Compose variable ' + key)
    }
  }
  console.log(revision.slice(0, 8) + ' • VERSION, ' + inputs.join(', ') + ' • LiveKit and SWAG')
}

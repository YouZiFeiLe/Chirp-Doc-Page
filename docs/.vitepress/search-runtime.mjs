import MiniSearch from 'minisearch'

// Use the same tokenizer in the Node builder and in the browser. Overlapping
// Han pairs also match words outside a particular browser's dictionary.
export function tokenize(text) {
  const clean = text.normalize('NFKC').replace(/如何|怎么|怎样|请问|为什么|哪儿|哪里|我要|我想/g, ' ')
  const words = clean.match(/[\p{Script=Han}]+|[\p{Script=Latin}\p{N}_]+|[\p{L}]+/gu) ?? []
  return words.flatMap(word => {
    if (/^(a|an|the|to|is|i|my|how|do|in|of|your|for|can|and)$/i.test(word)) return []
    if (!/^\p{Script=Han}/u.test(word) || word.length < 2) return [word]
    return Array.from(word.slice(1), (_, i) => word.slice(i, i + 2))
  })
}

export const fields = ['title', 'titles', 'text', 'keywords']
export const storeFields = ['title', 'titles', 'summary', 'lookups']

const normalize = text => text.trim().normalize('NFKC').replace(/\s+/g, ' ').toLowerCase()

export function createSearch(serialized, links) {
  const data = JSON.parse(serialized)
  const index = MiniSearch.loadJS(data, {
    fields, storeFields, tokenize,
    searchOptions: {
      prefix: true,
      combineWith: 'AND',
      fuzzy: term => term.length >= 5 && !term.includes('_') ? 0.18 : false,
      boost: { title: 4, text: 2, titles: 1, keywords: 14 },
    },
  })

  const codes = new Map()
  const routes = new Map()
  for (const id of Object.values(data.documentIds)) {
    const row = index.getStoredFields(id)
    for (const value of row?.lookups ?? []) {
      if (id.endsWith('#public')) {
        routes.set(value.path, { id, title: row.title, titles: row.titles, summary: row.summary, ...value })
        continue
      }
      const type = value.startsWith('/') ? 'api' : 'error-codes'
      const map = type === 'api' ? routes : codes
      map.set(value, { id, title: row.title, titles: row.titles, method: type === 'api' ? 'POST' : undefined,
        lookup: { page: type, value } })
    }
  }

  // Direct lookups are independent of language, term frequency and fuzzy
  // matching. A normal word like "maintenance" must still find the guide.
  const shortcuts = new Map()
  for (const { link, text, aliases = [] } of links) {
    const target = { id: link, title: text, titles: [] }
    for (const label of [text, ...aliases]) shortcuts.set(normalize(label), target)
  }
  return function search(text) {
    const raw = text.trim().normalize('NFKC')
    if (!raw) return []
    const query = normalize(raw)
    const method = query.match(/^(post|get|head|put)\s+(?=\/)/)?.[1]?.toUpperCase()
    const path = method ? query.slice(method.length + 1) : query
    const subject = query.replace(/^(?:如何|怎么|怎样|请问|我要|我想|\s)+/, '').replace(/[?？。]+$/, '').trim()
    const code = query === 'maintenance' && raw !== 'MAINTENANCE' ? raw : raw.toUpperCase()
    let direct = shortcuts.get(query) ?? shortcuts.get(subject) ?? codes.get(code)
    if (path.startsWith('/')) {
      direct = routes.get(path)
      if (!direct && path.length > 1) {
        const options = [...routes].filter(([route]) => route.startsWith(path)).map(([, row]) => row)
        const hit = options.find(row => row.method.split(' / ').includes(method)) ?? options[0]
        if (hit) direct = hit.lookup
          ? { ...hit, method: undefined, prefix: true, lookup: { page: 'api', value: path } }
          : hit
      }
    }
    const results = index.search(query)
    // A short identifier can match many codes. Keep them all navigable, and
    // show the exact name when a Windows hint uses the CLIENT_ prefix.
    const identifier = /^[A-Z0-9]+_[A-Z_0-9]*$/.test(code) || /^[A-Z]{3,}$/.test(raw)
    if (identifier && !shortcuts.has(query) && !path.startsWith('/')) {
      const matches = [...codes].filter(([key]) => key.startsWith(code) ||
        key.startsWith('CLIENT_' + code)).map(([, row]) => row)
      if (matches.length) {
        const preferred = codes.get(code) ?? codes.get('CLIENT_' + code)
        if (preferred) matches.sort((a, b) => Number(b === preferred) - Number(a === preferred))
        return [...matches, ...results.filter(row => row.id !== matches[0].id).slice(0, 16)]
      }
    }
    if (!direct) return results.slice(0, 16)
    const page = direct.id.split('#')[0]
    const matching = results.find(r => r.id === direct.id ||
      (!direct.id.includes('#') && r.id.split('#')[0] === page && !r.titles.length))
    const first = { ...matching, ...direct }
    return [first, ...results.filter(r => r.id !== direct.id && r !== matching)].slice(0, 16)
  }
}

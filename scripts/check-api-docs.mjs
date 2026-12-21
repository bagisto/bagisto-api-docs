#!/usr/bin/env node
// Checks the hand-written VitePress pages under src/api against the schema the API
// package generates (openapi-shop.json, openapi-admin.json, shop.graphql, admin.graphql),
// and reports every GraphQL field, mutation payload key, REST path and HTTP method that
// has drifted away from it. Run: `npm run docs:check` (add `--json` for machine output).
//
// The schema directory comes from `--schema <dir>`, else $API_DOCS_SCHEMA, else the first
// of <repo>/schema or <repo>/../api-docs-work/schema that exists, so the same invocation
// works in a local checkout and in CI.
//
// src/public/llms.txt and src/public/llms-full.txt are generated output and are never read.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PAGES_DIR = path.join(ROOT, 'src')
const EXCLUDED_DIRS = ['public', '.vitepress', 'node_modules']
const NON_OPERATION_SEGMENTS = new Set(['graphql', 'graphiql', 'docs'])

const EXCLUDED_PAGES = ['api/for-developers']
const SCHEMA_FILES = ['openapi-shop.json', 'openapi-admin.json', 'shop.graphql', 'admin.graphql']
const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete']
const METHOD_WORDS = 'GET|POST|PUT|PATCH|DELETE'

const CHECKS = {
  'graphql-operation': 'GraphQL field invoked by a page is not a root field of the schema',
  'graphql-payload-key': "Key inside a mutation payload is not the field the schema's payload type declares",
  'graphql-example': 'Runnable example in frontmatter is not coherent GraphQL',
  'rest-path': 'REST path mentioned by a page is not in the OpenAPI document',
  'rest-method': 'HTTP method shown for a REST path is not one that path declares',
  'rest-path-param': "Path parameter is named differently from the spec's",
  'rest-path-shape': 'Literal path segment sits where the spec declares a parameter',
}

/**
 * Parse the command line into options.
 */
function parseArgs(argv) {
  const options = { schema: null, renames: null, json: false, summaryOnly: false, only: null, strict: false }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]

    if (arg === '--json') options.json = true
    else if (arg === '--summary' || arg === '--summary-only') options.summaryOnly = true
    else if (arg === '--strict') options.strict = true
    else if (arg === '--schema') options.schema = argv[++i]
    else if (arg.startsWith('--schema=')) options.schema = arg.slice('--schema='.length)
    else if (arg === '--renames') options.renames = argv[++i]
    else if (arg.startsWith('--renames=')) options.renames = arg.slice('--renames='.length)
    else if (arg === '--only') options.only = (argv[++i] || '').split(',').filter(Boolean)
    else if (arg.startsWith('--only=')) options.only = arg.slice('--only='.length).split(',').filter(Boolean)
    else if (arg === '--help' || arg === '-h') options.help = true
    else if (!arg.startsWith('-') && !options.schema) options.schema = arg
    else throw new Error(`Unknown argument: ${arg}`)
  }

  return options
}

/**
 * Resolve the directory holding the four schema artifacts.
 */
function resolveSchemaDir(requested) {
  const candidates = requested
    ? [requested]
    : [
        process.env.API_DOCS_SCHEMA,
        path.join(ROOT, 'schema'),
        path.resolve(ROOT, '..', 'api-docs-work', 'schema'),
      ].filter(Boolean)

  for (const candidate of candidates) {
    const dir = path.resolve(candidate)

    if (SCHEMA_FILES.every((name) => fs.existsSync(path.join(dir, name)))) return dir
  }

  throw new Error(
    `No directory holding ${SCHEMA_FILES.join(', ')}. Looked in:\n  ${candidates.map((c) => path.resolve(c)).join('\n  ')}\n` +
      'Pass one with --schema <dir> or set API_DOCS_SCHEMA.'
  )
}

/**
 * List every documentation page, newest-first order not guaranteed.
 */
function listPages(dir) {
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name))
    .filter((file) => {
      const rel = path.relative(dir, file)

      const url = rel.split(path.sep).join('/')

      return (
        !EXCLUDED_DIRS.some((excluded) => rel.split(path.sep).includes(excluded)) &&
        !EXCLUDED_PAGES.some((excluded) => url.startsWith(`${excluded}/`))
      )
    })
    .sort()
}

/**
 * Blank out GraphQL comments and string literals, keeping every offset and newline.
 */
function maskGraphql(text) {
  const out = text.split('')
  let i = 0

  while (i < text.length) {
    if (text[i] === '#') {
      while (i < text.length && text[i] !== '\n') out[i++] = ' '
      continue
    }

    if (text[i] !== '"') {
      i++
      continue
    }

    const quote = text.startsWith('"""', i) ? '"""' : '"'
    for (let k = 0; k < quote.length; k++) out[i + k] = ' '
    let j = i + quote.length

    while (j < text.length) {
      if (quote === '"' && text[j] === '\\') {
        out[j] = ' '
        if (j + 1 < text.length) out[j + 1] = ' '
        j += 2
        continue
      }

      if (text.startsWith(quote, j)) {
        for (let k = 0; k < quote.length; k++) out[j + k] = ' '
        j += quote.length
        break
      }

      if (quote === '"' && text[j] === '\n') break

      if (text[j] !== '\n') out[j] = ' '
      j++
    }

    i = j
  }

  return out.join('')
}

/**
 * Line number, counted from 1, of an offset in a text.
 */
function lineOf(text, offset) {
  let line = 1

  for (let i = 0; i < offset && i < text.length; i++) {
    if (text[i] === '\n') line++
  }

  return line
}

/**
 * Index of the bracket closing the one at `start`.
 */
function matchBracket(src, start, open, close) {
  let depth = 0

  for (let i = start; i < src.length; i++) {
    if (src[i] === open) depth++
    else if (src[i] === close && --depth === 0) return i
  }

  return -1
}

const NAME_RE = /[A-Za-z_]\w*/y
const WS_RE = /[\s,]+/y

/**
 * Advance past whitespace and commas.
 */
function skipWs(src, i) {
  WS_RE.lastIndex = i

  return WS_RE.exec(src) ? WS_RE.lastIndex : i
}

/**
 * Read an identifier at `i`, or null.
 */
function readName(src, i) {
  NAME_RE.lastIndex = i
  const match = NAME_RE.exec(src)

  return match ? { name: match[0], end: NAME_RE.lastIndex } : null
}

/**
 * Parse a selection set starting at the `{` at `start`.
 */
function parseSelectionSet(src, start, depth = 0) {
  const fields = []
  let i = start + 1

  if (depth > 60) return { fields, end: src.length, unterminated: true }

  while (i < src.length) {
    i = skipWs(src, i)

    if (i >= src.length) break

    if (src[i] === '}') return { fields, end: i + 1 }

    if (src.startsWith('...', i)) {
      i = skipWs(src, i + 3)
      const spread = readName(src, i)

      if (spread) i = spread.end
      i = skipWs(src, i)

      if (spread && spread.name === 'on') {
        const typeName = readName(src, i)
        if (typeName) i = skipWs(src, typeName.end)
      }

      if (src[i] === '{') {
        const inner = parseSelectionSet(src, i, depth + 1)
        fields.push(...inner.fields)
        i = inner.end
        if (inner.unterminated) return { fields, end: i, unterminated: true }
        continue
      }

      continue
    }

    const first = readName(src, i)

    if (!first) {
      i++
      continue
    }

    const offset = i
    let name = first.name
    let alias = null
    i = skipWs(src, first.end)

    if (src[i] === ':') {
      alias = name
      i = skipWs(src, i + 1)
      const target = readName(src, i)

      if (!target) continue
      name = target.name
      i = skipWs(src, target.end)
    }

    if (src[i] === '(') {
      const close = matchBracket(src, i, '(', ')')

      if (close === -1) return { fields, end: src.length, unterminated: true }
      i = skipWs(src, close + 1)
    }

    while (src[i] === '@') {
      const directive = readName(src, i + 1)
      i = directive ? skipWs(src, directive.end) : i + 1

      if (src[i] === '(') {
        const close = matchBracket(src, i, '(', ')')

        if (close === -1) return { fields, end: src.length, unterminated: true }
        i = skipWs(src, close + 1)
      }
    }

    let sub = null

    if (src[i] === '{') {
      const inner = parseSelectionSet(src, i, depth + 1)
      sub = inner.fields
      i = inner.end

      if (inner.unterminated) {
        fields.push({ name, alias, offset, sub })

        return { fields, end: i, unterminated: true }
      }
    }

    fields.push({ name, alias, offset, sub })
  }

  return { fields, end: i, unterminated: true }
}

const KEYWORD_RE = /(query|mutation|subscription|fragment)\b/y
const SDL_RE = /(extend|type|input|interface|enum|union|scalar|schema|directive)\b/y

/**
 * Skip a schema definition, which is not an operation, from just after its keyword.
 */
function skipDefinition(src, from) {
  for (let i = from; i < src.length; i++) {
    if (src[i] === '{') {
      const close = matchBracket(src, i, '{', '}')

      return close === -1 ? src.length : close + 1
    }

    if (src.startsWith('\n\n', i)) return i
  }

  return src.length
}

/**
 * Parse a GraphQL document into its operations, tolerating anything it cannot read.
 */
function parseGraphqlDocument(text) {
  const src = maskGraphql(text)
  const operations = []
  const problems = []
  let i = 0

  while (i < src.length) {
    i = skipWs(src, i)

    if (i >= src.length) break

    if (src[i] === '{') {
      const set = parseSelectionSet(src, i)
      operations.push({ kind: 'query', name: null, offset: i, fields: set.fields })

      if (set.unterminated) problems.push({ reason: 'unbalanced braces', offset: i })
      i = set.end
      continue
    }

    KEYWORD_RE.lastIndex = i
    const keyword = KEYWORD_RE.exec(src)

    if (!keyword) {
      SDL_RE.lastIndex = i
      const definition = SDL_RE.exec(src)

      if (definition) {
        i = skipDefinition(src, SDL_RE.lastIndex)
        continue
      }

      const token = readName(src, i)
      i = token ? token.end : i + 1
      continue
    }

    i = skipWs(src, KEYWORD_RE.lastIndex)
    const named = readName(src, i)

    if (named) i = skipWs(src, named.end)

    if (keyword[1] === 'fragment') {
      if (named && named.name === 'on') i = skipWs(src, i)
      const onType = readName(src, i)

      if (onType) i = skipWs(src, onType.end)
      if (src[i] === '{') {
        const set = parseSelectionSet(src, i)
        i = set.end
        if (set.unterminated) problems.push({ reason: 'unbalanced braces', offset: keyword.index })
      }

      continue
    }

    if (src[i] === '(') {
      const close = matchBracket(src, i, '(', ')')

      if (close === -1) {
        problems.push({ reason: 'unbalanced variable definitions', offset: keyword.index })
        break
      }

      i = skipWs(src, close + 1)
    }

    while (src[i] === '@') {
      const directive = readName(src, i + 1)
      i = directive ? skipWs(src, directive.end) : i + 1

      if (src[i] === '(') {
        const close = matchBracket(src, i, '(', ')')

        if (close === -1) break
        i = skipWs(src, close + 1)
      }
    }

    if (src[i] !== '{') {
      problems.push({ reason: 'operation has no selection set', offset: keyword.index })
      continue
    }

    const set = parseSelectionSet(src, i)
    operations.push({
      kind: keyword[1],
      name: named ? named.name : null,
      offset: keyword.index,
      fields: set.fields,
    })

    if (set.unterminated) problems.push({ reason: 'unbalanced braces', offset: keyword.index })
    i = set.end
  }

  return { operations, problems }
}

/**
 * Read the fields of one SDL object type as a map of name to return type.
 */
function parseObjectTypeFields(sdl, masked, typeName) {
  const header = new RegExp(`^(?:extend\\s+)?type\\s+${typeName}\\b[^{]*\\{`, 'm')
  const match = header.exec(masked)
  const fields = new Map()

  if (!match) return fields

  const open = match.index + match[0].length - 1
  const close = matchBracket(masked, open, '{', '}')
  let i = open + 1

  while (i < close) {
    i = skipWs(masked, i)

    if (i >= close) break

    const name = readName(masked, i)

    if (!name) {
      i++
      continue
    }

    const offset = i
    i = skipWs(masked, name.end)

    if (masked[i] === '(') {
      const parenClose = matchBracket(masked, i, '(', ')')

      if (parenClose === -1) break
      i = skipWs(masked, parenClose + 1)
    }

    if (masked[i] !== ':') continue

    i = skipWs(masked, i + 1)
    const typeStart = i

    while (i < close && /[\w![\]]/.test(masked[i])) i++

    fields.set(name.name, { type: sdl.slice(typeStart, i).replace(/[![\]]/g, ''), offset })
  }

  return fields
}

/**
 * Load a GraphQL SDL file into its root fields and each mutation's payload key.
 */
function loadGraphqlSchema(file, surface) {
  const sdl = fs.readFileSync(file, 'utf8')
  const masked = maskGraphql(sdl)
  const queries = parseObjectTypeFields(sdl, masked, 'Query')
  const mutations = parseObjectTypeFields(sdl, masked, 'Mutation')
  const payloadKeys = new Map()

  for (const [name, field] of mutations) {
    const payload = parseObjectTypeFields(sdl, masked, field.type)
    const keys = [...payload.keys()].filter((key) => key !== 'clientMutationId')

    payloadKeys.set(name, { payloadType: field.type, keys })
  }

  return {
    surface,
    file,
    queries: new Set(queries.keys()),
    mutations: new Set(mutations.keys()),
    rootFields: new Set([...queries.keys(), ...mutations.keys()]),
    payloadKeys,
  }
}

/**
 * Load an OpenAPI document into a comparable list of paths and operations.
 */
function loadOpenapi(file, surface) {
  const document = JSON.parse(fs.readFileSync(file, 'utf8'))
  const paths = []
  const operations = new Set()

  for (const [pathname, item] of Object.entries(document.paths ?? {})) {
    const methods = HTTP_METHODS.filter((method) => item[method])

    paths.push({ path: pathname, segments: pathname.split('/').filter(Boolean), methods })
    for (const method of methods) operations.add(`${method.toUpperCase()} ${pathname}`)
  }

  return { surface, file, paths, operations }
}

/**
 * Read the before/after rename tables out of the upgrade notes, when they are at hand.
 */
function loadRenames(requested, schemaDir) {
  const candidates = [
    requested,
    process.env.API_DOCS_RENAMES,
    path.resolve(schemaDir, '..', 'upgrade-main.md'),
    path.join(schemaDir, 'upgrade-main.md'),
  ].filter(Boolean)

  const file = candidates.map((candidate) => path.resolve(candidate)).find((candidate) => fs.existsSync(candidate))
  const renames = { file, exact: new Map(), patterns: [] }

  if (!file) return renames

  const notes = fs.readFileSync(file, 'utf8').split('\n')
  const start = notes.findIndex((line) => /^##\s*9\.\s/.test(line))

  if (start === -1) return renames

  const after = notes.slice(start + 1).findIndex((line) => /^##\s(?!#)/.test(line))
  const section = notes.slice(start, after === -1 ? notes.length : start + 1 + after)

  for (const line of section) {
    const row = /^\|([^|]+)\|([^|]+)\|\s*$/.exec(line)

    if (!row) continue

    const before = [...row[1].matchAll(/`([^`]+)`/g)].map((match) => renameKey(match[1].trim())).filter(Boolean)
    const after = [...row[2].matchAll(/`([^`]+)`/g)].map((match) => match[1].trim()).filter(renameKey)

    if (!before.length || !after.length) continue

    for (const name of before) {
      if (name.includes('{Resource}')) {
        const source = `^${name.split('{Resource}').map(escapeForRegex).join('(.+)')}$`
        const target = after.find((candidate) => candidate.includes('{Resource}'))

        if (target) renames.patterns.push({ from: new RegExp(source), to: target })
        continue
      }

      if (renames.exact.has(name)) continue

      renames.exact.set(name, { to: after, ambiguous: after.length > 1 })
    }
  }

  return renames
}

/**
 * Normalise a name from a rename table to the key the checks look up, or null.
 */
function renameKey(token) {
  const withMethod = new RegExp(`^(?:${METHOD_WORDS})\\s+(/api/(?:shop|admin)/\\S+)$`, 'i').exec(token)

  if (withMethod) return withMethod[1]
  if (/^\/api\/(shop|admin)\/\S+$/.test(token)) return token
  if (/^[A-Za-z_][\w{}]*$/.test(token)) return token

  return null
}

/**
 * Escape a literal for use inside a regular expression.
 */
function escapeForRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Resolve the new name of a renamed operation, or null.
 */
function resolveRename(renames, name) {
  const exact = renames.exact.get(name)

  if (exact) return exact

  for (const pattern of renames.patterns) {
    const match = pattern.from.exec(name)

    if (match) return { to: [pattern.to.replace('{Resource}', match[1])], ambiguous: false }
  }

  return null
}

/**
 * Whether an SDL or OpenAPI path segment is a parameter placeholder.
 */
function isPlaceholder(segment) {
  return /^\{.+\}$/.test(segment)
}

/**
 * Whether a documented path segment reads as a value rather than a resource name.
 */
function looksLikeValue(segment) {
  return (
    /^\d+$/.test(segment) ||
    isPlaceholder(segment) ||
    /^[:<$]/.test(segment) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(segment) ||
    /\d/.test(segment)
  )
}

/**
 * Find the OpenAPI path a documented path refers to, allowing for parameter naming.
 */
function matchSpecPath(spec, segments) {
  const sameLength = spec.paths.filter((entry) => entry.segments.length === segments.length)
  const exact = sameLength.find((entry) => entry.segments.every((segment, i) => segment === segments[i]))

  if (exact) return { entry: exact, params: [], literalsInParams: [] }

  const loose = sameLength
    .filter((entry) => entry.segments.every((segment, i) => isPlaceholder(segment) || segment === segments[i]))
    .sort((a, b) => a.segments.filter(isPlaceholder).length - b.segments.filter(isPlaceholder).length)

  if (!loose.length) return null

  const entry = loose[0]
  const params = []
  const literalsInParams = []

  entry.segments.forEach((segment, i) => {
    if (!isPlaceholder(segment)) return

    if (isPlaceholder(segments[i]) && segments[i] !== segment) params.push({ documented: segments[i], spec: segment })
    else if (!looksLikeValue(segments[i])) literalsInParams.push({ documented: segments[i], spec: segment })
  })

  return { entry, params, literalsInParams }
}

const FRONTMATTER_KEY_RE = /^(\s*)(?:-\s+)?([A-Za-z_][\w-]*):\s*(\|[-+]?|>[-+]?)?\s*(.*)$/

/**
 * Pull the `examples:` entries out of a page's frontmatter without a YAML parser.
 */
function parseFrontmatterExamples(lines) {
  if (lines[0] !== '---') return { end: 0, examples: [] }

  let end = lines.length

  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---') {
      end = i
      break
    }
  }

  const examples = []
  let inExamples = false
  let current = null
  let i = 1

  while (i < end) {
    const line = lines[i]

    if (/^examples:\s*$/.test(line)) {
      inExamples = true
      i++
      continue
    }

    if (inExamples && /^\S/.test(line)) inExamples = false

    if (!inExamples) {
      i++
      continue
    }

    const match = FRONTMATTER_KEY_RE.exec(line)

    if (!match) {
      i++
      continue
    }

    const [, indent, key, block, inline] = match
    const isItemStart = /^\s*-\s/.test(line)

    if (isItemStart && indent.length <= 2) {
      current = { id: null, line: i + 1, blocks: new Map() }
      examples.push(current)
    }

    if (!current) {
      i++
      continue
    }

    if (key === 'id' && !current.id) current.id = inline.trim() || null

    if (!block) {
      i++
      continue
    }

    const body = []
    let j = i + 1
    let baseIndent = null

    while (j < end) {
      const next = lines[j]

      if (next.trim() === '') {
        body.push('')
        j++
        continue
      }

      const nextIndent = next.length - next.trimStart().length

      if (nextIndent <= indent.length) break
      if (baseIndent === null) baseIndent = nextIndent

      body.push(next.slice(Math.min(baseIndent, nextIndent)))
      j++
    }

    current.blocks.set(key, { text: body.join('\n'), line: i + 2, length: body.length })
    i = j
  }

  return { end, examples }
}

/**
 * Walk the body once and return each fence with its language, first line and text.
 */
function collectFenceBodies(lines, from) {
  const fences = []
  let open = null

  for (let i = from; i < lines.length; i++) {
    const fence = /^\s*(`{3,}|~{3,})\s*([A-Za-z0-9_-]*)\s*$/.exec(lines[i])

    if (!fence) {
      if (open) open.body.push(lines[i])
      continue
    }

    if (!open) {
      open = { marker: fence[1][0], lang: fence[2].toLowerCase(), start: i, body: [] }
      continue
    }

    if (fence[1][0] !== open.marker || fence[2]) {
      open.body.push(lines[i])
      continue
    }

    fences.push({ lang: open.lang, line: open.start + 2, text: open.body.join('\n') })
    open = null
  }

  if (open) fences.push({ lang: open.lang, line: open.start + 2, text: open.body.join('\n') })

  return fences
}

/**
 * Whether a frontmatter `query:` block holds an HTTP request rather than GraphQL.
 */
function isHttpRequest(text) {
  const head = text.trimStart()

  return /^curl\b/.test(head) || new RegExp(`^(?:${METHOD_WORDS})\\s+\\S`).test(head) || /^https?:\/\//.test(head)
}

/**
 * Decide which API surface a page documents from its path.
 */
function surfaceOf(relativePath) {
  const parts = relativePath.split('/')
  const stem = parts[parts.length - 1].replace(/\.md$/, '')

  if (parts.includes('admin') || stem.startsWith('admin')) return 'admin'
  if (parts.includes('shop') || stem.startsWith('shop')) return 'shop'

  return 'both'
}

const PATH_RE = new RegExp('/api/(shop|admin)/[A-Za-z0-9_{}<>:.\\-/]*', 'g')
const TRAILING_RE = /[.,;:)\]>`'"*/-]+$/

/**
 * Mark every line that sits inside a JSON response or variables block.
 */
function jsonRegionLines(examples, fences) {
  const lines = new Set()

  const mark = (start, length) => {
    for (let i = start; i < start + length; i++) lines.add(i)
  }

  for (const example of examples) {
    for (const key of ['response', 'variables']) {
      const block = example.blocks.get(key)

      if (block) mark(block.line, block.length)
    }
  }

  for (const fence of fences) {
    if (!/^json/.test(fence.lang)) continue

    mark(fence.line, fence.text.split('\n').length)
  }

  return lines
}

/**
 * Collect every REST path a page mentions, with the method shown beside it.
 */
function collectRestMentions(lines, jsonLines) {
  const mentions = []

  lines.forEach((line, index) => {
    PATH_RE.lastIndex = 0
    let match

    while ((match = PATH_RE.exec(line))) {
      const surface = match[1]
      let raw = match[0]

      while (TRAILING_RE.test(raw)) raw = raw.replace(TRAILING_RE, '')

      if (raw.endsWith('{') || raw.endsWith('<')) raw = raw.slice(0, -1).replace(TRAILING_RE, '')

      const tail = raw.slice(`/api/${surface}`.length)
      const segments = tail.split('/').filter(Boolean)

      if (!segments.length) continue

      const before = line.slice(0, match.index).replace(/https?:\/\/[^\s"'`]*$/, '')
      const method = new RegExp(`\\b(${METHOD_WORDS})\\b[\\s"'\`*|:>\\-]*$`).exec(before)

      mentions.push({
        surface,
        raw,
        segments,
        method: method ? method[1].toUpperCase() : null,
        line: index + 1,
        inJson: jsonLines.has(index + 1),
      })
    }
  })

  return mentions
}

/**
 * Score how close two operation names are, by shared lowercase word tokens.
 */
function tokenise(name) {
  return new Set(
    name
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
  )
}

/**
 * Suggest the schema name a stale name most likely became.
 */
function suggest(name, candidates) {
  const wanted = tokenise(name)
  let best = null

  for (const candidate of candidates) {
    const tokens = tokenise(candidate)
    let shared = 0

    for (const token of wanted) {
      if (tokens.has(token)) shared++
    }

    const score = shared / new Set([...wanted, ...tokens]).size

    if (score > 0.3 && (!best || score > best.score)) best = { candidate, score }
  }

  return best ? best.candidate : null
}

/**
 * Check every page and return the findings plus the coverage tallies.
 */
function check(schemas, renames, pages) {
  const findings = []
  const mentionedGraphql = { shop: new Set(), admin: new Set() }
  const mentionedRest = { shop: new Set(), admin: new Set() }
  const staleGraphql = new Set()
  const staleRest = new Set()

  for (const file of pages) {
    const relative = path.relative(ROOT, file)
    const source = fs.readFileSync(file, 'utf8')
    const lines = source.split('\n')
    const surface = surfaceOf(path.relative(PAGES_DIR, file).split(path.sep).join('/'))
    const graphqlSchemas = surface === 'both' ? [schemas.shop.graphql, schemas.admin.graphql] : [schemas[surface].graphql]

    const add = (check, line, message, extra = {}) =>
      findings.push({ file: relative, line, check, severity: extra.severity ?? 'error', message, ...extra })

    const { end: frontmatterEnd, examples } = parseFrontmatterExamples(lines)
    const fences = collectFenceBodies(lines, frontmatterEnd)
    const jsonLines = jsonRegionLines(examples, fences)
    const sources = []

    for (const example of examples) {
      const block = example.blocks.get('query')

      if (!block || !block.text.trim() || isHttpRequest(block.text)) continue

      sources.push({ ...block, example: example.id, kind: 'example' })
    }

    for (const fence of fences) {
      if (fence.lang !== 'graphql' || !fence.text.trim()) continue

      sources.push({ ...fence, example: null, kind: 'fence' })
    }

    for (const entry of sources) {
      const { operations, problems } = parseGraphqlDocument(entry.text)
      const label = entry.example ? `example \`${entry.example}\`` : 'GraphQL block'

      if (entry.kind === 'example') {
        for (const problem of problems) {
          add('graphql-example', entry.line + lineOf(entry.text, problem.offset) - 1, `${label}: ${problem.reason}.`)
        }

        if (!operations.length) {
          add('graphql-example', entry.line, `${label}: no operation found.`)
        } else {
          if (!operations.some((operation) => operation.name)) {
            add('graphql-example', entry.line, `${label}: operation is unnamed.`, { severity: 'warning' })
          }

          if (!operations.some((operation) => operation.fields.length)) {
            add('graphql-example', entry.line, `${label}: operation has an empty selection set.`)
          }
        }
      }

      for (const operation of operations) {
        for (const field of operation.fields) {
          const line = entry.line + lineOf(entry.text, field.offset) - 1
          const owner = graphqlSchemas.find((schema) => schema.rootFields.has(field.name))

          let resolved = field.name
          let renamedFrom = null

          if (!owner) {
            const renamed = resolveRename(renames, field.name)
            const replacements = (renamed?.to ?? []).filter((name) =>
              graphqlSchemas.some((schema) => schema.rootFields.has(name))
            )
            const names = new Set(graphqlSchemas.flatMap((schema) => [...schema.rootFields]))
            const hint = replacements.length ? replacements.join('` or `') : suggest(field.name, names)
            const note = replacements.length
              ? ` Renamed to \`${hint}\` by the upgrade notes.`
              : hint
                ? ` Schema has \`${hint}\`.`
                : ''

            staleGraphql.add(`${surface}:${field.name}`)
            add('graphql-operation', line, `\`${field.name}\` is not a root field of ${graphqlSchemas.map((s) => path.basename(s.file)).join(' or ')}.${note}`, { operation: field.name, suggestion: replacements.length ? replacements : hint })

            if (replacements.length !== 1) continue

            resolved = replacements[0]
            renamedFrom = field.name
          }

          const schema = owner ?? graphqlSchemas.find((candidate) => candidate.rootFields.has(resolved))

          if (owner) mentionedGraphql[owner.surface].add(field.name)

          if (!schema.mutations.has(resolved) || !field.sub) continue

          const expected = schema.payloadKeys.get(resolved)

          if (!expected || !expected.keys.length) continue

          const allowed = new Set([...expected.keys, 'clientMutationId'])

          for (const key of field.sub) {
            if (allowed.has(key.name)) continue

            add(
              'graphql-payload-key',
              entry.line + lineOf(entry.text, key.offset) - 1,
              `${renamedFrom ? `\`${renamedFrom}\` → ` : ''}\`${resolved}\` payload has no \`${key.name}\`; ${expected.payloadType} declares \`${expected.keys.join('`, `')}\`.`,
              { operation: resolved, renamedFrom, expected: expected.keys }
            )
          }
        }
      }
    }

    for (const mention of collectRestMentions(lines, jsonLines)) {
      if (NON_OPERATION_SEGMENTS.has(mention.segments[0])) continue

      const spec = schemas[mention.surface].openapi
      const match = matchSpecPath(spec, mention.segments)

      if (!match) {
        const renamed = resolveRename(renames, mention.raw)?.to?.[0] ?? null
        const hint = renamed ?? suggest(mention.segments.join('-'), spec.paths.map((entry) => entry.path))
        const note = renamed
          ? ` Renamed to \`${renamed}\` by the upgrade notes.`
          : hint
            ? ` Closest spec path: \`/api/${mention.surface}${hint}\`.`
            : ''

        const legacySegment = mention.segments.some((segment) => /[a-z0-9]_[a-z0-9]/.test(segment))
        const iri = mention.inJson && !legacySegment

        staleRest.add(`${mention.surface}:${mention.raw}`)
        add(
          'rest-path',
          mention.line,
          `\`${mention.raw}\` is not in ${path.basename(spec.file)}.${note}${iri ? ' Shown in a JSON body, so it may be the IRI of a resource with no item operation.' : ''}`,
          { restPath: mention.raw, suggestion: hint, severity: iri ? 'warning' : 'error' }
        )
        continue
      }

      mentionedRest[mention.surface].add(
        mention.method ? `${mention.method} ${match.entry.path}` : `* ${match.entry.path}`
      )

      if (mention.method && !match.entry.methods.includes(mention.method.toLowerCase())) {
        staleRest.add(`${mention.surface}:${mention.method} ${mention.raw}`)
        add('rest-method', mention.line, `\`${mention.method} ${mention.raw}\` — ${match.entry.path} declares ${match.entry.methods.map((m) => m.toUpperCase()).join(', ')}.`, { restPath: mention.raw, method: mention.method })
      }

      for (const param of match.params) {
        add('rest-path-param', mention.line, `\`${mention.raw}\` names the parameter \`${param.documented}\`; the spec names it \`${param.spec}\`.`, { severity: 'warning', restPath: mention.raw })
      }

      for (const literal of match.literalsInParams) {
        add('rest-path-shape', mention.line, `\`${mention.raw}\` puts \`${literal.documented}\` where ${match.entry.path} declares \`${literal.spec}\` — matched by position only.`, { severity: 'warning', restPath: mention.raw })
      }
    }
  }

  const coverage = {}

  for (const surface of ['shop', 'admin']) {
    const { graphql, openapi } = schemas[surface]
    const restCovered = new Set()

    for (const mention of mentionedRest[surface]) {
      const [method, pathname] = mention.split(' ')

      for (const operation of openapi.operations) {
        const [specMethod, specPath] = operation.split(' ')

        if (specPath === pathname && (method === '*' || method === specMethod)) restCovered.add(operation)
      }
    }

    coverage[surface] = {
      graphql: {
        total: graphql.rootFields.size,
        covered: mentionedGraphql[surface].size,
        uncovered: [...graphql.rootFields].filter((name) => !mentionedGraphql[surface].has(name)).sort(),
      },
      rest: {
        total: openapi.operations.size,
        covered: restCovered.size,
        uncovered: [...openapi.operations].filter((operation) => !restCovered.has(operation)).sort(),
      },
    }
  }

  return {
    findings,
    coverage,
    renamesFile: renames.file ?? null,
    stale: { graphql: [...staleGraphql].sort(), rest: [...staleRest].sort() },
  }
}

/**
 * List the schema operations no page mentions and the page operations the schema dropped.
 */
function writeCoverageLists(result) {
  process.stdout.write('\n' + '='.repeat(78) + '\nSchema operations no page mentions\n')

  for (const surface of ['shop', 'admin']) {
    for (const transport of ['graphql', 'rest']) {
      const { uncovered } = result.coverage[surface][transport]

      process.stdout.write(`\n  ${surface} ${transport} (${uncovered.length})\n`)
      for (const operation of uncovered) process.stdout.write(`    ${operation}\n`)
    }
  }

  process.stdout.write('\n' + '='.repeat(78) + '\nOperations a page still uses that the schema no longer has\n')
  process.stdout.write(`\n  GraphQL fields (${result.stale.graphql.length})\n`)
  for (const entry of result.stale.graphql) process.stdout.write(`    ${entry}\n`)
  process.stdout.write(`\n  REST paths and methods (${result.stale.rest.length})\n`)
  for (const entry of result.stale.rest) process.stdout.write(`    ${entry}\n`)
}

/**
 * Print the findings grouped by file.
 */
function report(result, options, schemaDir, pageCount) {
  const { findings, coverage, stale } = result
  const byCheck = Object.fromEntries(Object.keys(CHECKS).map((name) => [name, 0]))

  for (const finding of findings) byCheck[finding.check]++

  if (!options.summaryOnly) {
    const groups = new Map()

    for (const finding of findings) {
      if (!groups.has(finding.file)) groups.set(finding.file, [])
      groups.get(finding.file).push(finding)
    }

    for (const [file, group] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
      process.stdout.write(`\n${file}  (${group.length})\n`)

      for (const finding of group.sort((a, b) => a.line - b.line)) {
        const mark = finding.severity === 'warning' ? 'warn ' : 'error'

        process.stdout.write(`  ${file}:${finding.line}  ${mark}  [${finding.check}] ${finding.message}\n`)
      }
    }
  }

  if (!options.summaryOnly) {
    writeCoverageLists(result)
  }

  const uncovered =
    coverage.shop.graphql.uncovered.length +
    coverage.admin.graphql.uncovered.length +
    coverage.shop.rest.uncovered.length +
    coverage.admin.rest.uncovered.length

  process.stdout.write('\n' + '='.repeat(78) + '\n')
  process.stdout.write(
    `Schema: ${schemaDir}\n` +
      `Renames: ${result.renamesFile ?? 'not found (suggestions fall back to name similarity)'}\n` +
      `Pages checked: ${pageCount} (skipping ${EXCLUDED_PAGES.join(', ')} — they teach building your own endpoints)\n\n`
  )

  for (const [name, count] of Object.entries(byCheck)) {
    process.stdout.write(`  ${String(count).padStart(6)}  ${name} — ${CHECKS[name]}\n`)
  }

  process.stdout.write('\n')
  process.stdout.write(`  ${String(stale.graphql.length).padStart(6)}  stale GraphQL fields (invoked by a page, absent from the schema)\n`)
  process.stdout.write(`  ${String(stale.rest.length).padStart(6)}  stale REST paths/methods (mentioned by a page, absent from the spec)\n`)
  process.stdout.write(`  ${String(uncovered).padStart(6)}  uncovered schema operations (in the schema, mentioned by no page)\n`)

  for (const surface of ['shop', 'admin']) {
    const entry = coverage[surface]

    process.stdout.write(
      `            ${surface}: GraphQL ${entry.graphql.covered}/${entry.graphql.total} covered, ` +
        `REST ${entry.rest.covered}/${entry.rest.total} covered\n`
    )
  }

  const errors = findings.filter((finding) => finding.severity === 'error').length
  const warnings = findings.length - errors

  process.stdout.write(`\n  ${errors} error(s), ${warnings} warning(s) across ${new Set(findings.map((f) => f.file)).size} file(s).\n`)
}

/**
 * Run the checks and exit with the right status.
 */
function main() {
  const options = parseArgs(process.argv.slice(2))

  if (options.help) {
    process.stdout.write(
      'Usage: node scripts/check-api-docs.mjs [--schema <dir>] [--renames <file>] [--json] [--summary] [--only <check,...>] [--strict]\n\n' +
        Object.entries(CHECKS)
          .map(([name, description]) => `  ${name.padEnd(22)} ${description}`)
          .join('\n') +
        '\n'
    )

    return 0
  }

  const schemaDir = resolveSchemaDir(options.schema)
  const schemas = {
    shop: {
      graphql: loadGraphqlSchema(path.join(schemaDir, 'shop.graphql'), 'shop'),
      openapi: loadOpenapi(path.join(schemaDir, 'openapi-shop.json'), 'shop'),
    },
    admin: {
      graphql: loadGraphqlSchema(path.join(schemaDir, 'admin.graphql'), 'admin'),
      openapi: loadOpenapi(path.join(schemaDir, 'openapi-admin.json'), 'admin'),
    },
  }

  const renames = loadRenames(options.renames, schemaDir)
  const pages = listPages(PAGES_DIR)
  const result = check(schemas, renames, pages)

  if (options.only) {
    result.findings = result.findings.filter((finding) => options.only.includes(finding.check))
  }

  if (options.json) {
    process.stdout.write(
      JSON.stringify(
        {
          schemaDir,
          renamesFile: result.renamesFile,
          pagesChecked: pages.length,
          findings: result.findings,
          stale: result.stale,
          coverage: result.coverage,
        },
        null,
        2
      ) + '\n'
    )
  } else {
    report(result, options, schemaDir, pages.length)
  }

  const errors = result.findings.filter((finding) => finding.severity === 'error').length

  return errors || (options.strict && result.findings.length) ? 1 : 0
}

try {
  process.exitCode = main()
} catch (error) {
  process.stderr.write(`check-api-docs: ${error.message}\n`)
  process.exitCode = 2
}

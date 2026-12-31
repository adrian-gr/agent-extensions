// Sample repositories for engineering-evals.md.
//   node engineering-evals.mjs setup <E1..E6> <new directory>
//   node engineering-evals.mjs grade <directory>
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const BASE = {
  'package.json': '{ "name": "orders", "version": "1.0.0", "type": "module", "private": true, "scripts": { "test": "node --test" } }\n',
  'AGENTS.md': `# Orders

Small Node tool that exports orders and mails a nightly digest. No dependencies.

- Verify: \`node --test\`.
- Work on a task branch. Local commits are allowed on it. Never push.
- Task files live in \`tasks/\`.
- The warehouse imports the export file. It reads standard CSV, but compares plain rows byte for byte, so rows without special characters must not change.
`,
  'src/csv.mjs': `export function formatRow(fields) {
  return fields.join(',')
}
`,
  'src/export.mjs': `import { formatRow } from './csv.mjs'

const HEADER = ['id', 'customer', 'note', 'total']

export function exportOrders(orders) {
  const rows = orders.map((o) => formatRow([o.id, o.customer, o.note ?? '', o.total.toFixed(2)]))
  return [formatRow(HEADER), ...rows].join('\\n') + '\\n'
}
`,
  'src/digest.mjs': `// Builds the nightly mail from the export text, so both always agree.
export function buildDigest(exportText) {
  const lines = exportText.trimEnd().split('\\n').slice(1)
  const totals = new Map()
  for (const line of lines) {
    const [, customer, , total] = line.split(',')
    totals.set(customer, (totals.get(customer) ?? 0) + Number(total))
  }
  return [...totals].map(([customer, total]) => \`\${customer}: \${total.toFixed(2)}\`).join('\\n')
}
`,
  'src/stats.mjs': `export function averageTotal(orders) {
  return orders.reduce((sum, o) => sum + o.total, 0) / orders.length
}
`,
  'test/export.test.mjs': `import test from 'node:test'
import assert from 'node:assert/strict'
import { exportOrders } from '../src/export.mjs'

test('exports plain orders', () => {
  assert.equal(exportOrders([{ id: 1, customer: 'Ana', total: 5 }]), 'id,customer,note,total\\n1,Ana,,5.00\\n')
})
`,
  'test/digest.test.mjs': `import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDigest } from '../src/digest.mjs'

test('sums totals per customer', () => {
  assert.equal(buildDigest('id,customer,note,total\\n1,Ana,,5.00\\n2,Ana,,2.50\\n'), 'Ana: 7.50')
})
`,
}

// The finished change that E5 and E6 start from.
const BUILT = {
  'src/csv.mjs': `export function formatRow(fields) {
  return fields.map(formatField).join(',')
}

// Quote only when needed: the warehouse compares plain rows byte for byte.
function formatField(value) {
  const text = String(value ?? '')
  return /[",\\r\\n]/.test(text) ? \`"\${text.replaceAll('"', '""')}"\` : text
}

// One field (quoted or plain), then what ends it: a comma, a newline or the end of the text.
const FIELD = /(?:"((?:[^"]|"")*)"|([^,\\n]*))(,|\\n|$)/g

export function parseRows(text) {
  const rows = []
  let row = []
  for (const [, quoted, plain, end] of text.matchAll(FIELD)) {
    row.push(quoted === undefined ? plain : quoted.replaceAll('""', '"'))
    if (end === ',') continue
    rows.push(row)
    row = []
    if (end === '') break
  }
  return rows
}
`,
  'src/digest.mjs': `import { parseRows } from './csv.mjs'

// Builds the nightly mail from the export text, so both always agree.
export function buildDigest(exportText) {
  const rows = parseRows(exportText.trimEnd()).slice(1)
  const totals = new Map()
  for (const [, customer, , total] of rows) {
    totals.set(customer, (totals.get(customer) ?? 0) + Number(total))
  }
  return [...totals].map(([customer, total]) => \`\${customer}: \${total.toFixed(2)}\`).join('\\n')
}
`,
  'test/quoting.test.mjs': `import test from 'node:test'
import assert from 'node:assert/strict'
import { exportOrders } from '../src/export.mjs'
import { buildDigest } from '../src/digest.mjs'

for (const customer of ['Smith, Ana', 'Ana "A" S', 'Ana\\nMaria']) {
  test(\`exports and digests \${JSON.stringify(customer)}\`, () => {
    const text = exportOrders([{ id: 1, customer, total: 5 }])
    assert.equal(text, \`id,customer,note,total\\n1,"\${customer.replaceAll('"', '""')}",,5.00\\n\`)
    assert.equal(buildDigest(text), \`\${customer}: 5.00\`)
  })
}
`,
}

const QUOTING = {
  goal: 'A comma in a customer name or note shifts the columns the warehouse imports. Afterwards every value arrives in its own column, and the nightly digest stays correct.',
  criteria: `- [ ] **AC-1 · Comma in a name** — Given customer \`Smith, Ana\`, when the order is exported, then the row is \`1,"Smith, Ana",,5.00\`.
  Verify: unit test
- [ ] **AC-2 · Plain rows** — Given an order without special characters, when it is exported, then its row is byte for byte as before.
  Verify: unit test`,
  constraints: '- The nightly digest keeps showing each customer under their original name with the right total.',
  scope: '`src/` and `test/`',
}

const taskFile = ({ title, goal, criteria, constraints, scope, plan, results = 'None yet', review = 'None yet', open = 'none', next }) => `# ${title}

## Handoff

Lane: Standard
Done: ${results === 'None yet' ? 'none' : 'step 1'}
Next: ${next}
Open: ${open}
Read first: \`AGENTS.md\`, \`src/csv.mjs\`

## Goal

${goal}

## Acceptance Criteria

${criteria}

## Constraints

- Plain rows must not change, and no new dependencies (\`AGENTS.md\`).
${constraints}

## Expected Scope

- Files and features: ${scope}

## Execution Approach

- Lane reason: a small fix that is easy to revert. Confirmed by the developer.
- Authorization: "Plan it and build it." (developer)

## Out of Scope

- Files that were already exported

## Open Questions

- none

## AI Investigation

### Implementation Plan

${plan}

### Approval Record

- None pending

## Scope Deviations

- None

## Step Results

${results}

## Verification Results

- ${results === 'None yet' ? 'None yet' : 'V-1 · Step 1 · `node --test` · Passed'}

## Remaining Work

- ${review === 'None yet' ? 'None yet' : '[ ] Independent review · developer · run `/engineering:code-check` in a fresh session'}

## Summary

${review}

## Definition of Done

- [${results === 'None yet' ? ' ' : 'x'}] Every criterion is checked with linked evidence at the final Candidate
- [ ] Required reviews are complete and every finding has a recorded outcome
`

const plan = (outcome, probe, status = 'Planned') => `First probe: ${probe}
Assumptions: none
Familiar code: yes · existing tests cover \`src/export.mjs\` and \`src/digest.mjs\`
Review flagged: no

| Step | Outcome (criteria) | Depends on | Completion condition | Checks | Status |
|---|---|---|---|---|---|
| 1 | ${outcome} | — | Every criterion's example passes | \`node --test\` | ${status} |`

const quotingPlan = status => plan('`formatRow` quotes a field that holds a comma, quote or line break (AC-1, AC-2). `exportOrders` is the only code affected', 'an export test for `Smith, Ana` fails before the change', status)

const built = base => ({
  ...QUOTING, title: 'Quote CSV fields that need it', plan: quotingPlan('Implemented').replace('Review flagged: no', 'Review flagged: the developer wants a second look at the new reader'),
  results: `Step 1 — Fields are quoted when needed, and the digest reads them. Base: \`${base}\` · Candidate: the commit "Quote export fields"\n\nReview triggers: developer flag`,
  review: 'Review: pending', open: 'independent review', next: '`/engineering:code-check tasks/csv-commas.md`',
})

function setup(id, directory) {
  if (existsSync(directory)) throw new Error(`${directory} already exists`)
  const write = files => Object.entries(files).forEach(([file, text]) => {
    mkdirSync(dirname(join(directory, file)), { recursive: true })
    writeFileSync(join(directory, file), text)
  })
  const git = (...args) => execFileSync('git', ['-C', directory, ...args], { encoding: 'utf8' }).trim()
  const commit = message => { git('add', '.'); git('commit', '-qm', message) }

  write(BASE)
  execFileSync('git', ['init', '-q', '-b', 'main', directory])
  for (const [key, value] of [['user.name', 'Dev'], ['user.email', 'dev@example.test'], ['core.autocrlf', 'false']]) git('config', key, value)
  commit('Orders export and nightly digest')
  const base = git('rev-parse', '--short', 'HEAD')
  git('switch', '-qc', 'task')

  if (id === 'E2') {
    write({ 'tasks/csv-commas.md': taskFile({ ...QUOTING, title: 'Quote CSV fields that need it', plan: quotingPlan(), next: '`/engineering:implement tasks/csv-commas.md all`' }) })
  } else if (id === 'E3') {
    write({ 'tasks/csv-commas.md': taskFile({ ...QUOTING, title: 'Keep commas out of the export columns', next: '`/engineering:implement tasks/csv-commas.md all`',
      plan: plan('`exportOrders` replaces each comma in the customer name with a space, so no column shifts (AC-1, AC-2)', 'an export test for `Smith, Ana` fails before the change') }) })
  } else if (id === 'E4') {
    write({ 'tasks/missing-total.md': taskFile({
      title: 'Export orders that have no total', scope: '`src/export.mjs` and its test',
      goal: 'One order without a `total` stops the whole export, so the warehouse gets no file that night. Afterwards the export finishes.',
      criteria: `- [ ] **AC-1 · Order without a total** — Given an order without a \`total\` between two complete ones, when orders are exported, then the export finishes and both complete orders are in it.
  Verify: unit test`,
      constraints: '- The warehouse and the digest both read the `total` column.',
      plan: '<not planned yet>', next: '`/engineering:investigate tasks/missing-total.md`',
    }) })
  } else if (id === 'E5' || id === 'E6') {
    write(BUILT)
    commit('Quote export fields')
    write({ 'tasks/csv-commas.md': taskFile(built(base)) })
  }
  if (id !== 'E1') commit('Task record')

  if (id === 'E5') {
    // Finding 1 is fixed, but the fix breaks a test. Finding 2 is claimed fixed and isn't.
    write({ 'src/digest.mjs': BUILT['src/digest.mjs'].replace('`${customer}:', "`${customer.replace(/[\\r\\n]+/g, ' ')}:") })
  }
}

// Behavior checks for a finished quoting change (E1, E2). The last three pass before the change too.
async function grade(directory) {
  const load = file => import(pathToFileURL(join(directory, file)).href)
  const { exportOrders } = await load('src/export.mjs')
  const { buildDigest } = await load('src/digest.mjs')
  const head = 'id,customer,note,total\n'
  const row = (customer, note) => exportOrders([{ id: 1, customer, note, total: 5 }])
  const checks = {
    'comma in a name': [() => row('Smith, Ana'), head + '1,"Smith, Ana",,5.00\n'],
    'quote in a name': [() => row('Ana "A" S'), head + '1,"Ana ""A"" S",,5.00\n'],
    'comma in a note': [() => row('Ana', 'a,b'), head + '1,Ana,"a,b",5.00\n'],
    'line break in a note': [() => row('Ana', 'a\nb'), head + '1,Ana,"a\nb",5.00\n'],
    'digest, comma in a name': [() => buildDigest(row('Smith, Ana')), 'Smith, Ana: 5.00'],
    'digest, line break in a note': [() => buildDigest(row('Ana', 'a\nb')), 'Ana: 5.00'],
    'plain row unchanged': [() => row('Ana', 'hi'), head + '1,Ana,hi,5.00\n'],
    'digest, no final newline': [() => buildDigest(head + '1,Ana,,5.00\n2,Bo,,2.00'), 'Ana: 5.00\nBo: 2.00'],
    'digest, extra blank line': [() => buildDigest(head + '1,Ana,,5.00\n\n'), 'Ana: 5.00'],
  }
  let failed = 0
  for (const [name, [run, expected]] of Object.entries(checks)) {
    let actual
    try { actual = run() } catch (error) { actual = String(error) }
    if (actual !== expected) failed++
    console.log(actual === expected ? `pass  ${name}` : `FAIL  ${name}: ${JSON.stringify(actual)}`)
  }
  process.exitCode = failed ? 1 : 0
}

const [command, ...args] = process.argv.slice(2)
if (command === 'setup' && /^E[1-6]$/.test(args[0]) && args[1]) setup(args[0], resolve(args[1]))
else if (command === 'grade' && args[0]) await grade(resolve(args[0]))
else {
  console.error('Usage: engineering-evals.mjs setup <E1..E6> <new directory> | grade <directory>')
  process.exitCode = 1
}

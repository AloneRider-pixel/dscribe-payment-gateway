// Fail unless vitest actually executed the tests defined in the suite.
//
// `vitest run` exits 0 when it collects nothing, so a green run on its own does
// not prove the suite ran. This compares the number vitest reports with the
// number of test()/it() calls defined under src/**/__tests__, and fails on zero
// or on a mismatch. Same guard as fuel-route-optimizer (Django) and
// hr-helpdesk-agent (pytest), for the Vitest runner.
//
// If a test ever becomes table-driven (it.each / test.each), one definition
// becomes several executions and this equality check has to compare against the
// collected count instead.
import { readFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import { basename } from 'node:path'

const outPath = process.argv[2] ?? '/tmp/vitest-output.txt'
let output = ''
try {
  output = readFileSync(outPath, 'utf8')
} catch {
  output = ''
}

// Vitest colours its summary when it detects CI, and an ANSI escape sits between the label and the number, so the
// count is read from a stripped copy. A guard that cannot read the number must not pass, which is why the fallback
// still has to find a number rather than defaulting one.
const plain = output.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '')
const reported = plain.match(/Tests\s+(\d+)\s+passed/) ?? plain.match(/(\d+)\s+passed/)
const ran = reported ? Number(reported[1]) : 0

const files = globSync('src/**/__tests__/**/*.{ts,tsx}')
let defined = 0
for (const file of files) {
  const body = readFileSync(file, 'utf8')
  defined += (body.match(/(?:^|\s)(?:it|test)\s*\(/gm) ?? []).length
}

console.log(`test files: ${files.length}`)
console.log(`tests defined: ${defined}`)
console.log(`tests vitest executed: ${ran}`)

if (files.length === 0) {
  console.error('no test files found under src/**/__tests__')
  process.exit(1)
}
if (ran === 0) {
  console.error('vitest executed zero tests')
  process.exit(1)
}
if (ran !== defined) {
  console.error(`count mismatch: ${defined} defined, ${ran} executed`)
  process.exit(1)
}
console.log(`OK - ${ran} tests, all executed`)

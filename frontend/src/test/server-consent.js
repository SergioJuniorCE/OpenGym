import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../../../api/consent/consent.go', import.meta.url), 'utf8')

export function serverConsentText(kind) {
  const entry = source.split('"' + kind + '": {V:')[1]?.split('},')[0] ?? ''
  const literals = entry.match(/"(?:[^"\\]|\\.)*"/g) ?? []
  return literals.map(literal => JSON.parse(literal)).join('')
}

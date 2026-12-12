import { describe, expect, it } from 'vitest'
import { STRINGS } from './strings'

const keys = (o: object) => Object.keys(o).sort()
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()

describe('translations', () => {
  it('Finnish and Swedish have exactly the same keys as English', () => {
    expect(keys(STRINGS.fi)).toEqual(keys(STRINGS.en))
    expect(keys(STRINGS.sv)).toEqual(keys(STRINGS.en))
  })
  it('keeps the same {placeholders} in every language', () => {
    for (const [k, en] of Object.entries(STRINGS.en)) {
      expect(vars(STRINGS.fi[k as keyof typeof STRINGS.en]), `fi.${k}`).toEqual(vars(en))
      expect(vars(STRINGS.sv[k as keyof typeof STRINGS.en]), `sv.${k}`).toEqual(vars(en))
    }
  })
  it('has no empty strings', () => {
    for (const lang of Object.values(STRINGS)) for (const v of Object.values(lang)) expect(v.trim()).not.toBe('')
  })
})

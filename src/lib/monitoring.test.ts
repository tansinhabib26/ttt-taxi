import { describe, expect, it } from 'vitest'
import { friendlyError } from './monitoring'

describe('friendlyError', () => {
  it.each([
    ['TypeError: Failed to fetch', /No connection/],
    ['new row violates row-level security policy', /permission/],
    ['no such offer', /no longer available/],
    ['price 1 is below the allowed minimum 9.9', /not valid/],
    ['violates check constraint "drivers_plate_check"', /right format/],
    ['something odd', /Something went wrong/],
  ])('turns %s into plain language', (raw, expected) => {
    expect(friendlyError(raw)).toMatch(expected)
  })
})

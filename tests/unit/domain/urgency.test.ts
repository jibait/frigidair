import { describe, expect, it } from 'vitest'
import { DEFAULT_URGENCY_THRESHOLDS, daysUntil, urgencyOf } from '../../../shared/domain/urgency'

const TODAY = '2026-12-03'

describe('daysUntil', () => {
  it('is 0 on the day itself and negative once passed', () => {
    expect(daysUntil('2026-12-03', TODAY)).toBe(0)
    expect(daysUntil('2026-12-04', TODAY)).toBe(1)
    expect(daysUntil('2026-12-01', TODAY)).toBe(-2)
  })

  it('counts whole days across a daylight saving change', () => {
    // Clocks go forward in Europe on 2026-03-29.
    expect(daysUntil('2026-03-30', '2026-03-28')).toBe(2)
    // Clocks go back on 2026-10-25.
    expect(daysUntil('2026-10-26', '2026-10-24')).toBe(2)
  })

  it('handles leap years and year boundaries', () => {
    expect(daysUntil('2028-03-01', '2028-02-28')).toBe(2)
    expect(daysUntil('2027-01-01', '2026-12-31')).toBe(1)
  })

  it.each(['2026-12-3', '03/12/2026', '2026-12-03T10:00', ''])('rejects the malformed date "%s"', (date) => {
    expect(() => daysUntil(date, TODAY)).toThrow(RangeError)
  })

  it.each(['2026-02-30', '2026-13-01', '2027-02-29'])('rejects the non-existent date %s', (date) => {
    expect(() => daysUntil(date, TODAY)).toThrow(RangeError)
  })
})

describe('urgencyOf with the default thresholds (red J-1, orange J-3)', () => {
  it.each([
    { effectiveDate: '2026-12-03', label: 'today', expected: 'urgent' },
    { effectiveDate: '2026-12-04', label: 'J-1', expected: 'urgent' },
    { effectiveDate: '2026-12-05', label: 'J-2', expected: 'soon' },
    { effectiveDate: '2026-12-06', label: 'J-3', expected: 'soon' },
    { effectiveDate: '2026-12-07', label: 'J-4', expected: 'fresh' },
  ] as const)('use-by date $effectiveDate ($label) is $expected', ({ effectiveDate, expected }) => {
    expect(urgencyOf(effectiveDate, 'use_by', TODAY)).toBe(expected)
  })

  it('keeps a passed use-by date urgent (CDC F7.5: to be thrown away)', () => {
    expect(urgencyOf('2026-12-01', 'use_by', TODAY)).toBe('urgent')
  })

  it.each(['best_before', 'estimated'] as const)('flags a passed %s date as "check" (CDC F7.4)', (dateKind) => {
    expect(urgencyOf('2026-12-02', dateKind, TODAY)).toBe('check')
  })

  it.each(['best_before', 'estimated'] as const)('treats a %s date that has not passed like any other', (dateKind) => {
    expect(urgencyOf('2026-12-03', dateKind, TODAY)).toBe('urgent')
    expect(urgencyOf('2026-12-06', dateKind, TODAY)).toBe('soon')
    expect(urgencyOf('2026-12-20', dateKind, TODAY)).toBe('fresh')
  })

  it('uses J-1 / J-3 as defaults', () => {
    expect(DEFAULT_URGENCY_THRESHOLDS).toEqual({ urgentDays: 1, soonDays: 3 })
  })
})

describe('urgencyOf with household thresholds (CDC F7.2)', () => {
  it('applies custom thresholds', () => {
    const thresholds = { urgentDays: 2, soonDays: 5 }
    expect(urgencyOf('2026-12-05', 'use_by', TODAY, thresholds)).toBe('urgent')
    expect(urgencyOf('2026-12-08', 'use_by', TODAY, thresholds)).toBe('soon')
    expect(urgencyOf('2026-12-09', 'use_by', TODAY, thresholds)).toBe('fresh')
  })

  it('allows equal thresholds, which removes the orange level', () => {
    expect(urgencyOf('2026-12-04', 'use_by', TODAY, { urgentDays: 1, soonDays: 1 })).toBe('urgent')
    expect(urgencyOf('2026-12-05', 'use_by', TODAY, { urgentDays: 1, soonDays: 1 })).toBe('fresh')
  })

  it.each([
    { reason: 'negative', thresholds: { urgentDays: -1, soonDays: 3 } },
    { reason: 'orange before red', thresholds: { urgentDays: 4, soonDays: 3 } },
    { reason: 'not a whole number of days', thresholds: { urgentDays: 1.5, soonDays: 3 } },
    { reason: 'not a number', thresholds: { urgentDays: 1, soonDays: Number.NaN } },
  ])('rejects inconsistent thresholds ($reason)', ({ thresholds }) => {
    expect(() => urgencyOf('2026-12-04', 'use_by', TODAY, thresholds)).toThrow(RangeError)
  })

  it('rejects an invalid date', () => {
    expect(() => urgencyOf('2026-02-30', 'use_by', TODAY)).toThrow(RangeError)
  })
})

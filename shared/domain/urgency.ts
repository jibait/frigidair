/**
 * Urgency of a lot, as shown by the dashboard badges and the daily notification.
 *
 * Pure business rules: no framework, no I/O. Dates are calendar dates without
 * time, written `YYYY-MM-DD`, because expiry dates printed on packages have no
 * time nor time zone.
 *
 * @see CDC F7.2 (thresholds), F7.4 ("check" badge)
 */

/** Urgency levels, from most to least pressing. @see CDC F7.2, F7.4 */
export type Urgency = 'urgent' | 'soon' | 'fresh' | 'check'

/**
 * Kind of date a lot's effective date comes from.
 * - `use_by`: "à consommer jusqu'au" (DLC), a hard limit;
 * - `best_before`: "à consommer de préférence avant" (DDM), a quality hint;
 * - `estimated`: proposed by the app for products without a printed date.
 *
 * @see CDC §3 (glossary)
 */
export type DateKind = 'use_by' | 'best_before' | 'estimated'

/** Household alert thresholds, in days left before the effective date. @see CDC F7.2 */
export interface UrgencyThresholds {
  /** Up to this many days left, the lot is `urgent` (red). */
  urgentDays: number
  /** Up to this many days left, the lot is `soon` (orange). */
  soonDays: number
}

/** Default thresholds: red at J-1, orange at J-3. @see CDC F7.2 */
export const DEFAULT_URGENCY_THRESHOLDS: Readonly<UrgencyThresholds> = Object.freeze({
  urgentDays: 1,
  soonDays: 3,
})

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

/**
 * Turns a `YYYY-MM-DD` calendar date into a day count since the Unix epoch.
 *
 * Counting at UTC midnight is deliberate: local time would make the day of a
 * daylight saving change 23 or 25 hours long and break day differences.
 *
 * @throws {RangeError} if the text is not a real calendar date (e.g. `2026-02-30`)
 */
function toDayNumber(date: string): number {
  const match = ISO_DATE.exec(date)
  if (!match) {
    throw new RangeError(`Invalid date "${date}": expected YYYY-MM-DD`)
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const time = Date.UTC(year, month - 1, day)
  const parsed = new Date(time)
  // Date.UTC silently rolls over (Feb 30 becomes Mar 2): reject such dates.
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new RangeError(`Invalid date "${date}": no such calendar day`)
  }
  return time / MS_PER_DAY
}

/**
 * Number of calendar days from `today` to `effectiveDate`: 0 on the day itself,
 * negative once the date has passed.
 *
 * @param effectiveDate - `YYYY-MM-DD`
 * @param today - `YYYY-MM-DD`, in the household's time zone (Europe/Paris)
 * @throws {RangeError} if either date is invalid
 */
export function daysUntil(effectiveDate: string, today: string): number {
  return toDayNumber(effectiveDate) - toDayNumber(today)
}

/**
 * Urgency level of a lot.
 *
 * A passed best-before or estimated date is not a hard limit: the product is
 * usually still fine, so the lot is flagged `check` ("à vérifier") instead of
 * `urgent`, to avoid needless waste. A passed use-by date stays `urgent`.
 *
 * @param effectiveDate - effective date of the lot (CDC F6), `YYYY-MM-DD`
 * @param dateKind - kind of date the effective date comes from
 * @param today - current date in the household's time zone, `YYYY-MM-DD`
 * @param thresholds - household thresholds; defaults to J-1 / J-3
 * @throws {RangeError} if a date is invalid or the thresholds are inconsistent
 * @see CDC F7.2, F7.4
 */
export function urgencyOf(
  effectiveDate: string,
  dateKind: DateKind,
  today: string,
  thresholds: UrgencyThresholds = DEFAULT_URGENCY_THRESHOLDS,
): Urgency {
  assertValidThresholds(thresholds)
  const daysLeft = daysUntil(effectiveDate, today)

  if (daysLeft < 0 && dateKind !== 'use_by') {
    return 'check'
  }
  if (daysLeft <= thresholds.urgentDays) {
    return 'urgent'
  }
  if (daysLeft <= thresholds.soonDays) {
    return 'soon'
  }
  return 'fresh'
}

/**
 * Thresholds come from household settings (CDC F1.4): reject values that would
 * make the levels overlap or be meaningless.
 *
 * @throws {RangeError} unless `0 <= urgentDays <= soonDays`, both integers
 */
function assertValidThresholds({ urgentDays, soonDays }: UrgencyThresholds): void {
  const valid = Number.isInteger(urgentDays)
    && Number.isInteger(soonDays)
    && urgentDays >= 0
    && soonDays >= urgentDays
  if (!valid) {
    throw new RangeError(
      `Invalid urgency thresholds (urgentDays=${urgentDays}, soonDays=${soonDays}): `
      + 'expected integers with 0 <= urgentDays <= soonDays',
    )
  }
}

import { dict } from './ar'

type DottedKeys<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : T[K] extends Record<string, unknown>
      ? DottedKeys<T[K], `${Prefix}${K}.`>
      : never
}[keyof T & string]

export type TKey = DottedKeys<typeof dict>

export function t(key: TKey): string {
  const parts = (key as string).split('.')
  let node: unknown = dict
  for (const part of parts) {
    node = (node as Record<string, unknown>)[part]
  }
  return node as string
}

export { formatMoney, parseMoney } from '../../main/lib/money'
export { formatDateTime } from '../../main/lib/time'

// Format a 'YYYY-MM' month string as "مايو 2026" — Arabic month name (from the dictionary) + Latin
// year digits. Pure string lookup; the business-day bucketing of the underlying figures stays in Main.
export function formatMonth(month: string): string {
  const [year, mm] = month.split('-')
  const months = dict.reports.months as Record<string, string>
  return `${months[mm] ?? mm} ${year}`
}

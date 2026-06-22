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

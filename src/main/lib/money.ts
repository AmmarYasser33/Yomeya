const fmt = new Intl.NumberFormat('ar-EG-u-nu-latn', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatMoney(piastres: number, opts: { currency?: boolean } = {}): string {
  const s = fmt.format(piastres / 100) // /100 is display-only, the one sanctioned float
  return opts.currency === false ? s : `${s} ج.م`
}

export function parseMoney(input: string): number {
  const cleaned = input.replace(/[^\d.-]/g, '')
  const neg = cleaned.startsWith('-')
  const [whole = '0', frac = ''] = cleaned.replace('-', '').split('.')
  const piastres = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2) || '0')
  return neg ? -piastres : piastres
}

export const roundHalfUp = (rational: number): number => Math.floor(rational + 0.5)

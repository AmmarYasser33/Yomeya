const cairoParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hour12: false,
})

export function businessDate(tsMs: number): string {
  const parts = cairoParts.formatToParts(tsMs)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const hour = Number(get('hour'))
  const year = get('year')
  const month = get('month')
  const day = get('day')
  if (hour < 6) {
    const prev = new Date(tsMs - 12 * 60 * 60 * 1000)
    const prevParts = cairoParts.formatToParts(prev.getTime())
    const g = (type: string) => prevParts.find((p) => p.type === type)?.value ?? ''
    return `${g('year')}-${g('month')}-${g('day')}`
  }
  return `${year}-${month}-${day}`
}

export function now(): number {
  return Date.now()
}

const cairoFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function formatDateTime(tsMs: number): string {
  return cairoFmt.format(tsMs)
}

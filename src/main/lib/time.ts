const cairoParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hour12: false,
})

// Calendar day in the fixed IANA zone Africa/Cairo, midnight boundary (DST via the zone DB).
export function businessDate(tsMs: number): string {
  const parts = cairoParts.formatToParts(tsMs)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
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

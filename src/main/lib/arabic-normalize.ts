export function normalizeArabic(s: string): string {
  // strip tashkeel U+064B–U+0652
  return s.replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim().toLowerCase()
}

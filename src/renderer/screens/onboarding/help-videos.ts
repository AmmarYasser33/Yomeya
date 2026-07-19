// Manifest of screens that ship a bundled help clip. To add one: drop `<screenKey>.mp4` into
// `src/renderer/public/help-videos/` (Vite copies public/ verbatim into out/renderer/ at build, so the
// clip is same-origin and passes the strict CSP) and add its screenKey below. Ships empty until the
// owner records clips — an empty manifest keeps every screen on the help EmptyState (no broken <video>).
export const HELP_VIDEO_SCREENS: ReadonlySet<string> = new Set<string>([])

export function hasHelpVideo(screenKey: string): boolean {
  return HELP_VIDEO_SCREENS.has(screenKey)
}

export type LogDeps = { logFiles: () => string[]; readFile: (p: string) => string; appVersion: () => string }

export function collectLogs(deps: LogDeps): { version: string; combined: string } {
  const last = deps.logFiles().slice(-2)
  const combined = [`version: ${deps.appVersion()}`, ...last.map((p) => `--- ${p} ---\n${deps.readFile(p)}`)].join('\n')
  return { version: deps.appVersion(), combined }
}

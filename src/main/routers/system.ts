import { z } from 'zod'
import { router, publicProcedure } from '../trpc/trpc'

export const SUPPORT_WHATSAPP = '201069262663' // vendor support line (E.164 digits, no +/00 — wa.me form)

export function buildWhatsappUrl(text?: string): string {
  const base = `https://wa.me/${SUPPORT_WHATSAPP}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

export interface SystemDeps { openExternal: (url: string) => Promise<void> | void }
let LIVE: SystemDeps | null = null
export function __setSystemDeps(d: SystemDeps): void { LIVE = d } // wired once at app startup
function sd(): SystemDeps { if (!LIVE) throw new Error('system deps not wired'); return LIVE }

export function makeSystemRouter(deps: SystemDeps) {
  return router({
    // Public deliberately: the ActivationScreen (and its WhatsApp CTA) is reachable before any
    // license/PIN exists. Main owns the URL — the renderer passes only an optional prefill string.
    openWhatsapp: publicProcedure
      .input(z.object({ text: z.string().max(1000).optional() }))
      .mutation(async ({ input }): Promise<{ ok: true }> => {
        await deps.openExternal(buildWhatsappUrl(input.text))
        return { ok: true }
      }),
  })
}

export const systemRouter = makeSystemRouter({ openExternal: (u) => sd().openExternal(u) })

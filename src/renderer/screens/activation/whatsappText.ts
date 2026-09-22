import { t } from '../../i18n'

// The request a tester sends to be licensed. It carries the full fingerprint, because the licence is
// signed against those exact 64 characters and the short on-screen code is only a display form.
export function whatsappActivationText(code: string, fingerprint: string): string {
  return t('license.whatsappPrefill').replace('{code}', code).replace('{fp}', fingerprint)
}

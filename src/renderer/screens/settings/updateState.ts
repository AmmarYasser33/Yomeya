import type { TKey } from '../../i18n'

/** The updater's six states, shared by the panel and the safety strip so they can never disagree. */
export type UpdateState = 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'

export const UPDATE_STATE_LABEL: Record<UpdateState, TKey> = {
  idle: 'updater.state_idle',
  checking: 'updater.state_checking',
  available: 'updater.state_available',
  downloading: 'updater.state_downloading',
  downloaded: 'updater.state_downloaded',
  error: 'updater.state_error',
}

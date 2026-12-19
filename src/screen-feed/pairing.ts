/**
 * F-083: pairing with an external screen. The screen shows a QR code that opens Bricks with
 * `#screen=<token>`; the token is kept on this device and sent with every summary.
 */
export const SCREEN_TOKEN_KEY = 'bricks.screen-token.v1'
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/

export function readPairingLink(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('screen') ?? ''
  return TOKEN.test(token) ? token : null
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export function savedToken(storage: Store = localStorage): string | null {
  try { const value = storage.getItem(SCREEN_TOKEN_KEY); return value && TOKEN.test(value) ? value : null } catch { return null }
}
export function saveToken(token: string, storage: Store = localStorage) { try { storage.setItem(SCREEN_TOKEN_KEY, token) } catch { /* Not remembered. */ } }
export function forgetToken(storage: Store = localStorage) { try { storage.removeItem(SCREEN_TOKEN_KEY) } catch { /* Nothing to forget. */ } }

/** F-083: how the last summary went (for the line in Settings): when, and the HTTP status or 0 for no answer. */
export const SCREEN_RESULT_KEY = 'bricks.screen-result.v1'
export interface FeedResult { readonly at: number; readonly status: number }
export function savedResult(storage: Store = localStorage): FeedResult | null {
  try { const value = JSON.parse(storage.getItem(SCREEN_RESULT_KEY) ?? 'null'); return value && Number.isFinite(value.at) && Number.isInteger(value.status) ? value : null } catch { return null }
}
export function saveResult(result: FeedResult, storage: Store = localStorage) { try { storage.setItem(SCREEN_RESULT_KEY, JSON.stringify(result)) } catch { /* Not shown later. */ } }

/** The line in Settings, in plain words. */
export function resultText(result: FeedResult | null): string {
  if (!result) return 'Nothing sent yet'
  const { status } = result
  if (status >= 200 && status < 300) return 'Last summary: delivered'
  if (status === 0) return 'Last summary not delivered: no answer from the screen\'s server'
  if (status === 404) return 'Last summary not delivered: the screen is not known (connect it again)'
  if (status === 403) return 'Last summary not delivered: refused by the screen\'s server'
  if (status === 429) return 'Last summary not delivered: the screen\'s daily limit is reached'
  return `Last summary not delivered: error ${status}`
}

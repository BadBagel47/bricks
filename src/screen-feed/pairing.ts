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

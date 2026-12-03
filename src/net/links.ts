/** A Cloudflare invitation (#room=…) or admin lobby link (#nk-lobby=…) in the address (checked without loading network-kit). */
export function cloudflareLink(hash = typeof location === 'undefined' ? '' : location.hash): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  return params.has('nk-lobby') || params.has('room')
}

/** F-082: a watch link (#watch=CODE) names the room to watch; null when the address has none. */
export function watchLinkCode(hash = typeof location === 'undefined' ? '' : location.hash): string | null {
  const code = new URLSearchParams(hash.replace(/^#/, '')).get('watch')?.toUpperCase().replace(/[^A-Z0-9]/g, '') ?? ''
  return /^[A-Z0-9]{4,12}$/.test(code) ? code : null
}

/** F-082: the address that opens the viewer for `code` on this site. */
export function watchLink(code: string, base = typeof location === 'undefined' ? '' : `${location.origin}${location.pathname}`): string {
  return `${base}#watch=${code}`
}

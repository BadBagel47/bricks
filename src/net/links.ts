/** A Cloudflare invitation (#room=…) or admin lobby link (#nk-lobby=…) in the address (checked without loading network-kit). */
export function cloudflareLink(hash = typeof location === 'undefined' ? '' : location.hash): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  return params.has('nk-lobby') || params.has('room')
}

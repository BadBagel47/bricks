/**
 * F-075: which built files the service worker stores for offline play, and the cache name
 * (it changes whenever any file name or the list changes, so each published version gets
 * its own cache). Pure, so the build and the tests share it.
 */
export function precacheList(files: readonly string[]): string[] {
  const skip = (file: string) => file === 'sw.js' || file === 'CNAME' || file.endsWith('.map') || file.startsWith('.') || file.includes('/.')
  return ['./', ...files.filter(file => !skip(file)).map(file => `./${file}`)].sort()
}

export function cacheVersion(list: readonly string[], salt = ''): string {
  let hash = 0x811c9dc5
  for (const char of `${salt}\n${list.join('\n')}`) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 0x01000193) >>> 0 }
  return hash.toString(16).padStart(8, '0')
}

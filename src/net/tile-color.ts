/** F-073: a stable tile colour per name, shared by the lobby cards and the viewer (F-082). */
const TILE_COLORS = ['#F5C443', '#5B9CF6', '#F2706D', '#4FD98A', '#A98BF5', '#38D1E8', '#F7964A']
/** A stable tile colour per name, so a player keeps their colour; the host's default is yellow. */
export function tileColor(name: string, fallback: number) {
  if (!name) return TILE_COLORS[fallback]
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TILE_COLORS[hash % TILE_COLORS.length]
}

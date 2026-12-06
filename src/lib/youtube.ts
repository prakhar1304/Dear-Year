/** Pull a YouTube video id out of the many shapes a share link can take. */
export function youtubeId(input: string): string | undefined {
  const s = input.trim()
  if (/^[\w-]{11}$/.test(s)) return s
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`)
    const host = u.hostname.replace(/^www\.|^m\./, '')
    if (host === 'youtu.be') return clean(u.pathname.slice(1))
    if (host.endsWith('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return clean(v)
      const m = u.pathname.match(/\/(shorts|embed|live|v)\/([\w-]{11})/)
      if (m) return m[2]
    }
  } catch {
    /* not a url */
  }
  return undefined
}

const clean = (id: string) => (/^[\w-]{11}/.exec(id) ?? [])[0]

export const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
export const ytWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`
export const ytSearch = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`

/** Best-effort title lookup; silently gives up offline. */
export async function ytTitle(id: string): Promise<{ title?: string; artist?: string }> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 3500)
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(ytWatch(id))}`, { signal: ctrl.signal })
    clearTimeout(t)
    if (!r.ok) return {}
    const j = (await r.json()) as { title?: string; author_name?: string }
    return { title: j.title, artist: j.author_name?.replace(/ - Topic$/, '') }
  } catch {
    return {}
  }
}

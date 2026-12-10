/** Links de "Traé un amigo": /r/<nombre> abre una página con su propia vista previa y redirige a /?ref=<nombre>. */

export function inviteSlug(name: string) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function inviteLink(name: string, origin = typeof location !== 'undefined' ? location.origin : 'https://fierro.gym') {
  return `${origin}/r/${inviteSlug(name)}`
}

/** Quién te invitó, leído de ?ref= ("sofi" → "Sofi"). */
export function readInvite(search = typeof location !== 'undefined' ? location.search : ''): string | null {
  const ref = new URLSearchParams(search).get('ref')
  if (!ref) return null
  const clean = inviteSlug(ref).replace(/-/g, ' ').trim()
  if (!clean || clean.length > 30) return null
  return clean.replace(/\b\w/g, (c) => c.toUpperCase())
}

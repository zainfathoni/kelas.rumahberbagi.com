/**
 * Returns `to` when it is a path on this site, otherwise `fallback`.
 *
 * Browsers read `//host`, `/\host` and `/<tab>/host` as another site, so the
 * value goes through the same URL parser before the check.
 */
export function safeRedirect(to: unknown, fallback: string): string {
  if (typeof to !== 'string' || !to.startsWith('/')) return fallback

  const base = 'http://localhost'
  let url: URL
  try {
    url = new URL(to, base)
  } catch {
    return fallback
  }

  // `/.//host` resolves to the path `//host`, which is unsafe as a redirect
  if (url.origin !== base || url.pathname.startsWith('//')) return fallback

  return url.pathname + url.search + url.hash
}

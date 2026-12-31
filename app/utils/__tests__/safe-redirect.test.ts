import { describe, expect, it } from 'vitest'
import { safeRedirect } from '../safe-redirect'

describe('safeRedirect', () => {
  it.each([
    '/',
    '/dashboard',
    '/dashboard/purchase/confirm',
    '/dashboard?next=https://example.org/x#top',
    '/dashboard/course%20one',
  ])('keeps the local path %j', (path) => {
    expect(safeRedirect(path, '/fallback')).toBe(path)
  })

  it.each([
    'https://example.org/x',
    'http:example.org',
    'javascript:alert(1)',
    'example.org',
    '//example.org',
    '///example.org',
    '/\\example.org',
    '\\\\example.org',
    '/\t/example.org',
    '\n//example.org',
    ' //example.org',
    // These resolve to a path that starts with two slashes
    '/.//example.org',
    '/dashboard/..//example.org',
    '/%2e//example.org',
    'http://[',
    '',
    null,
    undefined,
    42,
  ])('replaces %j with the fallback', (value) => {
    expect(safeRedirect(value, '/fallback')).toBe('/fallback')
  })
})

import { describe, expect, it } from 'vitest'
import { inviteLink, inviteSlug, readInvite } from '../lib/invite'

describe('invitaciones', () => {
  it('arma un link limpio', () => {
    expect(inviteSlug('Sofía')).toBe('sofia')
    expect(inviteLink('María José', 'https://x.app')).toBe('https://x.app/r/maria-jose')
  })
  it('lee quién invitó', () => {
    expect(readInvite('?ref=sofia')).toBe('Sofia')
    expect(readInvite('?ref=maria-jose')).toBe('Maria Jose')
    expect(readInvite('')).toBeNull()
    expect(readInvite('?ref=<script>')).toBe('Script')
  })
})

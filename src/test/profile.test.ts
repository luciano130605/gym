import { describe, expect, it } from 'vitest'
import { DAY, isActive } from '../lib/gym'
import { validMedicalDate, ageOn, birthToInput, formatBirthInput, formatPhone, medicalStatus, medicalUntil, parseBirth, validPhone } from '../lib/profile'

const NOW = new Date(2026, 11, 9, 12).getTime()

describe('perfil', () => {
  it('formatea celular y fecha', () => {
    expect(formatPhone('1155550142')).toBe('11 5555 0142')
    expect(validPhone('11 5555 0142')).toBe(true)
    expect(validPhone('1234')).toBe(false)
    expect(formatBirthInput('15041998')).toBe('15/04/1998')
    expect(parseBirth('15/04/1998', NOW)).toBe('1998-04-15')
    expect(parseBirth('31/02/1998', NOW)).toBeNull()
    expect(parseBirth('01/01/2020', NOW)).toBeNull()
    expect(birthToInput('1998-04-15')).toBe('15/04/1998')
    expect(ageOn('1998-12-10', NOW)).toBe(27)
    expect(ageOn('1998-12-09', NOW)).toBe(28)
  })
  it('apto físico: vale un año y avisa 30 días antes', () => {
    expect(medicalStatus(undefined, NOW)).toEqual({ kind: 'none' })
    expect(validMedicalDate('01/12/2026', NOW)).toBe('2026-12-01')
    expect(validMedicalDate('20/12/2026', NOW)).toBeNull()
    expect(validMedicalDate('01/01/2025', NOW)).toBeNull()
    const until = medicalUntil('2026-01-20')
    expect(new Date(until).getFullYear()).toBe(2027)
    expect(medicalStatus({ until }, NOW).kind).toBe('ok')
    expect(medicalStatus({ until: NOW + 10 * DAY }, NOW)).toEqual({ kind: 'soon', days: 10 })
    expect(medicalStatus({ until: NOW - 2 * DAY }, NOW)).toEqual({ kind: 'expired', days: 2 })
  })
  it('pausada no entra aunque la cuota esté al día', () => {
    const acc = { dueAt: NOW + 20 * DAY, pause: { from: NOW - DAY, until: NOW + 5 * DAY } }
    expect(isActive(acc, NOW)).toBe(false)
    expect(isActive(acc, NOW + 6 * DAY)).toBe(true)
  })
})

describe('pausa y baja', async () => {
  const { reducer } = await import('../store/reducer')
  const { initialState } = await import('../store/initial')
  const start = () => reducer(initialState(NOW), { type: 'auth/login', id: '1042' })
  const me = (s: ReturnType<typeof start>) => s.accounts.find((a) => a.id === '1042')!
  it('pausar corre el vencimiento y volver antes devuelve lo no usado', () => {
    let s = start()
    const due = me(s).dueAt
    s = reducer(s, { type: 'member/pause', now: NOW, days: 30 })
    expect(me(s).dueAt).toBe(due + 30 * DAY)
    s = reducer(s, { type: 'member/resume', now: NOW + 10 * DAY })
    expect(me(s).pause).toBeUndefined()
    expect(me(s).dueAt).toBe(due + 10 * DAY)
  })
  it('baja, reactivar y borrar cuenta', () => {
    let s = reducer(start(), { type: 'member/cancel', now: NOW, reason: 'Me mudo' })
    expect(me(s).cancel?.reason).toBe('Me mudo')
    s = reducer(s, { type: 'member/reactivate' })
    expect(me(s).cancel).toBeUndefined()
    s = reducer(s, { type: 'auth/delete' })
    expect(s.sessionId).toBeNull()
    expect(s.accounts.some((a) => a.id === '1042')).toBe(false)
  })
})

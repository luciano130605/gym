import { describe, expect, it } from 'vitest'
import { passwordStrength, validateRegister } from '../lib/auth'
import { DAY, classIcs, daysLeft, hoursFor, startsIn, isActive, monthGrid, monthVisits, openStatus, schedule, startOfDay, weekDays, weekStart } from '../lib/gym'
import { initialState } from '../store/initial'
import { me, reducer } from '../store/reducer'
import { greeting } from '../lib/greet'

const NOW = new Date(2026, 11, 9, 7, 42).getTime() // miércoles 9/12/2026 07:42

const register = (s = initialState(NOW)) =>
  reducer(s, { type: 'auth/register', now: NOW, account: { id: 'u1', name: 'Luciano', email: 'lu@mail.com', salt: 'x', passHash: 'h', planId: 'gym' } })

describe('registro', () => {
  it('valida los campos', () => {
    const e = validateRegister({ name: 'L', email: 'no-mail', password: '123' }, [])
    expect(Object.keys(e).sort()).toEqual(['email', 'name', 'password'])
    expect(validateRegister({ name: 'Lu', email: 'lu@mail.com', password: '123456' }, [])).toEqual({})
  })
  it('no deja repetir el email', () => {
    expect(validateRegister({ name: 'Lu', email: 'SOFI@fierro.gym', password: '123456' }, [{ email: 'sofi@fierro.gym' }]).email).toMatch(/Ya hay/)
  })
  it('mide la fuerza de la contraseña', () => {
    expect(passwordStrength('abc')).toBe(0)
    expect(passwordStrength('Fierro2026!')).toBe(3)
  })
  it('crea la cuenta, entra solo y le da 7 días de prueba', () => {
    const s = register()
    expect(s.sessionId).toBe('u1')
    expect(me(s)!.name).toBe('Luciano')
    expect(daysLeft(me(s)!, NOW)).toBe(7)
  })
  it('cerrar sesión', () => {
    expect(reducer(register(), { type: 'auth/logout' }).sessionId).toBeNull()
  })
})

describe('clases', () => {
  const classes = schedule(NOW)
  it('arma la grilla sin domingos y sin clases ya terminadas', () => {
    expect(classes.length).toBeGreaterThan(20)
    expect(classes.every((c) => new Date(c.start).getDay() !== 0)).toBe(true)
    expect(classes.every((c) => c.start + c.minutes * 60e3 >= NOW)).toBe(true)
  })
  it('los cupos son estables entre cargas', () => {
    expect(schedule(NOW).map((c) => c.taken)).toEqual(classes.map((c) => c.taken))
  })
  it('las clases a más de 48 h todavía no se pueden reservar', () => {
    expect(classes.find((c) => c.start - NOW > 2 * DAY)!.locked).toBe(true)
  })
  it('reservar, cancelar y lista de espera', () => {
    let s = register()
    s = reducer(s, { type: 'class/book', id: 'c1', capacity: 20, taken: 10 })
    expect(me(s)!.bookings).toEqual(['c1'])
    s = reducer(s, { type: 'class/book', id: 'c2', capacity: 20, taken: 20 })
    expect(me(s)!.bookings).toEqual(['c1'])
    s = reducer(s, { type: 'class/waitlist', id: 'c2' })
    expect(me(s)!.waitlist).toEqual(['c2'])
    s = reducer(s, { type: 'class/cancel', id: 'c1' })
    expect(me(s)!.bookings).toEqual([])
  })
})

describe('cuota', () => {
  it('pagar suma un mes desde el vencimiento', () => {
    let s = register()
    const before = me(s)!.dueAt
    s = reducer(s, { type: 'fee/pay', method: 'transfer', now: NOW })
    const after = new Date(me(s)!.dueAt)
    expect(after.getMonth()).toBe((new Date(before).getMonth() + 1) % 12)
    expect(me(s)!.payments[0]!.amount).toBe(32000)
  })
  it('si ya venció, el mes cuenta desde hoy', () => {
    let s = register()
    s = { ...s, accounts: s.accounts.map((a) => (a.id === 'u1' ? { ...a, dueAt: startOfDay(NOW) - 20 * DAY } : a)) }
    expect(isActive(me(s)!, NOW)).toBe(false)
    s = reducer(s, { type: 'fee/pay', method: 'cash', now: NOW })
    expect(daysLeft(me(s)!, NOW)).toBeGreaterThanOrEqual(28)
  })
})

describe('puerta', () => {
  it('deja pasar con la cuota al día y cuenta la visita una vez por día', () => {
    let s = register()
    s = reducer(s, { type: 'door/checkin', accountId: 'u1', now: NOW })
    expect(s.lastCheckIn).toMatchObject({ ok: true, visitNumber: 1 })
    s = reducer(s, { type: 'door/checkin', accountId: 'u1', now: NOW + 3600e3 })
    expect(me(s)!.visits).toHaveLength(1)
    expect(weekDays(me(s)!.visits, NOW)[2]).toBe(true) // miércoles
  })
  it('frena con la cuota vencida', () => {
    let s = register()
    s = { ...s, accounts: s.accounts.map((a) => (a.id === 'u1' ? { ...a, dueAt: NOW - 3 * DAY } : a)) }
    s = reducer(s, { type: 'door/checkin', accountId: 'u1', now: NOW })
    expect(s.lastCheckIn!.ok).toBe(false)
    expect(me(s)!.visits).toHaveLength(0)
  })
  it('la semana arranca el lunes', () => {
    expect(new Date(weekStart(NOW)).getDay()).toBe(1)
  })
})

describe('inicio', () => {
  it('arma la grilla del mes desde el lunes', () => {
    const g = monthGrid(2026, 11) // diciembre 2026 arranca martes
    expect(g[0]).toBeNull()
    expect(g[1]).toBe(1)
    expect(g.length % 7).toBe(0)
    expect(g.filter(Boolean)).toHaveLength(31)
  })
  it('cuenta los días distintos que vino en el mes', () => {
    const d = (day: number, h = 10) => new Date(2026, 11, day, h).getTime()
    const set = monthVisits([d(1), d(1, 19), d(3), new Date(2026, 10, 30).getTime()], 2026, 11)
    expect([...set]).toEqual([1, 3])
  })
  it('el pase firmado cambia cada 30 s y valida con la clave', async () => {
    const { passToken, verifyPass } = await import('../lib/pass')
    expect(passToken('1042', 'k', 0)).toBe(passToken('1042', 'k', 29_000))
    expect(passToken('1042', 'k', 0)).not.toBe(passToken('1042', 'k', 31_000))
    expect(verifyPass(passToken('1042', 'k', 0), 'k', 10_000)).toBe(true)
    expect(verifyPass(passToken('1042', 'otra', 0), 'k', 10_000)).toBe(false)
  })
  it('compartir el link suma una invitación', () => {
    let s = register()
    s = reducer(s, { type: 'ref/share' })
    expect(me(s)!.invites).toBe(1)
  })
})

describe('saludo', () => {
  it('buenos días, buenas tardes y buenas noches', () => {
    expect(greeting(8)).toBe('Buenos días')
    expect(greeting(12)).toBe('Buenos días')
    expect(greeting(13)).toBe('Buenas tardes')
    expect(greeting(19)).toBe('Buenas tardes')
    expect(greeting(20)).toBe('Buenas noches')
    expect(greeting(3)).toBe('Buenas noches')
  })
})

describe('horario', () => {
  const at = (m: number, d: number, h: number, min = 0) => new Date(2026, m - 1, d, h, min).getTime()
  it('abierto entre semana y avisa que cierra pronto', () => {
    expect(openStatus(at(12, 9, 10))).toEqual({ open: true, soon: false, text: 'Abierto · cierra a las 23:00' })
    expect(openStatus(at(12, 9, 22, 30)).soon).toBe(true)
  })
  it('antes de abrir y de noche', () => {
    expect(openStatus(at(12, 9, 6)).text).toBe('Cerrado · abre hoy a las 7:00')
    expect(openStatus(at(12, 9, 23, 30)).text).toBe('Cerrado · abre mañana a las 7:00')
  })
  it('domingo cerrado: el sábado a la noche abre el lunes', () => {
    expect(openStatus(at(12, 12, 21)).text).toBe('Cerrado · abre lunes a las 7:00')
  })
  it('respeta los feriados', () => {
    expect(hoursFor(at(12, 24, 10)).hours).toEqual([7, 14])
    expect(openStatus(at(12, 24, 15)).text).toBe('Cerrado · abre sábado a las 9:00')
  })
})

describe('clases: horario, calendario y cuenta regresiva', () => {
  const at = (m: number, d: number, h: number, min = 0) => new Date(2026, m - 1, d, h, min).getTime()
  it('no hay clases los domingos ni feriados cerrados', () => {
    const cs = schedule(at(12, 23, 7), 6)
    expect(cs.some((c) => new Date(c.start).getDate() === 25)).toBe(false)
    expect(cs.some((c) => new Date(c.start).getDay() === 0)).toBe(false)
  })
  it('el 24 solo las clases que terminan antes de las 14', () => {
    const cs = schedule(at(12, 24, 7), 1).filter((c) => new Date(c.start).getDate() === 24)
    expect(cs.length).toBeGreaterThan(0)
    expect(cs.every((c) => new Date(c.start + c.minutes * 60e3).getHours() <= 14)).toBe(true)
  })
  it('arma el .ics con aviso 1 h antes', () => {
    const ics = classIcs({ id: 'x', name: 'Yoga', coach: 'Flor', room: 'Sala 1', start: at(12, 10, 20), minutes: 60 })
    expect(ics).toContain('SUMMARY:Yoga con Flor')
    expect(ics).toContain('TRIGGER:-PT1H')
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR')
  })
  it('dice cuánto falta', () => {
    const now = at(12, 9, 18, 18)
    expect(startsIn(at(12, 9, 18, 30), now)).toBe('12 min')
    expect(startsIn(at(12, 9, 20, 30), now)).toBe('2 h 12 min')
    expect(startsIn(at(12, 10, 8), now)).toBe('mañana a las 08:00')
  })
})

describe('cobros pendientes', async () => {
  const { reducer } = await import('../store/reducer')
  const { initialState } = await import('../store/initial')
  it('un comprobante no extiende la cuota hasta que el dueño lo aprueba', () => {
    let s = reducer(initialState(), { type: 'auth/login', id: '1042' } as never)
    const me = () => s.accounts.find((a) => a.id === '1042')!
    const due = me().dueAt
    s = reducer(s, { type: 'fee/request', method: 'transfer', now: due - 1, amount: 100, status: 'review', proof: 'x.png' })
    expect(me().dueAt).toBe(due)
    const p = me().payments[0]!
    expect(p.status).toBe('review')
    s = reducer(s, { type: 'fee/approve', accountId: '1042', id: p.id, now: due - 1 })
    expect(me().dueAt).toBeGreaterThan(due)
    expect(me().payments[0]!.status).toBe('ok')
  })
  it('cancelar un pendiente lo saca; los pagados quedan', () => {
    let s = reducer(initialState(), { type: 'auth/login', id: '1042' } as never)
    const n = s.accounts.find((a) => a.id === '1042')!.payments.length
    s = reducer(s, { type: 'fee/request', method: 'cash', now: 1, amount: 100, status: 'cash', code: 'FG' })
    const id = s.accounts.find((a) => a.id === '1042')!.payments[0]!.id
    s = reducer(s, { type: 'fee/cancel', id })
    expect(s.accounts.find((a) => a.id === '1042')!.payments.length).toBe(n)
  })
})

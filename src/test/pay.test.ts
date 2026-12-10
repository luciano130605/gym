import { describe, expect, it } from 'vitest'
import { cardBrand, cashCode, cashPrice, formatCard, formatExpiry, luhn, validExpiry, validateCard, whatsappLink } from '../lib/pay'

const NOW = new Date(2026, 11, 9).getTime()

describe('pagos', () => {
  it('efectivo tiene 10% off, redondeado a $100', () => {
    expect(cashPrice(32000)).toBe(28800)
    expect(cashPrice(38500)).toBe(34700)
  })
  it('reconoce la marca y formatea', () => {
    expect(cardBrand('4509 9535')).toBe('visa')
    expect(cardBrand('5031 7557')).toBe('master')
    expect(cardBrand('3711')).toBe('amex')
    expect(cardBrand('5895 62')).toBe('naranja')
    expect(formatCard('4509953566233704')).toBe('4509 9535 6623 3704')
    expect(formatCard('371180303257522')).toBe('3711 803032 57522')
  })
  it('Luhn y vencimiento', () => {
    expect(luhn('4509 9535 6623 3704')).toBe(true)
    expect(luhn('4509 9535 6623 3705')).toBe(false)
    expect(formatExpiry('0729')).toBe('07/29')
    expect(validExpiry('12/26', NOW)).toBe(true)
    expect(validExpiry('11/26', NOW)).toBe(false)
    expect(validExpiry('13/30', NOW)).toBe(false)
  })
  it('valida la tarjeta completa', () => {
    expect(validateCard({ number: '4509953566233704', expiry: '11/30', cvv: '123', name: 'Sofía Paz', dni: '38123456' }, NOW)).toEqual({})
    const e = validateCard({ number: '4509', expiry: '1', cvv: '1', name: 'Sofi', dni: '12' }, NOW)
    expect(Object.keys(e).sort()).toEqual(['cvv', 'dni', 'expiry', 'name', 'number'])
  })
  it('arma el link de WhatsApp y el código de recepción', () => {
    expect(whatsappLink('hola mundo', '549111')).toBe('https://wa.me/549111?text=hola%20mundo')
    expect(cashCode('1042', 123456)).toMatch(/^FG-1042-[A-Z2-9]{4}$/)
  })
})

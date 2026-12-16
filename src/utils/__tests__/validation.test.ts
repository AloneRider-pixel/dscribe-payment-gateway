import { describe, expect, it } from 'vitest'
import {
  AMOUNT_LIMITS,
  validateAmount,
  validateCardNumber,
  validateCardholderName,
  validateCvv,
  validateExpiry,
  validateValues,
} from '../validation'

const NOW = new Date(2026, 11, 16) // 16 December 2026

const VALID = {
  cardholderName: 'Himanshu Bisht',
  cardNumber: '4242 4242 4242 4242',
  expiry: '12/30',
  cvv: '123',
  amount: '1499',
  currency: 'INR' as const,
}

describe('cardholder name', () => {
  it('accepts a normal name', () => {
    expect(validateCardholderName('Himanshu Bisht')).toBeNull()
    expect(validateCardholderName("Ada O'Neil-Smith")).toBeNull()
  })

  it('rejects empty, too short, numeric or symbol input', () => {
    expect(validateCardholderName('   ')).not.toBeNull()
    expect(validateCardholderName('A')).not.toBeNull()
    expect(validateCardholderName('Himanshu 21')).not.toBeNull()
    expect(validateCardholderName('Himanshu@Bisht')).not.toBeNull()
  })
})

describe('card number', () => {
  it('accepts a valid Visa', () => {
    expect(validateCardNumber('4242 4242 4242 4242', 'visa')).toBeNull()
  })

  it('reports incomplete and failed-checksum numbers separately', () => {
    expect(validateCardNumber('4242 4242', 'visa')).toMatch(/incomplete/i)
    expect(validateCardNumber('4242 4242 4242 4243', 'visa')).toMatch(/checksum/i)
  })

  it('rejects unsupported networks', () => {
    expect(validateCardNumber('9999 9999 9999 9999', 'unknown')).toMatch(/Visa, Mastercard/i)
  })

  it('enforces the Amex length', () => {
    expect(validateCardNumber('3782 822463 10005', 'amex')).toBeNull()
    expect(validateCardNumber('3782 822463 1000', 'amex')).toMatch(/incomplete/i)
  })
})

describe('expiry', () => {
  it('accepts a future date', () => {
    expect(validateExpiry('12/30', NOW)).toBeNull()
    expect(validateExpiry('01/27', NOW)).toBeNull()
  })

  it('accepts the current month', () => {
    expect(validateExpiry('12/26', NOW)).toBeNull()
  })

  it('rejects a past date', () => {
    expect(validateExpiry('11/26', NOW)).toMatch(/expired/i)
    expect(validateExpiry('12/25', NOW)).toMatch(/expired/i)
  })

  it('rejects impossible months and bad formats', () => {
    expect(validateExpiry('13/30', NOW)).toMatch(/Month/)
    expect(validateExpiry('00/30', NOW)).toMatch(/Month/)
    expect(validateExpiry('1/30', NOW)).toMatch(/MM\/YY/)
    expect(validateExpiry('', NOW)).toMatch(/Enter/)
  })
})

describe('cvv', () => {
  it('wants three digits for Visa and Mastercard', () => {
    expect(validateCvv('123', 'visa')).toBeNull()
    expect(validateCvv('12', 'mastercard')).toMatch(/3 digits/)
  })

  it('wants four digits for Amex', () => {
    expect(validateCvv('1234', 'amex')).toBeNull()
    expect(validateCvv('123', 'amex')).toMatch(/4 digits/)
  })
})

describe('amount', () => {
  it('accepts amounts inside the currency limits', () => {
    expect(validateAmount('1499', 'INR')).toBeNull()
    expect(validateAmount('19.99', 'USD')).toBeNull()
  })

  it('rejects zero, negatives, malformed values and out-of-range amounts', () => {
    expect(validateAmount('0', 'INR')).toMatch(/Minimum/)
    expect(validateAmount('-5', 'INR')).not.toBeNull()
    expect(validateAmount('10.999', 'INR')).toMatch(/2 decimals/)
    expect(validateAmount(String(AMOUNT_LIMITS.INR.max + 1), 'INR')).toMatch(/Maximum/)
    expect(validateAmount(String(AMOUNT_LIMITS.USD.max + 1), 'USD')).toMatch(/Maximum/)
  })
})

describe('validateValues', () => {
  it('returns no errors for a complete form', () => {
    expect(validateValues(VALID, NOW)).toEqual({})
  })

  it('reports every broken field at once, for the submit gate', () => {
    const errors = validateValues(
      { ...VALID, cardholderName: '', cardNumber: '4242', expiry: '01/20', cvv: '1', amount: '' },
      NOW,
    )
    expect(Object.keys(errors).sort()).toEqual(['amount', 'cardNumber', 'cardholderName', 'cvv', 'expiry'])
  })
})

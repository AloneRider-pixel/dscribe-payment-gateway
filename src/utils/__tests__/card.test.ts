import { describe, expect, it } from 'vitest'
import {
  detectCardType,
  formatAmountInput,
  formatCardNumber,
  formatCvv,
  formatExpiry,
  luhnCheck,
  maskCardNumber,
  previewCardNumber,
} from '../card'

describe('detectCardType', () => {
  it('detects the three supported networks from the leading digits', () => {
    expect(detectCardType('4242')).toBe('visa')
    expect(detectCardType('5555')).toBe('mastercard')
    expect(detectCardType('2221')).toBe('mastercard')
    expect(detectCardType('3782')).toBe('amex')
    expect(detectCardType('34')).toBe('amex')
  })

  it('returns unknown for empty or unrecognised input', () => {
    expect(detectCardType('')).toBe('unknown')
    expect(detectCardType('9999')).toBe('unknown')
  })

  it('ignores formatting characters', () => {
    expect(detectCardType('4242 4242')).toBe('visa')
  })
})

describe('formatCardNumber', () => {
  it('groups Visa and Mastercard in fours', () => {
    expect(formatCardNumber('4242424242424242', 'visa')).toBe('4242 4242 4242 4242')
    expect(formatCardNumber('42424242', 'visa')).toBe('4242 4242')
  })

  it('groups Amex as 4-6-5, the way the card is printed', () => {
    expect(formatCardNumber('378282246310005', 'amex')).toBe('3782 822463 10005')
  })

  it('drops extra digits past the brand length', () => {
    expect(formatCardNumber('42424242424242429999', 'visa')).toBe('4242 4242 4242 4242')
    expect(formatCardNumber('3782822463100051234', 'amex')).toBe('3782 822463 10005')
  })
})

describe('luhnCheck', () => {
  it('accepts valid test numbers', () => {
    expect(luhnCheck('4242424242424242')).toBe(true)
    expect(luhnCheck('5555555555554444')).toBe(true)
    expect(luhnCheck('378282246310005')).toBe(true)
  })

  it('rejects a single-digit typo', () => {
    expect(luhnCheck('4242424242424243')).toBe(false)
  })

  it('rejects numbers that are too short to be a PAN', () => {
    expect(luhnCheck('4242')).toBe(false)
  })
})

describe('expiry and cvv formatting', () => {
  it('inserts the slash while typing', () => {
    expect(formatExpiry('1')).toBe('1')
    expect(formatExpiry('12')).toBe('12')
    expect(formatExpiry('123')).toBe('12/3')
    expect(formatExpiry('12/30')).toBe('12/30')
    expect(formatExpiry('12309')).toBe('12/30')
  })

  it('caps the cvv at the brand length', () => {
    expect(formatCvv('1234', 'visa')).toBe('123')
    expect(formatCvv('1234', 'amex')).toBe('1234')
    expect(formatCvv('12a3', 'amex')).toBe('123')
  })
})

describe('amount formatting', () => {
  it('keeps digits and at most two decimals', () => {
    expect(formatAmountInput('1499')).toBe('1499')
    expect(formatAmountInput('1499.5')).toBe('1499.5')
    expect(formatAmountInput('1499.567')).toBe('1499.56')
    expect(formatAmountInput('12a.3')).toBe('12.3')
    expect(formatAmountInput('abc')).toBe('')
  })
})

describe('display helpers', () => {
  it('masks everything but the last four digits', () => {
    expect(maskCardNumber('4242424242424242')).toBe('•••• 4242')
  })

  it('fills the preview with placeholders for the digits still missing', () => {
    expect(previewCardNumber('4242', 'visa')).toBe('4242 •••• •••• ••••')
    expect(previewCardNumber('378282', 'amex')).toBe('3782 82•••• •••••')
  })
})

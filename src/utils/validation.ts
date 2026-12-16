import type { CardType, Currency } from '../types'
import { cardSpec, detectCardType, luhnCheck, maxCvvLength, toDigits } from './card'
import { currencySymbol } from './format'

export type FieldName = 'cardholderName' | 'cardNumber' | 'expiry' | 'cvv' | 'amount'

export type FieldErrors = Partial<Record<FieldName, string>>

/** The raw form values, before they become a PaymentPayload. */
export interface ValidatableValues {
  cardholderName: string
  cardNumber: string
  expiry: string
  cvv: string
  amount: string
  currency: Currency
}

export const AMOUNT_LIMITS: Record<Currency, { min: number; max: number }> = {
  INR: { min: 1, max: 500000 },
  USD: { min: 1, max: 10000 },
}

export function validateCardholderName(value: string): string | null {
  const name = value.trim()
  if (!name) return 'Enter the name printed on the card'
  if (name.length < 2) return 'That name looks too short'
  if (/\d/.test(name)) return 'Names cannot contain numbers'
  if (!/^[A-Za-z][A-Za-z\s.'-]*$/.test(name)) return 'Use letters, spaces, apostrophes or hyphens'
  return null
}

export function validateCardNumber(value: string, type: CardType): string | null {
  const digits = toDigits(value)
  if (!digits) return 'Enter your card number'
  if (type === 'unknown') return 'We accept Visa, Mastercard and American Express'

  const spec = cardSpec(type)
  const expectedLength = spec.lengths[0] ?? 16
  if (digits.length < expectedLength) return 'Card number is incomplete'
  if (digits.length > expectedLength) return `A ${spec.label} number has ${expectedLength} digits`
  if (!luhnCheck(digits)) return 'Check the number, it failed the checksum'
  return null
}

export function validateExpiry(value: string, now: Date = new Date()): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Enter the expiry date'

  const match = /^(\d{2})\/(\d{2})$/.exec(trimmed)
  if (!match) return 'Use MM/YY format'

  const month = Number(match[1])
  const year = 2000 + Number(match[2])

  if (month < 1 || month > 12) return 'Month must be between 01 and 12'

  // A card is valid through the last day of its expiry month.
  const firstOfNextMonth = new Date(year, month, 1)
  if (firstOfNextMonth.getTime() <= now.getTime()) return 'This card has expired'

  if (year > now.getFullYear() + 20) return 'Check the expiry year'
  return null
}

export function validateCvv(value: string, type: CardType): string | null {
  const digits = toDigits(value)
  const expected = maxCvvLength(type)
  if (!digits) return 'Enter the CVV'
  if (digits.length !== expected) {
    return type === 'amex' ? 'Amex CVV is 4 digits' : 'CVV is 3 digits'
  }
  return null
}

export function validateAmount(value: string, currency: Currency): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Enter an amount'
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return 'Use numbers only, up to 2 decimals'

  const amount = Number(trimmed)
  if (!Number.isFinite(amount)) return 'Enter a valid amount'

  const limits = AMOUNT_LIMITS[currency]
  const symbol = currencySymbol(currency)
  if (amount < limits.min) return `Minimum payment is ${symbol}${limits.min}`
  if (amount > limits.max) return `Maximum payment is ${symbol}${limits.max.toLocaleString('en-IN')}`
  return null
}

/** Full validation pass, used for live per-field errors and for the submit gate. */
export function validateValues(values: ValidatableValues, now: Date = new Date()): FieldErrors {
  const cardType = detectCardType(values.cardNumber)
  const errors: FieldErrors = {}

  const name = validateCardholderName(values.cardholderName)
  if (name) errors.cardholderName = name

  const number = validateCardNumber(values.cardNumber, cardType)
  if (number) errors.cardNumber = number

  const expiry = validateExpiry(values.expiry, now)
  if (expiry) errors.expiry = expiry

  const cvv = validateCvv(values.cvv, cardType)
  if (cvv) errors.cvv = cvv

  const amount = validateAmount(values.amount, values.currency)
  if (amount) errors.amount = amount

  return errors
}

export function isFormValid(values: ValidatableValues, now: Date = new Date()): boolean {
  return Object.keys(validateValues(values, now)).length === 0
}


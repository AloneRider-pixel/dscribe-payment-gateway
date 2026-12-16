import type { CardType } from '../types'

/** How a brand prints and validates its card numbers. */
export interface CardSpec {
  label: string
  /** Digit grouping used for display, e.g. [4, 4, 4, 4]. */
  groups: number[]
  /** Accepted digit counts. */
  lengths: number[]
  cvvLength: number
  pattern: RegExp
}

const SPECS: Record<Exclude<CardType, 'unknown'>, CardSpec> = {
  visa: {
    label: 'Visa',
    groups: [4, 4, 4, 4],
    lengths: [16],
    cvvLength: 3,
    pattern: /^4/,
  },
  mastercard: {
    label: 'Mastercard',
    groups: [4, 4, 4, 4],
    lengths: [16],
    cvvLength: 3,
    pattern: /^(5[1-5]|2[2-7])/,
  },
  amex: {
    label: 'American Express',
    // Amex cards are printed 4-6-5, so the preview and the input follow suit.
    groups: [4, 6, 5],
    lengths: [15],
    cvvLength: 4,
    pattern: /^3[47]/,
  },
}

const UNKNOWN_SPEC: CardSpec = {
  label: 'Card',
  groups: [4, 4, 4, 4],
  lengths: [16],
  cvvLength: 3,
  pattern: /./,
}

export const SUPPORTED_BRANDS: CardType[] = ['visa', 'mastercard', 'amex']

export function cardSpec(type: CardType): CardSpec {
  return type === 'unknown' ? UNKNOWN_SPEC : SPECS[type]
}

export function cardTypeLabel(type: CardType): string {
  return cardSpec(type).label
}

/** Longest number the input should accept for a brand. */
export function maxCardDigits(type: CardType): number {
  return Math.max(...cardSpec(type).lengths)
}

export function maxCvvLength(type: CardType): number {
  return cardSpec(type).cvvLength
}

export function toDigits(value: string): string {
  return value.replace(/\D+/g, '')
}

/** Prefix-based brand detection, so the badge appears while the user is still typing. */
export function detectCardType(value: string): CardType {
  const digits = toDigits(value)
  if (!digits) return 'unknown'
  for (const brand of SUPPORTED_BRANDS) {
    const spec = SPECS[brand as Exclude<CardType, 'unknown'>]
    if (spec.pattern.test(digits)) return brand
  }
  return 'unknown'
}

/** Groups digits with spaces for display: 4242 4242 4242 4242. */
export function formatCardNumber(value: string, type: CardType): string {
  const spec = cardSpec(type)
  const digits = toDigits(value).slice(0, maxCardDigits(type))
  const parts: string[] = []
  let cursor = 0

  for (const size of spec.groups) {
    if (cursor >= digits.length) break
    parts.push(digits.slice(cursor, cursor + size))
    cursor += size
  }
  if (cursor < digits.length) parts.push(digits.slice(cursor))

  return parts.join(' ')
}

/** Mod-10 checksum. Rejects typos and made-up numbers before they reach the gateway. */
export function luhnCheck(value: string): boolean {
  const digits = toDigits(value)
  if (digits.length < 12) return false

  let sum = 0
  let double = false
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits.charAt(index))
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

/** MM/YY while typing, with the slash inserted for the user. */
export function formatExpiry(value: string): string {
  const digits = toDigits(value).slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

export function formatCvv(value: string, type: CardType): string {
  return toDigits(value).slice(0, maxCvvLength(type))
}

/** Amount input: digits plus at most one decimal point and two decimals. */
export function formatAmountInput(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, '')
  const [whole = '', ...rest] = cleaned.split('.')
  const integerPart = whole.slice(0, 7)
  if (rest.length === 0) return integerPart
  return `${integerPart}.${rest.join('').slice(0, 2)}`
}

/** Last four digits for receipts and history. */
export function maskCardNumber(value: string): string {
  const digits = toDigits(value)
  if (digits.length <= 4) return digits
  return `•••• ${digits.slice(-4)}`
}

/**
 * Card number for the live preview: typed digits first, placeholders after,
 * spaced exactly like the brand prints them.
 */
export function previewCardNumber(value: string, type: CardType): string {
  const spec = cardSpec(type)
  const digits = toDigits(value)
  const total = maxCardDigits(type)
  const characters: string[] = []

  for (let index = 0; index < total; index += 1) {
    characters.push(digits.charAt(index) || '•')
  }

  const parts: string[] = []
  let cursor = 0
  for (const size of spec.groups) {
    if (cursor >= characters.length) break
    parts.push(characters.slice(cursor, cursor + size).join(''))
    cursor += size
  }
  return parts.join(' ')
}

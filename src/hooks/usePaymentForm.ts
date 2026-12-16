import { useCallback, useMemo, useState } from 'react'
import type { CardType, Currency, PaymentPayload } from '../types'
import {
  detectCardType,
  formatAmountInput,
  formatCardNumber,
  formatCvv,
  formatExpiry,
  toDigits,
} from '../utils/card'
import { validateValues } from '../utils/validation'
import type { FieldErrors, FieldName, ValidatableValues } from '../utils/validation'

export interface PaymentFormValues extends ValidatableValues {}

export interface PaymentFormController {
  values: PaymentFormValues
  cardType: CardType
  errors: FieldErrors
  isValid: boolean
  setField: (field: FieldName, value: string) => void
  setCurrency: (currency: Currency) => void
  blurField: (field: FieldName) => void
  buildPayload: () => PaymentPayload | null
  fillTestCard: () => void
}

const EMPTY_VALUES: PaymentFormValues = {
  cardholderName: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
  amount: '',
  currency: 'INR',
}

const UNTOUCHED: Record<FieldName, boolean> = {
  cardholderName: false,
  cardNumber: false,
  expiry: false,
  cvv: false,
  amount: false,
}

const TEST_CARD: PaymentFormValues = {
  cardholderName: 'Himanshu Bisht',
  cardNumber: '4242 4242 4242 4242',
  expiry: '12/30',
  cvv: '123',
  amount: '1499',
  currency: 'INR',
}

/**
 * Owns the form values. Every field is formatted on input and validated against
 * the whole form, but an error only becomes visible once the user has left that
 * field - never as a wall of red on submit.
 */
export function usePaymentForm(): PaymentFormController {
  const [values, setValues] = useState<PaymentFormValues>(EMPTY_VALUES)
  const [touched, setTouched] = useState<Record<FieldName, boolean>>(UNTOUCHED)

  const cardType = useMemo(() => detectCardType(values.cardNumber), [values.cardNumber])
  const allErrors = useMemo(() => validateValues(values), [values])
  const isValid = useMemo(() => Object.keys(allErrors).length === 0, [allErrors])

  const errors = useMemo<FieldErrors>(() => {
    const visible: FieldErrors = {}
    for (const field of Object.keys(allErrors) as FieldName[]) {
      if (touched[field]) visible[field] = allErrors[field]
    }
    return visible
  }, [allErrors, touched])

  const setField = useCallback((field: FieldName, raw: string) => {
    setValues((current) => {
      switch (field) {
        case 'cardNumber': {
          const currentDigits = toDigits(current.cardNumber)
          const nextDigits = toDigits(raw)
          // Deleting a formatting space should remove a digit, not nothing.
          const digits =
            raw.length < current.cardNumber.length && nextDigits === currentDigits
              ? currentDigits.slice(0, -1)
              : nextDigits
          const type = detectCardType(digits)
          return { ...current, cardNumber: formatCardNumber(digits, type) }
        }
        case 'expiry':
          return { ...current, expiry: formatExpiry(raw) }
        case 'cvv':
          return { ...current, cvv: formatCvv(raw, detectCardType(current.cardNumber)) }
        case 'amount':
          return { ...current, amount: formatAmountInput(raw) }
        case 'cardholderName':
          return { ...current, cardholderName: raw.replace(/\s{2,}/g, ' ').slice(0, 60) }
        default:
          return current
      }
    })
  }, [])

  const setCurrency = useCallback((currency: Currency) => {
    setValues((current) => ({ ...current, currency }))
  }, [])

  const blurField = useCallback((field: FieldName) => {
    setTouched((current) => (current[field] ? current : { ...current, [field]: true }))
  }, [])

  const buildPayload = useCallback((): PaymentPayload | null => {
    if (!isValid) return null
    return {
      cardholderName: values.cardholderName.trim(),
      cardNumber: toDigits(values.cardNumber),
      expiry: values.expiry,
      cvv: values.cvv,
      amount: Number(values.amount),
      currency: values.currency,
      cardType: detectCardType(values.cardNumber),
    }
  }, [isValid, values])

  const fillTestCard = useCallback(() => {
    setValues(TEST_CARD)
    setTouched(UNTOUCHED)
  }, [])

  return {
    values,
    cardType,
    errors,
    isValid,
    setField,
    setCurrency,
    blurField,
    buildPayload,
    fillTestCard,
  }
}

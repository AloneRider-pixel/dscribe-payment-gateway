/**
 * Domain types for the payment flow.
 *
 * Card data never leaves this shape: the raw PAN and CVV live only in the form
 * payload for the duration of a request, and history keeps the last four digits.
 */

export type CardType = 'visa' | 'mastercard' | 'amex' | 'unknown'

export type Currency = 'INR' | 'USD'

/** Lifecycle of the checkout as the user sees it. */
export type PaymentStatus = 'idle' | 'processing' | 'success' | 'failed' | 'timeout'

/** Status of a transaction, including the in-flight state. */
export type TransactionStatus = 'processing' | 'success' | 'failed' | 'timeout'

/** Status of a single attempt - an attempt always ends in a settled state. */
export type AttemptStatus = Exclude<TransactionStatus, 'processing'>

/** Where a failure came from, so the UI can explain it honestly. */
export type FailureKind = 'gateway' | 'network' | 'timeout' | 'unexpected'

/** Everything the gateway needs to authorise a payment. */
export interface PaymentPayload {
  cardholderName: string
  /** Digits only, no spaces. */
  cardNumber: string
  /** MM/YY */
  expiry: string
  cvv: string
  amount: number
  currency: Currency
  cardType: CardType
}

/** One authorisation attempt inside a transaction. */
export interface AttemptRecord {
  attempt: number
  status: AttemptStatus
  failureKind: FailureKind | null
  reason: string | null
  gatewayReference: string | null
  startedAt: string
  finishedAt: string
}

/** A payment transaction. Retries append attempts; they never create a new row. */
export interface Transaction {
  /** Idempotency key, generated once with crypto.randomUUID(). */
  id: string
  amount: number
  currency: Currency
  status: TransactionStatus
  createdAt: string
  updatedAt: string
  cardholderName: string
  cardType: CardType
  cardLast4: string
  attempts: AttemptRecord[]
}

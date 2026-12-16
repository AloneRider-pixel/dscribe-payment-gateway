import type { PaymentPayload } from '../types'

/**
 * A mock payment gateway.
 *
 * It stands in for a real acquirer: same call shape (payload in, promise out,
 * AbortSignal for cancellation), same kind of randomised answers, same latency.
 * Swapping it for a real backend means replacing this one file.
 */

export interface GatewayPaymentRequest {
  /** Idempotency key. Identical across retries of the same payment. */
  transactionId: string
  attempt: number
  payload: PaymentPayload
}

export interface GatewaySuccess {
  outcome: 'success'
  reference: string
  processedAt: string
}

export interface GatewayFailure {
  outcome: 'failed'
  reason: string
  code: string
}

export type GatewayResult = GatewaySuccess | GatewayFailure

/** Thrown when the request never reaches the gateway (offline, DNS, socket). */
export class GatewayNetworkError extends Error {
  constructor(message = 'The payment network could not be reached.') {
    super(message)
    this.name = 'GatewayNetworkError'
  }
}

/** Thrown by the gateway itself when it answers later than the client will wait. */
export class GatewayTimeoutError extends Error {
  constructor(message = 'The gateway did not respond in time.') {
    super(message)
    this.name = 'GatewayTimeoutError'
  }
}

/** A decisive answer takes about two seconds, which is what the UI shows. */
export const DECISION_DELAY_MS = 2000
/** The slow branch answers after eight seconds - longer than the client waits. */
export const TIMEOUT_DELAY_MS = 8000

export const OUTCOME_WEIGHTS = {
  success: 0.6,
  failed: 0.85,
} as const

const FAILURE_REASONS = [
  { code: 'insufficient_funds', reason: 'Insufficient funds' },
  { code: 'do_not_honour', reason: 'The bank declined the payment' },
  { code: 'card_declined', reason: 'The card was declined by the issuer' },
] as const

export type PlannedOutcome =
  | { kind: 'success' }
  | { kind: 'failed'; reason: string; code: string }
  | { kind: 'timeout' }

/**
 * The 60 / 25 / 15 split lives here so the UI never guesses an outcome.
 * Takes the random number as an argument so tests can pin it.
 */
export function planOutcome(random: number = Math.random()): PlannedOutcome {
  if (random < OUTCOME_WEIGHTS.success) return { kind: 'success' }

  if (random < OUTCOME_WEIGHTS.failed) {
    const span = OUTCOME_WEIGHTS.failed - OUTCOME_WEIGHTS.success
    const position = (random - OUTCOME_WEIGHTS.success) / span
    const index = Math.min(
      FAILURE_REASONS.length - 1,
      Math.floor(position * FAILURE_REASONS.length),
    )
    const choice = FAILURE_REASONS[index] ?? FAILURE_REASONS[0]
    return { kind: 'failed', reason: choice.reason, code: choice.code }
  }

  return { kind: 'timeout' }
}

function createAbortError(): Error {
  if (typeof DOMException === 'function') {
    return new DOMException('The payment request was aborted.', 'AbortError')
  }
  const error = new Error('The payment request was aborted.')
  error.name = 'AbortError'
  return error
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function buildReference(transactionId: string): string {
  return `PL-${transactionId.replace(/-/g, '').slice(0, 10).toUpperCase()}`
}

/**
 * Authorise a payment.
 *
 * Resolves with a success or a decline, or rejects with an abort, network or
 * timeout error. The caller owns the timeout: it aborts the signal.
 */
export function processPayment(
  request: GatewayPaymentRequest,
  signal: AbortSignal,
): Promise<GatewayResult> {
  return new Promise<GatewayResult>((resolve, reject) => {
    if (signal.aborted) {
      reject(createAbortError())
      return
    }

    let settled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const cleanup = (): void => {
      if (timer !== undefined) clearTimeout(timer)
      signal.removeEventListener('abort', handleAbort)
    }

    function handleAbort(): void {
      if (settled) return
      settled = true
      cleanup()
      reject(createAbortError())
    }

    signal.addEventListener('abort', handleAbort, { once: true })

    // A device that is offline never gets a gateway answer, so fail fast and
    // let the UI show a network message rather than a card decline.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      timer = setTimeout(() => {
        if (settled) return
        settled = true
        cleanup()
        reject(new GatewayNetworkError())
      }, 600)
      return
    }

    const plan = planOutcome()
    // Small jitter so repeated attempts do not look machine-timed.
    const jitter = Math.round((Math.random() - 0.5) * 400)
    const delay = plan.kind === 'timeout' ? TIMEOUT_DELAY_MS : DECISION_DELAY_MS + jitter

    timer = setTimeout(() => {
      if (settled) return
      settled = true
      cleanup()

      if (plan.kind === 'success') {
        resolve({
          outcome: 'success',
          reference: buildReference(request.transactionId),
          processedAt: new Date().toISOString(),
        })
        return
      }

      if (plan.kind === 'failed') {
        resolve({ outcome: 'failed', reason: plan.reason, code: plan.code })
        return
      }

      // The slow branch: by now the caller has aborted at six seconds. If it
      // somehow has not, report a gateway timeout instead of hanging forever.
      reject(new GatewayTimeoutError())
    }, delay)
  })
}

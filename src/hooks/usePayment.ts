import { useCallback, useEffect, useRef } from 'react'
import {
  GatewayNetworkError,
  GatewayTimeoutError,
  isAbortError,
  processPayment,
} from '../services/mockGateway'
import { MAX_ATTEMPTS, usePaymentStore } from '../store/paymentStore'
import type { PaymentPayload } from '../types'

/** The client gives up on a request after six seconds. */
export const REQUEST_TIMEOUT_MS = 6000

const TIMEOUT_MESSAGE = `No response from the gateway within ${REQUEST_TIMEOUT_MS / 1000} seconds.`

/**
 * Orchestrates a payment: starts the transaction, runs the gateway call under a
 * six-second abort timer, and turns every kind of failure into a store result.
 */
export function usePayment() {
  const status = usePaymentStore((state) => state.status)
  const attempt = usePaymentStore((state) => state.attempt)
  const activeTransaction = usePaymentStore((state) => state.activeTransaction)
  const failureReason = usePaymentStore((state) => state.failureReason)
  const failureKind = usePaymentStore((state) => state.failureKind)

  const beginPayment = usePaymentStore((state) => state.beginPayment)
  const startRetry = usePaymentStore((state) => state.startRetry)
  const completeAttempt = usePaymentStore((state) => state.completeAttempt)
  const reset = usePaymentStore((state) => state.reset)

  const controllerRef = useRef<AbortController | null>(null)
  const inFlightRef = useRef(false)

  const runAttempt = useCallback(
    async (payload: PaymentPayload, transactionId: string, attemptNumber: number) => {
      if (inFlightRef.current) return
      inFlightRef.current = true

      const controller = new AbortController()
      controllerRef.current = controller
      const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

      try {
        const result = await processPayment(
          { transactionId, attempt: attemptNumber, payload },
          controller.signal,
        )

        if (result.outcome === 'success') {
          completeAttempt({
            status: 'success',
            failureKind: null,
            reason: null,
            gatewayReference: result.reference,
          })
        } else {
          completeAttempt({
            status: 'failed',
            failureKind: 'gateway',
            reason: result.reason,
            gatewayReference: null,
          })
        }
      } catch (error) {
        if (isAbortError(error)) {
          completeAttempt({
            status: 'timeout',
            failureKind: 'timeout',
            reason: TIMEOUT_MESSAGE,
            gatewayReference: null,
          })
        } else if (error instanceof GatewayTimeoutError) {
          completeAttempt({
            status: 'timeout',
            failureKind: 'timeout',
            reason: TIMEOUT_MESSAGE,
            gatewayReference: null,
          })
        } else if (error instanceof GatewayNetworkError) {
          completeAttempt({
            status: 'failed',
            failureKind: 'network',
            reason: 'We could not reach the payment network. Check your connection and try again.',
            gatewayReference: null,
          })
        } else {
          completeAttempt({
            status: 'failed',
            failureKind: 'unexpected',
            reason: 'Something went wrong on our side. You have not been charged.',
            gatewayReference: null,
          })
        }
      } finally {
        window.clearTimeout(timeoutId)
        controllerRef.current = null
        inFlightRef.current = false
      }
    },
    [completeAttempt],
  )

  const submit = useCallback(
    (payload: PaymentPayload) => {
      // Double-submit guard: the button is disabled too, but a stray Enter key
      // or a double click should not open two transactions.
      if (inFlightRef.current || usePaymentStore.getState().status === 'processing') return

      const transaction = beginPayment(payload)
      void runAttempt(payload, transaction.id, 1)
    },
    [beginPayment, runAttempt],
  )

  const retry = useCallback(() => {
    const state = usePaymentStore.getState()
    if (state.status === 'processing' || !state.payload) return
    if (state.attempt >= MAX_ATTEMPTS) return

    const payload = state.payload
    const transactionId = state.activeTransaction?.id
    if (!transactionId) return

    const nextAttempt = startRetry()
    if (nextAttempt === null) return

    void runAttempt(payload, transactionId, nextAttempt)
  }, [runAttempt, startRetry])

  /** Abandons an in-flight request and returns the checkout to the form. */
  const startOver = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    reset()
  }, [reset])

  useEffect(
    () => () => {
      controllerRef.current?.abort()
    },
    [],
  )

  return {
    status,
    attempt,
    activeTransaction,
    failureReason,
    failureKind,
    isProcessing: status === 'processing',
    canRetry: (status === 'failed' || status === 'timeout') && attempt < MAX_ATTEMPTS,
    submit,
    retry,
    startOver,
  }
}

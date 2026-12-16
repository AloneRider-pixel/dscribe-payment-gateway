import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DECISION_DELAY_MS,
  GatewayNetworkError,
  OUTCOME_WEIGHTS,
  planOutcome,
  processPayment,
} from '../mockGateway'
import type { PaymentPayload } from '../../types'

const payload: PaymentPayload = {
  cardholderName: 'Himanshu Bisht',
  cardNumber: '4242424242424242',
  expiry: '12/30',
  cvv: '123',
  amount: 1499,
  currency: 'INR',
  cardType: 'visa',
}

const request = { transactionId: 'txn-1', attempt: 1, payload }

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('planOutcome', () => {
  it('follows the 60 / 25 / 15 split', () => {
    expect(planOutcome(0)).toEqual({ kind: 'success' })
    expect(planOutcome(0.59)).toEqual({ kind: 'success' })
    expect(planOutcome(OUTCOME_WEIGHTS.success).kind).toBe('failed')
    expect(planOutcome(0.84).kind).toBe('failed')
    expect(planOutcome(0.85)).toEqual({ kind: 'timeout' })
    expect(planOutcome(0.99)).toEqual({ kind: 'timeout' })
  })

  it('carries a human readable reason on failures', () => {
    const outcome = planOutcome(0.7)
    expect(outcome.kind).toBe('failed')
    if (outcome.kind === 'failed') expect(outcome.reason.length).toBeGreaterThan(0)
  })
})

describe('processPayment', () => {
  it('resolves a success after about two seconds', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.1)

    const controller = new AbortController()
    const promise = processPayment(request, controller.signal)

    await vi.advanceTimersByTimeAsync(DECISION_DELAY_MS + 400)

    await expect(promise).resolves.toMatchObject({ outcome: 'success', reference: 'PL-TXN1' })
  })

  it('resolves a decline with a reason', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.7)

    const controller = new AbortController()
    const promise = processPayment(request, controller.signal)

    await vi.advanceTimersByTimeAsync(DECISION_DELAY_MS + 400)

    const result = await promise
    expect(result.outcome).toBe('failed')
    if (result.outcome === 'failed') expect(result.code).toBeTruthy()
  })

  it('keeps the slow branch pending past the client timeout', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.95)

    const controller = new AbortController()
    const promise = processPayment(request, controller.signal)
    const assertion = expect(promise).rejects.toMatchObject({ name: 'AbortError' })

    // The client gives up at six seconds, the gateway would answer at eight.
    await vi.advanceTimersByTimeAsync(6000)
    controller.abort()

    await assertion
  })

  it('rejects immediately when the signal is already aborted', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(processPayment(request, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('reports a network error instead of a decline when the device is offline', async () => {
    vi.useFakeTimers()
    const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine')
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })

    const controller = new AbortController()
    const promise = processPayment(request, controller.signal)
    const assertion = expect(promise).rejects.toBeInstanceOf(GatewayNetworkError)

    await vi.advanceTimersByTimeAsync(1000)
    await assertion

    if (original) Object.defineProperty(Navigator.prototype, 'onLine', original)
    else Reflect.deleteProperty(navigator, 'onLine')
  })
})

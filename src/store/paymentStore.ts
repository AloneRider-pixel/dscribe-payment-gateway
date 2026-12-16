import { create } from 'zustand'
import type {
  AttemptRecord,
  FailureKind,
  PaymentPayload,
  PaymentStatus,
  Transaction,
  TransactionStatus,
} from '../types'
import { clearTransactions, loadTransactions, saveTransactions } from '../services/storage'
import { createTransactionId } from '../utils/id'

/** Three tries per transaction, then the payment is closed. */
export const MAX_ATTEMPTS = 3

export interface AttemptOutcome {
  status: Exclude<TransactionStatus, 'processing'>
  failureKind: FailureKind | null
  reason: string | null
  gatewayReference: string | null
}

interface PaymentState {
  status: PaymentStatus
  attempt: number
  attemptStartedAt: string | null
  payload: PaymentPayload | null
  activeTransaction: Transaction | null
  failureReason: string | null
  failureKind: FailureKind | null
  transactions: Transaction[]
  selectedTransactionId: string | null

  beginPayment: (payload: PaymentPayload) => Transaction
  startRetry: () => number | null
  completeAttempt: (outcome: AttemptOutcome) => void
  reset: () => void
  selectTransaction: (id: string | null) => void
  clearHistory: () => void
}

function upsertTransaction(
  transaction: Transaction,
  transactions: Transaction[],
): Transaction[] {
  const withoutCurrent = transactions.filter((entry) => entry.id !== transaction.id)
  return [transaction, ...withoutCurrent].slice(0, 50)
}

export const usePaymentStore = create<PaymentState>()((set, get) => ({
  status: 'idle',
  attempt: 0,
  attemptStartedAt: null,
  payload: null,
  activeTransaction: null,
  failureReason: null,
  failureKind: null,
  transactions: loadTransactions(),
  selectedTransactionId: null,

  /**
   * Starts a new transaction: one id, generated here, reused by every retry so
   * the gateway can de-duplicate and history keeps a single row.
   */
  beginPayment: (payload) => {
    const now = new Date().toISOString()
    const transaction: Transaction = {
      id: createTransactionId(),
      amount: payload.amount,
      currency: payload.currency,
      status: 'processing',
      createdAt: now,
      updatedAt: now,
      cardholderName: payload.cardholderName,
      cardType: payload.cardType,
      cardLast4: payload.cardNumber.slice(-4),
      attempts: [],
    }

    set({
      status: 'processing',
      attempt: 1,
      attemptStartedAt: now,
      payload,
      activeTransaction: transaction,
      failureReason: null,
      failureKind: null,
    })

    return transaction
  },

  /** Moves an existing transaction to its next attempt. Returns the attempt number. */
  startRetry: () => {
    const state = get()
    if (state.status === 'processing') return null
    if (!state.payload || !state.activeTransaction) return null
    if (state.attempt >= MAX_ATTEMPTS) return null

    const nextAttempt = state.attempt + 1
    const now = new Date().toISOString()

    set({
      status: 'processing',
      attempt: nextAttempt,
      attemptStartedAt: now,
      failureReason: null,
      failureKind: null,
      activeTransaction: { ...state.activeTransaction, status: 'processing', updatedAt: now },
    })

    return nextAttempt
  },

  /** Records the settled result of the attempt in flight and updates history. */
  completeAttempt: (outcome) => {
    const state = get()
    const active = state.activeTransaction
    if (!active) return

    const finishedAt = new Date().toISOString()
    const record: AttemptRecord = {
      attempt: state.attempt,
      status: outcome.status,
      failureKind: outcome.failureKind,
      reason: outcome.reason,
      gatewayReference: outcome.gatewayReference,
      startedAt: state.attemptStartedAt ?? active.createdAt,
      finishedAt,
    }

    const updated: Transaction = {
      ...active,
      status: outcome.status,
      updatedAt: finishedAt,
      attempts: [...active.attempts, record],
    }

    const transactions = upsertTransaction(updated, state.transactions)
    saveTransactions(transactions)

    set({
      status: outcome.status,
      activeTransaction: updated,
      attemptStartedAt: null,
      failureReason: outcome.reason,
      failureKind: outcome.failureKind,
      transactions,
    })
  },

  reset: () =>
    set({
      status: 'idle',
      attempt: 0,
      attemptStartedAt: null,
      payload: null,
      activeTransaction: null,
      failureReason: null,
      failureKind: null,
    }),

  selectTransaction: (id) => set({ selectedTransactionId: id }),

  clearHistory: () => {
    clearTransactions()
    set({ transactions: [], selectedTransactionId: null })
  },
}))

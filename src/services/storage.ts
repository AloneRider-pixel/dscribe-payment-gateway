import type { Transaction, TransactionStatus } from '../types'

/** Versioned key so a future schema change can migrate instead of crash. */
const STORAGE_KEY = 'paylane.transactions.v1'

export const MAX_STORED_TRANSACTIONS = 50

const SETTLED_STATUSES: TransactionStatus[] = ['success', 'failed', 'timeout']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTransaction(value: unknown): value is Transaction {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.amount === 'number' &&
    (value.currency === 'INR' || value.currency === 'USD') &&
    typeof value.status === 'string' &&
    SETTLED_STATUSES.includes(value.status as TransactionStatus) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    typeof value.cardLast4 === 'string' &&
    Array.isArray(value.attempts)
  )
}

/**
 * Read history back from localStorage.
 * Anything unreadable is treated as an empty history - never as a crash.
 */
export function loadTransactions(): Transaction[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed.filter(isTransaction).slice(0, MAX_STORED_TRANSACTIONS)
  } catch {
    return []
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    const settled = transactions
      .filter((transaction) => transaction.status !== 'processing')
      .slice(0, MAX_STORED_TRANSACTIONS)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settled))
  } catch {
    // Private mode or a full quota: history stays in memory for this session.
  }
}

export function clearTransactions(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to do - the store is cleared in memory regardless.
  }
}

export { STORAGE_KEY }

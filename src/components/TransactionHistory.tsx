import { useState } from 'react'
import type { Transaction, TransactionStatus } from '../types'
import { formatMoney, formatRelative } from '../utils/format'
import { CardTypeBadge } from './CardTypeBadge'
import { CardIcon, TrashIcon } from './icons'

const STATUS_LABEL: Record<TransactionStatus, string> = {
  processing: 'Processing',
  success: 'Paid',
  failed: 'Failed',
  timeout: 'Timed out',
}

interface TransactionHistoryProps {
  transactions: Transaction[]
  selectedId: string | null
  onSelect: (id: string) => void
  onClear: () => void
}

export function TransactionHistory({
  transactions,
  selectedId,
  onSelect,
  onClear,
}: TransactionHistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false)

  return (
    <section className="panel panel--history" aria-labelledby="history-title">
      <header className="panel__head">
        <div>
          <h2 className="panel__title" id="history-title">
            Transaction history
          </h2>
          <p className="panel__subtitle">
            {transactions.length === 0
              ? 'Saved in this browser'
              : `${transactions.length} saved in this browser`}
          </p>
        </div>

        {transactions.length > 0 ? (
          confirmingClear ? (
            <span className="history__confirm">
              <button type="button" className="link-button link-button--danger" onClick={onClear}>
                Delete all
              </button>
              <button type="button" className="link-button" onClick={() => setConfirmingClear(false)}>
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="link-button"
              onClick={() => setConfirmingClear(true)}
              aria-label="Clear transaction history"
            >
              <TrashIcon />
              Clear
            </button>
          )
        ) : null}
      </header>

      {transactions.length === 0 ? (
        <div className="history__empty">
          <CardIcon />
          <p>No payments yet. Your first transaction will appear here.</p>
        </div>
      ) : (
        <ul className="history__list">
          {transactions.map((transaction) => (
            <li key={transaction.id}>
              <button
                type="button"
                className={`history__item${transaction.id === selectedId ? ' history__item--active' : ''}`}
                onClick={() => onSelect(transaction.id)}
                aria-label={`Transaction ${transaction.id.slice(0, 8)}, ${formatMoney(transaction.amount, transaction.currency)}, ${STATUS_LABEL[transaction.status]}`}
              >
                <span className="history__brand">
                  <CardTypeBadge type={transaction.cardType} />
                </span>

                <span className="history__body">
                  <span className="history__amount">
                    {formatMoney(transaction.amount, transaction.currency)}
                  </span>
                  <span className="history__meta">
                    •••• {transaction.cardLast4} · {formatRelative(transaction.createdAt)}
                  </span>
                </span>

                <span className={`pill pill--${transaction.status}`}>
                  {STATUS_LABEL[transaction.status]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

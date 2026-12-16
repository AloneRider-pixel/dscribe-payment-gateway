import { useCallback, useEffect, useRef, useState } from 'react'
import type { Transaction, TransactionStatus } from '../types'
import { formatMoney, formatTimestamp } from '../utils/format'
import { AttemptTracker } from './AttemptTracker'
import { CardTypeBadge } from './CardTypeBadge'
import { CopyIcon, CrossIcon } from './icons'

interface TransactionDetailsProps {
  transaction: Transaction | null
  onClose: () => void
}

const STATUS_LABEL: Record<TransactionStatus, string> = {
  processing: 'Processing',
  success: 'Paid',
  failed: 'Failed',
  timeout: 'Timed out',
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** Receipt drawer: shows every attempt made for one transaction. */
export function TransactionDetails({ transaction, onClose }: TransactionDetailsProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }

      if (event.key !== 'Tab' || !panelRef.current) return

      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    },
    [onClose],
  )

  useEffect(() => {
    if (!transaction) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    setCopied(false)
    closeRef.current?.focus()

    document.addEventListener('keydown', handleKeyDown)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = overflow
      previouslyFocused?.focus()
    }
  }, [transaction, handleKeyDown])

  if (!transaction) return null

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(transaction.id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        ref={panelRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal__head">
          <div>
            <p className="modal__eyebrow">Receipt</p>
            <h2 className="modal__title" id="receipt-title">
              {formatMoney(transaction.amount, transaction.currency)}
            </h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close receipt"
            ref={closeRef}
          >
            <CrossIcon />
          </button>
        </header>

        <div className="receipt__status">
          <span className={`pill pill--${transaction.status}`}>{STATUS_LABEL[transaction.status]}</span>
          <span className="receipt__time">{formatTimestamp(transaction.updatedAt)}</span>
        </div>

        <dl className="receipt__grid">
          <div>
            <dt>Transaction ID</dt>
            <dd>
              <code className="mono receipt__id">{transaction.id}</code>
              <button type="button" className="icon-button icon-button--small" onClick={copyId}>
                <CopyIcon />
                <span className="sr-only">{copied ? 'Copied' : 'Copy transaction ID'}</span>
              </button>
              {copied ? <span className="receipt__copied">Copied</span> : null}
            </dd>
          </div>
          <div>
            <dt>Card</dt>
            <dd>
              <CardTypeBadge type={transaction.cardType} /> •••• {transaction.cardLast4}
            </dd>
          </div>
          <div>
            <dt>Cardholder</dt>
            <dd>{transaction.cardholderName}</dd>
          </div>
          <div>
            <dt>Started</dt>
            <dd>{formatTimestamp(transaction.createdAt)}</dd>
          </div>
        </dl>

        <div className="receipt__attempts">
          <div className="receipt__attempts-head">
            <h3>Attempts</h3>
            <AttemptTracker attempt={transaction.attempts.length} />
          </div>

          <ol className="attempt-list">
            {transaction.attempts.map((attempt) => (
              <li key={`${transaction.id}-${attempt.attempt}`} className="attempt-list__item">
                <span className={`attempt-list__dot attempt-list__dot--${attempt.status}`} aria-hidden />
                <div>
                  <p className="attempt-list__title">
                    Attempt {attempt.attempt} · {attempt.status}
                  </p>
                  <p className="attempt-list__meta">
                    {attempt.reason ?? attempt.gatewayReference ?? 'No further detail'}
                  </p>
                  <p className="attempt-list__time">
                    {formatTimestamp(attempt.startedAt)} → {formatTimestamp(attempt.finishedAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}

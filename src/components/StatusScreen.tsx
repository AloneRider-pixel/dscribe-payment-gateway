import { useEffect, useRef, useState } from 'react'
import type { FailureKind, PaymentStatus, Transaction } from '../types'
import { formatMoney, formatTimestamp } from '../utils/format'
import { MAX_ATTEMPTS } from '../store/paymentStore'
import { AttemptTracker } from './AttemptTracker'
import { CheckIcon, ClockIcon, CrossIcon, RefreshIcon } from './icons'

interface StatusScreenProps {
  status: Exclude<PaymentStatus, 'idle'>
  attempt: number
  failureReason: string | null
  failureKind: FailureKind | null
  transaction: Transaction | null
  canRetry: boolean
  onRetry: () => void
  onStartNew: () => void
  onEditDetails: () => void
  onViewDetails: () => void
}

const HEADLINES: Record<Exclude<PaymentStatus, 'idle'>, string> = {
  processing: 'Processing payment',
  success: 'Payment successful',
  failed: 'Payment failed',
  timeout: 'Payment timed out',
}

const FAILURE_TITLES: Record<FailureKind, string> = {
  gateway: 'The bank declined this payment',
  network: 'We could not reach the network',
  timeout: 'The gateway did not respond in time',
  unexpected: 'Something went wrong',
}

export function StatusScreen({
  status,
  attempt,
  failureReason,
  failureKind,
  transaction,
  canRetry,
  onRetry,
  onStartNew,
  onEditDetails,
  onViewDetails,
}: StatusScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [seconds, setSeconds] = useState(0)

  // Move focus to the new state so keyboard and screen reader users land on it.
  useEffect(() => {
    headingRef.current?.focus()
  }, [status])

  useEffect(() => {
    if (status !== 'processing') return
    setSeconds(0)
    const interval = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(interval)
  }, [status])

  const amount = transaction ? formatMoney(transaction.amount, transaction.currency) : null
  const settled = transaction?.attempts.at(-1) ?? null
  const outOfAttempts = attempt >= MAX_ATTEMPTS

  if (status === 'processing') {
    return (
      <section className="status" aria-labelledby="status-title">
        <div className="status__spinner" aria-hidden>
          <span />
        </div>
        <h2 className="status__title" id="status-title" ref={headingRef} tabIndex={-1}>
          {HEADLINES.processing}
        </h2>
        {amount ? <p className="status__amount">{amount}</p> : null}
        <p className="status__message">
          Contacting the gateway. This usually takes a couple of seconds.
        </p>

        <div className="progress" aria-hidden>
          <div className="progress__bar" />
        </div>

        <p className="status__hint" role="status">
          {seconds >= 4
            ? 'Still waiting on the bank - we stop after 6 seconds.'
            : 'Please keep this tab open.'}
        </p>

        <AttemptTracker attempt={attempt} className="attempts--center" />
      </section>
    )
  }

  if (status === 'success') {
    return (
      <section className="status status--success" aria-labelledby="status-title">
        <span className="status__icon status__icon--success" aria-hidden>
          <CheckIcon />
        </span>
        <h2 className="status__title" id="status-title" ref={headingRef} tabIndex={-1}>
          {HEADLINES.success}
        </h2>
        {amount ? <p className="status__amount">{amount}</p> : null}
        <p className="status__message">
          {settled?.gatewayReference
            ? `Authorised with reference ${settled.gatewayReference}.`
            : 'The gateway authorised this payment.'}
        </p>

        {transaction ? (
          <dl className="status__meta">
            <div>
              <dt>Transaction</dt>
              <dd className="mono">{transaction.id.slice(0, 18)}…</dd>
            </div>
            <div>
              <dt>Card</dt>
              <dd>
                •••• {transaction.cardLast4}
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{formatTimestamp(transaction.updatedAt)}</dd>
            </div>
          </dl>
        ) : null}

        <div className="status__actions">
          <button type="button" className="button button--primary" onClick={onStartNew}>
            Make another payment
          </button>
        </div>

        <div className="status__links">
          <button type="button" className="link-button" onClick={onViewDetails}>
            View receipt
          </button>
        </div>
      </section>
    )
  }

  const isTimeout = status === 'timeout'
  const title = failureKind ? FAILURE_TITLES[failureKind] : HEADLINES[status]

  return (
    <section
      className={`status ${isTimeout ? 'status--timeout' : 'status--failed'}`}
      aria-labelledby="status-title"
    >
      <span
        className={`status__icon ${isTimeout ? 'status__icon--timeout' : 'status__icon--failed'}`}
        aria-hidden
      >
        {isTimeout ? <ClockIcon /> : <CrossIcon />}
      </span>

      <h2 className="status__title" id="status-title" ref={headingRef} tabIndex={-1}>
        {HEADLINES[status]}
      </h2>
      {amount ? <p className="status__amount">{amount}</p> : null}

      <p className="status__message">{failureReason ?? title}</p>

      {isTimeout ? (
        <p className="status__detail">
          The request was cancelled after 6 seconds so nothing is left hanging. If the bank had
          approved it, this would show up in history - check there before trying again.
        </p>
      ) : null}

      <AttemptTracker attempt={attempt} className="attempts--center" />

      {outOfAttempts ? (
        <p className="status__final">
          This payment is closed after {MAX_ATTEMPTS} attempts. No further retries are allowed for
          transaction {transaction ? transaction.id.slice(0, 8) : ''}.
        </p>
      ) : null}

      <div className="status__actions">
        {canRetry ? (
          <button type="button" className="button button--primary" onClick={onRetry}>
            <RefreshIcon />
            Try again
          </button>
        ) : null}

        {outOfAttempts ? (
          <button type="button" className="button button--primary" onClick={onStartNew}>
            Start a new payment
          </button>
        ) : null}

      </div>

      <div className="status__links">
        <button type="button" className="link-button" onClick={onEditDetails}>
          Change payment details
        </button>
        {transaction ? (
          <button type="button" className="link-button" onClick={onViewDetails}>
            View attempts
          </button>
        ) : null}
      </div>
    </section>
  )
}

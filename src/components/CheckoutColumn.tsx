import { useCallback, useRef } from 'react'
import { usePayment } from '../hooks/usePayment'
import { usePaymentForm } from '../hooks/usePaymentForm'
import { usePaymentStore } from '../store/paymentStore'
import { CardPreview } from './CardPreview'
import { PaymentForm } from './PaymentForm'
import { StatusScreen } from './StatusScreen'

/**
 * The checkout: live card preview plus either the form or the payment result.
 * Form values stay local to this component; the payment lifecycle lives in the store.
 */
export function CheckoutColumn() {
  const form = usePaymentForm()
  const { status, attempt, activeTransaction, failureReason, failureKind, canRetry, submit, retry, startOver } =
    usePayment()
  const selectTransaction = usePaymentStore((state) => state.selectTransaction)

  const hasRunRef = useRef(false)
  if (status !== 'idle') hasRunRef.current = true

  const handleSubmit = useCallback(() => {
    const payload = form.buildPayload()
    if (!payload) return
    submit(payload)
  }, [form, submit])

  const handleViewDetails = useCallback(() => {
    if (activeTransaction) selectTransaction(activeTransaction.id)
  }, [activeTransaction, selectTransaction])

  return (
    <section className="checkout" aria-label="Checkout">
      <CardPreview
        cardNumber={form.values.cardNumber}
        cardholderName={form.values.cardholderName}
        expiry={form.values.expiry}
        cardType={form.cardType}
        isProcessing={status === 'processing'}
      />

      <div className="panel">
        {status === 'idle' ? (
          <PaymentForm
            form={form}
            onSubmit={handleSubmit}
            isSubmitting={false}
            focusOnMount={hasRunRef.current}
          />
        ) : (
          <StatusScreen
            status={status}
            attempt={attempt}
            failureReason={failureReason}
            failureKind={failureKind}
            transaction={activeTransaction}
            canRetry={canRetry}
            onRetry={retry}
            onStartNew={startOver}
            onEditDetails={startOver}
            onViewDetails={handleViewDetails}
          />
        )}
      </div>
    </section>
  )
}

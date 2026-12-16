import type { FormEvent } from 'react'
import type { PaymentFormController } from '../hooks/usePaymentForm'
import { maxCardDigits, maxCvvLength } from '../utils/card'
import { currencySymbol, formatMoney } from '../utils/format'
import { AMOUNT_LIMITS } from '../utils/validation'
import { CardTypeBadge } from './CardTypeBadge'
import { CurrencySelect } from './CurrencySelect'
import { TextField } from './TextField'
import { ArrowRightIcon, LockIcon } from './icons'

interface PaymentFormProps {
  form: PaymentFormController
  onSubmit: () => void
  isSubmitting: boolean
  focusOnMount?: boolean
}

export function PaymentForm({
  form,
  onSubmit,
  isSubmitting,
  focusOnMount = false,
}: PaymentFormProps) {
  const { values, errors, isValid, cardType, setField, setCurrency, blurField, fillTestCard } = form

  const amountValue = Number(values.amount)
  const amountLabel =
    Number.isFinite(amountValue) && amountValue > 0 ? formatMoney(amountValue, values.currency) : null
  const limit = AMOUNT_LIMITS[values.currency]

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isValid || isSubmitting) return
    onSubmit()
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-labelledby="form-title">
      <div className="form__head">
        <div>
          <h2 className="form__title" id="form-title">
            Payment details
          </h2>
          <p className="form__subtitle">
            Test mode - no card is charged and nothing leaves your browser.
          </p>
        </div>
        <button type="button" className="link-button" onClick={fillTestCard} disabled={isSubmitting}>
          Fill a test card
        </button>
      </div>

      <div className="form__grid">
        <TextField
          id="cardholderName"
          label="Cardholder name"
          value={values.cardholderName}
          onChange={(value) => setField('cardholderName', value)}
          onBlur={() => blurField('cardholderName')}
          error={errors.cardholderName}
          placeholder="As printed on the card"
          autoComplete="cc-name"
          maxLength={60}
          disabled={isSubmitting}
          autoFocus={focusOnMount}
        />

        <TextField
          id="cardNumber"
          label="Card number"
          value={values.cardNumber}
          onChange={(value) => setField('cardNumber', value)}
          onBlur={() => blurField('cardNumber')}
          error={errors.cardNumber}
          placeholder="4242 4242 4242 4242"
          inputMode="numeric"
          autoComplete="cc-number"
          maxLength={maxCardDigits(cardType) + 3}
          disabled={isSubmitting}
          trailing={<CardTypeBadge type={cardType} />}
        />

        <div className="form__row">
          <TextField
            id="expiry"
            label="Expiry date"
            value={values.expiry}
            onChange={(value) => setField('expiry', value)}
            onBlur={() => blurField('expiry')}
            error={errors.expiry}
            hint="MM/YY"
            placeholder="12/30"
            inputMode="numeric"
            autoComplete="cc-exp"
            maxLength={5}
            disabled={isSubmitting}
          />

          <TextField
            id="cvv"
            label="CVV"
            value={values.cvv}
            onChange={(value) => setField('cvv', value)}
            onBlur={() => blurField('cvv')}
            error={errors.cvv}
            hint={cardType === 'amex' ? '4 digits' : '3 digits'}
            placeholder={cardType === 'amex' ? '1234' : '123'}
            inputMode="numeric"
            autoComplete="cc-csc"
            maxLength={maxCvvLength(cardType)}
            disabled={isSubmitting}
          />
        </div>

        <div className="form__row form__row--amount">
          <TextField
            id="amount"
            label="Amount"
            value={values.amount}
            onChange={(value) => setField('amount', value)}
            onBlur={() => blurField('amount')}
            error={errors.amount}
            hint={`Up to ${currencySymbol(values.currency)}${limit.max.toLocaleString('en-IN')}`}
            placeholder="1499.00"
            inputMode="numeric"
            disabled={isSubmitting}
          />

          <div className="field field--currency">
            <span className="field__label" id="currency-label">
              Currency
            </span>
            <CurrencySelect value={values.currency} onChange={setCurrency} disabled={isSubmitting} />
            <p className="field__error" aria-hidden />
          </div>
        </div>
      </div>

      <button type="submit" className="pay-button" disabled={!isValid || isSubmitting}>
        <span className="pay-button__label">{amountLabel ? `Pay ${amountLabel}` : 'Pay now'}</span>
        <ArrowRightIcon className="pay-button__icon" />
      </button>

      <p className="form__note">
        <LockIcon className="form__note-icon" />
        Card details are validated and sent in memory only. History keeps the last four digits.
      </p>
    </form>
  )
}

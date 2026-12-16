import type { CardType } from '../types'
import { previewCardNumber } from '../utils/card'
import { CardTypeBadge } from './CardTypeBadge'
import { ChipIcon, ContactlessIcon } from './icons'

interface CardPreviewProps {
  cardNumber: string
  cardholderName: string
  expiry: string
  cardType: CardType
  isProcessing?: boolean
}

/**
 * Decorative live preview. The same values are already in labelled inputs, so
 * this is hidden from assistive tech instead of read out twice.
 */
export function CardPreview({
  cardNumber,
  cardholderName,
  expiry,
  cardType,
  isProcessing = false,
}: CardPreviewProps) {
  return (
    <div className={`card-preview${isProcessing ? ' card-preview--processing' : ''}`} aria-hidden>
      <div className="card-preview__glow" />
      <header className="card-preview__top">
        <span className="card-preview__wordmark">
          <span className="card-preview__dot" />
          Paylane
        </span>
        <CardTypeBadge type={cardType} tone="light" />
      </header>

      <div className="card-preview__middle">
        <ChipIcon className="card-preview__chip" />
        <ContactlessIcon className="card-preview__contactless" />
      </div>

      <p className="card-preview__number">{previewCardNumber(cardNumber, cardType)}</p>

      <footer className="card-preview__bottom">
        <div className="card-preview__field">
          <span className="card-preview__label">Cardholder</span>
          <span className="card-preview__value">
            {cardholderName.trim() ? cardholderName.trim().toUpperCase() : 'YOUR NAME'}
          </span>
        </div>
        <div className="card-preview__field card-preview__field--expiry">
          <span className="card-preview__label">Expires</span>
          <span className="card-preview__value">{expiry || 'MM/YY'}</span>
        </div>
      </footer>
    </div>
  )
}

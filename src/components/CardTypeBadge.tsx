import type { CardType } from '../types'
import { cardTypeLabel } from '../utils/card'

interface CardTypeBadgeProps {
  type: CardType
  tone?: 'light' | 'dark'
}

/** Brand mark for the detected network. Rendered as text, no third-party logos. */
export function CardTypeBadge({ type, tone = 'dark' }: CardTypeBadgeProps) {
  if (type === 'unknown') {
    return <span className={`brand-badge brand-badge--empty brand-badge--${tone}`}>Card</span>
  }

  return (
    <span
      className={`brand-badge brand-badge--${type} brand-badge--${tone}`}
      aria-label={cardTypeLabel(type)}
    >
      {type === 'mastercard' ? (
        <span className="brand-badge__circles" aria-hidden>
          <i />
          <i />
        </span>
      ) : null}
      <span className="brand-badge__label" aria-hidden>
        {type === 'amex' ? 'AMEX' : type === 'visa' ? 'VISA' : 'mastercard'}
      </span>
    </span>
  )
}

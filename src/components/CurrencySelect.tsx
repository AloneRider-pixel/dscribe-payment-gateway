import type { KeyboardEvent } from 'react'
import type { Currency } from '../types'
import { currencySymbol } from '../utils/format'

const OPTIONS: Currency[] = ['INR', 'USD']

interface CurrencySelectProps {
  value: Currency
  onChange: (currency: Currency) => void
  disabled?: boolean
}

/** Two-way segmented control, wired as a radiogroup with arrow-key support. */
export function CurrencySelect({ value, onChange, disabled }: CurrencySelectProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const index = OPTIONS.indexOf(value)
    const next = OPTIONS[(index + (event.key === 'ArrowRight' ? 1 : OPTIONS.length - 1)) % OPTIONS.length]
    if (next) onChange(next)
  }

  return (
    <div className="currency" role="radiogroup" aria-label="Currency" onKeyDown={handleKeyDown}>
      {OPTIONS.map((option) => {
        const checked = option === value
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className={`currency__option${checked ? ' currency__option--active' : ''}`}
            onClick={() => onChange(option)}
            disabled={disabled}
          >
            <span className="currency__symbol">{currencySymbol(option)}</span>
            <span className="currency__code">{option}</span>
          </button>
        )
      })}
    </div>
  )
}

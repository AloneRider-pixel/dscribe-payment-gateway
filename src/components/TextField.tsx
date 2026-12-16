import type { ReactNode } from 'react'

interface TextFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  error?: string
  hint?: string
  placeholder?: string
  inputMode?: 'text' | 'numeric'
  autoComplete?: string
  maxLength?: number
  trailing?: ReactNode
  leading?: ReactNode
  disabled?: boolean
  autoFocus?: boolean
}

/**
 * One labelled input with its error wired up.
 * The error paragraph is always in the DOM and referenced by aria-describedby,
 * so a screen reader hears the message as soon as it appears.
 */
export function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  placeholder,
  inputMode = 'text',
  autoComplete,
  maxLength,
  trailing,
  leading,
  disabled,
  autoFocus,
}: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = `${id}-error`
  const describedBy = [hintId, errorId].filter(Boolean).join(' ')

  return (
    <div className={`field${error ? ' field--invalid' : ''}${disabled ? ' field--disabled' : ''}`}>
      <div className="field__head">
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
        {hint ? (
          <span className="field__hint" id={hintId}>
            {hint}
          </span>
        ) : null}
      </div>

      <div className="field__control">
        {leading ? <span className="field__affix">{leading}</span> : null}
        <input
          id={id}
          className="field__input"
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          aria-required="true"
          spellCheck={false}
        />
        {trailing ? <span className="field__affix field__affix--end">{trailing}</span> : null}
      </div>

      <p className="field__error" id={errorId} aria-live="polite">
        {error ?? ''}
      </p>
    </div>
  )
}

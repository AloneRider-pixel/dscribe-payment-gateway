import { MAX_ATTEMPTS } from '../store/paymentStore'

interface AttemptTrackerProps {
  attempt: number
  className?: string
}

/** "Attempt 2 of 3" plus a dot per try, so the limit is visible before it is hit. */
export function AttemptTracker({ attempt, className }: AttemptTrackerProps) {
  return (
    <div className={`attempts${className ? ` ${className}` : ''}`}>
      <span className="attempts__label">
        Attempt {attempt} of {MAX_ATTEMPTS}
      </span>
      <span className="attempts__dots" aria-hidden>
        {Array.from({ length: MAX_ATTEMPTS }, (_, index) => (
          <span
            key={index}
            className={`attempts__dot${index < attempt ? ' attempts__dot--used' : ''}`}
          />
        ))}
      </span>
    </div>
  )
}

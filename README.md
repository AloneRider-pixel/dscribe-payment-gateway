# Paylane - Payment Gateway UI

[![Tests](https://github.com/AloneRider-pixel/dscribe-payment-gateway/actions/workflows/test.yml/badge.svg)](https://github.com/AloneRider-pixel/dscribe-payment-gateway/actions/workflows/test.yml)

A payment checkout built in React and TypeScript for the DScribe React.js Intern assignment.

It is a front-end simulation: a mock gateway decides each attempt, and the UI has to handle
every answer it can give, including one that never arrives in time.

- Repository: https://github.com/AloneRider-pixel/dscribe-payment-gateway
- Stack: React 18, TypeScript, Vite, Zustand
- No payment SDK. The gateway is a service function in `src/services/mockGateway.ts`.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm run build      # type check + production build into dist/
npm run preview    # serve the production build on http://localhost:4173
npm test           # unit tests (vitest)
```

Node 18 or newer.

## Tests and CI

`npm test` runs 37 Vitest unit tests across the card and validation helpers and the mock gateway:
card-number and expiry parsing, Luhn, the amount and currency rules, and every outcome the gateway can return
including the abort path. CI runs the type check, the suite and the production build on every push, and a
count assertion (`scripts/verify-test-count.mjs`) fails the run when Vitest executes zero tests or a number that
does not match the tests defined in the suite - so a green tick means the tests ran, not only that the command exited 0.

## What the brief asked for, and where it lives

| Requirement | Where |
| --- | --- |
| Cardholder name, card number, expiry, CVV, amount with INR and USD | `src/components/PaymentForm.tsx` |
| Real-time per-field validation, submit disabled until valid | `src/hooks/usePaymentForm.ts`, `src/utils/validation.ts` |
| Auto-formatting with spaces, brand detection, badge | `src/utils/card.ts`, `src/components/CardTypeBadge.tsx` |
| Live card preview | `src/components/CardPreview.tsx` |
| Idle, Processing, Success, Failed, Timeout screens | `src/components/StatusScreen.tsx` |
| Mock gateway, 60 / 25 / 15 outcomes, `AbortSignal` | `src/services/mockGateway.ts` |
| 6 second client timeout with `AbortController` | `src/hooks/usePayment.ts` |
| Retry, 3 attempts per transaction, attempt counter | `src/store/paymentStore.ts`, `src/components/AttemptTracker.tsx` |
| Transaction history in `localStorage`, click for details | `src/components/TransactionHistory.tsx`, `src/components/TransactionDetails.tsx` |
| Idempotent transaction id via `crypto.randomUUID()` | `src/utils/id.ts`, `src/store/paymentStore.ts` |
| Global state in a store, form state in `useState` | `src/store/paymentStore.ts` vs `src/hooks/usePaymentForm.ts` |
| Labels, `aria-describedby`, focus after state changes | `src/components/TextField.tsx`, `src/components/StatusScreen.tsx` |

## Folder structure

```
src/
  components/   one job per file: form, fields, card preview, status screens, history, receipt
  hooks/        usePayment (gateway + timeout + retries), usePaymentForm (values, errors)
  services/     mockGateway (the gateway), storage (localStorage)
  store/        paymentStore (zustand: lifecycle, attempts, history, selected transaction)
  types/        CardType, Currency, PaymentStatus, PaymentPayload, Transaction, AttemptRecord
  utils/        card formatting and Luhn, validation rules, money and date formatting, id
  styles/       global tokens and layout, component styles
```

Nothing in the JSX does business logic. Formatting, validation, storage and the gateway call are
plain functions or hooks, which is also what makes them testable.

## How a payment runs

```
idle
  -> submit                     create transaction id, attempt 1
processing                      show spinner and a 6s progress bar
  -> gateway resolves success   -> success
  -> gateway resolves failed    -> failed    (reason from the gateway)
  -> 6s elapsed, abort fired    -> timeout
  -> device offline             -> failed    (network message, not a decline)
success / failed / timeout
  -> retry (failed or timeout, attempts < 3)  same transaction id, next attempt
  -> change details                           back to idle, values kept
```

Attempts are stored on the transaction, so one row in history holds up to three attempts. That is
what keeps retries from creating duplicate history entries.

## The mock gateway

`processPayment(request, signal)` returns a promise and never resolves early:

- about 60% approved after roughly 2 seconds
- about 25% declined after roughly 2 seconds, with a reason such as "Insufficient funds"
- about 15% answer after 8 seconds, so the client aborts first at 6 seconds

It also rejects with `GatewayNetworkError` straight away when the device is offline, so the UI can
tell "we could not reach the network" apart from "the bank declined the card". That is the
difference between a network error and an API-returned failure.

Swapping in a real backend means replacing this one file with a `fetch` to `POST /api/pay` that
takes the same request body and passes `signal` through. Nothing else changes.

### Seeing every state

Outcomes are random by design, so the fastest way to see a specific one is to pin `Math.random`
in the browser console before clicking Pay:

```js
Math.random = () => 0.1   // approved
Math.random = () => 0.7   // declined
Math.random = () => 0.95  // the slow branch, ends in Timeout at 6s
```

For the network error, switch DevTools to offline and pay.

### Test cards

| Brand | Number | CVV |
| --- | --- | --- |
| Visa | 4242 4242 4242 4242 | 123 |
| Mastercard | 5555 5555 5555 4444 | 123 |
| American Express | 3782 822463 10005 | 1234 |

Any future expiry works. Numbers are checked with the Luhn algorithm, so a typo is caught before
the request leaves the page.

## Decisions worth explaining

**Zustand instead of Redux Toolkit.** The shared state here is one flow with a handful of
transitions: status, attempt count, the active transaction, history. Zustand does that in about a
hundred lines with no providers or action creators, and the store is a plain hook that the tests
could call directly. Redux Toolkit would add boilerplate for slices that would each hold one value.

**A front-end gateway, not a backend.** The brief allows either. A static build deploys in seconds
and has no cold start, which matters when someone opens the link to review it. The gateway is kept
in its own module behind a promise so a real API can take its place.

**Amex is grouped 4-6-5.** Visa and Mastercard use groups of four, which is what the brief shows.
Amex prints its number as 4-6-5, so the input and the preview follow the card rather than the rule
for the other two brands. The CVV field follows the same logic and takes four digits for Amex.

**Card data is not stored.** History keeps the brand, the last four digits and the cardholder name.
The full number and the CVV exist only in the form values and in the request for that attempt.

**A minimum processing time is not faked.** The gateway itself takes about two seconds, so the
processing screen is showing real waiting rather than an artificial delay in the component.

**Six seconds, not the eight second answer.** The client owns the deadline. It aborts the request
and moves to Timeout, and the late answer is discarded. The UI says so plainly instead of implying
the payment might still be going through.

**Focus moves with the screen.** When a result appears, focus lands on its heading, so a keyboard
or screen reader user is told what happened instead of being left on a button that no longer exists.
When they go back to the form, focus returns to the first field.

## Validation rules

| Field | Rule |
| --- | --- |
| Cardholder name | at least 2 characters, letters, spaces, apostrophes and hyphens, no digits |
| Card number | Visa 16, Mastercard 16, Amex 15 digits, must pass Luhn, brand must be supported |
| Expiry | `MM/YY`, month 01 to 12, must not be in the past, valid through the last day of its month |
| CVV | 3 digits, 4 for Amex |
| Amount | positive, up to 2 decimals, INR 1 to 5,00,000, USD 1 to 10,000 |

Errors appear per field once the user leaves that field, then update as they type. The submit
button stays disabled until every rule passes, so an invalid form cannot be submitted at all.

## Accessibility

- Every input has a visible `<label>` bound with `htmlFor`.
- Errors are linked with `aria-describedby`, marked with `aria-invalid`, and announced politely.
- The live card preview is `aria-hidden`: the same values are already in the labelled inputs.
- Status changes move focus to the new heading, and the receipt dialog traps focus, closes on
  Escape, and returns focus to the row that opened it.
- The currency selector is a real radiogroup with arrow key support.
- Motion respects `prefers-reduced-motion`.

## Tests

37 unit tests cover the pieces where a bug would be quiet: card formatting and brand detection,
Luhn, expiry including the current month boundary, CVV length per brand, amount limits, the
60 / 25 / 15 split, the abort path, and the offline network error.

```bash
npm test
```

Not covered by tests: the components themselves. They were checked by hand in Chrome at 1280px
and 375px, including a full payment in each of the five states, a retry run to the third attempt,
and a reload to confirm history comes back.

## Assumptions

- One payment at a time. There is no basket or order behind the amount; the amount is typed.
- History is per browser, not per user. Clearing site data clears it, and the Clear button in the
  history panel does the same thing on purpose.
- History keeps the last 50 transactions.
- A card that fails validation never reaches the gateway, so the 60 / 25 / 15 split only applies to
  well-formed requests.
- Currency is display only. No conversion, and the gateway does not care which one is used.
- Amounts are formatted with `Intl.NumberFormat` for `en-IN` and `en-US`, so INR shows lakh
  grouping.

## If I had more time

- Keyboard shortcuts and a paste handler for the whole card number.
- A small backend so the idempotency key is enforced server side, not just sent.
- Component tests with Testing Library for the form and status transitions.
- Cross-tab sync of history through the `storage` event.

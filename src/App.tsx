import { useCallback } from 'react'
import { AppHeader } from './components/AppHeader'
import { CheckoutColumn } from './components/CheckoutColumn'
import { TransactionDetails } from './components/TransactionDetails'
import { TransactionHistory } from './components/TransactionHistory'
import { usePaymentStore } from './store/paymentStore'
import { ShieldIcon } from './components/icons'

export default function App() {
  const transactions = usePaymentStore((state) => state.transactions)
  const selectedTransactionId = usePaymentStore((state) => state.selectedTransactionId)
  const selectTransaction = usePaymentStore((state) => state.selectTransaction)
  const clearHistory = usePaymentStore((state) => state.clearHistory)

  const selected = transactions.find((entry) => entry.id === selectedTransactionId) ?? null

  const handleClose = useCallback(() => selectTransaction(null), [selectTransaction])

  return (
    <div className="app">
      <AppHeader />

      <main className="app__main">
        <CheckoutColumn />

        <aside className="app__sidebar" aria-label="History and security">
          <TransactionHistory
            transactions={transactions}
            selectedId={selectedTransactionId}
            onSelect={selectTransaction}
            onClear={clearHistory}
          />

          <section className="panel panel--info">
            <ShieldIcon className="panel__icon" />
            <h2 className="panel__title">How this demo behaves</h2>
            <ul className="info-list">
              <li>About 60% of attempts are approved, 25% declined, 15% answer too slowly.</li>
              <li>A slow attempt is cancelled after 6 seconds so the UI never hangs.</li>
              <li>Three attempts per transaction, all under the same transaction ID.</li>
              <li>History lives in localStorage and keeps only the last four digits.</li>
            </ul>
          </section>
        </aside>
      </main>

      <footer className="app__footer">
        <p>
          Paylane is a front-end simulation built for the DScribe React.js Intern assignment. No real
          card is charged and no payment data leaves the browser.
        </p>
      </footer>

      <TransactionDetails transaction={selected} onClose={handleClose} />
    </div>
  )
}

export function AppHeader() {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <a className="app-header__brand" href="/" aria-label="Paylane home">
          <span className="app-header__mark" aria-hidden>
            P
          </span>
          <span className="app-header__name">Paylane</span>
        </a>

        <div className="app-header__meta">
          <span className="badge badge--test">Test mode</span>
          <span className="app-header__note">Simulated gateway</span>
        </div>
      </div>
    </header>
  )
}

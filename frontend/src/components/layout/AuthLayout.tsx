import type { ReactNode } from 'react'

interface AuthLayoutProps {
  heading: string
  description: string
  announcement?: boolean
  children: ReactNode
}

export function AuthLayout({
  heading,
  description,
  announcement,
  children,
}: AuthLayoutProps) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="page-wrap">
          <span className="wordmark">Smartgenerator</span>
        </div>
      </header>
      <main id="main-content" className="auth-main" tabIndex={-1}>
        <section
          className="auth-layout page-wrap"
          aria-labelledby="auth-heading"
        >
          <div className="auth-intro">
            <h1 id="auth-heading" tabIndex={-1}>
              {heading}
            </h1>
            <p role={announcement ? 'status' : undefined}>{description}</p>
          </div>
          <div className="panel-slot">{children}</div>
        </section>
      </main>
    </>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { AuthLayout } from './components/layout/AuthLayout'
import { getCurrentUser, type UserProfile } from './features/auth/auth-api'
import { AuthForm } from './features/auth/AuthForm'
import { type AuthPage } from './features/auth/auth-validation'
import { WelcomePage } from './features/onboarding/WelcomePage'
import './App.css'

type Page = AuthPage | 'welcome'
type Session =
  | { status: 'checking' | 'anonymous' | 'unavailable' }
  | { status: 'active'; user: UserProfile }

function pageFromLocation(): Page {
  switch (window.location.pathname.replace(/\/$/, '')) {
    case '/sign-up':
      return 'sign-up'
    case '/welcome':
      return 'welcome'
    default:
      return 'sign-in'
  }
}

const pageCopy: Record<Page, { heading: string; description: string }> = {
  'sign-in': {
    heading: 'Sign in',
    description: 'Continue to your Smartgenerator account.',
  },
  'sign-up': {
    heading: 'Create your account',
    description:
      'Get started with Smartgenerator for digital course authoring.',
  },
  welcome: {
    heading: 'Welcome to the application.',
    description: 'Turn what you know into digital courses with Smartgenerator.',
  },
}

function App() {
  const [page, setPage] = useState(pageFromLocation)
  const [session, setSession] = useState<Session>({ status: 'checking' })
  const [sessionCheck, setSessionCheck] = useState(0)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)

  const navigate = useCallback((nextPage: Page, replace = false) => {
    const path = `/${nextPage}`
    if (window.location.pathname !== path) {
      if (replace) window.history.replaceState(null, '', path)
      else window.history.pushState(null, '', path)
    }
    setPage(nextPage)
    window.scrollTo(0, 0)
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('h1')?.focus(),
    )
  }, [])

  useEffect(() => {
    const handleBack = () => {
      setRegisteredEmail(null)
      setPage(pageFromLocation())
    }
    window.addEventListener('popstate', handleBack)
    return () => window.removeEventListener('popstate', handleBack)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getCurrentUser(controller.signal).then(
      (user) => {
        if (controller.signal.aborted) return
        setSession((current) => {
          if (current.status !== 'checking') return current
          return user ? { status: 'active', user } : { status: 'anonymous' }
        })
      },
      () => {
        if (controller.signal.aborted) return
        setSession((current) =>
          current.status === 'checking' ? { status: 'unavailable' } : current,
        )
      },
    )
    return () => controller.abort()
  }, [sessionCheck])

  const visiblePage =
    session.status === 'active'
      ? 'welcome'
      : page === 'welcome' && session.status === 'anonymous'
        ? 'sign-in'
        : page

  useEffect(() => {
    const title =
      visiblePage === 'welcome' ? 'Welcome' : pageCopy[visiblePage].heading
    document.title = `${title} · Smartgenerator`
    if (visiblePage !== page) {
      window.history.replaceState(null, '', `/${visiblePage}`)
    }
  }, [page, visiblePage])

  function showSignIn(email: string) {
    setRegisteredEmail(email)
    navigate('sign-in', true)
  }

  function startSession(user: UserProfile) {
    setRegisteredEmail(null)
    setSession({ status: 'active', user })
    navigate('welcome', true)
  }

  function endSession() {
    setSession({ status: 'anonymous' })
    navigate('sign-in', true)
  }

  const sessionNotice = visiblePage === 'welcome' && session.status !== 'active'
  const copy = sessionNotice
    ? session.status === 'checking'
      ? {
          heading: 'Checking your session',
          description: 'Smartgenerator is checking your access.',
        }
      : {
          heading: 'Session unavailable',
          description:
            'We couldn’t verify your session. Try again to continue.',
        }
    : pageCopy[visiblePage]

  return (
    <AuthLayout {...copy} announcement={sessionNotice}>
      {session.status === 'active' ? (
        <WelcomePage user={session.user} onSignedOut={endSession} />
      ) : visiblePage !== 'welcome' ? (
        <AuthForm
          key={visiblePage}
          page={visiblePage}
          registeredEmail={visiblePage === 'sign-in' ? registeredEmail : null}
          onNavigate={(nextPage) => {
            setRegisteredEmail(null)
            navigate(nextPage)
          }}
          onRegistered={showSignIn}
          onSignedIn={startSession}
        />
      ) : session.status === 'unavailable' ? (
        <div className="auth-panel">
          <button
            className="btn btn--primary auth-submit"
            type="button"
            onClick={() => {
              setSession({ status: 'checking' })
              setSessionCheck((attempt) => attempt + 1)
            }}
          >
            Try again
          </button>
        </div>
      ) : null}
    </AuthLayout>
  )
}

export default App

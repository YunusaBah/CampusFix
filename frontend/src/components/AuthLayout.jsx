import { Link } from 'react-router-dom'
import './Auth.css'

export default function AuthLayout({ children, mode = 'login' }) {
  const isRegister = mode === 'register'

  return (
    <main className="auth-page">
      <aside className="auth-story">
        <div className="story-overlay" aria-hidden="true" />
        <div className="story-content">
          <Link to="/login" className="story-brand" aria-label="CampusFix home">
            <span className="brand-mark"><i className="bi bi-buildings-fill" /></span>
            <span>Campus<span>Fix</span></span>
          </Link>
          <div className="story-copy">
            <span className="eyebrow">THE UNIVERSITY OF THE GAMBIA</span>
            <h1>A better campus<br /><em>starts with us.</em></h1>
            <p>CampusFix gives the university community one place to report campus problems, follow their progress and coordinate the work needed to resolve them.</p>
          </div>
          <div className="story-footer">
            <span><i className="bi bi-geo-alt-fill" /> University of The Gambia</span>
            <span>Campus community · Shared responsibility</span>
          </div>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-panel-top">
          <span className="mobile-brand">Campus<span>Fix</span></span>
          <span>
            {isRegister ? 'Already have an account?' : 'New to CampusFix?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </span>
        </div>
        <div className={`auth-form-wrap auth-form-wrap--${mode}`}>{children}</div>
        <footer className="auth-legal">
          <span>A campus that works better, together.</span>
          <span>© {new Date().getFullYear()} CampusFix</span>
        </footer>
      </section>
    </main>
  )
}

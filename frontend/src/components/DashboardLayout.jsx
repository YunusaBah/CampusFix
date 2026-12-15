import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const roleLabels = {
  student: 'Student portal',
  admin: 'Administration',
  maintenance: 'Maintenance team',
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const role = user?.role || 'student'
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <NavLink to="/app" className="dashboard-brand">
          <span className="brand-mark"><i className="bi bi-buildings-fill" /></span>
          <span>Campus<span>Fix</span></span>
        </NavLink>
        <div className="sidebar-caption">WORKSPACE</div>
        <nav className="dashboard-nav" aria-label="Main navigation">
          <NavLink to="/app" end className={({ isActive }) => `dashboard-nav-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-grid-1x2-fill" /> Overview
          </NavLink>
          <div className="dashboard-nav-link is-muted" aria-disabled="true">
            <i className="bi bi-clipboard2-check" /> {role === 'student' ? 'My reports' : role === 'admin' ? 'All issues' : 'Assigned work'}
            <span className="nav-soon">Next</span>
          </div>
          {role === 'admin' && (
            <>
              <div className="sidebar-caption sidebar-caption-spaced">MANAGEMENT</div>
              <div className="dashboard-nav-link is-muted" aria-disabled="true"><i className="bi bi-people" /> Users <span className="nav-soon">Next</span></div>
              <div className="dashboard-nav-link is-muted" aria-disabled="true"><i className="bi bi-tags" /> Categories <span className="nav-soon">Next</span></div>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-campus"><i className="bi bi-geo-alt-fill" /><span>University of<br />The Gambia</span></div>
          <button type="button" className="sidebar-logout" onClick={logout}><i className="bi bi-box-arrow-left" /> Sign out</button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-context"><span className="topbar-mobile-brand">Campus<span>Fix</span></span><span className="topbar-divider">/</span><span>{roleLabels[role]}</span></div>
          <div className="topbar-account">
            <div className="account-avatar" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</div>
            <div className="account-copy"><strong>{user?.name || 'CampusFix user'}</strong><span>{roleLabels[role]}</span></div>
            <button type="button" className="topbar-logout" onClick={logout} aria-label="Sign out" title="Sign out"><i className="bi bi-box-arrow-right" /></button>
          </div>
        </header>
        <main className="dashboard-content"><Outlet /></main>
      </div>
    </div>
  )
}

import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'

const roleLabels = { student: 'Student portal', admin: 'Administration', maintenance: 'Maintenance team' }

/**
 * Phone navigation is deliberately role-aware: each user sees only the
 * destinations relevant to their responsibilities.
 */
function MobileBottomNavigation({ role }) {
  const { pathname } = useLocation()
  const items = [
    { to: '/app', label: 'Home', icon: 'bi-house-door-fill', end: true, isActive: (path) => path === '/app' },
    {
      to: '/app/issues',
      label: role === 'student' ? 'My reports' : role === 'admin' ? 'All issues' : 'My work',
      icon: 'bi-clipboard2-check',
      end: true,
      isActive: (path) => path === '/app/issues' || (path.startsWith('/app/issues/') && path !== '/app/issues/new'),
    },
    ...(role === 'student'
      ? [{ to: '/app/issues/new', label: 'Report', icon: 'bi-plus-circle-fill', isActive: (path) => path === '/app/issues/new' }]
      : []),
    ...(role === 'admin'
      ? [
          { to: '/app/users', label: 'Users', icon: 'bi-people-fill', isActive: (path) => path.startsWith('/app/users') },
          { to: '/app/categories', label: 'Categories', icon: 'bi-tags-fill', isActive: (path) => path.startsWith('/app/categories') },
        ]
      : []),
  ]

  return (
    <nav className="mobile-bottom-nav" aria-label="CampusFix mobile navigation">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          title={item.label}
          aria-label={item.label}
          className={({ isActive }) => 'mobile-bottom-nav-link' + ((item.isActive ? item.isActive(pathname) : isActive) ? ' active' : '')}
        >
          <i className={'bi ' + item.icon} aria-hidden="true" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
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
          <NavLink to="/app" end className={({ isActive }) => 'dashboard-nav-link ' + (isActive ? 'active' : '')}>
            <i className="bi bi-grid-1x2-fill" /> Overview
          </NavLink>
          <NavLink to="/app/issues" className={({ isActive }) => 'dashboard-nav-link ' + (isActive ? 'active' : '')}>
            <i className="bi bi-clipboard2-check" /> {role === 'student' ? 'My reports' : role === 'admin' ? 'All issues' : 'Assigned work'}
          </NavLink>
          {role === 'admin' && (
            <>
              <div className="sidebar-caption sidebar-caption-spaced">MANAGEMENT</div>
              <NavLink to="/app/users" className={({ isActive }) => 'dashboard-nav-link ' + (isActive ? 'active' : '')}>
                <i className="bi bi-people" /> Users
              </NavLink>
              <NavLink to="/app/categories" className={({ isActive }) => 'dashboard-nav-link ' + (isActive ? 'active' : '')}>
                <i className="bi bi-tags" /> Categories
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-campus"><i className="bi bi-geo-alt-fill" /><span>University of<br />The Gambia</span></div>
          <button type="button" className="sidebar-logout" onClick={logout}>
            <i className="bi bi-box-arrow-left" /> Sign out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-context">
            <span className="topbar-mobile-brand">Campus<span>Fix</span></span>
            <span className="topbar-divider">/</span>
            <span className="topbar-role-label">{roleLabels[role]}</span>
          </div>
          <div className="topbar-account">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              <i className={'bi ' + (theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill')} aria-hidden="true" />
            </button>
            <div className="account-avatar" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</div>
            <div className="account-copy">
              <strong>{user?.name || 'CampusFix user'}</strong>
              <span>{roleLabels[role]}</span>
            </div>
            <button type="button" className="topbar-logout" onClick={logout} aria-label="Sign out" title="Sign out">
              <i className="bi bi-box-arrow-right" />
            </button>
          </div>
        </header>
        <main className="dashboard-content"><Outlet /></main>
      </div>

      <MobileBottomNavigation role={role} />
    </div>
  )
}

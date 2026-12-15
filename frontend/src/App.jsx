import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import './App.css'

function AuthenticatedHome() {
  const { user, logout } = useAuth()
  const destination = user?.role === 'admin' ? 'Administrator' : user?.role === 'maintenance' ? 'Maintenance' : 'Student'
  return (
    <main className="workspace-shell">
      <header className="workspace-topbar">
        <a className="brand-lockup" href="/"><span className="brand-mark"><i className="bi bi-buildings-fill" /></span><span>Campus<span>Fix</span></span></a>
        <button className="btn btn-outline-dark btn-sm rounded-pill px-3" onClick={logout}>Sign out</button>
      </header>
      <section className="workspace-welcome">
        <span className="eyebrow">THE UNIVERSITY OF THE GAMBIA</span>
        <h1>Welcome, {user?.name?.split(' ')[0] || 'there'}.</h1>
        <p>Your {destination.toLowerCase()} workspace is ready. We are building the tools to help our campus community report issues and follow them through to resolution.</p>
        <div className="welcome-card"><div className="welcome-icon"><i className="bi bi-tools" /></div><div><strong>{destination} workspace</strong><p>Issue dashboards and campus workflows are coming in the next development components.</p></div><span className="status-pill">Signed in</span></div>
      </section>
    </main>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/app" element={<ProtectedRoute><AuthenticatedHome /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

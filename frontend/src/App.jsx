import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import IssuesPage from './pages/IssuesPage.jsx'
import IssueFormPage from './pages/IssueFormPage.jsx'
import IssueDetailPage from './pages/IssueDetailPage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import CategoriesPage from './pages/CategoriesPage.jsx'
import DashboardLayout from './components/DashboardLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import './App.css'
import './components/IssuePages.css'
import './MobileExperience.css'\nimport './DarkTheme.css'

/** Sends a signed-in visitor to the role-aware workspace. */
function RoleHomeRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to="/app" replace />
}

/**
 * The route tree is the frontend access map.
 * ProtectedRoute checks authentication and, where supplied, the allowed role.
 */
function AppRoutes() {
  return <Routes>
    <Route path="/" element={<RoleHomeRedirect />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/app" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
      <Route index element={<DashboardPage />} />
      <Route path="issues" element={<IssuesPage />} />
      <Route path="issues/new" element={<IssueFormPage />} />
      <Route path="issues/:id" element={<IssueDetailPage />} />
      <Route path="issues/:id/edit" element={<IssueFormPage />} />
      <Route path="users" element={<ProtectedRoute allowedRoles={['admin']}><UsersPage /></ProtectedRoute>} />
      <Route path="categories" element={<ProtectedRoute allowedRoles={['admin']}><CategoriesPage /></ProtectedRoute>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}

export default function App() {
  // Providers expose authentication and theme preferences to the entire app.
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}

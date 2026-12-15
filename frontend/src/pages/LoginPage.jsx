import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import AuthLayout from '../components/AuthLayout.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getApiError } from '../services/api.js'

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  if (user) return <Navigate to="/app" replace />

  const onSubmit = async (values) => {
    setSubmitting(true)
    try {
      await login(values)
      toast.success('Welcome back. You are signed in.')
      navigate('/app', { replace: true })
    } catch (error) {
      toast.error(getApiError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="form-kicker"><span className="kicker-line" /> CAMPUSFIX ACCOUNT</div>
      <h2>Welcome back</h2>
      <p className="form-intro">Sign in to report campus issues and keep track of what matters.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="mb-3"><label className="form-label" htmlFor="email">University email</label><div className="input-wrap"><i className="bi bi-envelope" /><input id="email" type="email" autoComplete="email" placeholder="you@example.com" className={`form-control ${errors.email ? 'is-invalid' : ''}`} {...register('email')} /></div>{errors.email && <div className="field-error">{errors.email.message}</div>}</div>
        <div className="mb-2"><div className="d-flex justify-content-between"><label className="form-label" htmlFor="password">Password</label></div><div className="input-wrap"><i className="bi bi-lock" /><input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" className={`form-control ${errors.password ? 'is-invalid' : ''}`} {...register('password')} /></div>{errors.password && <div className="field-error">{errors.password.message}</div>}</div>
        <button className="btn btn-campus w-100 mt-4" type="submit" disabled={submitting}>{submitting ? <><span className="spinner-border spinner-border-sm me-2" />Signing in…</> : <>Sign in <i className="bi bi-arrow-right ms-2" /></>}</button>
      </form>
      <p className="form-switch-copy">Don't have an account? <Link to="/register">Create one</Link></p>
      <div className="security-note"><i className="bi bi-shield-check" /><span>Your account is protected. Access is based on your assigned campus role.</span></div>
    </AuthLayout>
  )
}

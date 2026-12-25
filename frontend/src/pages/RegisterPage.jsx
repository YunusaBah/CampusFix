/** Public student registration form: validates the form and submits only student account details. */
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
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  email: z.string().trim().email('Enter a valid email address').regex(/^[^\\s@]+@utg\\.edu\\.gm$/i, 'Please use your official UTG email address (example@utg.edu.gm).').transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(25, 'Phone number is too long').optional(),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Password is too long'),
  confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match',
}).transform((values) => ({
  name: values.name,
  email: values.email,
  phone: values.phone,
  password: values.password,
}))

export default function RegisterPage() {
  const { register: createAccount, user } = useAuth()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  })

  if (user) return <Navigate to="/app" replace />

  const onSubmit = async (accountDetails) => {
    setSubmitting(true)
    try {
      // The Zod transform removes the confirmation field before the API call.
      await createAccount(accountDetails)
      toast.success('Your student account has been created.')
      navigate('/app', { replace: true })
    } catch (error) {
      toast.error(getApiError(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="form-kicker"><span className="kicker-line" /> JOIN THE CAMPUS COMMUNITY</div>
      <h2>Create your account</h2>
      
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="mb-3"><label className="form-label" htmlFor="name">Full name</label><div className="input-wrap"><i className="bi bi-person" /><input id="name" autoComplete="name" placeholder="Your full name" className={`form-control ${errors.name ? 'is-invalid' : ''}`} {...register('name')} /></div>{errors.name && <div className="field-error">{errors.name.message}</div>}</div>
        <div className="mb-3"><label className="form-label" htmlFor="email">University email</label><div className="input-wrap"><i className="bi bi-envelope" /><input id="email" type="email" autoComplete="email" placeholder="example@utg.edu.gm" className={`form-control ${errors.email ? 'is-invalid' : ''}`} {...register('email')} /></div>{errors.email && <div className="field-error">{errors.email.message}</div>}<div className="form-text">Use your official UTG address ending in @utg.edu.gm.</div></div>
        <div className="mb-3"><label className="form-label" htmlFor="phone">Phone number <span className="optional-label">Optional</span></label><div className="input-wrap"><i className="bi bi-telephone" /><input id="phone" type="tel" autoComplete="tel" placeholder="+220 …" className={`form-control ${errors.phone ? 'is-invalid' : ''}`} {...register('phone')} /></div>{errors.phone && <div className="field-error">{errors.phone.message}</div>}</div>
        <div className="row g-3"><div className="col-sm-6"><label className="form-label" htmlFor="password">Password</label><input id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" className={`form-control ${errors.password ? 'is-invalid' : ''}`} {...register('password')} />{errors.password && <div className="field-error">{errors.password.message}</div>}</div><div className="col-sm-6"><label className="form-label" htmlFor="confirmPassword">Confirm password</label><input id="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat password" className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`} {...register('confirmPassword')} />{errors.confirmPassword && <div className="field-error">{errors.confirmPassword.message}</div>}</div></div>
        <button className="btn btn-campus w-100 mt-4" type="submit" disabled={submitting}>{submitting ? <><span className="spinner-border spinner-border-sm me-2" />Creating account…</> : <>Create student account <i className="bi bi-arrow-right ms-2" /></>}</button>
      </form>
      <p className="form-switch-copy">Already registered? <Link to="/login">Sign in</Link></p>
    </AuthLayout>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ROLES = [
  { value: 'employee', label: 'Employee' },
  { value: 'trainer', label: 'Trainer' },
  { value: 'owner', label: 'Gym Owner' },
]

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'employee',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await signup(form)
      setSuccess('Account created. Check your email if confirmation is required, then log in.')
      setTimeout(() => navigate('/login'), 1600)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Signup failed. Try a different email.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <h1>
          Train. Track. <span className="accent">Progress.</span>
        </h1>
        <p>
          Log every set, every rep, every PR — MotionX keeps the whole gym's
          progress in one place, from the floor to the front desk.
        </p>
      </div>
      <div className="auth-form-panel">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Create account</h2>
          <p className="subtitle">Set up access for your role at the gym.</p>

          <div className="field">
            <label>Full name</label>
            <input
              className="input"
              required
              minLength={2}
              value={form.full_name}
              onChange={(e) => update('full_name', e.target.value)}
              placeholder="Prakash Kumar"
            />
          </div>

          <div className="field">
            <label>Email</label>
            <input
              className="input"
              type="email"
              required
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="field">
            <label>Phone number</label>
            <input
              className="input"
              required
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="At least 6 characters"
            />
          </div>

          <div className="field">
            <label>Role</label>
            <select value={form.role} onChange={(e) => update('role', e.target.value)}>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <button className="btn" type="submit" disabled={submitting} style={{ width: '100%' }}>
            {submitting ? 'Creating account…' : 'Register'}
          </button>

          {error && <div className="error-text">{error}</div>}
          {success && <div className="success-text">{success}</div>}

          <div className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </div>
        </form>
      </div>
    </div>
  )
}

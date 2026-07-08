import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { User, Mail, Lock, Eye, EyeOff, HardHat, ArrowRight, Users, BarChart3, FileText } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import authBg from '@/assets/images/auth-bg.png'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form.name, form.email, form.password)
      navigate('/projects')
    } catch (err) {
      const msg = err.response?.data?.message ||
                  err.response?.data?.error ||
                  (!err.response ? 'Cannot connect to server. Ensure backend is running on port 5000.' : 'Registration failed')
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — brand showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img src={authBg} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-sidebar/90 via-sidebar/80 to-sidebar/70" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center">
              <HardHat size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">BuildLedger</span>
          </Link>

          <div className="space-y-6">
            <h2 className="text-4xl font-bold text-white leading-tight">
              Join <span className="text-accent">500+ builders</span>{' '}
              managing their projects
            </h2>
            <p className="text-lg text-white/60 max-w-md">
              Create your free account and start tracking construction expenses in minutes.
            </p>

            <div className="space-y-3">
              {[
                { icon: Users, text: 'Collaborate with your team' },
                { icon: BarChart3, text: 'Real-time budget analytics' },
                { icon: FileText, text: 'Document management built-in' },
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3 text-white/60">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                    <f.icon size={16} className="text-accent" />
                  </div>
                  <span className="text-sm">{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-sm text-white/30">
            No credit card required · Free forever plan
          </p>
        </div>
      </div>

      {/* Right panel — register form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile logo */}
          <Link to="/" className="flex items-center gap-2.5 lg:hidden mb-8">
            <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center">
              <HardHat size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold text-text-primary">BuildLedger</span>
          </Link>

          <div>
            <h1 className="text-3xl font-bold text-text-primary">Create your account</h1>
            <p className="text-text-secondary mt-2">Start managing your construction projects</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-danger-light border border-danger/20 text-sm text-danger animate-slide-down">
              <span className="shrink-0">⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Full name"
              type="text"
              icon={User}
              placeholder="John Doe"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
              autoFocus
            />

            <Input
              label="Email address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
            />

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-text-secondary">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required
                  minLength={6}
                  className="flex h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface pl-10 pr-10 py-2 text-sm text-text-primary placeholder:text-text-tertiary transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent hover:border-border-strong"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-secondary transition-colors bg-transparent border-none cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Create account <ArrowRight size={16} />
            </Button>
          </form>

          <p className="text-center text-sm text-text-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-accent hover:text-accent-dark transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
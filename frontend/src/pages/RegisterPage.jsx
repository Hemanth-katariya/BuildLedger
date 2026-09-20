import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { User, Mail, Lock, Eye, EyeOff, HardHat, ArrowRight, Users, BarChart3, FileText, Zap, Shield } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import GoogleSignInButton from '@/components/auth/GoogleSignInButton'
import authBg from '@/assets/images/auth-bg.png'

export default function RegisterPage() {
  const { register, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleGoogleCredential = async (credential) => {
    setError('')
    try {
      await loginWithGoogle(credential)
      navigate('/projects')
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in failed. Please try again.')
    }
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form.name, form.email, form.password)
      navigate('/projects')
    } catch (err) {
      const isProxyOrOfflineError = !err.response ||
        err.response?.status >= 500 ||
        typeof err.response?.data === 'string'
      const msg = err.response?.data?.message ||
                  err.response?.data?.error ||
                  (isProxyOrOfflineError
                    ? 'Cannot connect to backend server on port 5000. Please start the backend server.'
                    : 'Registration failed')
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-background text-text-primary selection:bg-accent selection:text-black">
      {/* Left panel — Brand showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden border-r border-white/10">
        <img src={authBg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background/90 to-surface/80" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shadow-glow">
              <HardHat size={22} className="text-black stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-white">BuildLedger</span>
              <span className="text-[10px] uppercase tracking-widest text-text-tertiary font-mono -mt-1">Construction OS</span>
            </div>
          </Link>

          <div className="space-y-6 max-w-lg">
            <h2 className="text-4xl font-extrabold text-white leading-tight">
              Join builders and owners managing projects with <span className="gradient-text">BuildLedger</span>.
            </h2>
            <p className="text-base text-text-secondary leading-relaxed">
              Create your free account to track expenses, manage project payments, and parse vendor receipts instantly.
            </p>

            <div className="space-y-4 pt-2">
              {[
                { icon: Users, title: 'Team Collaboration', desc: 'Invite project engineers and site supervisors seamlessly.' },
                { icon: BarChart3, title: 'Real-Time Variance', desc: 'Live charts tracking steel, cement, labor, and transport.' },
                { icon: FileText, title: 'Automatic OCR', desc: 'Extract items directly from WhatsApp & email invoice receipts.' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-surface/60 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
                  <div className="w-8 h-8 rounded-lg bg-surface-2 border border-white/10 flex items-center justify-center text-accent shrink-0">
                    <item.icon size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-text-secondary">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 flex items-center justify-between text-xs text-text-tertiary">
            <span>Free forever plan · No credit card required</span>
            <span>© 2026 BuildLedger</span>
          </div>
        </div>
      </div>

      {/* Right panel — Register Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8 bg-surface border border-white/10 rounded-2xl p-8 sm:p-10 shadow-2xl">
          {/* Mobile logo */}
          <Link to="/" className="flex items-center gap-3 lg:hidden">
            <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center">
              <HardHat size={22} className="text-black stroke-[2.5]" />
            </div>
            <span className="text-xl font-bold text-white">BuildLedger</span>
          </Link>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Create your account</h1>
            <p className="text-sm text-text-secondary">Get started managing your construction projects</p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-sm font-medium text-danger">
              <span className="shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Full Name"
              type="text"
              icon={User}
              placeholder="John Doe"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
              autoFocus
            />

            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="engineer@company.in"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
            />

            <div className="space-y-2 w-full">
              <label className="block text-sm font-semibold text-text-primary">Password</label>
              <div className="relative flex items-center w-full">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-text-tertiary pointer-events-none z-10">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required
                  className="flex h-11 w-full rounded-xl border border-border bg-surface pl-11 pr-11 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent hover:border-border-strong"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-white transition-colors bg-transparent border-none cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full bg-accent hover:bg-accent-dark text-black font-bold h-11 shadow-glow text-base mt-2">
              Create Account <ArrowRight size={16} className="ml-2" />
            </Button>
          </form>

          {Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID) && (
            <>
              <div className="relative flex items-center gap-3">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-xs text-text-tertiary">or</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>
              <GoogleSignInButton onCredential={handleGoogleCredential} onError={(e) => setError(e.message)} />
            </>
          )}

          <div className="border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-text-secondary">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-accent hover:underline">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
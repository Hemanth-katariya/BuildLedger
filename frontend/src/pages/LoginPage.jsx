import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Mail, Lock, Eye, EyeOff, HardHat, ArrowRight, BarChart3, Shield, Zap } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import GoogleSignInButton from '@/components/auth/GoogleSignInButton'
import authBg from '@/assets/images/auth-bg.png'

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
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
      await login(form.email, form.password)
      navigate('/projects')
    } catch (err) {
      const isProxyOrOfflineError = !err.response ||
        err.response?.status >= 500 ||
        typeof err.response?.data === 'string'
      const msg = err.response?.data?.message ||
                  err.response?.data?.error ||
                  (isProxyOrOfflineError
                    ? 'Cannot connect to backend server on port 5000. Please start the backend server.'
                    : 'Login failed')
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
              Manage construction costs with <span className="gradient-text">precision</span>.
            </h2>
            <p className="text-base text-text-secondary leading-relaxed">
              Track budgets, parse vendor invoices automatically with AI, and keep your site expenses audit-ready.
            </p>

            <div className="bg-surface/80 rounded-2xl p-6 border border-white/10 backdrop-blur-md max-w-sm shadow-xl">
              <p className="text-xs text-text-tertiary font-mono uppercase tracking-wider mb-1">Total Tracked Across India</p>
              <p className="text-3xl font-extrabold text-accent">₹50 Cr+</p>
              <p className="text-xs text-text-secondary mt-1">Across 500+ commercial & residential sites</p>
            </div>
          </div>

          <div className="flex items-center gap-8 border-t border-white/10 pt-6">
            {[
              { icon: Zap, text: 'AI Receipt Parsing' },
              { icon: Shield, text: 'Bank-Grade Security' },
              { icon: BarChart3, text: 'Real-Time Budget Alerts' },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
                <f.icon size={15} className="text-accent" />
                <span>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — Login Form */}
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
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Welcome back</h1>
            <p className="text-sm text-text-secondary">Sign in to your BuildLedger account</p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-sm font-medium text-danger">
              <span className="shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="engineer@company.in"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
              autoFocus
            />

            <div className="space-y-2 w-full">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-semibold text-text-primary">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-accent hover:text-accent-dark transition-colors">
                  Forgot password?
                </Link>
              </div>

              <div className="relative flex items-center w-full">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-text-tertiary pointer-events-none z-10">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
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
              Sign In <ArrowRight size={16} className="ml-2" />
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
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-accent hover:underline">
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
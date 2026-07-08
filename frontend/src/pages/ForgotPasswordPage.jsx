import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '@/utils/api'
import { Input, Button, Card, CardContent } from '@/components/ui'
import { HardHat, Mail, AlertCircle, CheckCircle, RefreshCw, ArrowLeft } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const RESEND_COOLDOWN = 30 // seconds

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState('')
  const [loading, setLoading] = useState(false)
  const [sent,    setSent]    = useState(false)
  const [error,   setError]   = useState('')

  // Resend cooldown timer
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  const startCooldown = () => {
    setCooldown(RESEND_COOLDOWN)
    timerRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0 }
        return prev - 1
      })
    }, 1000)
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await authApi.forgotPassword(email)
      setSent(true)
      startCooldown()
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to send reset link. Please try again.'
      setError(errorMessage)
      console.error('Forgot password error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleResend = () => {
    if (cooldown > 0 || loading) return
    handleSubmit()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-surface-2 p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-[420px]"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-13 h-13 bg-accent rounded-2xl mb-4 shadow-lg shadow-accent/20">
            <HardHat size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">BuildLedger</h1>
          <p className="text-text-secondary mt-1 text-sm">Forgot your password?</p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {sent ? (
                /* ── Success state ── */
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className="text-center"
                >
                  {/* Animated check icon */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                    className="flex justify-center mb-5"
                  >
                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-success-light">
                      <CheckCircle size={32} className="text-success" />
                    </div>
                  </motion.div>

                  <p className="text-lg font-semibold text-text-primary mb-2">Check your inbox</p>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    If <strong className="text-text-primary">{email}</strong> is registered, a reset link has been sent.
                    It expires in 1 hour.
                  </p>
                  <p className="text-sm text-text-tertiary mt-3">
                    Did not receive it? Check your spam folder.
                  </p>

                  {/* Resend button */}
                  <Button
                    variant={cooldown > 0 ? 'outline' : 'secondary'}
                    size="sm"
                    onClick={handleResend}
                    disabled={cooldown > 0 || loading}
                    className="mt-5 gap-2"
                  >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    {loading ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend email'}
                  </Button>

                  {/* Error on resend failure */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex gap-2 items-start p-3 rounded-lg bg-danger-light text-danger text-sm border border-danger/20 mt-4 text-left"
                    >
                      <AlertCircle size={16} className="mt-0.5 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                /* ── Form state ── */
                <motion.form
                  key="form"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-5"
                >
                  <p className="text-sm text-text-secondary leading-relaxed">
                    Enter your account email and we'll send you a link to reset your password.
                  </p>

                  <Input
                    label="Email"
                    type="email"
                    icon={Mail}
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex gap-2 items-start p-3 rounded-lg bg-danger-light text-danger text-sm border border-danger/20"
                    >
                      <AlertCircle size={16} className="mt-0.5 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}

                  <Button type="submit" loading={loading} size="lg" className="w-full mt-1">
                    Send reset link
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Back to login */}
            <div className="text-center mt-6">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-accent font-semibold hover:underline transition-colors"
              >
                <ArrowLeft size={14} />
                Back to login
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
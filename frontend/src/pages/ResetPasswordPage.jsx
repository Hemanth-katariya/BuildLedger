import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { authApi } from '@/utils/api'
import { Input, Button, Card, CardContent } from '@/components/ui'
import { HardHat, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { motion } from 'framer-motion'

export default function ResetPasswordPage() {
  const { token }             = useParams()
  const navigate              = useNavigate()
  const [password,  setPassword]  = useState('')
  const [confirm,   setConfirm]   = useState('')
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password !== confirm) return setError('Passwords do not match.')
    if (password.length < 6)  return setError('Password must be at least 6 characters.')
    setLoading(true)
    setError('')
    try {
      const res = await authApi.resetPassword(token, password)
      localStorage.setItem('token', res.data.token)
      navigate('/projects')
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Reset failed. The link may have expired.'
      setError(errorMessage)
      console.error('Reset password error:', err)
    } finally {
      setLoading(false)
    }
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
          <p className="text-text-secondary mt-1 text-sm">Set a new password</p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* New password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-text-secondary">New password</label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-text-tertiary hover:text-text-secondary transition-colors p-1 rounded"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface pl-10 pr-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent hover:border-border-strong"
                  />
                </div>
              </div>

              {/* Confirm password */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-secondary">Confirm new password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Repeat the password"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface pl-10 pr-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent hover:border-border-strong"
                  />
                </div>
              </div>

              {/* Error */}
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

              {/* Submit */}
              <Button type="submit" loading={loading} size="lg" className="w-full mt-1">
                Set new password
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
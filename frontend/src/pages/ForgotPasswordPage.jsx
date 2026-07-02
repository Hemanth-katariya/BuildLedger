// frontend/src/pages/ForgotPasswordPage.jsx
import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../utils/api'
import { Input, Btn } from '../components/ui'
import { HardHat, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react'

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
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:400 }}>

        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:52, height:52, background:'var(--accent)', borderRadius:14, marginBottom:14 }}>
            <HardHat size={26} color="#fff" />
          </div>
          <h1 style={{ fontSize:'26px', fontWeight:700, letterSpacing:'-0.03em' }}>BuildLedger</h1>
          <p style={{ color:'var(--text-secondary)', marginTop:6, fontSize:'14px' }}>Forgot your password?</p>
        </div>

        <div style={{ background:'var(--surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--border)', padding:'28px', boxShadow:'var(--shadow)' }}>
          {sent ? (
            // Success state
            <div style={{ textAlign:'center' }}>
              <div style={{ display:'flex', justifyContent:'center', marginBottom:'16px' }}>
                <CheckCircle size={40} color="var(--green)" />
              </div>
              <p style={{ fontSize:'15px', fontWeight:600, marginBottom:8 }}>Check your inbox</p>
              <p style={{ fontSize:'13px', color:'var(--text-secondary)', lineHeight:1.6 }}>
                If <strong>{email}</strong> is registered, a reset link has been sent.
                It expires in 1 hour.
              </p>
              <p style={{ fontSize:'13px', color:'var(--text-secondary)', marginTop:12 }}>
                Did not receive it? Check your spam folder.
              </p>

              {/* Resend button */}
              <button
                onClick={handleResend}
                disabled={cooldown > 0 || loading}
                style={{
                  marginTop: 16,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  fontSize: '13px',
                  fontWeight: 500,
                  fontFamily: 'var(--font)',
                  color: cooldown > 0 ? 'var(--text-tertiary)' : 'var(--accent)',
                  background: 'none',
                  border: `1px solid ${cooldown > 0 ? 'var(--border)' : 'var(--accent)'}`,
                  borderRadius: 'var(--radius-sm)',
                  cursor: cooldown > 0 || loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                {loading ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend email'}
              </button>

              {/* Show error on resend failure */}
              {error && (
                <div style={{ fontSize:'13px', color:'var(--red)', background:'var(--red-bg)', padding:'12px', borderRadius:'var(--radius-sm)', display:'flex', gap:'8px', alignItems:'flex-start', border:'1px solid var(--red)', marginTop: 14, textAlign: 'left' }}>
                  <AlertCircle size={16} style={{ marginTop:'2px', flexShrink:0 }} />
                  <span>{error}</span>
                </div>
              )}
            </div>
          ) : (
            // Form state
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <p style={{ fontSize:'13px', color:'var(--text-secondary)', marginBottom:4, lineHeight:1.6 }}>
                Enter your account email and we will send you a link to reset your password.
              </p>
              <Input
                label="Email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              {error && (
                <div style={{ fontSize:'13px', color:'var(--red)', background:'var(--red-bg)', padding:'12px', borderRadius:'var(--radius-sm)', display:'flex', gap:'8px', alignItems:'flex-start', border:'1px solid var(--red)' }}>
                  <AlertCircle size={16} style={{ marginTop:'2px', flexShrink:0 }} />
                  <span>{error}</span>
                </div>
              )}
              <Btn type="submit" loading={loading} size="lg" style={{ width:'100%', justifyContent:'center', marginTop:4 }}>
                Send reset link
              </Btn>
            </form>
          )}

          <p style={{ textAlign:'center', marginTop:18, fontSize:'13px', color:'var(--text-secondary)' }}>
            <Link to="/login" style={{ color:'var(--accent)', fontWeight:500 }}>
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
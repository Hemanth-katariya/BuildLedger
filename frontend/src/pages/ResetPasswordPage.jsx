// frontend/src/pages/ResetPasswordPage.jsx
import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { authApi } from '../utils/api'
import { Input, Btn } from '../components/ui'
import { HardHat, AlertCircle } from 'lucide-react'

export default function ResetPasswordPage() {
  const { token }             = useParams()
  const navigate              = useNavigate()
  const [password,  setPassword]  = useState('')
  const [confirm,   setConfirm]   = useState('')
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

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
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:400 }}>

        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:52, height:52, background:'var(--accent)', borderRadius:14, marginBottom:14 }}>
            <HardHat size={26} color="#fff" />
          </div>
          <h1 style={{ fontSize:'26px', fontWeight:700, letterSpacing:'-0.03em' }}>BuildLedger</h1>
          <p style={{ color:'var(--text-secondary)', marginTop:6, fontSize:'14px' }}>Set a new password</p>
        </div>

        <div style={{ background:'var(--surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--border)', padding:'28px', boxShadow:'var(--shadow)' }}>
          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <Input
              label="New password"
              type="password"
              placeholder="At least 6 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm new password"
              type="password"
              placeholder="Repeat the password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              required
            />
            {error && (
              <div style={{ fontSize:'13px', color:'var(--red)', background:'var(--red-bg)', padding:'12px', borderRadius:'var(--radius-sm)', display:'flex', gap:'8px', alignItems:'flex-start', border:'1px solid var(--red)' }}>
                <AlertCircle size={16} style={{ marginTop:'2px', flexShrink:0 }} />
                <span>{error}</span>
              </div>
            )}
            <Btn type="submit" loading={loading} size="lg" style={{ width:'100%', justifyContent:'center', marginTop:4 }}>
              Set new password
            </Btn>
          </form>
        </div>
      </div>
    </div>
  )
}
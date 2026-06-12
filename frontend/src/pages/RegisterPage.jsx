import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Input, Btn } from '../components/ui'
import { HardHat, AlertCircle, Eye, EyeOff } from 'lucide-react'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      await register(form.name, form.email, form.password)
      navigate('/projects')
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Registration failed. Please try again.'
      setError(errorMessage)
      console.error('Registration error:', err)
    } finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:16 }}>
      <div style={{ width:'100%', maxWidth:400 }}>
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:52, height:52, background:'var(--accent)', borderRadius:14, marginBottom:14 }}><HardHat size={26} color="#fff" /></div>
          <h1 style={{ fontSize:'26px', fontWeight:700, letterSpacing:'-0.03em' }}>Create account</h1>
          <p style={{ color:'var(--text-secondary)', marginTop:6, fontSize:'14px' }}>Start tracking your construction expenses</p>
        </div>
        <div style={{ background:'var(--surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--border)', padding:'28px', boxShadow:'var(--shadow)' }}>
          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <Input label="Full name" type="text" placeholder="Your Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            <Input label="Email" type="email" placeholder="abc@example.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            <div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                <label style={{ fontSize:'13px', fontWeight:500, color:'var(--text-secondary)' }}>Password</label>
                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ background:'none', border:'none', cursor:'pointer', padding:0, display:'flex', alignItems:'center' }}>
                  {showPassword ? <EyeOff size={16} color='var(--text-tertiary)' /> : <Eye size={16} color='var(--text-tertiary)' />}
                </button>
              </div>
              <input type={showPassword ? 'text' : 'password'} placeholder="Min 6 characters" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required minLength={6} style={{ width:'100%', padding:'8px 10px', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', fontSize:'13px', fontFamily:'var(--font)', background:'var(--surface)', outline:'none', transition:'border-color 0.2s' }} onFocus={e => e.target.style.borderColor='var(--accent)'} onBlur={e => e.target.style.borderColor='var(--border)'} />
            </div>
            {error && <div style={{ fontSize:'13px', color:'var(--red)', background:'var(--red-bg)', padding:'12px', borderRadius:'var(--radius-sm)', display:'flex', gap:'8px', alignItems:'flex-start', border:'1px solid var(--red)' }}><AlertCircle size={16} style={{ marginTop:'2px', flexShrink:0 }} /><span>{error}</span></div>}
            <Btn type="submit" loading={loading} size="lg" style={{ width:'100%', justifyContent:'center', marginTop:4 }}>Create account</Btn>
          </form>
          <p style={{ textAlign:'center', marginTop:18, fontSize:'13px', color:'var(--text-secondary)' }}>
            Already registered? <Link to="/login" style={{ color:'var(--accent)', fontWeight:500 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
import { X, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { getInitials } from '../../utils/helpers'

export function Btn({ children, variant = 'primary', size = 'md', loading, icon, style: s, ...props }) {
  const base = { display:'inline-flex', alignItems:'center', gap:'6px', fontFamily:'var(--font)', fontWeight:500, cursor:'pointer', border:'none', borderRadius:'var(--radius-sm)', transition:'all 0.15s', whiteSpace:'nowrap', opacity:loading?0.65:1 }
  const sizes = { sm:{padding:'5px 12px',fontSize:'13px'}, md:{padding:'8px 16px',fontSize:'14px'}, lg:{padding:'11px 22px',fontSize:'15px'} }
  const variants = {
    primary: { background:'var(--accent)', color:'#fff' },
    secondary: { background:'var(--surface-2)', color:'var(--text-primary)', border:'1px solid var(--border)' },
    ghost: { background:'transparent', color:'var(--text-secondary)', border:'1px solid var(--border)' },
    danger: { background:'var(--red-bg)', color:'var(--red)', border:'1px solid #f5c6c2' },
  }
  return (
    <button style={{...base, ...sizes[size], ...variants[variant], ...s}} disabled={loading} {...props}>
      {loading ? <Spinner size={14} /> : icon}
      {children}
    </button>
  )
}

export function Input({ label, error, ...props }) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = props.type === 'password'
  
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'5px' }}>
      {label && <label style={{ fontSize:'13px', fontWeight:500, color:'var(--text-secondary)' }}>{label}</label>}
      <div style={{ position:'relative', display:'flex', alignItems:'center' }}>
        <input
          style={{ padding:'8px 12px', paddingRight:isPassword?'40px':'12px', border:`1px solid ${error?'var(--red)':'var(--border)'}`, borderRadius:'var(--radius-sm)', fontSize:'14px', background:'var(--surface)', color:'var(--text-primary)', outline:'none', width:'100%' }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = error ? 'var(--red)' : 'var(--border)'}
          type={isPassword && showPassword ? 'text' : props.type}
          {...(isPassword ? { ...props, type: undefined } : props)}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{ position:'absolute', right:'10px', background:'none', border:'none', cursor:'pointer', color:'var(--text-secondary)', display:'flex', padding:'4px', alignItems:'center', justifyContent:'center' }}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <span style={{ fontSize:'12px', color:'var(--red)' }}>{error}</span>}
    </div>
  )
}

export function Select({ label, error, children, ...props }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'5px' }}>
      {label && <label style={{ fontSize:'13px', fontWeight:500, color:'var(--text-secondary)' }}>{label}</label>}
      <select style={{ padding:'8px 12px', border:`1px solid ${error?'var(--red)':'var(--border)'}`, borderRadius:'var(--radius-sm)', fontSize:'14px', background:'var(--surface)', color:'var(--text-primary)', outline:'none', width:'100%' }} {...props}>
        {children}
      </select>
      {error && <span style={{ fontSize:'12px', color:'var(--red)' }}>{error}</span>}
    </div>
  )
}

export function Textarea({ label, ...props }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'5px' }}>
      {label && <label style={{ fontSize:'13px', fontWeight:500, color:'var(--text-secondary)' }}>{label}</label>}
      <textarea
        style={{ padding:'8px 12px', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', fontSize:'14px', background:'var(--surface)', color:'var(--text-primary)', outline:'none', width:'100%', resize:'vertical', minHeight:80 }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
        {...props}
      />
    </div>
  )
}

export function Modal({ open, onClose, title, children, width = 520 }) {
  if (!open) return null
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.35)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:'16px' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background:'var(--surface)', borderRadius:'var(--radius-lg)', width:'100%', maxWidth:width, boxShadow:'var(--shadow-lg)', maxHeight:'90vh', overflow:'auto' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 22px', borderBottom:'1px solid var(--border)' }}>
          <h2 style={{ fontSize:'16px', fontWeight:600 }}>{title}</h2>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-tertiary)', display:'flex', padding:'4px' }}><X size={18} /></button>
        </div>
        <div style={{ padding:'22px' }}>{children}</div>
      </div>
    </div>
  )
}

export function Badge({ children, color, bg }) {
  return <span style={{ display:'inline-block', padding:'2px 8px', borderRadius:'20px', fontSize:'12px', fontWeight:500, color:color||'var(--text-secondary)', background:bg||'var(--surface-2)' }}>{children}</span>
}

export function Card({ children, style, onClick }) {
  return (
    <div onClick={onClick}
      style={{ background:'var(--surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--border)', padding:'20px', boxShadow:'var(--shadow-sm)', cursor:onClick?'pointer':'default', transition:onClick?'box-shadow 0.15s,border-color 0.15s':undefined, ...style }}
      onMouseEnter={onClick ? e => { e.currentTarget.style.boxShadow='var(--shadow)'; e.currentTarget.style.borderColor='var(--border-strong)' } : undefined}
      onMouseLeave={onClick ? e => { e.currentTarget.style.boxShadow='var(--shadow-sm)'; e.currentTarget.style.borderColor='var(--border)' } : undefined}>
      {children}
    </div>
  )
}

export function Spinner({ size = 20, color = 'var(--accent)' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ animation:'spin 0.7s linear infinite' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2.5" strokeDasharray="28 8" strokeLinecap="round" />
    </svg>
  )
}

export function Avatar({ name, size = 32 }) {
  const colors = ['#c8793a','#7c5cbf','#2d7a4f','#2563a8','#b45309']
  const idx = name?.charCodeAt(0) % colors.length || 0
  return <div style={{ width:size, height:size, borderRadius:'50%', background:colors[idx], display:'flex', alignItems:'center', justifyContent:'center', fontSize:size*0.38, fontWeight:600, color:'#fff', flexShrink:0 }}>{getInitials(name)}</div>
}

export function Empty({ icon, title, subtitle, action }) {
  return (
    <div style={{ textAlign:'center', padding:'48px 24px', color:'var(--text-tertiary)' }}>
      <div style={{ fontSize:40, marginBottom:12 }}>{icon}</div>
      <p style={{ fontWeight:600, color:'var(--text-secondary)', marginBottom:6 }}>{title}</p>
      <p style={{ fontSize:'13px', marginBottom:action?18:0 }}>{subtitle}</p>
      {action}
    </div>
  )
}

export function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:accent?'var(--accent)':'var(--surface)', borderRadius:'var(--radius-lg)', border:`1px solid ${accent?'transparent':'var(--border)'}`, padding:'18px 20px', boxShadow:'var(--shadow-sm)' }}>
      <p style={{ fontSize:'12px', fontWeight:500, color:accent?'rgba(255,255,255,0.75)':'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:6 }}>{label}</p>
      <p style={{ fontSize:'22px', fontWeight:600, color:accent?'#fff':'var(--text-primary)', lineHeight:1.2 }}>{value}</p>
      {sub && <p style={{ fontSize:'12px', color:accent?'rgba(255,255,255,0.65)':'var(--text-tertiary)', marginTop:4 }}>{sub}</p>}
    </div>
  )
}

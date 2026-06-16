import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { CheckCircle2, Mail, LayoutDashboard, Receipt, ArrowRight } from 'lucide-react'

export default function LandingPage() {
  const { user } = useAuth()

  // If already logged in, skip landing page
  if (user) {
    return <Navigate to="/projects" replace />
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Navbar */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '20px 40px', alignItems: 'center', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: 'var(--accent)', color: '#fff', padding: '6px', borderRadius: '8px' }}>
            <LayoutDashboard size={20} />
          </div>
          <span style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-primary)' }}>BuildLedger</span>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Link to="/login" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Login</Link>
          <Link to="/register" style={{ background: 'var(--accent)', color: '#fff', padding: '8px 16px', borderRadius: 'var(--radius)', fontWeight: 600 }}>Get Started</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '48px', fontWeight: '800', maxWidth: '800px', lineHeight: '1.2', color: 'var(--text-primary)', marginBottom: '24px' }}>
          The easiest way to track construction expenses.
        </h1>
        <p style={{ fontSize: '20px', color: 'var(--text-secondary)', maxWidth: '600px', marginBottom: '40px', lineHeight: '1.6' }}>
          Ditch the complicated spreadsheets. BuildLedger helps you manage construction costs with automated receipt parsing and intuitive dashboards.
        </p>
        
        <div style={{ display: 'flex', gap: '16px' }}>
          <Link to="/register" style={{ background: 'var(--text-primary)', color: '#fff', padding: '14px 28px', borderRadius: 'var(--radius-lg)', fontSize: '18px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            Start for free <ArrowRight size={20} />
          </Link>
        </div>

        {/* Features Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px', maxWidth: '1000px', width: '100%', marginTop: '80px' }}>
          
          <div style={{ background: 'var(--surface)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', textAlign: 'left', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ background: 'var(--cat-materials-bg)', color: 'var(--cat-materials)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <Mail size={24} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>Email to Expense</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              Killer feature: Never type an expense manually again. Just forward an email or a receipt photo to your project inbox, and our AI will extract the vendor, amount, and category instantly.
            </p>
          </div>

          <div style={{ background: 'var(--surface)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', textAlign: 'left', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ background: 'var(--cat-equipment-bg)', color: 'var(--cat-equipment)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <LayoutDashboard size={24} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>Beautiful Dashboards</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              Track everything at a glance. Real-time charts for categories, vendors, and monthly trends to keep your project budgets under control.
            </p>
          </div>

          <div style={{ background: 'var(--surface)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', textAlign: 'left', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ background: 'var(--cat-labor-bg)', color: 'var(--cat-labor)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <Receipt size={24} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px' }}>Document Management</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              Store permits, contracts, and invoices alongside your expenses. Find what you need instantly without hunting through old chat threads.
            </p>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer style={{ padding: '40px', textAlign: 'center', color: 'var(--text-tertiary)', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
        <p>&copy; {new Date().getFullYear()} BuildLedger. Built for contractors and builders.</p>
      </footer>
    </div>
  )
}

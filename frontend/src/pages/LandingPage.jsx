import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import {
  HardHat, ArrowRight, Zap, CheckCircle2, Shield,
  BarChart3, FileText, Mail, Users, ArrowUpRight, Lock, DollarSign
} from 'lucide-react'
import { Button } from '@/components/ui'
import heroDashboard from '@/assets/images/hero-dashboard.png'

export default function LandingPage() {
  const { user } = useAuth()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (user) return <Navigate to="/projects" replace />

  return (
<<<<<<< HEAD
    <div className="min-h-screen bg-background">
      {/* ── Navbar ── */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled ? 'glass shadow-sm' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-glow">
              <HardHat size={20} className="text-white" />
=======
    <div className="min-h-screen bg-background text-text-primary selection:bg-accent selection:text-black">
      {/* ── Top Navigation Bar ── */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? 'glass border-b border-white/10 shadow-lg py-3' : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform">
              <HardHat size={22} className="text-black stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-white">BuildLedger</span>
              <span className="text-[10px] uppercase tracking-widest text-text-tertiary font-mono -mt-1">Construction OS</span>
>>>>>>> 10f51c152c1a913c129cc5a5ef25dd263d91f121
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-text-secondary hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="text-sm font-medium text-text-secondary hover:text-white transition-colors">
              Workflow
            </a>
            <a href="#stats" className="text-sm font-medium text-text-secondary hover:text-white transition-colors">
              Scale
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" className="text-text-secondary hover:text-white">
                Log In
              </Button>
            </Link>
            <Link to="/register">
              <Button className="bg-accent hover:bg-accent-dark text-black font-semibold shadow-glow px-5">
                Get Started <ArrowRight size={16} className="ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero Section ── */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden grid-pattern">
        {/* Ambient Backlighting */}
        <div className="absolute top-20 left-1/4 w-[450px] h-[450px] bg-accent/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-60 right-10 w-[350px] h-[350px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Hero Copy */}
            <div className="lg:col-span-6 space-y-8">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-surface border border-white/10 text-xs font-semibold text-accent tracking-wide uppercase">
                <Zap size={14} className="text-accent" />
                <span>AI-Powered Construction Tracker</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
                Build Smarter.{' '}
                <span className="gradient-text block mt-1">Track Every Rupee.</span>
              </h1>

              <p className="text-lg text-text-secondary max-w-xl leading-relaxed">
                Replace cluttered spreadsheets with an architectural expense ledger. Automated receipt OCR parsing, live budget analytics, and team collaboration—built for builders, individual owners, and construction teams.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link to="/register">
                  <Button size="lg" className="w-full sm:w-auto bg-accent hover:bg-accent-dark text-black font-bold px-8 h-12 shadow-glow text-base">
                    Start Tracking Free <ArrowRight size={18} className="ml-2" />
                  </Button>
                </Link>
                <a href="#how-it-works" className="w-full sm:w-auto">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto border-white/15 hover:bg-surface text-white h-12 px-7 text-base">
                    See How It Works
                  </Button>
                </a>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-6 border-t border-white/10">
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <CheckCircle2 size={16} className="text-success" />
                  <span>Free Forever Plan</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <CheckCircle2 size={16} className="text-success" />
                  <span>No Credit Card Needed</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <Shield size={16} className="text-accent" />
                  <span>Bank-Grade Security</span>
                </div>
              </div>
            </div>

            {/* Right Hero Preview Card */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl p-2.5 bg-gradient-to-b from-white/15 to-white/5 border border-white/10 shadow-2xl">
                <div className="rounded-xl overflow-hidden bg-surface border border-white/10 relative">
                  <div className="flex items-center justify-between px-4 py-3 bg-surface-2 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-danger/70" />
                      <div className="w-3 h-3 rounded-full bg-warning/70" />
                      <div className="w-3 h-3 rounded-full bg-success/70" />
                    </div>
                    <span className="text-xs font-mono text-text-tertiary">app.buildledger.in/projects/metro-tower</span>
                    <div className="w-16" />
                  </div>
                  <img
                    src={heroDashboard}
                    alt="BuildLedger Dashboard Interface"
                    className="w-full h-auto block"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Key Metrics & Scale Section ── */}
      <section id="stats" className="py-16 border-y border-white/10 bg-surface/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: 'Capital Tracked', value: '₹50 Cr+', desc: 'Across active Indian sites' },
              { label: 'Active Projects', value: '500+', desc: 'Commercial & residential' },
              { label: 'Invoices Parsed', value: '10,000+', desc: 'Via AI receipt OCR' },
              { label: 'Budget Accuracy', value: '99.4%', desc: 'Real-time variance alerts' },
            ].map((stat, idx) => (
              <div
                key={idx}
                className="bg-surface border border-white/10 rounded-2xl p-6 flex flex-col justify-between hover:border-white/20 transition-colors"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary mb-2">
                    {stat.label}
                  </p>
                  <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                    {stat.value}
                  </p>
                </div>
                <p className="text-xs text-text-secondary mt-3 font-mono">
                  {stat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section id="features" className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
              Comprehensive Financial Control
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Everything required to run sites on budget
            </h2>
            <p className="text-base sm:text-lg text-text-secondary">
              Every feature designed from the ground up for builders, individual owners, site engineers, and project accountants.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Mail,
                title: 'Instant Email Receipt OCR',
                desc: 'Forward material vendor invoices directly to your project inbox. AI automatically extracts line items, quantities, GST, and totals.',
                badge: 'Automated Input'
              },
              {
                icon: BarChart3,
                title: 'Real-Time Cost vs. Budget',
                desc: 'Monitor labor, steel, concrete, and equipment spend against allocated budgets. Receive automatic alerts before overruns occur.',
                badge: 'Live Analytics'
              },
              {
                icon: FileText,
                title: 'Site Vault & Permits',
                desc: 'Store architectural blueprints, vendor contracts, vendor receipts, and municipal permits in one searchable repository.',
                badge: 'Document Vault'
              },
              {
                icon: Users,
                title: 'Multi-Role Collaboration',
                desc: 'Assign site managers to upload daily labor sheets while keeping financial controls restricted to project directors.',
                badge: 'Team Access'
              },
              {
                icon: Lock,
                title: 'Bank-Grade Audit Trail',
                desc: 'Every transaction change, receipt upload, and approval timestamp is recorded in an immutable project audit ledger.',
                badge: '100% Traceable'
              },
              {
                icon: DollarSign,
                title: 'One-Click CSV & Excel Export',
                desc: 'Export clean, audit-ready expense tables formatted specifically for chartered accountants and statutory compliance.',
                badge: 'CA Ready'
              },
            ].map((f, i) => (
              <div
                key={i}
                className="group bg-surface border border-white/10 rounded-2xl p-8 flex flex-col justify-between hover:border-accent/40 transition-all duration-300 shadow-lg hover:shadow-glow/10"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-surface-2 border border-white/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-black transition-colors">
                      <f.icon size={22} />
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-text-tertiary px-3 py-1 rounded-full bg-surface-2 border border-white/5">
                      {f.badge}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white group-hover:text-accent transition-colors">
                    {f.title}
                  </h3>

                  <p className="text-sm text-text-secondary leading-relaxed">
                    {f.desc}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-white/5 flex items-center gap-1 text-xs font-semibold text-accent opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Explore Feature</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3 Simple Steps Section ── */}
      <section id="how-it-works" className="py-24 border-t border-white/10 bg-surface/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
              Zero Training Required
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Get up and running in under 2 minutes
            </h2>
            <p className="text-base sm:text-lg text-text-secondary">
              No complex ERP installations or manual spreadsheet setups.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Create Your Site Ledger',
                desc: 'Enter your construction project name, location, total estimated capital, and team members.'
              },
              {
                step: '02',
                title: 'Log or Forward Receipts',
                desc: 'Upload invoices from your phone or let site supervisors email receipts directly for AI extraction.'
              },
              {
                step: '03',
                title: 'Track Variance & Save',
                desc: 'Review live category breakdowns, compare planned vs. actual costs, and eliminate budget leaks.'
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="relative bg-surface border border-white/10 rounded-2xl p-8 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-mono font-bold text-accent">
                      {item.step}
                    </span>
                    <span className="w-8 h-px bg-white/10" />
                  </div>

                  <h3 className="text-xl font-bold text-white">
                    {item.title}
                  </h3>

                  <p className="text-sm text-text-secondary leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="relative rounded-3xl p-10 sm:p-14 bg-gradient-to-r from-surface to-surface-2 border border-white/15 overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-accent/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-2xl space-y-6">
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Ready to take complete control of your construction budgets?
              </h2>
              <p className="text-base text-text-secondary">
                Join hundreds of builders, individual owners, and site engineers across India saving time and money with BuildLedger.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/register">
                  <Button size="lg" className="bg-accent hover:bg-accent-dark text-black font-bold px-8 h-12 shadow-glow">
                    Get Started Free <ArrowRight size={18} className="ml-2" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg" className="border-white/20 hover:bg-white/5 text-white h-12 px-7">
                    Existing User Log In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/10 bg-surface py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <HardHat size={18} className="text-black stroke-[2.5]" />
            </div>
            <span className="font-bold text-white">BuildLedger</span>
            <span className="text-xs text-text-tertiary">© 2026 BuildLedger Technologies.</span>
          </div>

          <div className="flex items-center gap-8 text-sm text-text-secondary">
            <Link to="/login" className="hover:text-white transition-colors">Login</Link>
            <Link to="/register" className="hover:text-white transition-colors">Sign Up</Link>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">Workflow</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

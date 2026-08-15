import { useState, useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import {
  HardHat, Mail, LayoutDashboard, FileText, ArrowRight, CheckCircle2,
  Zap, Shield, BarChart3, Users, ChevronRight
} from 'lucide-react'
import { Button } from '@/components/ui'
import heroDashboard from '@/assets/images/hero-dashboard.png'

/* ── Animated Counter ── */
function AnimatedCounter({ target, suffix = '', prefix = '' }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (!inView) return
    let start = 0
    const duration = 2000
    const step = target / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= target) { setCount(target); clearInterval(timer) }
      else setCount(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [inView, target])

  return <span ref={ref}>{prefix}{count.toLocaleString('en-IN')}{suffix}</span>
}

/* ── Stagger animation variants ── */
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.15 } }
}
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
}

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
    <div className="min-h-screen bg-background">
      {/* ── Navbar ── */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled ? 'glass shadow-sm' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-glow">
              <HardHat size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold text-text-primary tracking-tight">BuildLedger</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">How it works</a>
            <a href="#stats" className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">Results</a>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">Login</Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started <ArrowRight size={14} /></Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section className="relative pt-32 pb-20 overflow-hidden grid-pattern">
        {/* Background glow */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left content */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="space-y-8"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20">
                <Zap size={14} className="text-accent" />
                <span className="text-sm font-medium text-accent">AI-Powered Expense Tracking</span>
              </div>

              <h1 className="text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight text-text-primary">
                Build Smarter.{' '}
                <span className="gradient-text">Track Every Rupee.</span>
              </h1>

              <p className="text-lg text-text-secondary max-w-lg leading-relaxed">
                Ditch the complicated spreadsheets. BuildLedger helps you manage construction costs with
                automated receipt parsing and intuitive dashboards.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/register">
                  <Button size="xl" className="shadow-glow">
                    Start for free <ArrowRight size={18} />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="outline" size="xl">
                    See how it works
                  </Button>
                </a>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <CheckCircle2 size={16} className="text-success" />
                  Free forever plan
                </div>
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <CheckCircle2 size={16} className="text-success" />
                  No credit card needed
                </div>
              </div>
            </motion.div>

            {/* Right: Dashboard mockup */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
              className="relative hidden lg:block"
            >
              <div className="animate-float">
                <img
                  src={heroDashboard}
                  alt="BuildLedger Dashboard Preview"
                  className="w-full rounded-2xl shadow-xl border border-border/50"
                />
              </div>
              {/* Floating stat card */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="absolute -bottom-6 -left-6 glass rounded-xl p-4 border border-border shadow-lg"
              >
                <p className="text-xs text-text-secondary font-medium">Total Tracked</p>
                <p className="text-2xl font-bold text-accent">₹50 Cr+</p>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Trusted By ── */}
      <section className="py-12 border-y border-border bg-surface">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <p className="text-sm font-medium text-text-tertiary tracking-wide uppercase">
            Trusted by 500+ contractors and builders across India
          </p>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 bg-background">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl lg:text-4xl font-bold text-text-primary mb-4">
              Everything you need to{' '}
              <span className="gradient-text">manage costs</span>
            </h2>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              From AI-powered receipt scanning to real-time analytics — BuildLedger gives you complete control over your construction finances.
            </p>
          </motion.div>

          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid md:grid-cols-3 gap-8"
          >
            {[
              {
                icon: Mail,
                color: 'bg-cat-materials-bg text-cat-materials',
                title: 'Email to Expense',
                desc: 'Never type an expense manually again. Forward an email or receipt photo, and our AI extracts vendor, amount, and category instantly.',
              },
              {
                icon: LayoutDashboard,
                color: 'bg-cat-equipment-bg text-cat-equipment',
                title: 'Beautiful Dashboards',
                desc: 'Track everything at a glance. Real-time charts for categories, vendors, and monthly trends to keep your budgets under control.',
              },
              {
                icon: FileText,
                color: 'bg-cat-labor-bg text-cat-labor',
                title: 'Document Management',
                desc: 'Store permits, contracts, and invoices alongside your expenses. Find what you need instantly without hunting through chats.',
              },
            ].map((f, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="group relative bg-surface rounded-2xl border border-border p-8 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:border-accent/20 gradient-border"
              >
                <div className={`w-14 h-14 rounded-xl ${f.color} flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-110`}>
                  <f.icon size={26} />
                </div>
                <h3 className="text-xl font-bold text-text-primary mb-3">{f.title}</h3>
                <p className="text-text-secondary leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="how-it-works" className="py-24 bg-surface border-y border-border">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl lg:text-4xl font-bold text-text-primary mb-4">
              Get started in <span className="gradient-text">3 simple steps</span>
            </h2>
            <p className="text-lg text-text-secondary">Up and running in under 2 minutes.</p>
          </motion.div>

          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="space-y-0"
          >
            {[
              { step: '01', title: 'Create a Project', desc: 'Set up your construction project with a name, location, and budget in seconds.' },
              { step: '02', title: 'Add Expenses', desc: 'Log expenses manually or just forward email receipts to your unique project inbox.' },
              { step: '03', title: 'Track & Optimize', desc: 'View real-time analytics, category breakdowns, and budget alerts to stay on track.' },
            ].map((s, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="flex items-start gap-6 py-8 border-b border-border last:border-0"
              >
                <div className="shrink-0 w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center">
                  <span className="text-lg font-bold text-accent">{s.step}</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-text-primary mb-2">{s.title}</h3>
                  <p className="text-text-secondary leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section id="stats" className="py-24 bg-background">
        <div className="max-w-5xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center"
          >
            <div>
              <p className="text-5xl font-extrabold gradient-text mb-2">
                <AnimatedCounter target={50} prefix="₹" suffix=" Cr+" />
              </p>
              <p className="text-text-secondary font-medium">Expenses Tracked</p>
            </div>
            <div>
              <p className="text-5xl font-extrabold gradient-text mb-2">
                <AnimatedCounter target={500} suffix="+" />
              </p>
              <p className="text-text-secondary font-medium">Active Projects</p>
            </div>
            <div>
              <p className="text-5xl font-extrabold gradient-text mb-2">
                <AnimatedCounter target={2000} suffix="+" />
              </p>
              <p className="text-text-secondary font-medium">Expenses Logged</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-accent/10 to-accent/5" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/10 rounded-full blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative max-w-3xl mx-auto px-6 text-center"
        >
          <h2 className="text-3xl lg:text-4xl font-bold text-text-primary mb-4">
            Ready to take control of your construction costs?
          </h2>
          <p className="text-lg text-text-secondary mb-8 max-w-xl mx-auto">
            Join hundreds of contractors who are saving time and money with BuildLedger.
          </p>
          <Link to="/register">
            <Button size="xl" className="shadow-glow-lg">
              Get Started Free <ArrowRight size={18} />
            </Button>
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-surface border-t border-border py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                  <HardHat size={16} className="text-white" />
                </div>
                <span className="text-lg font-bold text-text-primary">BuildLedger</span>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">
                The smartest way to track and manage construction expenses.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-text-primary mb-4 uppercase tracking-wider">Product</h4>
              <ul className="space-y-2.5">
                <li><a href="#features" className="text-sm text-text-secondary hover:text-accent transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="text-sm text-text-secondary hover:text-accent transition-colors">How it works</a></li>
                <li><a href="#stats" className="text-sm text-text-secondary hover:text-accent transition-colors">Results</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-text-primary mb-4 uppercase tracking-wider">Company</h4>
              <ul className="space-y-2.5">
                <li><a href="#" className="text-sm text-text-secondary hover:text-accent transition-colors">About</a></li>
                <li><a href="#" className="text-sm text-text-secondary hover:text-accent transition-colors">Blog</a></li>
                <li><a href="#" className="text-sm text-text-secondary hover:text-accent transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-text-primary mb-4 uppercase tracking-wider">Legal</h4>
              <ul className="space-y-2.5">
                <li><a href="#" className="text-sm text-text-secondary hover:text-accent transition-colors">Privacy</a></li>
                <li><a href="#" className="text-sm text-text-secondary hover:text-accent transition-colors">Terms</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-text-tertiary">
              &copy; {new Date().getFullYear()} BuildLedger. Built for contractors and builders.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

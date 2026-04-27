'use client'

import React, { useRef } from 'react'
import Link from 'next/link'
import { motion, useInView } from 'framer-motion'
import {
  FileSearch,
  GitBranch,
  Lightbulb,
  MessageSquare,
  FileText,
  CheckCircle2,
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  Zap,
  BarChart3,
  Search,
  AlertCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ModeToggle } from '@/components/mode-toggle'
import { MagicCard } from '@/components/magicui/magic-card'
import { CardSpotlight } from '@/components/aceternity/card-spotlight'

// ─── Animation helpers ───────────────────────────────────────────────────────

function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ─── Navbar ──────────────────────────────────────────────────────────────────

function Navbar() {
  const [scrolled, setScrolled] = React.useState(false)
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-background/80 backdrop-blur-xl border-b border-border shadow-sm py-3'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-12">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-black text-sm group-hover:rotate-6 transition-transform">
                I
              </div>
              <span className="text-xl font-bold tracking-tight text-foreground uppercase tracking-[0.1em]">Inquest</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              {['How it works', 'The Report', 'Why Agent?'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(/ /g, '-')}`}
                  className="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
                >
                  {item}
                </a>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ModeToggle />
            <Link href="/auth">
              <Button variant="outline" className="hidden md:flex rounded-none border-2 font-bold uppercase tracking-widest text-[10px] h-9 px-6 border-foreground/10 hover:border-primary hover:text-primary transition-all">
                Log In
              </Button>
            </Link>
            <button
              onClick={() => setOpen(!open)}
              className="md:hidden text-foreground"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      {open && (
        <div className="fixed inset-0 z-40 bg-background pt-24 px-6 md:hidden">
          <div className="flex flex-col gap-6">
            {['How it works', 'The Report', 'Why Agent?'].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(/ /g, '-')}`}
                onClick={() => setOpen(false)}
                className="text-2xl font-black uppercase tracking-tight text-foreground"
              >
                {item}
              </a>
            ))}
            <Link href="/auth" onClick={() => setOpen(false)}>
              <Button className="w-full h-14 rounded-none text-sm font-bold uppercase tracking-widest">
                Log In
              </Button>
            </Link>
          </div>
        </div>
      )}
    </>
  )
}

// ─── Hero Section ────────────────────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="pt-32 pb-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start gap-12 mb-20">
          <FadeUp className="max-w-2xl">
            <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[0.95] text-foreground uppercase">
              Decode Your <br />
              Project's DNA <br />
              with <span className="text-primary italic">Inquest</span>
            </h1>
          </FadeUp>
          <FadeUp delay={0.2} className="max-w-md md:pt-4">
            <p className="text-lg text-muted-foreground font-medium leading-relaxed mb-8">
              Every failure is an opportunity for forensic analysis. Our AI agent audits your codebase to find exactly where things went south.
            </p>
            <Link href="/auth">
              <Button className="rounded-none h-14 px-10 text-sm font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:shadow-primary/30 transition-all">
                Start Investigation
              </Button>
            </Link>
          </FadeUp>
        </div>

        <FadeUp delay={0.4} className="relative w-full aspect-[21/9] rounded-none overflow-hidden border border-border shadow-2xl">
          <img 
            src="/landing-hero.png" 
            alt="Forensic Analysis UI" 
            className="w-full h-full object-cover grayscale-[0.5] hover:grayscale-0 transition-all duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Section 2: The Problem ───────────────────────────────────────────────────

const painPoints = [
  {
    title: "You blamed the timeline.",
    body: "But shipping later wouldn't have saved it. The problem existed long before the deadline.",
  },
  {
    title: "You blamed the team.",
    body: "But the people weren't wrong. The decisions were wrong. And most of those were yours.",
  },
  {
    title: "You blamed the market.",
    body: "But the market didn't care — because you never truly understood what problem you were solving.",
  },
  {
    title: "The real cause is buried in week one.",
    body: "In the architecture decision you made at 11pm. The scope you agreed to but knew was wrong.",
  },
]

function ProblemSection() {
  return (
    <section className="relative py-32 px-6">
      <div className="max-w-7xl mx-auto">
        <FadeUp className="text-center mb-20">
          <p className="font-mono text-primary text-xs mb-4 uppercase tracking-[0.2em]">[ EVIDENCE_GATHERING ]</p>
          <h2 className="text-4xl md:text-6xl font-black tracking-tight text-foreground uppercase leading-none">
            The Uncomfortable <br /> Truth.
          </h2>
        </FadeUp>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {painPoints.map((point, i) => (
            <FadeUp key={point.title} delay={i * 0.1}>
              <MagicCard
                className="border border-border/40 h-full rounded-none"
                gradientColor="var(--primary)"
                gradientOpacity={0.1}
              >
                <div className="p-10">
                  <p className="text-xl font-bold text-foreground mb-4 uppercase tracking-tight">{point.title}</p>
                  <p className="text-muted-foreground font-medium leading-relaxed">{point.body}</p>
                </div>
              </MagicCard>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Process Section ─────────────────────────────────────────────────────────

function ProcessSection() {
  return (
    <section id="how-it-works" className="py-32 px-6 bg-foreground text-background">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-20">
        <FadeUp className="flex-1 w-full relative aspect-square md:aspect-[4/3] rounded-none overflow-hidden">
          <img 
            src="/vision.png" 
            alt="Forensic Map" 
            className="w-full h-full object-cover opacity-80"
          />
        </FadeUp>
        <FadeUp delay={0.2} className="flex-1 space-y-12">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight uppercase">
            The Path to <br />
            Absolute Truth
          </h2>
          <div className="space-y-8">
            {[
              { t: 'Ingest Data', d: 'Securely scan codebases and documentation for anomalies.' },
              { t: 'Isolate Variables', d: 'Discard market noise to focus on architectural decisions.' },
              { t: 'Confirm Evidence', d: 'Validate hypotheses through structured human input.' },
              { t: 'Final Verdict', d: 'Generate a professional post-mortem for stakeholders.' }
            ].map((item, i) => (
              <div key={i} className="flex gap-6 group">
                <span className="text-primary font-black text-2xl opacity-40 group-hover:opacity-100 transition-opacity">0{i+1}</span>
                <div>
                  <h4 className="text-xl font-bold uppercase tracking-tight mb-2">{item.t}</h4>
                  <p className="text-background/60 font-medium">{item.d}</p>
                </div>
              </div>
            ))}
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Section: Agent vs Chatbot (Why Inquest?) ───────────────────────────────────

const comparisons = [
  { chatbot: 'Waits for your questions', inquest: 'Forms its own hypotheses first' },
  { chatbot: 'Answers what you ask', inquest: 'Decides what to investigate next' },
  { chatbot: 'Forgets everything between sessions', inquest: 'Maintains belief state across interview' },
  { chatbot: 'You decide when to stop', inquest: 'Agent terminates when confident' },
  { chatbot: 'No tool use', inquest: 'Reads your entire codebase autonomously' },
]

function AgentSection() {
  return (
    <section id="why-agent?" className="relative py-32 px-6 bg-muted/10">
      <div className="max-w-7xl mx-auto">
        <FadeUp className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-black tracking-tight text-foreground uppercase leading-none">
            This isn't a <br /> chatbot.
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto mt-6 font-medium">
            Inquest is an autonomous agent. Here's exactly how it differs from generic LLM tools.
          </p>
        </FadeUp>

        <FadeUp delay={0.15}>
          <div className="rounded-none border border-border/50 overflow-hidden bg-background shadow-2xl">
            {/* Header row */}
            <div className="grid grid-cols-2 divide-x divide-border">
              <div className="px-8 py-6 bg-muted/50">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
                  Generic Chatbot
                </p>
              </div>
              <div className="px-8 py-6 bg-primary/5">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">
                  Inquest Agent
                </p>
              </div>
            </div>

            {/* Comparison rows */}
            {comparisons.map((row, i) => (
              <div
                key={row.chatbot}
                className={`grid grid-cols-2 divide-x divide-border border-t border-border/50 ${
                  i % 2 === 0 ? 'bg-background' : 'bg-muted/5'
                }`}
              >
                <div className="px-8 py-6 flex items-center gap-4">
                  <span className="w-1.5 h-1.5 rounded-none bg-muted-foreground/30 flex-shrink-0" />
                  <span className="text-sm text-muted-foreground font-medium">{row.chatbot}</span>
                </div>
                <div className="px-8 py-6 flex items-center gap-4">
                  <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="text-sm text-foreground font-bold">{row.inquest}</span>
                </div>
              </div>
            ))}
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Section: Report Preview ────────────────────────────────────────────────

function ReportSection() {
  return (
    <section id="the-report" className="relative py-32 px-6 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <FadeUp className="text-center mb-16">
          <p className="text-primary text-[10px] font-black uppercase tracking-[0.3em] mb-4">
            [ CASE_FILE_OUTPUT ]
          </p>
          <h2 className="text-4xl md:text-6xl font-black tracking-tight text-foreground uppercase leading-none">
            The Forensic <br /> Report.
          </h2>
        </FadeUp>

        <div className="flex flex-col md:flex-row items-center gap-20">
          <FadeUp className="flex-1 space-y-8">
            <h3 className="text-3xl font-black uppercase tracking-tight">Dynamic Analysis</h3>
            <p className="text-lg text-muted-foreground font-medium leading-relaxed">
              Stop generating static PDFs. Our reporting interface is alive, updating as you provide more evidence.
            </p>
            <ul className="space-y-4 pt-4">
              {['Hypothesis belief tracking', 'Contextual code deep-links', 'Visual confidence scoring'].map(item => (
                <li key={item} className="flex items-center gap-3 text-xs font-black uppercase tracking-widest">
                  <CheckCircle2 className="h-5 w-5 text-primary" /> {item}
                </li>
              ))}
            </ul>
          </FadeUp>
          <FadeUp delay={0.2} className="flex-[1.5] w-full">
            <CardSpotlight className="bg-card border border-border shadow-2xl p-8" color="rgba(var(--primary-rgb),0.1)" radius={400}>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/80">
                    Case #774-MOMENTUM
                  </span>
                  <h3 className="text-xl font-black text-foreground mt-1 uppercase">
                    Momentum Productivity App
                  </h3>
                </div>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20">
                  <span className="w-1.5 h-1.5 bg-primary" />
                  <span className="text-[10px] font-black text-primary uppercase">High Confidence</span>
                </div>
              </div>

              <div className="mb-8 border-l-2 border-primary/20 pl-6">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
                  Forensic Root Cause
                </h4>
                <p className="text-sm text-foreground leading-relaxed font-medium italic">
                  "You built the engine before you knew anyone needed to ride. The ActivityFeedEngine tracked 47 different user actions before anyone confirmed that users wanted a feed."
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-500/5 border border-emerald-500/20">
                  <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-1">Recovered Assets</p>
                  <p className="text-xs font-bold">Real-time sync arch</p>
                </div>
                <div className="p-4 bg-primary/5 border border-primary/10">
                  <p className="text-[9px] font-black text-primary uppercase tracking-widest mb-1">Blame Vector</p>
                  <p className="text-xs font-bold">Over-engineering</p>
                </div>
              </div>
            </CardSpotlight>
          </FadeUp>
        </div>
      </div>
    </section>
  )
}

// ─── Closing CTA ─────────────────────────────────────────────────────────────

function ClosingSection() {
  return (
    <section className="relative py-40 px-6 bg-foreground text-background">
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <FadeUp>
          <h2 className="text-4xl md:text-8xl font-black tracking-tight text-background uppercase leading-[0.9] mb-12">
            Find the <span className="text-primary italic">Truth</span> <br />
            Behind the Failure.
          </h2>
        </FadeUp>

        <FadeUp delay={0.15}>
          <div className="flex flex-col items-center gap-8">
            <Link href="/auth">
              <Button className="h-20 px-12 rounded-none bg-primary text-background font-black text-xl uppercase tracking-[0.3em] hover:scale-105 transition-transform shadow-2xl shadow-primary/40">
                Begin Autopsy
              </Button>
            </Link>
            <p className="text-xs text-background/30 font-black uppercase tracking-[0.3em]">
              Start your first investigation in 60 seconds
            </p>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="py-12 px-6 border-t border-border/10 bg-background">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/50">
          Inquest Labs © 2026
        </span>
        <div className="flex gap-10">
          {['Privacy', 'Legal', 'Twitter', 'Github'].map(item => (
            <a key={item} href="#" className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/50 hover:text-primary transition-colors">
              {item}
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}

// ─── Root export ─────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-primary selection:text-white">
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <ProcessSection />
      <AgentSection />
      <ReportSection />
      <ClosingSection />
      <Footer />
    </div>
  )
}

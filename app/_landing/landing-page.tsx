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
} from 'lucide-react'
import { BackgroundBeams } from '@/components/aceternity/background-beams'
import { CardSpotlight } from '@/components/aceternity/card-spotlight'
import { MagicCard } from '@/components/magicui/magic-card'
import { Particles } from '@/components/magicui/particles'
import { AnimatedGradientText } from '@/components/magicui/animated-gradient-text'
import { ModeToggle } from '@/components/mode-toggle'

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
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-background/80 backdrop-blur-xl border-b border-border/50 shadow-sm'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-black tracking-tight">
            <span className="text-foreground">In</span>
            <span className="text-primary">quest</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a
              href="#how-it-works"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              How it works
            </a>
            <a
              href="#the-report"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              The report
            </a>
            <ModeToggle />
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20"
            >
              Start your autopsy <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile drawer */}
      <motion.div
        initial={false}
        animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed top-16 left-0 right-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 overflow-hidden"
      >
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col gap-4">
          <a
            href="#how-it-works"
            onClick={() => setOpen(false)}
            className="text-muted-foreground hover:text-foreground transition-colors py-2"
          >
            How it works
          </a>
          <a
            href="#the-report"
            onClick={() => setOpen(false)}
            className="text-muted-foreground hover:text-foreground transition-colors py-2"
          >
            The report
          </a>
          <Link
            href="/auth"
            onClick={() => setOpen(false)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-none bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity"
          >
            Start your autopsy <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.div>
    </>
  )
}

// ─── Section 1: Hero ─────────────────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-background text-center px-6 pt-16">
      <BackgroundBeams className="opacity-60" />

      {/* Radial vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,transparent_60%,var(--background)_100%)] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-4xl mx-auto">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-none border border-primary/30 bg-primary/10 text-primary text-xs font-bold uppercase tracking-[0.18em]">
            <span className="inline-block w-1.5 h-1.5 rounded-none bg-primary animate-pulse" />
            AI post-mortem agent
          </span>
        </motion.div>

        {/* Headline */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="flex flex-col items-center gap-0"
        >
          <h1 className="text-[clamp(4rem,12vw,9rem)] font-black tracking-tight leading-none font-heading uppercase">
            <span className="text-foreground">In</span>
            <AnimatedGradientText className="text-[clamp(4rem,12vw,9rem)] font-black leading-none tracking-tight font-heading uppercase">
              quest
            </AnimatedGradientText>
          </h1>
          <p className="mt-4 text-lg md:text-xl text-muted-foreground font-mono tracking-tight max-w-lg border-y border-border/50 py-2">
            [ FORENSIC ANALYSIS FOR FAILED PROJECTS ]
          </p>
        </motion.div>

        {/* Description */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="text-muted-foreground/70 text-sm md:text-base max-w-xl leading-relaxed"
        >
          An AI detective agent that reads your codebase, interviews you like a forensic
          investigator, and writes the post-mortem you were too honest to write yourself.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.65 }}
          className="flex flex-col sm:flex-row items-center gap-4"
        >
          <Link href="/auth">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="relative inline-flex items-center gap-2 px-8 py-4 rounded-none bg-primary text-primary-foreground font-bold text-sm overflow-hidden shadow-2xl shadow-primary/30 group"
            >
              <span className="relative z-10">Start your autopsy</span>
              <ArrowRight className="relative z-10 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              {/* shimmer overlay */}
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            </motion.button>
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 px-6 py-4 rounded-none border border-border/60 text-sm text-muted-foreground hover:text-foreground hover:border-border transition-all"
          >
            See how it works
          </a>
        </motion.div>

        {/* Micro-stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.85 }}
          className="flex items-center gap-3 text-xs text-muted-foreground/50 uppercase tracking-widest pt-2"
        >
          <span>3 hypotheses formed</span>
          <span className="w-1 h-1 rounded-none bg-border" />
          <span>5 targeted questions</span>
          <span className="w-1 h-1 rounded-none bg-border" />
          <span>1 honest conclusion</span>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.6 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
          className="w-px h-8 bg-gradient-to-b from-border/60 to-transparent"
        />
      </motion.div>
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
      <div className="max-w-5xl mx-auto">
        <FadeUp className="text-center mb-20">
          <p className="font-mono text-primary text-xs mb-2">[ EVIDENCE_GATHERING ]</p>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight text-foreground mb-4 font-heading uppercase">
            The uncomfortable truth.
          </h2>
        </FadeUp>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {painPoints.map((point, i) => (
            <FadeUp key={point.title} delay={i * 0.1}>
              <MagicCard
                className="border border-border/40 h-full"
                gradientColor="var(--primary)"
                gradientOpacity={0.1}
              >
                <div className="p-7">
                  <p className="text-base font-bold text-foreground mb-2">{point.title}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{point.body}</p>
                </div>
              </MagicCard>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Section 3: How it works ──────────────────────────────────────────────────

const steps = [
  {
    icon: FileText,
    title: 'You describe the failure',
    body: 'Tell Inquest what you were building and what happened. Paste your GitHub repo URL if you have one. Nothing is sanitised away.',
  },
  {
    icon: FileSearch,
    title: 'The agent reads your codebase',
    body: 'Inquest autonomously ingests your entire repo — file by file — before asking a single question. It finds the evidence first.',
  },
  {
    icon: Lightbulb,
    title: 'Three hypotheses form',
    body: 'Each citing a specific filename or code pattern as evidence. With a confidence rating: LOW, MEDIUM, or HIGH. Not vibes — references.',
  },
  {
    icon: MessageSquare,
    title: 'The detective interview',
    body: 'One targeted question at a time — not generic, specific to what it found. Your answers update its beliefs in real time. It decides when it knows enough.',
  },
  {
    icon: GitBranch,
    title: 'The post-mortem',
    body: 'Root causes. What survived. What to carry forward. And one honest sentence about what the project was really about — underneath all the technical reasons.',
  },
]

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative py-32 px-6">
      {/* Subtle grid texture */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.03] pointer-events-none" />

      <div className="max-w-4xl mx-auto relative">
        <FadeUp className="text-center mb-20">
          <p className="text-primary text-xs font-mono mb-4">
            [ INVESTIGATION_PROTOCOL ]
          </p>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight text-foreground mb-4 font-heading uppercase">
            Execution Flow
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto font-mono text-sm">
            Autonomous agent workflow. Zero manual interview scripts.
          </p>
        </FadeUp>

        <div className="relative">
          {/* Vertical connector line */}
          <div className="absolute left-[28px] top-12 bottom-12 w-px bg-gradient-to-b from-primary/40 via-border/30 to-transparent hidden md:block" />

          <div className="flex flex-col gap-10">
            {steps.map((step, i) => {
              const Icon = step.icon
              return (
                <FadeUp key={step.title} delay={i * 0.1}>
                  <div className="flex gap-6 group">
                    {/* Icon bubble */}
                    <div className="flex-shrink-0 relative">
                      <div className="w-14 h-14 rounded-none border border-border/50 bg-card flex items-center justify-center group-hover:border-primary/40 group-hover:bg-primary/5 transition-all duration-300">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-none bg-primary text-primary-foreground text-[10px] font-black flex items-center justify-center">
                        {i + 1}
                      </span>
                    </div>
                    {/* Content */}
                    <div className="flex-1 pt-1">
                      <h3 className="text-base font-bold text-foreground mb-2">{step.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{step.body}</p>
                    </div>
                  </div>
                </FadeUp>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Section 4: Agent argument (comparison) ───────────────────────────────────

const comparisons = [
  { chatbot: 'Waits for your questions', inquest: 'Forms its own hypotheses first' },
  { chatbot: 'Answers what you ask', inquest: 'Decides what to investigate next' },
  { chatbot: 'Forgets everything between sessions', inquest: 'Maintains belief state across interview' },
  { chatbot: 'You decide when to stop', inquest: 'Agent terminates when confident' },
  { chatbot: 'No tool use', inquest: 'Reads your entire codebase autonomously' },
]

function AgentSection() {
  return (
    <section className="relative py-32 px-6 bg-muted/20">
      <div className="max-w-5xl mx-auto">
        <FadeUp className="text-center mb-20">
          <h2 className="text-3xl md:text-5xl font-black tracking-tight text-foreground mb-4">
            This isn't a chatbot.
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Inquest is an autonomous agent. Here's exactly how it's different.
          </p>
        </FadeUp>

        <FadeUp delay={0.15}>
          <div className="rounded-none border border-border/50 overflow-hidden">
            {/* Header row */}
            <div className="grid grid-cols-2 divide-x divide-border/50">
              <div className="px-6 py-4 bg-muted/30">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Generic chatbot
                </p>
              </div>
              <div className="px-6 py-4 bg-primary/5">
                <p className="text-xs font-bold uppercase tracking-widest text-primary">
                  Inquest agent
                </p>
              </div>
            </div>

            {/* Comparison rows */}
            {comparisons.map((row, i) => (
              <div
                key={row.chatbot}
                className={`grid grid-cols-2 divide-x divide-border/50 border-t border-border/30 ${
                  i % 2 === 0 ? 'bg-background' : 'bg-muted/10'
                }`}
              >
                <div className="px-6 py-5 flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-none bg-muted-foreground/40 flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">{row.chatbot}</span>
                </div>
                <div className="px-6 py-5 flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                  <span className="text-sm text-foreground font-medium">{row.inquest}</span>
                </div>
              </div>
            ))}
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Section 5: Report preview ────────────────────────────────────────────────

function ReportSection() {
  return (
    <section id="the-report" className="relative py-32 px-6">
      <div className="max-w-3xl mx-auto">
        <FadeUp className="text-center mb-16">
          <p className="text-primary text-xs font-mono mb-4">
            [ CASE_FILE_OUTPUT ]
          </p>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight text-foreground mb-4 font-heading uppercase">
            Forensic Report
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto text-sm font-mono">
            A structured diagnosis for engineers and founders. No fluff.
          </p>
        </FadeUp>

        <FadeUp delay={0.2}>
          <CardSpotlight className="bg-card border border-border/50" color="rgba(220,80,40,0.07)" radius={400}>
            {/* Report header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary/80">
                  Post-mortem report
                </span>
                <h3 className="text-xl font-black text-foreground mt-1">
                  Project: Momentum — Team productivity app
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Analysed April 2025 · 14,200 lines of code ingested
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-none bg-primary/10 border border-primary/20">
                <span className="w-1.5 h-1.5 rounded-none bg-primary" />
                <span className="text-xs font-bold text-primary">HIGH confidence</span>
              </div>
            </div>

            {/* Root cause */}
            <div className="mb-6">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
                What actually killed this project
              </h4>
              <p className="text-sm text-foreground leading-relaxed">
                The product shipped an <code className="text-primary text-xs bg-primary/10 px-1.5 py-0.5 rounded-none">ActivityFeedEngine</code> that
                tracked 47 different user actions before anyone confirmed that users wanted to see a feed at all.
                The entire backend architecture was built around this assumption — found in{' '}
                <code className="text-primary text-xs bg-primary/10 px-1.5 py-0.5 rounded-none">lib/feed/processor.ts</code> and{' '}
                <code className="text-primary text-xs bg-primary/10 px-1.5 py-0.5 rounded-none">schema/migrations/004_feed.sql</code>.
                Validation was planned for month three. The project ended in month two.
              </p>
            </div>

            {/* What survived */}
            <div className="mb-8 p-5 rounded-none bg-emerald-500/5 border border-emerald-500/20">
              <h4 className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-4">
                What survived — carry this forward
              </h4>
              <div className="flex flex-col gap-3">
                {[
                  'The real-time sync architecture — it worked and it was elegant.',
                  'The onboarding flow — 73% completion rate, highest in your cohort.',
                  'Your instinct that async work coordination is a real problem.',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-foreground/80">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Honest sentence */}
            <div className="border-l-4 border-primary pl-5 py-2">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                One honest sentence
              </p>
              <p className="text-base md:text-lg italic text-foreground font-medium leading-snug">
                "You built the engine before you knew anyone needed to ride."
              </p>
            </div>
          </CardSpotlight>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Section 6: Closing CTA ───────────────────────────────────────────────────

function ClosingSection() {
  return (
    <section className="relative py-40 px-6 overflow-hidden bg-background border-t border-border/30">
      <Particles quantity={50} color="#ef4444" className="opacity-30" />

      {/* Radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,color-mix(in_oklch,var(--primary)_8%,transparent),transparent)] pointer-events-none" />

      <div className="relative z-10 max-w-3xl mx-auto text-center">
        <FadeUp>
          <h2 className="text-3xl md:text-6xl font-black tracking-tight text-foreground mb-6 leading-tight">
            Your project failed.
            <br />
            <span className="text-muted-foreground font-medium">That's not the end of the story.</span>
          </h2>
          <p className="text-muted-foreground text-lg mb-12 max-w-xl mx-auto leading-relaxed">
            Find out what it was really teaching you.
          </p>
        </FadeUp>

        <FadeUp delay={0.15}>
          <div className="flex flex-col items-center gap-4">
            <Link href="/auth">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="relative inline-flex items-center gap-2.5 px-10 py-5 rounded-none bg-primary text-primary-foreground font-black text-base overflow-hidden shadow-2xl shadow-primary/30 group"
              >
                <span className="relative z-10">Begin your autopsy</span>
                <ArrowRight className="relative z-10 h-5 w-5 group-hover:translate-x-0.5 transition-transform" />
                {/* shimmer */}
                <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
              </motion.button>
            </Link>
            <p className="text-xs text-muted-foreground/50 uppercase tracking-widest">
              No signup required to explore · Takes 5 minutes
            </p>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── Root export ─────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <HowItWorksSection />
      <AgentSection />
      <ReportSection />
      <ClosingSection />
    </div>
  )
}

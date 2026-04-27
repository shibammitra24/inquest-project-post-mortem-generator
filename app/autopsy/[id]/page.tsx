'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ForensicScanner } from '@/components/autopsy/forensic-scanner'
import {
  ConfidenceTracker,
  type ConfidenceState,
  type HypothesisState,
} from '@/components/autopsy/confidence-tracker'
import { ReportCard } from '@/components/autopsy/report-card'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Download,
  FileCode,
  FileText,
  FileType,
  RefreshCw,
  Send,
  SlidersHorizontal,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  downloadAsMd,
  downloadAsDocx,
  downloadAsPdf,
} from '@/lib/download-utils'
import { UserNav } from '@/components/user-nav'
import { GitBranch, FileJson, Info } from 'lucide-react'
import { User } from '@supabase/supabase-js'
import { motion, AnimatePresence } from 'framer-motion'
import { PageTransition, StaggerContainer, StaggerItem } from '@/components/animations/page-transition'
import { TextGenerateEffect } from '@/components/aceternity/text-generate-effect'
import { BackgroundBeams } from '@/components/aceternity/background-beams'
import { MagicCard } from '@/components/magicui/magic-card'
import { Particles } from '@/components/magicui/particles'
import { ModeToggle } from '@/components/mode-toggle'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Session {
  id: string
  project_name: string
  project_story: string
  repo_url: string | null
  status: string
  report: string | null
  created_at: string
}

type PageStatus = 'loading' | 'not-found' | 'interviewing' | 'complete'

// ─── Confidence helpers ───────────────────────────────────────────────────────

const INITIAL_CONFIDENCE: ConfidenceState = {
  H1: { text: null, level: null },
  H2: { text: null, level: null },
  H3: { text: null, level: null },
}

function parseConfidence(text: string): Partial<ConfidenceState> {
  const updates: Partial<ConfidenceState> = {}

  // 1. Parse Hypothesis Text (Matches "H1: [text]", "Hypothesis 1: [text]", etc.)
  // We use a more inclusive lookahead to capture text until the next section or confidence indicator
  const textMatches = text.matchAll(/(?:H|Hypothesis)\s*([123])\s*[:\-–]\s*([\s\S]+?)(?=\n(?:H|Hypothesis)\s*[123]|\n\n|Confidence:?|LOW|MEDIUM|HIGH|$)/gi)
  for (const m of textMatches) {
    const key = `H${m[1]}` as keyof ConfidenceState
    // Clean up markdown and extra labels
    const content = m[2].replace(/\*\*/g, '').replace(/Confidence:?\s*(LOW|MEDIUM|HIGH)?/gi, '').trim()
    if (content && content.length > 3) {
      updates[key] = { ...(updates[key] ?? { text: null, level: null }), text: content } as HypothesisState
    }
  }

  // 2. Parse Confidence Levels (Matches "H1: MEDIUM", etc.)
  const levelMatches = text.matchAll(/(?:H|Hypothesis)\s*([123])[\s\S]*?(LOW|MEDIUM|HIGH)/gi)
  for (const m of levelMatches) {
    const key = `H${m[1]}` as keyof ConfidenceState
    const level = m[2] as HypothesisState['level']
    updates[key] = { ...(updates[key] ?? { text: null, level: null }), level } as HypothesisState
  }

  return updates
}

function mergeConfidence(prev: ConfidenceState, patch: Partial<ConfidenceState>): ConfidenceState {
  const next = { ...prev }
  for (const k of ['H1', 'H2', 'H3'] as const) {
    if (patch[k]) {
      next[k] = {
        text: patch[k]!.text ?? prev[k].text,
        level: patch[k]!.level ?? prev[k].level,
      }
    }
  }
  return next
}

// ─── Prose class for markdown ─────────────────────────────────────────────────

const prose =
  '[&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-1 [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:mb-2 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_li]:mb-1 [&_strong]:font-semibold text-sm'

// ─── Skeleton UI ──────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="flex h-dvh bg-background overflow-hidden">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-card px-4 py-6 gap-5">
        <Skeleton className="h-4 w-24" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-5 w-16" />
        </div>
        <Separator />
        <div className="space-y-3">
          <Skeleton className="h-3 w-20" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <Skeleton className="h-2.5 w-2.5 rounded-none" />
              <div className="space-y-1 flex-1">
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
          ))}
        </div>
      </aside>
      <div className="flex flex-1 flex-col p-6 gap-4">
        <div className="space-y-3 flex-1">
          <Skeleton className="h-16 w-3/4 rounded-none" />
          <Skeleton className="h-12 w-1/2 rounded-none self-end ml-auto" />
          <Skeleton className="h-20 w-4/5 rounded-none" />
        </div>
        <Skeleton className="h-12 w-full rounded-none" />
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AutopsyPage() {
  const { id } = useParams<{ id: string }>()
  const supabase = createClient()
  const [user, setUser] = useState<User | null>(null)

  const [session, setSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [projectContext, setProjectContext] = useState('')
  const [pageStatus, setPageStatus] = useState<PageStatus>('loading')
  const [isTyping, setIsTyping] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [confidence, setConfidence] = useState<ConfidenceState>(INITIAL_CONFIDENCE)
  const [report, setReport] = useState<string | null>(null)
  const [chatError, setChatError] = useState<string | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastCallRef = useRef<{ msgs: Message[]; context: string } | null>(null)

  // Update document title
  useEffect(() => {
    if (session) document.title = `Inquest — ${session.project_name}`
    return () => { document.title = 'Inquest' }
  }, [session])

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping, chatError])

  const autoResize = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 96) + 'px'
  }

  // ── Build context ────────────────────────────────────────────────────────

  const buildContext = useCallback(async (sess: Session): Promise<string> => {
    let ctx = sess.project_story

    if (sess.repo_url) {
      try {
        const res = await fetch('/api/ingest-repo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ repoUrl: sess.repo_url }),
        })
        if (res.ok) {
          const data = await res.json()
          ctx += `\n\n--- REPOSITORY CODE ---\n${data.context}`
        }
      } catch { /* non-fatal */ }
    }

    try {
      const upload = sessionStorage.getItem(`inquest_upload_${id}`)
      if (upload) ctx += `\n\n--- UPLOADED DOCUMENT ---\n${upload}`
    } catch { /* SSR guard */ }

    return `<project_context>\n${ctx}\n</project_context>`
  }, [id])

  // ── Call chat API ────────────────────────────────────────────────────────

  const [thinkingStep, setThinkingStep] = useState<string | null>(null)

  const THINKING_STEPS = [
    "Analyzing project files...",
    "Reviewing the post-mortem story...",
    "Scanning for technical red flags...",
    "Correlating codebase with events...",
    "Connecting the dots...",
  ]

  const callChat = useCallback(async (msgs: Message[], context: string) => {
    lastCallRef.current = { msgs, context }
    setChatError(null)
    setIsTyping(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: id, messages: msgs, projectContext: context }),
      })

      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      const reply: string = data.reply
      
      // Simulated Streaming Effect
      const words = reply.split(' ')
      let currentText = ""
      
      // Add empty message first
      setMessages((prev) => [...prev, { role: 'assistant', content: '' }])
      setIsTyping(false) // Hide typing indicator once streaming starts

      for (let i = 0; i < words.length; i++) {
        currentText += (i === 0 ? "" : " ") + words[i]
        setMessages((prev) => {
          const next = [...prev]
          next[next.length - 1] = { role: 'assistant', content: currentText }
          return next
        })
        // Faster typing for longer words, slower for punctuation
        const delay = words[i].length > 8 ? 20 : 40
        await new Promise(r => setTimeout(r, delay))
      }

      setConfidence((prev) => mergeConfidence(prev, parseConfidence(reply)))

      if (reply.includes('## What actually killed')) {
        setReport(reply)
        setPageStatus('complete')
        await supabase
          .from('sessions')
          .update({ status: 'complete', report: reply })
          .eq('id', id)
      }
    } catch (err) {
      console.error('Chat error:', err)
      setChatError('The detective stepped away. Check your API key or try again.')
    } finally {
      setIsTyping(false)
    }
  }, [id, supabase])

  // ── Load on mount ────────────────────────────────────────────────────────

  useEffect(() => {
    async function load() {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      setUser(authUser)

      const { data: sess, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !sess) {
        setPageStatus('not-found')
        return
      }
      setSession(sess)

      if (sess.status === 'complete') {
        setPageStatus('complete')
        if (sess.report) setReport(sess.report)
      }

      const { data: dbMessages } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', id)
        .order('created_at', { ascending: true })

      if (dbMessages && dbMessages.length > 0) {
        const msgs: Message[] = dbMessages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }))
        setMessages(msgs)

        const allAgent = msgs.filter((m) => m.role === 'assistant').map((m) => m.content).join('\n\n')
        setConfidence((prev) => mergeConfidence(prev, parseConfidence(allAgent)))

        const ctx = await buildContext(sess)
        setProjectContext(ctx)
        if (sess.status !== 'complete') setPageStatus('interviewing')
      } else {
        const ctx = await buildContext(sess)
        setProjectContext(ctx)
        setPageStatus('interviewing')
        // We no longer auto-call callChat here.
        // The user will click "Start" which triggers it.
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // ── Send ────────────────────────────────────────────────────────────────

  const handleSend = useCallback(async () => {
    const text = inputValue.trim()
    if (!text || isTyping) return

    const userMsg: Message = { role: 'user', content: text }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setInputValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'

    await callChat(updated, projectContext)
  }, [inputValue, isTyping, messages, projectContext, callChat])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleRetry = () => {
    if (lastCallRef.current) {
      callChat(lastCallRef.current.msgs, lastCallRef.current.context)
    }
  }

  // ── Download ─────────────────────────────────────────────────────────────
  
  const [isDownloading, setIsDownloading] = useState(false)
  const [showDownloadSuccess, setShowDownloadSuccess] = useState(false)

  const handleDownload = (format: 'md' | 'docx' | 'pdf') => {
    if (!report || !session) return
    const slug = `inquest-${session.project_name.toLowerCase().replace(/\s+/g, '-')}`
    
    setIsDownloading(true)
    
    // Yield to main thread so the DropdownMenu can completely close and release 
    // the pointer-events lock on the body before we freeze the thread with PDF generation.
    setTimeout(async () => {
      try {
        if (format === 'md') {
          await downloadAsMd(report, slug)
        } else if (format === 'docx') {
          await downloadAsDocx(report, slug)
        } else if (format === 'pdf') {
          await downloadAsPdf('report-content', slug)
        }
        setShowDownloadSuccess(true)
      } catch (err) {
        console.error('Download failed:', err)
      } finally {
        setIsDownloading(false)
      }
    }, 150)
  }

  const handleStart = async () => {
    for (const step of THINKING_STEPS) {
      setThinkingStep(step)
      await new Promise(r => setTimeout(r, 800))
    }
    setThinkingStep(null)
    callChat([], projectContext)
  }

  // ─── Early returns ────────────────────────────────────────────────────────

  if (pageStatus === 'loading') return <PageSkeleton />

  if (pageStatus === 'not-found') {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-background">
        <p className="text-4xl">🪦</p>
        <h1 className="text-xl font-semibold text-foreground">Autopsy not found</h1>
        <p className="text-sm text-muted-foreground">
          This session doesn&apos;t exist or you don&apos;t have access.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
      </div>
    )
  }

  // ── Sidebar content (shared between desktop sidebar + mobile sheet) ───────

  const sidebarContent = (
    <div className="flex flex-col gap-5 h-full">
      <Link
        href="/dashboard"
        className="hidden md:inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Dashboard
      </Link>

      <div>
        <p className="font-semibold text-foreground leading-snug">{session?.project_name ?? '—'}</p>
        <Badge variant={pageStatus === 'complete' ? 'default' : 'secondary'} className="mt-2 text-xs">
          {pageStatus === 'complete' ? 'Complete' : 'In progress'}
        </Badge>
      </div>

      <Separator />
      
      {/* Investigation Context */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Info className="h-3 w-3" />
            Context
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2 font-bold uppercase text-primary hover:text-primary hover:bg-primary/10">View Details</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
              <div className="px-6 pt-6 shrink-0">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Info className="h-5 w-5 text-primary" />
                    Investigation Context
                  </DialogTitle>
                  <DialogDescription>
                    The foundational data used for this project autopsy.
                  </DialogDescription>
                </DialogHeader>
              </div>
              
              <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar">
                <div className="space-y-8 pb-6">
                  {session?.repo_url && (
                    <section>
                      <h4 className="text-sm font-bold flex items-center gap-2 mb-3">
                        <GitBranch className="h-4 w-4 text-primary" />
                        Repository Source
                      </h4>
                      <div className="bg-muted/50 border border-border/50 p-3 rounded-none font-mono text-xs break-all flex items-center justify-between group">
                        <span className="truncate mr-4 text-muted-foreground">{session.repo_url}</span>
                        <Button variant="outline" size="sm" className="h-7 px-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" asChild>
                          <a href={session.repo_url} target="_blank" rel="noreferrer">Open</a>
                        </Button>
                      </div>
                    </section>
                  )}
                  
                  {session?.project_story && (
                    <section>
                      <h4 className="text-sm font-bold flex items-center gap-2 mb-3">
                        <FileText className="h-4 w-4 text-primary" />
                        Project Narrative
                      </h4>
                      <div className="bg-muted/50 border border-border/50 p-6 rounded-none text-sm leading-relaxed whitespace-pre-wrap italic text-muted-foreground relative">
                        <div className="absolute top-2 left-2 text-primary/20 text-4xl font-serif">&ldquo;</div>
                        <div className="relative z-10">{session.project_story}</div>
                        <div className="absolute bottom-2 right-2 text-primary/20 text-4xl font-serif">&rdquo;</div>
                      </div>
                    </section>
                  )}

                  {typeof window !== 'undefined' && sessionStorage.getItem(`inquest_upload_${id}`) && (
                    <section>
                      <h4 className="text-sm font-bold flex items-center gap-2 mb-3">
                        <FileCode className="h-4 w-4 text-primary" />
                        Additional Evidence (Uploaded)
                      </h4>
                      <div className="bg-muted/80 border border-border/50 p-4 rounded-none font-mono text-[11px] overflow-visible whitespace-pre-wrap text-foreground/80 leading-normal">
                        {sessionStorage.getItem(`inquest_upload_${id}`)}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-3 px-1">
          {session?.repo_url && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
                <GitBranch className="h-2.5 w-2.5" />
                Repository
              </span>
              <a 
                href={session.repo_url} 
                target="_blank" 
                rel="noreferrer"
                className="text-xs text-primary font-medium hover:underline flex items-center gap-1.5 truncate bg-primary/5 border border-primary/10 px-2 py-1.5 rounded-none"
              >
                {session.repo_url.replace('https://github.com/', '')}
              </a>
            </div>
          )}
          {session?.project_story && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
                <FileText className="h-2.5 w-2.5" />
                Narrative
              </span>
              <p className="text-xs text-muted-foreground line-clamp-2 italic leading-relaxed px-1">
                &ldquo;{session.project_story}&rdquo;
              </p>
            </div>
          )}
          {typeof window !== 'undefined' && sessionStorage.getItem(`inquest_upload_${id}`) && (
            <div className="flex flex-col gap-1.5 pt-1">
              <div className="flex items-center gap-2 text-xs text-primary bg-primary/5 px-2 py-1.5 rounded-none border border-primary/20 border-dashed">
                <FileCode className="h-3 w-3 shrink-0" />
                <span className="font-medium truncate">Document Evidence</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <Separator />
      <ConfidenceTracker state={confidence} />
      <Separator />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={pageStatus !== 'complete'}
            className="w-full"
          >
            <Download className="mr-2 h-4 w-4" />
            Download report
            <ChevronDown className="ml-2 h-3 w-3 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuItem onClick={() => handleDownload('md')}>
            <FileCode className="mr-2 h-4 w-4" />
            Download as .md
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleDownload('docx')}>
            <FileText className="mr-2 h-4 w-4" />
            Download as .docx
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleDownload('pdf')}>
            <FileType className="mr-2 h-4 w-4" />
            Download as .pdf
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )

  // ─── Main render ──────────────────────────────────────────────────────────

  return (
    <PageTransition>
      <div className="flex h-[100dvh] bg-background overflow-hidden relative">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-card px-4 py-6">
          <StaggerContainer>
            <StaggerItem>
              {sidebarContent}
            </StaggerItem>
          </StaggerContainer>
        </aside>

        {/* Chat column */}
        <div className="flex flex-1 flex-col min-w-0 min-h-0 relative">

          {/* Desktop top bar */}
          <div className="hidden md:flex items-center justify-between border-b border-border px-6 py-3 bg-background/50 backdrop-blur-sm shrink-0 z-10">
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="flex items-center gap-2 group">
                <motion.div 
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-6 h-6 bg-primary rounded-none flex items-center justify-center text-primary-foreground text-[10px] font-black"
                >
                  I
                </motion.div>
                <span className="text-sm font-bold tracking-tight text-foreground">Inquest</span>
              </Link>
              <Separator orientation="vertical" className="h-4" />
              <span className="text-sm font-medium text-muted-foreground truncate">
                {session?.project_name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {user && (
                <>
                  <ModeToggle />
                  <div className="h-4 w-px bg-border/50 mx-1" />
                  <UserNav user={{ email: user.email, id: user.id }} />
                </>
              )}
            </div>
          </div>

          {/* Mobile top bar */}
          <div className="flex md:hidden items-center justify-between border-b border-border px-4 py-3 bg-card gap-3 shrink-0 z-10">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground shrink-0">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
            <span className="text-sm font-semibold text-foreground truncate min-w-0">
              {session?.project_name}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant={pageStatus === 'complete' ? 'default' : 'secondary'} className="text-[9px] uppercase font-black tracking-tighter rounded-full h-6">
                {pageStatus === 'complete' ? 'COMPLETE' : 'INVESTIGATING'}
              </Badge>
              {user && (
                <div className="flex items-center gap-2">
                  <ModeToggle />
                  <UserNav user={{ email: user.email, id: user.id }} />
                </div>
              )}
              <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none">
                    <SlidersHorizontal className="h-4 w-4" />
                    <span className="sr-only">View hypotheses</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 px-4 py-6">
                  <SheetHeader className="mb-4">
                    <SheetTitle>Investigation</SheetTitle>
                  </SheetHeader>
                  {sidebarContent}
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Message list */}
          <ScrollArea className="flex-1 min-h-0 px-4">
            <div className="mx-auto max-w-2xl space-y-6 py-8">
              <AnimatePresence>
                {messages.length === 0 && !isTyping && !thinkingStep && pageStatus === 'interviewing' && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center justify-center py-20 text-center"
                  >
                    <div className="bg-primary/10 p-4 rounded-none mb-6">
                      <AlertCircle className="h-10 w-10 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight mb-2 text-foreground">The Detective is ready</h2>
                    <p className="text-muted-foreground max-w-sm mb-8 leading-relaxed">
                      I&apos;ve reviewed your project story and context. I have formed 3 hypotheses, but I need to ask you a few questions to verify them.
                    </p>
                    <Button 
                      onClick={handleStart} 
                      size="lg" 
                      className="px-8 shadow-xl shadow-primary/20 hover:shadow-primary/30 transition-shadow"
                      asChild
                    >
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        Begin investigation
                      </motion.button>
                    </Button>
                  </motion.div>
                )}

                {thinkingStep && (
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="py-12 flex flex-col items-center"
                  >
                    <div className="w-full max-w-sm bg-muted/30 border border-border/50 rounded-2xl p-6 relative overflow-hidden">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                          <RefreshCw className="h-5 w-5 text-primary animate-spin" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-0.5">Agent Reasoning</p>
                          <p className="text-sm font-bold text-foreground truncate max-w-[200px]">{thinkingStep}</p>
                        </div>
                      </div>
                      
                      {/* Animated Progress Bar */}
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-primary"
                          initial={{ width: "0%" }}
                          animate={{ width: "100%" }}
                          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                        />
                      </div>
                      
                      <div className="mt-4 flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-muted-foreground/50">
                        <span>Forensic Scan</span>
                        <span>Isolating Cause</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {messages.map((msg, idx) => {
                  const isLast = idx === messages.length - 1
                  const isAgentFinal = msg.role === 'assistant' && isLast && pageStatus === 'complete'
                  
                  // Find the last assistant message index that has a question
                  const lastAssistantQuestionIdx = [...messages]
                    .map((m, i) => (m.role === 'assistant' && m.content.includes('QUESTION:') ? i : -1))
                    .reduce((max, curr) => Math.max(max, curr), -1)
                  
                  const isDone = msg.role === 'assistant' && idx < lastAssistantQuestionIdx

                  return (
                    <motion.div 
                      key={idx} 
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`${msg.role === 'user' ? 'max-w-[85%] md:max-w-[70%]' : 'max-w-[95%] md:max-w-[85%] w-full'}`}>
                        {msg.role === 'user' ? (
                          <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-lg px-4 py-2.5 text-sm shadow-sm">
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                          </div>
                        ) : (
                          <div className="space-y-4 w-full">
                            {(() => {
                              const qIdx = msg.content.indexOf('QUESTION:')
                              const hasQ = qIdx !== -1
                              const analysis = hasQ ? msg.content.substring(0, qIdx) : msg.content
                              const question = hasQ ? msg.content.substring(qIdx + 9).trim() : ''
                              
                              return (
                                <>
                                  {analysis && (
                                    <div className="mb-4">
                                      <details className="group" open={!isDone}>
                                        <summary className="list-none cursor-pointer flex items-center gap-2 text-[10px] font-bold text-muted-foreground/40 uppercase tracking-[0.2em] hover:text-primary/60 transition-colors">
                                          <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
                                          {isDone ? 'Agent Reasoning (Closed)' : 'Agent Reasoning'}
                                        </summary>
                                        <div className="mt-4 px-2 border-l-2 border-primary/10 ml-1.5 transition-all">
                                          <div className={`${prose} text-foreground/70 max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 font-medium`}>
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                              {analysis}
                                            </ReactMarkdown>
                                          </div>
                                        </div>
                                      </details>
                                    </div>
                                  )}
                                  {question && (
                                    <motion.div 
                                      initial={{ scale: 0.98, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      transition={{ delay: 0.1, duration: 0.4 }}
                                      className={`relative group overflow-hidden rounded-3xl p-7 transition-all ${isDone ? 'bg-muted/30 border-2 border-border/50 opacity-60' : 'bg-background border-2 border-primary shadow-[0_20px_40px_-15px_rgba(var(--primary-rgb),0.15)] hover:shadow-[0_25px_50px_-12px_rgba(var(--primary-rgb),0.2)]'}`}
                                    >
                                      <div className="absolute top-0 right-0 -mr-4 -mt-4 opacity-[0.03] group-hover:opacity-[0.05] transition-opacity">
                                        {isDone ? <CheckCircle2 className="h-32 w-32 text-muted-foreground" /> : <AlertCircle className="h-32 w-32 text-primary" />}
                                      </div>
                                      
                                      <div className="flex items-center gap-3 mb-4">
                                        <div className={`h-px w-8 ${isDone ? 'bg-muted-foreground/30' : 'bg-primary/30'}`} />
                                        <div className={`${isDone ? 'text-muted-foreground' : 'text-primary'} text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2`}>
                                          {isDone ? (
                                            <>
                                              <CheckCircle2 className="h-3 w-3" />
                                              Answered
                                            </>
                                          ) : (
                                            <>
                                              <span className="relative flex h-2 w-2">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                                              </span>
                                              Current Investigation
                                            </>
                                          )}
                                        </div>
                                      </div>

                                      <div className={`${isDone ? 'text-muted-foreground/70' : 'text-foreground'} text-2xl font-bold leading-tight tracking-tight`}>
                                        <p>{question}</p>
                                      </div>
                                      
                                      {!isDone && (
                                        <div className="mt-6 flex items-center gap-2 text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                                          <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                                          Awaiting your evidence
                                        </div>
                                      )}
                                    </motion.div>
                                  )}
                                  {isAgentFinal && report && (
                                    <motion.div
                                      initial={{ opacity: 0, scale: 0.98 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      transition={{ delay: 0.4 }}
                                    >
                                      <ReportCard report={report} />
                                    </motion.div>
                                  )}
                                </>
                              )
                            })()}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )
                })}

                {isTyping && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start mb-6"
                  >
                    <ForensicScanner />
                  </motion.div>
                )}

                {chatError && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="max-w-[90%] md:w-full md:max-w-[80%]">
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="flex items-center justify-between gap-4">
                          <span className="text-xs sm:text-sm">{chatError}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRetry}
                            className="shrink-0 text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground h-7 px-2"
                          >
                            <RefreshCw className="mr-1 h-3 w-3" />
                            Retry
                          </Button>
                        </AlertDescription>
                      </Alert>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={bottomRef} className="h-4" />
            </div>
          </ScrollArea>

          {/* Input bar */}
          {pageStatus === 'interviewing' && (
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="border-t border-border bg-card px-4 py-3 pb-safe"
            >
              <div className="mx-auto max-w-2xl flex items-end gap-2">
                <Textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => { setInputValue(e.target.value); autoResize() }}
                  onKeyDown={handleKeyDown}
                  placeholder="Reply to the detective…"
                  rows={1}
                  className="resize-none overflow-hidden flex-1 min-h-[40px] max-h-32 transition-colors focus:border-primary/50"
                  disabled={isTyping}
                />
                <Button
                  size="icon"
                  onClick={handleSend}
                  disabled={isTyping || !inputValue.trim()}
                  className="shrink-0"
                  asChild
                >
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Send className="h-4 w-4" />
                  </motion.button>
                </Button>
              </div>
            </motion.div>
          )}

          {/* Complete bottom bar */}
          {pageStatus === 'complete' && (
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="border-t border-border bg-card px-4 py-4 pb-safe"
            >
              <div className="mx-auto max-w-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground text-center sm:text-left">
                  Autopsy complete. Your post-mortem is ready.
                </p>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" className="w-full sm:w-auto shadow-lg shadow-primary/20">
                      <Download className="mr-2 h-4 w-4" />
                      Download Report
                      <ChevronDown className="ml-2 h-3 w-3 opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={() => handleDownload('md')}>
                      <FileCode className="mr-2 h-4 w-4" />
                      Download as .md
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDownload('docx')}>
                      <FileText className="mr-2 h-4 w-4" />
                      Download as .docx
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDownload('pdf')}>
                      <FileType className="mr-2 h-4 w-4" />
                      Download as .pdf
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </motion.div>
          )}
        </div>
        <BackgroundBeams className="opacity-15 pointer-events-none" />
        <Particles
          className="absolute inset-0 z-0 pointer-events-none"
          quantity={100}
          color="#ef4444"
        />

        {/* Download Loader Overlay */}
        <AnimatePresence>
          {isDownloading && (
            <motion.div
              key="pdf-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm pointer-events-auto"
            >
              <div className="flex flex-col items-center gap-4">
                <RefreshCw className="h-10 w-10 animate-spin text-primary" />
                <h2 className="text-xl font-bold tracking-tight">Generating Report</h2>
                <p className="text-sm text-muted-foreground animate-pulse">
                  Compiling forensic data into professional format...
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Download Success Dialog */}
        <Dialog 
          open={showDownloadSuccess} 
          onOpenChange={(open) => {
            setShowDownloadSuccess(open)
            // Fail-safe to ensure body lock is removed
            if (!open) {
              setTimeout(() => { document.body.style.pointerEvents = '' }, 300)
            }
          }}
        >
          <DialogContent className="sm:max-w-md rounded-none">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileType className="h-5 w-5 text-green-500" />
                Download Complete
              </DialogTitle>
              <DialogDescription>
                Your forensic analysis report has been successfully generated and downloaded to your device.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end pt-4">
              <Button onClick={() => setShowDownloadSuccess(false)} className="rounded-none">
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </PageTransition>
  )
}

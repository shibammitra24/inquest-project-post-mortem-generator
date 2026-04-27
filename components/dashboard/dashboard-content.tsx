'use client'

import { motion } from 'framer-motion'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PlusCircle, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { PageTransition, StaggerContainer, StaggerItem } from '@/components/animations/page-transition'
import { ModeToggle } from '@/components/mode-toggle'
import { MagicCard } from '@/components/magicui/magic-card'
import { ShimmerButton } from '@/components/magicui/shimmer-button'
import { BackgroundBeams } from '@/components/aceternity/background-beams'
import { Particles } from '@/components/magicui/particles'

interface Session {
  id: string
  project_name: string
  project_story: string
  status: string
  created_at: string
}

interface DashboardContentProps {
  sessions: Session[]
}

export function DashboardContent({ sessions }: DashboardContentProps) {
  if (!sessions || sessions.length === 0) {
    return (
      <PageTransition>
        <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh] text-center">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 15 }}
            className="mb-8 p-6 bg-muted rounded-full"
          >
            <PlusCircle className="h-12 w-12 text-muted-foreground" />
          </motion.div>
          <h2 className="text-2xl font-semibold mb-4 text-foreground">
            No autopsies yet.
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            Start by telling us about a project that didn't make it.
          </p>
          <Button asChild size="lg">
            <Link href="/autopsy/new">
              <PlusCircle className="mr-2 h-5 w-5" />
              New autopsy
            </Link>
          </Button>
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">Your Autopsies</h1>
            <p className="text-muted-foreground">Manage and review your project post-mortems.</p>
          </div>
          <div className="flex items-center gap-3 relative z-20">
            <ModeToggle />
            <Link href="/autopsy/new">
              <ShimmerButton className="shadow-lg shadow-primary/10 rounded-none h-9 px-5 text-xs font-bold uppercase tracking-wider">
                <PlusCircle className="mr-2 h-4 w-4" />
                New autopsy
              </ShimmerButton>
            </Link>
          </div>
        </div>

        <StaggerContainer>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {sessions.map((session) => (
              <StaggerItem key={session.id}>
                <Link href={`/autopsy/${session.id}`} className="block group h-full">
                  <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    className="h-full"
                  >
                    <MagicCard 
                      className="h-full border border-border bg-card shadow-sm transition-all group-hover:border-primary/50 flex flex-col overflow-hidden relative rounded-none"
                      gradientColor="rgba(var(--primary-rgb), 0.1)"
                    >
                      <div className="absolute top-0 left-0 w-full h-1.5 bg-primary/20 group-hover:bg-primary transition-colors z-20" />
                      <CardHeader className="flex flex-row items-start justify-between pb-4 pt-6 px-6 space-y-0 relative z-10 border-b border-border/50">
                        <div className="space-y-2">
                          <CardTitle className="text-xl font-black tracking-tight group-hover:text-primary transition-colors font-heading uppercase leading-none">
                            {session.project_name}
                          </CardTitle>
                          <CardDescription className="font-mono text-[10px] tracking-widest uppercase opacity-70">
                            {new Date(session.created_at).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </CardDescription>
                        </div>
                        <Badge variant={session.status === 'in_progress' ? 'secondary' : 'default'} className="rounded-xl px-3 font-mono text-[9px] uppercase tracking-tighter">
                          {session.status === 'in_progress' ? 'In progress' : 'Complete'}
                        </Badge>
                      </CardHeader>
                      <CardContent className="flex-1 pt-8 pb-8 px-8 relative z-10 bg-background/30">
                        <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed font-mono text-[13px] italic">
                          "{session.project_story || 'No details provided.'}"
                        </p>
                      </CardContent>
                      <CardFooter className="pt-5 pb-5 px-8 border-t border-border bg-muted/50 relative z-10">
                        <div className="flex items-center text-[10px] font-black uppercase tracking-[0.2em] text-primary group-hover:translate-x-1 transition-transform font-heading">
                          Review Case File <ArrowRight className="ml-2 h-3 w-3" />
                        </div>
                      </CardFooter>
                    </MagicCard>
                  </motion.div>
                </Link>
              </StaggerItem>
            ))}
          </div>
        </StaggerContainer>
        <BackgroundBeams className="opacity-20 pointer-events-none" />
        <Particles
          className="absolute inset-0 z-0 pointer-events-none"
          quantity={80}
          staticity={50}
          color="#ef4444"
          refresh
        />
      </div>
    </PageTransition>
  )
}

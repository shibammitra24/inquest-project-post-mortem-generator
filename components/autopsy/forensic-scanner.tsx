'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'

const PHRASES = [
  'ANALYSING REPO EVIDENCE',
  'EXTRACTING ROOT CAUSES',
  'SCANNING ARCHITECTURE',
  'DETECTING PATTERNS',
  'FORMING HYPOTHESES',
  'CROSS-REFERENCING COMMITS',
  'DECODING NARRATIVE',
  'IDENTIFYING BLAME VECTORS',
]

export function ForensicScanner() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % PHRASES.length)
    }, 2000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative flex flex-col gap-2 px-4 py-3 rounded-2xl rounded-tl-lg bg-muted/50 border border-border w-fit min-w-[240px] overflow-hidden">
      {/* Glare effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{
            translateX: ['-100%', '200%'],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12"
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-primary tracking-[0.2em] uppercase opacity-70">
            Agent Status
          </span>
          <div className="h-6 overflow-hidden relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="text-xs font-mono font-bold text-foreground flex items-center gap-2 whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-none bg-primary animate-pulse" />
                {PHRASES[index]}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      {/* Scanning bar */}
      <div className="w-full h-px bg-primary/10 relative overflow-hidden">
        <motion.div 
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 w-1/3 bg-primary h-full"
        />
      </div>
    </div>
  )
}

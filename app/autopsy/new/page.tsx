'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Loader2, UploadCloud, Play } from 'lucide-react'
import { motion } from 'framer-motion'
import { PageTransition, StaggerContainer, StaggerItem } from '@/components/animations/page-transition'
import { ModeToggle } from '@/components/mode-toggle'
import { ShimmerButton } from '@/components/magicui/shimmer-button'
import { Particles } from '@/components/magicui/particles'
import { useTheme } from 'next-themes'

import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { createSession } from '@/app/autopsy/actions'

const formSchema = z.object({
  projectName: z.string().min(1, 'Project name is required.'),
  projectStory: z
    .string()
    .min(20, 'Please give us a bit more detail — at least 20 characters.'),
  repoUrl: z
    .string()
    .url('Please enter a valid URL.')
    .optional()
    .or(z.literal('')),
})

type FormValues = z.infer<typeof formSchema>

export default function NewAutopsyPage() {
  const router = useRouter()
  const { theme } = useTheme()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      projectName: '',
      projectStory: '',
      repoUrl: '',
    },
  })

  const { isSubmitting, values } = form.formState
  const { projectName, repoUrl, projectStory } = form.watch()

  const handleFile = (file: File | undefined) => {
    if (!file) return
    if (!file.name.endsWith('.txt')) {
      setSubmitError('Only .txt files are accepted.')
      return
    }
    setSubmitError(null)
    setUploadedFile(file)
  }

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null)

    const result = await createSession({
      projectName: values.projectName,
      projectStory: values.projectStory,
      repoUrl: values.repoUrl || undefined,
    })

    if (result.error) {
      setSubmitError(result.error)
      return
    }

    const sessionId = result.id

    // Store uploaded file content in sessionStorage before navigating
    if (uploadedFile && sessionId) {
      try {
        const text = await uploadedFile.text()
        sessionStorage.setItem(`inquest_upload_${sessionId}`, text)
      } catch {
        // non-fatal — proceed without upload content
      }
    }

    router.push(`/autopsy/${sessionId}`)
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background relative overflow-hidden">
        <div className="container mx-auto px-4 py-12 max-w-[600px] relative z-10">
          {/* Back link */}
          <motion.div
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="flex items-center justify-between mb-8"
          >
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </Link>
            <ModeToggle />
          </motion.div>

          {/* Heading */}
          <div className="mb-10">
            <h1 className="text-4xl font-bold tracking-tight text-foreground mb-3">
              Start a new autopsy
            </h1>
            <p className="text-muted-foreground leading-relaxed">
              Tell us about the project. The more honest you are, the better the
              diagnosis.
            </p>
          </div>

          {/* Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <StaggerContainer>
                <div className="space-y-6">
                  {/* Project name */}
                  <StaggerItem>
                    <FormField
                      control={form.control}
                      name="projectName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80">Project name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g. My food delivery app"
                              className="bg-card/50 border-border/50 focus:border-primary/50 transition-colors h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </StaggerItem>

                  {/* What happened */}
                  <StaggerItem>
                    <FormField
                      control={form.control}
                      name="projectStory"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80">The Narrative</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="What were you building? When did it fall apart and how did you know?"
                              rows={6}
                              className="resize-none bg-card/50 border-border/50 focus:border-primary/50 transition-colors leading-relaxed"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-[11px]">Minimum 20 characters.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </StaggerItem>

                  {/* Repo URL */}
                  <StaggerItem>
                    <FormField
                      control={form.control}
                      name="repoUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80">
                            GitHub Repository{' '}
                            <span className="text-muted-foreground font-normal text-xs">
                              (Optional)
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="https://github.com/user/repo (Public only)"
                              type="url"
                              className="bg-card/50 border-border/50 focus:border-primary/50 transition-colors h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </StaggerItem>

                  {/* File upload */}
                  <StaggerItem>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground/80">
                        Supporting Evidence{' '}
                        <span className="text-muted-foreground font-normal text-xs">
                          (.txt logs or docs)
                        </span>
                      </p>
                      <motion.div
                        whileHover={{ borderColor: 'var(--primary)', backgroundColor: 'rgba(var(--primary-rgb), 0.05)' }}
                        whileTap={{ scale: 0.99 }}
                        role="button"
                        tabIndex={0}
                        aria-label="Upload a .txt file"
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault()
                          setIsDragging(true)
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault()
                          setIsDragging(false)
                          handleFile(e.dataTransfer.files?.[0])
                        }}
                        className={`flex flex-col items-center justify-center gap-3 rounded-none border-2 border-dashed px-6 py-12 cursor-pointer transition-all duration-300
                          ${
                            isDragging
                              ? 'border-primary bg-primary/5 scale-[1.02]'
                              : 'border-border/60 bg-muted/20 hover:bg-muted/40'
                          }`}
                      >
                        <UploadCloud
                          className={`h-10 w-10 transition-transform duration-300 ${isDragging ? 'text-primary scale-110' : 'text-muted-foreground'}`}
                        />
                        {uploadedFile ? (
                          <div className="text-center">
                            <p className="text-sm font-bold text-foreground">
                              {uploadedFile.name}
                            </p>
                            <p className="text-xs text-primary mt-1 font-medium">
                              File attached. Click to replace.
                            </p>
                          </div>
                        ) : (
                          <div className="text-center">
                            <p className="text-sm text-muted-foreground">
                              Drag &amp; drop evidence, or{' '}
                              <span className="text-primary font-bold">
                                browse files
                              </span>
                            </p>
                            <p className="text-[10px] text-muted-foreground/60 mt-1 uppercase tracking-widest">
                              .txt files only
                            </p>
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".txt"
                          className="hidden"
                          onChange={(e) => handleFile(e.target.files?.[0])}
                        />
                      </motion.div>
                    </div>
                  </StaggerItem>

                  {/* Global submit error */}
                  {submitError && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm font-medium text-destructive bg-destructive/10 p-3 rounded-none border border-destructive/20 text-center"
                    >
                      {submitError}
                    </motion.p>
                  )}

                  {/* Submit */}
                  <StaggerItem>
                    <ShimmerButton
                      type="submit"
                      disabled={isSubmitting || (!projectName && !repoUrl && !projectStory)}
                      className="w-full h-12 text-sm font-black uppercase tracking-[0.2em] rounded-none shadow-xl shadow-primary/10"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          INITIALIZING CASE...
                        </>
                      ) : (
                        <>
                          <Play className="mr-2 h-4 w-4" />
                          START INVESTIGATION
                        </>
                      )}
                    </ShimmerButton>
                  </StaggerItem>
                </div>
              </StaggerContainer>
            </form>
          </Form>
        </div>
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

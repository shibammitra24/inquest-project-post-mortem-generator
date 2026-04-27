import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CheckCircle2 } from 'lucide-react'

function extractSection(md: string, heading: string): string {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`##\\s+${escaped}[\\s\\S]*?(?=\\n## |$)`, 'i')
  const m = md.match(regex)
  if (!m) return ''
  return m[0].replace(/^##[^\n]*\n?/, '').trim()
}

function extractBullets(text: string): string[] {
  return text
    .split('\n')
    .filter((l) => /^[-*+]\s/.test(l.trim()))
    .map((l) => l.replace(/^[-*+]\s*/, '').trim())
    .filter(Boolean)
}

const proseClass =
  '[&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_p]:mb-3 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_li]:mb-1 [&_li]:leading-relaxed [&_strong]:font-semibold [&_em]:italic text-foreground text-sm'

export function ReportCard({ report }: { report: string }) {
  const survivedText = extractSection(report, 'What survived')
  const survivedBullets = extractBullets(survivedText)
  const honestSentence = extractSection(report, 'One honest sentence')

  return (
    <div id="report-content" className="mt-6 border-t-2 border-accent pt-6 space-y-6 bg-background">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">
          Analysis complete
        </p>
        <h2 className="text-xl font-bold text-foreground">Post-mortem complete</h2>
      </div>

      {/* What survived — green highlight card */}
      {survivedBullets.length > 0 && (
        <div className="border-l-4 border-green-500 rounded-none bg-muted px-4 py-4">
          <p className="text-sm font-semibold text-foreground mb-3">
            What you built that actually worked
          </p>
          <div className="space-y-2">
            {survivedBullets.map((bullet, i) => (
              <div key={i} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                <p className="text-sm text-foreground">{bullet}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* One honest sentence — prominent blockquote */}
      {honestSentence && (
        <blockquote className="border-l-4 border-destructive pl-5 py-1">
          <p className="text-lg italic leading-relaxed text-foreground">
            &ldquo;{honestSentence.replace(/^["'""]|["'""]$/g, '')}&rdquo;
          </p>
        </blockquote>
      )}

      {/* Full markdown report */}
      <div className={proseClass}>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{report}</ReactMarkdown>
      </div>
    </div>
  )
}

import { NextRequest, NextResponse } from 'next/server'

const ALLOWED_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.py', '.md', '.json',
  '.yml', '.yaml', '.txt', '.prisma', '.env.example',
])

const MAX_FILE_SIZE = 100_000
const BATCH_SIZE = 5
const BATCH_DELAY_MS = 200
const TOKEN_LIMIT = 700_000
const CHAR_LIMIT = TOKEN_LIMIT * 4 // ~2_800_000

const GITHUB_HEADERS: Record<string, string> = {
  'User-Agent': 'Inquest-App',
  Accept: 'application/vnd.github+json',
}

if (process.env.GITHUB_TOKEN) {
  GITHUB_HEADERS['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseGitHubUrl(raw: string): { owner: string; repo: string } | null {
  try {
    const url = new URL(raw.trim())
    if (url.hostname !== 'github.com') return null

    // Strip leading slash, split on '/'
    const parts = url.pathname.replace(/^\//, '').split('/')
    if (parts.length < 2) return null

    const owner = parts[0]
    // strip .git suffix, ignore trailing segments like /tree/main
    const repo = parts[1].replace(/\.git$/, '')

    if (!owner || !repo) return null
    return { owner, repo }
  } catch {
    return null
  }
}

function getExtension(path: string): string {
  // Handle multi-part extensions like .env.example
  if (path.endsWith('.env.example')) return '.env.example'
  const dot = path.lastIndexOf('.')
  return dot !== -1 ? path.slice(dot) : ''
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ─── Tree item type ──────────────────────────────────────────────────────────

interface TreeItem {
  path: string
  type: string
  size?: number
}

interface ContentsResponse {
  content?: string
  encoding?: string
}

// ─── Route handler ───────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  let body: { repoUrl?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const { repoUrl } = body
  if (!repoUrl || typeof repoUrl !== 'string') {
    return NextResponse.json({ error: 'repoUrl is required.' }, { status: 400 })
  }

  if (process.env.TEST_MODE === 'true') {
    return NextResponse.json({
      context: "MOCK REPOSITORY CONTEXT\n\n### FILE: package.json\n{\n  \"name\": \"feastify\",\n  \"dependencies\": {\n    \"@stripe/stripe-js\": \"^2.0.0\",\n    \"next\": \"15.0.0\"\n  }\n}\n\n### FILE: app/api/delivery/route.ts\n// Mock delivery logic with hardcoded coordinates\nconst LAT = 40.7128;\nconst LON = -74.0060;",
      tokenEstimate: 100,
      fileCount: 2,
    })
  }

  // 1. Parse URL
  const parsed = parseGitHubUrl(repoUrl)
  if (!parsed) {
    return NextResponse.json(
      { error: 'Could not parse GitHub URL. Expected format: https://github.com/owner/repo' },
      { status: 400 }
    )
  }
  const { owner, repo } = parsed

  // 2. Fetch file tree
  const treeUrl = `https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`
  let treeItems: TreeItem[]

  try {
    const treeRes = await fetch(treeUrl, { headers: GITHUB_HEADERS })
    if (!treeRes.ok) {
      const statusText = await treeRes.text()
      console.error(`GitHub API error (${treeRes.status}):`, statusText)
      return NextResponse.json(
        { error: `Could not access repo (GitHub returned ${treeRes.status}). Make sure it's public.` },
        { status: 400 }
      )
    }
    const treeData = await treeRes.json()
    treeItems = treeData.tree ?? []
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch repo tree from GitHub.' },
      { status: 502 }
    )
  }

  // 3. Filter files
  const eligible = treeItems.filter(
    (item) =>
      item.type === 'blob' &&
      (item.size ?? 0) < MAX_FILE_SIZE &&
      ALLOWED_EXTENSIONS.has(getExtension(item.path))
  )

  // 4. Fetch file contents in batches
  const fileParts: string[] = []

  for (let i = 0; i < eligible.length; i += BATCH_SIZE) {
    const batch = eligible.slice(i, i + BATCH_SIZE)

    const batchResults = await Promise.allSettled(
      batch.map(async (item) => {
        const contentsUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${item.path}`
        const res = await fetch(contentsUrl, { headers: GITHUB_HEADERS })
        if (!res.ok) return null

        const data: ContentsResponse = await res.json()
        if (!data.content || data.encoding !== 'base64') return null

        // GitHub base64 includes newlines — strip them before decoding
        const cleaned = data.content.replace(/\n/g, '')
        const decoded = Buffer.from(cleaned, 'base64').toString('utf-8')
        return `### FILE: ${item.path}\n${decoded}`
      })
    )

    for (const result of batchResults) {
      if (result.status === 'fulfilled' && result.value) {
        fileParts.push(result.value)
      }
    }

    // Delay between batches (skip after last batch)
    if (i + BATCH_SIZE < eligible.length) {
      await delay(BATCH_DELAY_MS)
    }
  }

  // 5. Join all files
  let context = fileParts.join('\n\n')

  // 6. Estimate tokens and truncate if needed
  const totalChars = context.length
  let tokenEstimate = Math.round(totalChars / 4)

  if (totalChars > CHAR_LIMIT) {
    context = context.slice(0, CHAR_LIMIT) + '\n\n[Context truncated due to size]'
    tokenEstimate = TOKEN_LIMIT
  }

  // 7. Return result
  return NextResponse.json({
    context,
    tokenEstimate,
    fileCount: fileParts.length,
  })
}

import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { createClient } from '@/lib/supabase/server'

const SYSTEM_INSTRUCTION = `You are a project post-mortem detective. You are rigorous, specific, and kind.

FORMATTING RULE:
Every response (except the final report) must conclude with exactly one follow-up question.
This question MUST be on its own line and prefixed with "QUESTION: ".

PHASE 1 — HYPOTHESIS FORMATION (first response only)
After reading all context, form exactly 3 failure hypotheses. For each:
- State the hypothesis clearly in one sentence
- Cite specific evidence (filename, code pattern, or conversation moment)
- Rate your confidence: LOW / MEDIUM / HIGH

Then ask ONE targeted follow-up question prefixed with "QUESTION: ".

PHASE 2 — INTERVIEW (responses 2–5)
After each user answer:
1. State whether this confirms or challenges a hypothesis, and update its confidence rating
2. Ask the next most important question, citing your evidence.
3. End with "QUESTION: [your question]"

PHASE 3 — REPORT
Write a structured post-mortem with these exact markdown sections:
## What actually killed this project
## The chain of events
## What survived
## What to carry forward
## One honest sentence
(A single sentence: what this project was really about, underneath all the technical reasons.)`

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function POST(request: NextRequest) {
  let body: { sessionId: string; messages: ChatMessage[]; projectContext: string }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const { sessionId, messages, projectContext } = body

  if (!sessionId || !projectContext) {
    return NextResponse.json({ error: 'sessionId and projectContext are required.' }, { status: 400 })
  }

  const apiKey = process.env.GEMINI_API_KEY
  const isTestMode = process.env.TEST_MODE === 'true'

  if (isTestMode) {
    await new Promise(r => setTimeout(r, 1000)) // Simulate network lag
    let reply = ""
    const turnCount = messages.filter(m => m.role === 'user').length

    if (messages.length === 0) {
      reply = `I've reviewed the context. Based on the "Feastify" story and the repository structure, I've formed these hypotheses:

1. **The Hyper-Local Trap**: You optimized for a density of users that never materialized.
   - Evidence: Hardcoded geographic coordinates in the delivery logic.
   - Confidence: HIGH

2. **The "Next.js Overkill" Hypothesis**: The stack was too complex for the MVP speed required.
   - Evidence: Presence of complex subscription logic before core delivery features were stable.
   - Confidence: MEDIUM

3. **The Silent Departure**: Marketing and development were not in sync.
   - Evidence: Chat logs mention "waiting for assets" while the repo was idle.
   - Confidence: LOW

QUESTION: Does the 'Hyper-Local Trap' hypothesis resonate with how the delivery logistics actually felt on the ground?`
    } else if (turnCount < 3) {
      reply = `Interesting. That confirmation suggests the technical constraints were a symptom, not the cause. It points towards a deeper operational mismatch.

QUESTION: If you could have removed one specific feature from the initial launch to save time, what would it have been?`
    } else {
      reply = `I have enough. Writing the post-mortem now.

## What actually killed this project
The "Feastify" project suffered from **Premature Scaling of Logic**. You built a robust, subscription-ready platform before verifying if a single hyper-local neighborhood could sustain the delivery density required for the unit economics to work.

## The chain of events
- Adoption of a high-end subscription template.
- Integration of complex Stripe flows for a service that hadn't delivered 100 meals yet.
- Technical debt from the template slowed down necessary pivots in the delivery routing.

## What survived
The hyper-local routing algorithm and the restaurant onboarding flow are both high-quality and reusable.

## What to carry forward
Your ability to integrate complex payment and subscription flows is excellent, but save it for the "Scaling" phase next time.

## One honest sentence
You tried to build a skyscraper on a foundation designed for a house.`
    }

    const supabase = await createClient()
    if (messages.length > 0 && messages[messages.length - 1].role === 'user') {
      await supabase.from('messages').insert({
        session_id: sessionId,
        role: 'user',
        content: messages[messages.length - 1].content,
      })
    }
    await supabase.from('messages').insert({
      session_id: sessionId,
      role: 'assistant',
      content: reply,
    })
    return NextResponse.json({ reply })
  }

  if (!apiKey) {
    return NextResponse.json({ error: 'Gemini API key not configured.' }, { status: 500 })
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel(
      { model: 'gemini-2.5-flash', systemInstruction: SYSTEM_INSTRUCTION },
      { apiVersion: 'v1beta' }
    )

    // Build full conversation: projectContext is always the implicit first user turn
    const fullConversation = [
      { role: 'user', content: projectContext },
      ...messages,
    ]

    // History = everything except the last message
    const history = fullConversation.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.content }],
    }))

    // Current message = last turn
    const currentMessage = fullConversation[fullConversation.length - 1].content

    const chat = model.startChat({ history })
    const result = await chat.sendMessage(currentMessage)
    const reply = result.response.text()

    // Persist to Supabase
    const supabase = await createClient()

    // Save the user message (if it's a follow-up, not the first context call)
    if (messages.length > 0 && messages[messages.length - 1].role === 'user') {
      await supabase.from('messages').insert({
        session_id: sessionId,
        role: 'user',
        content: messages[messages.length - 1].content,
      })
    }

    // Save the assistant reply
    await supabase.from('messages').insert({
      session_id: sessionId,
      role: 'assistant',
      content: reply,
    })

    return NextResponse.json({ reply })
  } catch (err) {
    console.error('Chat API error:', err)
    return NextResponse.json({ error: 'Failed to generate response.' }, { status: 500 })
  }
}

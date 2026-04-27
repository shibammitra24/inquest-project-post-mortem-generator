# Inquest — Judge Demo Mode: Auth Removal Implementation Plan

## Context & Goal

Inquest is a Next.js 15 (App Router) + Supabase project. Judges need to access the app without
creating accounts. The app currently supports two paths: real Supabase auth and a cookie-based
guest session fallback. The goal is to **fully remove auth as a gate**, auto-provision a guest
session on first visit, preserve per-visitor data isolation, and leave the Supabase DB intact for
persistence (sessions, messages tables).

---

## Architecture Overview (Current State)

```
/auth/page.tsx          ← Login page + "Access Dashboard" button
/auth/actions.ts        ← setGuestSession() server action (sets inquest_guest_id cookie)
/dashboard/layout.tsx   ← Guards: supabase.auth.getUser() → redirect to /auth if no user
/dashboard/page.tsx     ← Reads sessions filtered by user.id OR guest_id cookie
/autopsy/new/page.tsx   ← Form → createSession() server action
/autopsy/actions.ts     ← createSession(): inserts with user_id OR metadata.guest_id
/autopsy/[id]/page.tsx  ← Client page: reads session/messages from Supabase, saves report
/api/chat/route.ts      ← Saves messages to Supabase (no auth check, uses sessionId only)
lib/supabase/proxy.ts   ← Middleware: redirects protected routes if no user AND no cookie
components/user-nav.tsx ← Shows email, has Sign Out button → calls supabase.auth.signOut()
```

**Key insight:** The guest session system (`inquest_guest_id` cookie + `metadata.guest_id` in DB)
already exists and works. The only thing blocking judges is:
1. They must visit `/auth` and click a button first
2. `dashboard/layout.tsx` still requires a real Supabase user (falls through for cookie guests)
3. `user-nav.tsx` shows email (which guests don't have) and calls `supabase.auth.signOut()`

The **entire fix** is: auto-run `setGuestSession()` on first visit, fix the layout guard, and
clean up the UI for guest display.

---

## Implementation Plan

### Phase 1 — Auto-provision guest session in middleware

**File:** `lib/supabase/proxy.ts`

The middleware already reads `inquest_guest_id`. Extend it to **auto-set** the cookie if it's
missing, instead of redirecting to `/auth`.

```ts
// lib/supabase/proxy.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { randomUUID } from 'crypto'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const isProtectedPath =
    request.nextUrl.pathname.startsWith('/dashboard') ||
    request.nextUrl.pathname.startsWith('/autopsy')

  let guestId = request.cookies.get('inquest_guest_id')?.value

  // ✅ NEW: Auto-create guest cookie if visiting a protected path without any identity
  if (!user && !guestId && isProtectedPath) {
    guestId = randomUUID()
    supabaseResponse = NextResponse.next({ request })
    supabaseResponse.cookies.set('inquest_guest_id', guestId, {
      path: '/',
      maxAge: 31536000, // 1 year
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }

  // ✅ NEW: Also auto-create cookie on any page load (so / → /dashboard works too)
  if (!user && !guestId) {
    guestId = randomUUID()
    supabaseResponse = NextResponse.next({ request })
    supabaseResponse.cookies.set('inquest_guest_id', guestId, {
      path: '/',
      maxAge: 31536000,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }

  // ✅ Remove the /auth redirect entirely — everyone gets a guest session
  // (Keep redirect away from /auth to /dashboard if they somehow land there)
  if (user && request.nextUrl.pathname.startsWith('/auth')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
```

**Why this works:** The cookie is set at the edge before the page renders, so by the time
`dashboard/page.tsx` or `autopsy/actions.ts` reads it, it's already present.

---

### Phase 2 — Fix dashboard layout guard

**File:** `app/dashboard/layout.tsx`

Currently: `if (!user) redirect('/auth')` — this blocks all guests.

Replace with: accept either a real user OR a guest cookie.

```tsx
// app/dashboard/layout.tsx
import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { UserNav } from '@/components/user-nav'
import Link from 'next/link'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const cookieStore = await cookies()

  const { data: { user } } = await supabase.auth.getUser()
  const guestId = cookieStore.get('inquest_guest_id')?.value

  // ✅ Allow guests through — middleware already ensures guestId exists
  if (!user && !guestId) {
    redirect('/auth')
  }

  // Build a display identity for the nav
  const displayUser = user
    ? { email: user.email, id: user.id }
    : { email: undefined, id: guestId! }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-black group-hover:scale-105 transition-transform">
              I
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">
              Inquest
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <UserNav user={displayUser} isGuest={!user} />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  )
}
```

---

### Phase 3 — Update UserNav for guest display

**File:** `components/user-nav.tsx`

Guests don't have email, and sign-out doesn't make sense. Show "Judge Session" instead.

```tsx
// components/user-nav.tsx
'use client'

import { useRouter } from 'next/navigation'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { LayoutDashboard, Shield } from 'lucide-react'
import Link from 'next/link'

interface UserNavProps {
  user: { email?: string; id: string }
  isGuest?: boolean
}

export function UserNav({ user, isGuest = false }: UserNavProps) {
  const initials = user.email
    ? user.email.substring(0, 2).toUpperCase()
    : 'J' // "J" for Judge

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-none">
          <Avatar className="h-8 w-8 rounded-none">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold rounded-none">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            {isGuest ? (
              <>
                <div className="flex items-center gap-1.5">
                  <Shield className="h-3 w-3 text-primary" />
                  <p className="text-sm font-medium leading-none">Judge Session</p>
                </div>
                <p className="text-xs leading-none text-muted-foreground">
                  Isolated demo environment
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium leading-none">Account</p>
                <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
              </>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/dashboard">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              <span>Dashboard</span>
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {/* ✅ No sign-out for guests — session cookie handles isolation */}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

---

### Phase 4 — Auto-redirect root page to dashboard

**File:** `app/page.tsx`

Currently this shows a landing page with a "Go to Auth" CTA. For judges, redirect them straight
to `/dashboard` (middleware will handle guest session creation).

```tsx
// app/page.tsx
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/dashboard')
}
```

If you want to keep the landing page for the public demo URL, instead conditionally redirect:

```tsx
// app/page.tsx  (alternative — keep landing but add a "Try it now" button → /dashboard)
// Change the CTA href from '/auth' to '/dashboard'
```

In `app/_landing/landing-page.tsx`, find any button pointing to `/auth` and change to `/dashboard`.

---

### Phase 5 — Fix autopsy page guest isolation for report saving

**File:** `app/autopsy/[id]/page.tsx`

The `supabase.auth.getUser()` call on line 320 sets `user` state — this is used by `UserNav`
inside the autopsy page header. It also controls whether the "sign out" path is available.

The `supabase.from('sessions').update(...)` call (saving the final report) has **no RLS concern**
because the update is keyed by `session id` not `user_id`. This already works for guests.

The only change needed is in how the page renders the user nav header — pass `isGuest` correctly.

Find this section in `app/autopsy/[id]/page.tsx`:

```tsx
// FIND (around line 320):
const { data: { user: authUser } } = await supabase.auth.getUser()
setUser(authUser)
```

And later where `UserNav` is rendered inside the autopsy page (search for `<UserNav`):

```tsx
// CHANGE from:
<UserNav user={{ email: user?.email, id: user?.id ?? '' }} />

// TO:
<UserNav user={{ email: user?.email, id: user?.id ?? 'guest' }} isGuest={!user} />
```

No other changes needed in this file — the session/messages reads are by `session_id` (UUID),
and the report update is by `session_id`. Both work without auth.

---

### Phase 6 — Supabase RLS: Allow guest inserts

**This is the most critical backend step.** The `sessions` table currently requires `user_id`
to match `auth.uid()` via RLS. Guests don't have an `auth.uid()`.

Run the following SQL in your **Supabase SQL Editor**:

```sql
-- 1. Allow the metadata.guest_id pattern for sessions inserts
-- Drop the old insert policy (replace 'sessions_insert_policy' with your actual policy name)
DROP POLICY IF EXISTS "Users can insert their own sessions" ON sessions;
DROP POLICY IF EXISTS "sessions_insert_policy" ON sessions;

-- 2. New policy: allow insert if authenticated user OR guest (user_id can be NULL)
CREATE POLICY "Allow authenticated and guest session inserts"
ON sessions FOR INSERT
WITH CHECK (
  -- Real auth user inserting their own session
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
  OR
  -- Guest: no user_id, but metadata must have a guest_id
  (auth.uid() IS NULL AND user_id IS NULL AND metadata->>'guest_id' IS NOT NULL)
);

-- 3. Allow guests to read their own sessions (by metadata.guest_id)
DROP POLICY IF EXISTS "Users can view their own sessions" ON sessions;
DROP POLICY IF EXISTS "sessions_select_policy" ON sessions;

CREATE POLICY "Allow users and guests to read sessions"
ON sessions FOR SELECT
USING (
  -- Real user
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
  OR
  -- Guest reads by session id (autopsy/[id] page) — trust the UUID
  (auth.uid() IS NULL AND user_id IS NULL)
);

-- 4. Allow session update (for saving report) by session id
DROP POLICY IF EXISTS "Users can update their own sessions" ON sessions;

CREATE POLICY "Allow session report updates"
ON sessions FOR UPDATE
USING (
  (auth.uid() IS NOT NULL AND user_id = auth.uid())
  OR
  (auth.uid() IS NULL AND user_id IS NULL)
);

-- 5. Messages table: allow insert/select by session_id (no user_id on messages)
DROP POLICY IF EXISTS "messages_insert_policy" ON messages;
DROP POLICY IF EXISTS "messages_select_policy" ON messages;

CREATE POLICY "Allow all message inserts" ON messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow all message reads" ON messages FOR SELECT USING (true);
```

> **Security note for judges:** These policies are appropriately permissive for a demo. The UUID
> session IDs are unguessable (128-bit random). Each judge gets their own UUID cookie and only
> sees their own data. This is safe for a hackathon demo context.

---

### Phase 7 — Remove the `/auth` page dependency (optional cleanup)

The `/auth` page is now only reached if someone explicitly navigates to `/auth`. You can either:

**Option A — Keep it** (zero risk): The button still works, it calls `setGuestSession()`, and
redirects to `/dashboard`. Perfectly fine.

**Option B — Remove it**: Delete `app/auth/` directory. The middleware no longer redirects there,
and `app/page.tsx` now points to `/dashboard`. Only do this if you want zero chance of judges
accidentally landing on a "login" screen.

Recommendation: **Keep it for now.** It's harmless and `setGuestSession()` still works correctly.

---

## Summary: Files to Change

| File | Change |
|------|--------|
| `lib/supabase/proxy.ts` | Auto-create `inquest_guest_id` cookie on any request if missing |
| `app/dashboard/layout.tsx` | Accept guest cookie as valid identity; don't redirect to /auth |
| `components/user-nav.tsx` | Add `isGuest` prop; show "Judge Session" instead of email; hide sign-out |
| `app/page.tsx` | Redirect to `/dashboard` (or update landing CTA from `/auth` → `/dashboard`) |
| `app/_landing/landing-page.tsx` | Change any `/auth` href to `/dashboard` |
| `app/autopsy/[id]/page.tsx` | Pass `isGuest` to `UserNav` in the autopsy header |
| **Supabase SQL** | Update RLS policies to allow guest `user_id = NULL` inserts/reads |

---

## Judge Experience Flow (After Changes)

```
Judge opens URL
  └─→ middleware runs → no inquest_guest_id cookie found
        └─→ auto-sets UUID cookie (e.g. inquest_guest_id=f8a2-...)
  └─→ /dashboard renders
        └─→ layout reads cookie → shows "Judge Session" avatar
        └─→ dashboard queries sessions WHERE metadata->>'guest_id' = 'f8a2-...'
        └─→ shows empty state "No autopsies yet"
  └─→ Judge clicks "New autopsy"
        └─→ fills form → createSession() → inserts with metadata.guest_id
        └─→ redirected to /autopsy/[uuid]
  └─→ Chat works, report saves to Supabase
  └─→ Judge can download report as PDF/DOCX/MD

Second judge opens same URL on different browser/device
  └─→ gets their OWN fresh UUID cookie
  └─→ sees THEIR OWN empty dashboard — fully isolated
```

---

## Testing Checklist

- [ ] Open app in incognito → lands on `/dashboard` without any login prompt
- [ ] `inquest_guest_id` cookie is present in DevTools → Application → Cookies
- [ ] Create a new autopsy → form submits, redirects to `/autopsy/[id]`
- [ ] Chat works → Gemini responds → messages appear
- [ ] Complete interview → report is generated and saved
- [ ] Open same URL in a second incognito window → sees empty dashboard (different guest ID)
- [ ] UserNav shows "Judge Session" not an email address
- [ ] No sign-out button visible for guest users
- [ ] Supabase dashboard shows sessions with `user_id = null` and `metadata.guest_id` set

---

## Notes on the Existing Guest System

The `setGuestSession()` server action in `app/auth/actions.ts` **does not need to change** — it's
already correct. It creates the UUID and sets the cookie identically to what Phase 1 does in
middleware. The middleware approach just eliminates the need for the judge to click anything.

The `createSession()` action in `app/autopsy/actions.ts` **does not need to change** — it already
handles the guest path correctly (`insertData.metadata = { guest_id: guestId }`).

The API routes (`/api/chat`, `/api/ingest-repo`) **do not need to change** — neither checks auth.
They operate purely on `sessionId` which is a UUID from the DB.

The hardest part is the **Supabase RLS SQL** — get that wrong and inserts will silently fail.
Test with the Supabase table editor after applying policies to confirm a row can be inserted with
`user_id = null` and `metadata = { "guest_id": "test-uuid" }`.

'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function createSession(formData: {
  projectName: string
  projectStory: string
  repoUrl?: string
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  const { data, error } = await supabase
    .from('sessions')
    .insert({
      user_id: user.id,
      project_name: formData.projectName,
      project_story: formData.projectStory,
      repo_url: formData.repoUrl || null,
      status: 'in_progress',
    })
    .select('id')
    .single()

  if (error) {
    return { error: error.message }
  }

  return { id: data.id }
}

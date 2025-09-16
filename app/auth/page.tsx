import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AuthForm from '@/components/auth/AuthForm'

export default async function AuthPage() {
  const supabase = createServerSupabase()
  
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session) {
    redirect('/dashboard')
  }

  // Fetch schools for the signup form
  const { data: schools } = await supabase
    .from('schools')
    .select('id, name')
    .order('name')

  return <AuthForm schools={schools || []} />
}
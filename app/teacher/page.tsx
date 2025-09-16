import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Header from '@/components/layout/Header'
import TeacherDashboard from '@/components/dashboard/TeacherDashboard'

export default async function TeacherPage() {
  const supabase = createServerSupabase()
  
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect('/auth')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single()

  if (!profile || (profile.role !== 'teacher' && profile.role !== 'head_teacher')) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={profile} />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Teacher Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Manage your classroom progress and student assessments
          </p>
        </div>

        <TeacherDashboard userId={profile.id} />
      </main>
    </div>
  )
}
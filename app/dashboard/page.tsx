import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Header from '@/components/layout/Header'
import StudentDashboard from '@/components/dashboard/StudentDashboard'
import TeacherDashboard from '@/components/dashboard/TeacherDashboard'

export default async function DashboardPage() {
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

  if (!profile) {
    redirect('/auth')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={profile} />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">
            Welcome back, {profile.full_name}!
          </h1>
          <p className="text-muted-foreground mt-1">
            {profile.role === 'student' && 'Track your academic progress and achievements'}
            {profile.role === 'teacher' && 'Manage your classroom and student progress'}
            {profile.role === 'head_teacher' && 'Oversee school-wide academic performance'}
          </p>
        </div>

        {profile.role === 'student' && <StudentDashboard userId={profile.id} />}
        {(profile.role === 'teacher' || profile.role === 'head_teacher') && (
          <TeacherDashboard userId={profile.id} />
        )}
      </main>
    </div>
  )
}
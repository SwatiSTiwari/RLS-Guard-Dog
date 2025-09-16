'use client'

import { useEffect, useState } from 'react'
import { createClientSupabase } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Plus, Users, BookOpen, TrendingUp, Edit, Trash2 } from 'lucide-react'
import { format } from 'date-fns'

interface Classroom {
  id: string
  name: string
}

interface Student {
  id: string
  full_name: string
  email: string
}

interface ProgressRecord {
  id: string
  subject: string
  score: number
  assignment_name: string
  created_at: string
  student: {
    full_name: string
    email: string
  }
}

export default function TeacherDashboard({ userId }: { userId: string }) {
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [selectedClassroom, setSelectedClassroom] = useState<string>('')
  const [students, setStudents] = useState<Student[]>([])
  const [progress, setProgress] = useState<ProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [addingProgress, setAddingProgress] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null)
  const [editingProgress, setEditingProgress] = useState<ProgressRecord | null>(null)

  const [newProgress, setNewProgress] = useState({
    studentId: '',
    subject: '',
    assignmentName: '',
    score: 0
  })

  const supabase = createClientSupabase()

  useEffect(() => {
    const fetchClassrooms = async () => {
      const { data, error } = await supabase
        .from('classrooms')
        .select('*')
        .eq('teacher_id', userId)

      if (error) {
        console.error('Error fetching classrooms:', error)
      } else {
        setClassrooms(data || [])
        if (data && data.length > 0) {
          setSelectedClassroom(data[0].id)
        }
      }
      setLoading(false)
    }

    fetchClassrooms()
  }, [userId, supabase])

  useEffect(() => {
    if (!selectedClassroom) return

    const fetchClassroomData = async () => {
      // Fetch students in the classroom
      const { data: studentsData, error: studentsError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('role', 'student')
        .in('id', 
          await supabase
            .from('progress')
            .select('student_id')
            .eq('classroom_id', selectedClassroom)
            .then(({ data }) => data?.map(p => p.student_id) || [])
        )

      if (studentsError) {
        console.error('Error fetching students:', studentsError)
      } else {
        setStudents(studentsData || [])
      }

      // Fetch progress for the classroom
      const { data: progressData, error: progressError } = await supabase
        .from('progress')
        .select(`
          *,
          student:profiles(full_name, email)
        `)
        .eq('classroom_id', selectedClassroom)
        .order('created_at', { ascending: false })

      if (progressError) {
        console.error('Error fetching progress:', progressError)
      } else {
        setProgress(progressData || [])
      }
    }

    fetchClassroomData()
  }, [selectedClassroom, supabase])

  const handleAddProgress = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClassroom) return

    setAddingProgress(true)
    setMessage(null)

    try {
      const { error } = await supabase
        .from('progress')
        .insert({
          student_id: newProgress.studentId,
          classroom_id: selectedClassroom,
          subject: newProgress.subject,
          assignment_name: newProgress.assignmentName,
          score: newProgress.score
        })

      if (error) throw error

      setMessage({ type: 'success', text: 'Progress added successfully!' })
      setNewProgress({ studentId: '', subject: '', assignmentName: '', score: 0 })
      
      // Refresh progress data
      const { data: progressData } = await supabase
        .from('progress')
        .select(`
          *,
          student:profiles(full_name, email)
        `)
        .eq('classroom_id', selectedClassroom)
        .order('created_at', { ascending: false })

      setProgress(progressData || [])
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message })
    }

    setAddingProgress(false)
  }

  const handleUpdateProgress = async (progressId: string, updates: Partial<ProgressRecord>) => {
    try {
      const { error } = await supabase
        .from('progress')
        .update(updates)
        .eq('id', progressId)

      if (error) throw error

      setMessage({ type: 'success', text: 'Progress updated successfully!' })
      setEditingProgress(null)
      
      // Refresh progress data
      const { data: progressData } = await supabase
        .from('progress')
        .select(`
          *,
          student:profiles(full_name, email)
        `)
        .eq('classroom_id', selectedClassroom)
        .order('created_at', { ascending: false })

      setProgress(progressData || [])
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message })
    }
  }

  const handleDeleteProgress = async (progressId: string) => {
    try {
      const { error } = await supabase
        .from('progress')
        .delete()
        .eq('id', progressId)

      if (error) throw error

      setMessage({ type: 'success', text: 'Progress deleted successfully!' })
      setProgress(progress.filter(p => p.id !== progressId))
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message })
    }
  }

  const getScoreBadge = (score: number) => {
    if (score >= 90) return <Badge className="bg-green-500">Excellent</Badge>
    if (score >= 80) return <Badge className="bg-blue-500">Good</Badge>
    if (score >= 70) return <Badge className="bg-yellow-500">Fair</Badge>
    return <Badge variant="destructive">Needs Improvement</Badge>
  }

  const classroomAverage = progress.length > 0 
    ? Math.round(progress.reduce((sum, p) => sum + p.score, 0) / progress.length) 
    : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Loading your classrooms...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Classroom Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Classroom</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
            <SelectTrigger>
              <SelectValue placeholder="Select a classroom" />
            </SelectTrigger>
            <SelectContent>
              {classrooms.map((classroom) => (
                <SelectItem key={classroom.id} value={classroom.id}>
                  {classroom.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedClassroom && (
        <>
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{students.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Assignments</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{progress.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Class Average</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{classroomAverage}%</div>
              </CardContent>
            </Card>
          </div>

          {/* Add Progress */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Student Progress</CardTitle>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Progress
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Student Progress</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleAddProgress} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="student">Student</Label>
                      <Select
                        value={newProgress.studentId}
                        onValueChange={(value) => setNewProgress({ ...newProgress, studentId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a student" />
                        </SelectTrigger>
                        <SelectContent>
                          {students.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.full_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject</Label>
                      <Input
                        id="subject"
                        value={newProgress.subject}
                        onChange={(e) => setNewProgress({ ...newProgress, subject: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="assignment">Assignment Name</Label>
                      <Input
                        id="assignment"
                        value={newProgress.assignmentName}
                        onChange={(e) => setNewProgress({ ...newProgress, assignmentName: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="score">Score (0-100)</Label>
                      <Input
                        id="score"
                        type="number"
                        min="0"
                        max="100"
                        value={newProgress.score}
                        onChange={(e) => setNewProgress({ ...newProgress, score: parseInt(e.target.value) })}
                        required
                      />
                    </div>

                    {message && (
                      <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
                        <AlertDescription>{message.text}</AlertDescription>
                      </Alert>
                    )}

                    <Button type="submit" className="w-full" disabled={addingProgress}>
                      {addingProgress ? 'Adding...' : 'Add Progress'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {progress.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No progress records found. Add some progress to get started!
                </p>
              ) : (
                <div className="space-y-4">
                  {progress.map((record) => (
                    <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{record.assignment_name}</h3>
                          {getScoreBadge(record.score)}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {record.student.full_name} • {record.subject}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(record.created_at), 'PPp')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-2xl font-bold mr-4">{record.score}%</div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingProgress(record)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteProgress(record.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Edit Progress Dialog */}
      {editingProgress && (
        <Dialog open={!!editingProgress} onOpenChange={() => setEditingProgress(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Progress</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              handleUpdateProgress(editingProgress.id, {
                subject: formData.get('subject') as string,
                assignment_name: formData.get('assignmentName') as string,
                score: parseInt(formData.get('score') as string)
              })
            }} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  name="subject"
                  defaultValue={editingProgress.subject}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="assignmentName">Assignment Name</Label>
                <Input
                  name="assignmentName"
                  defaultValue={editingProgress.assignment_name}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="score">Score (0-100)</Label>
                <Input
                  name="score"
                  type="number"
                  min="0"
                  max="100"
                  defaultValue={editingProgress.score}
                  required
                />
              </div>

              <Button type="submit" className="w-full">
                Update Progress
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
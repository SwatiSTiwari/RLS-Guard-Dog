'use client'

import { createClientSupabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { BookOpen, LogOut, User } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface HeaderProps {
  user: {
    id: string
    email: string
    full_name: string
    role: 'student' | 'teacher' | 'head_teacher'
  }
}

export default function Header({ user }: HeaderProps) {
  const supabase = createClientSupabase()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.reload()
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'head_teacher':
        return <Badge variant="default">Head Teacher</Badge>
      case 'teacher':
        return <Badge variant="secondary">Teacher</Badge>
      case 'student':
        return <Badge variant="outline">Student</Badge>
      default:
        return null
    }
  }

  return (
    <header className="border-b bg-white">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <BookOpen className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">ClassProgress</h1>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              {getRoleBadge(user.role)}
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {user.full_name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium">{user.full_name}</p>
                    <p className="w-[200px] truncate text-sm text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  )
}
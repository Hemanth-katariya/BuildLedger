import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useProjects } from '@/context/ProjectContext'
import { Bell, Search, Menu, LogOut, User, Settings } from 'lucide-react'
import {
  Avatar, AvatarFallback,
  Button,
  Input,
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui'
import SignOutConfirmModal from '@/components/auth/SignOutConfirmModal'

export default function Header({ projectId }) {
  const { user, logout } = useAuth()
  const { currentProject } = useProjects()
  const navigate = useNavigate()
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  return (
    <header className="sticky top-0 z-10 h-16 bg-surface/80 backdrop-blur-md border-b border-border flex items-center justify-between px-6">
      {/* Left */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="md:hidden text-text-secondary">
          <Menu size={20} />
        </Button>
        {currentProject && (
          <span className="text-[15px] font-semibold text-text-primary">
            {currentProject.name}
          </span>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-5">
        {/* Search */}
        <div className="relative hidden md:flex">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
          <input
            type="text"
            placeholder="Search..."
            className="w-64 h-9 pl-9 pr-4 rounded-full border border-border bg-background text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all duration-200"
          />
        </div>

        {/* Notification bell */}
        <Button variant="ghost" size="icon" className="relative text-text-secondary">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger rounded-full" />
        </Button>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 cursor-pointer bg-transparent border-none outline-none">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-accent/15 text-accent text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-text-primary hidden sm:inline">
                {user?.name?.split(' ')[0]}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-sm font-medium">{user?.name}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => navigate(`/projects/${projectId}/settings`)}
              className="cursor-pointer"
            >
              <Settings size={14} className="mr-2 text-accent" />
              Project & Security Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setConfirmSignOut(true)}
              className="text-danger focus:text-danger cursor-pointer"
            >
              <LogOut size={14} className="mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SignOutConfirmModal
        isOpen={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={() => { logout(); navigate('/login') }}
      />
    </header>
  )
}

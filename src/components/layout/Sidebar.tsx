'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Users, LogOut, PlusCircle, UserPlus, Bell, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import Avatar from '@/components/ui/Avatar'
import type { Group, Profile } from '@/types'

interface SidebarProps {
  groups: Group[]
  profile: Profile
  friends: Pick<Profile, 'id' | 'email' | 'full_name' | 'avatar_url'>[]
  notificationCount: number
}

export default function Sidebar({ groups, profile, friends, notificationCount }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside className="flex h-full w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-gray-100 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600">
          <span className="text-sm font-bold text-white">₹</span>
        </div>
        <span className="text-lg font-bold text-gray-900">paiso</span>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
        <Link
          href="/dashboard"
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            pathname === '/dashboard'
              ? 'bg-orange-50 text-orange-700'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          )}
        >
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </Link>

        <Link
          href="/notifications"
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            pathname === '/notifications'
              ? 'bg-orange-50 text-orange-700'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          )}
        >
          <Bell className="h-4 w-4" />
          <span className="flex-1">Notifications</span>
          {notificationCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-700">
              {notificationCount}
            </span>
          )}
        </Link>

        <Link
          href="/activity"
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            pathname === '/activity'
              ? 'bg-orange-50 text-orange-700'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          )}
        >
          <Clock className="h-4 w-4" />
          Activity
        </Link>

        {/* Groups section */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between px-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Groups
            </span>
            <Link
              href="/groups/new"
              className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              title="New group"
            >
              <PlusCircle className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col gap-0.5">
            {groups.map(group => (
              <Link
                key={group.id}
                href={`/groups/${group.id}`}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  pathname.startsWith(`/groups/${group.id}`)
                    ? 'bg-orange-50 text-orange-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                )}
              >
                <Users className="h-4 w-4 shrink-0" />
                <span className="truncate">{group.name}</span>
              </Link>
            ))}

            {groups.length === 0 && (
              <p className="px-3 py-2 text-xs text-gray-400">No groups yet.</p>
            )}
          </div>
        </div>

        {/* Friends section */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between px-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Friends
            </span>
            <Link
              href="/friends/new"
              className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              title="Add friend expense"
            >
              <UserPlus className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col gap-0.5">
            {friends.map(friend => (
              <Link
                key={friend.id}
                href={`/friends/${friend.id}`}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  pathname.startsWith(`/friends/${friend.id}`)
                    ? 'bg-orange-50 text-orange-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                )}
              >
                <Avatar name={friend.full_name || friend.email} avatarUrl={friend.avatar_url} size="xs" />
                <span className="truncate">{friend.full_name || friend.email}</span>
              </Link>
            ))}

            {friends.length === 0 && (
              <p className="px-3 py-2 text-xs text-gray-400">No friends yet.</p>
            )}
          </div>
        </div>
      </nav>

      {/* User */}
      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar name={profile.full_name || profile.email} avatarUrl={profile.avatar_url} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">
              {profile.full_name || 'You'}
            </p>
            <p className="truncate text-xs text-gray-400">{profile.email}</p>
          </div>
          <button
            onClick={signOut}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}

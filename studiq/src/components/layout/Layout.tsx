import { NavLink, useNavigate } from 'react-router-dom'
import { Home, Users, MessageCircle, UserPlus, LogOut, BookOpen } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useEffect, useState } from 'react'
import type { Profile } from '../../lib/supabase'

const NAV = [
  { to: '/feed', icon: Home, label: 'Feed' },
  { to: '/friends', icon: UserPlus, label: 'Amigos' },
  { to: '/groups', icon: BookOpen, label: 'Grupos' },
  { to: '/chat', icon: MessageCircle, label: 'Chat' },
  { to: '/profile', icon: Users, label: 'Perfil' },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from('profiles').select('*').eq('id', data.user.id).single()
          .then(({ data: p }) => setProfile(p))
      }
    })
  }, [])

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <div className="flex h-screen bg-[#f9f9f8]">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-white border-r border-gray-100 flex flex-col h-screen sticky top-0">
        <div className="px-5 h-14 flex items-center border-b border-gray-100">
          <span className="text-lg font-bold tracking-tight">StudiQ</span>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${isActive ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50 hover:text-black'}`
              }>
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-100">
          {profile && (
            <div className="flex items-center gap-2 px-3 py-2 mb-1">
              <div className="w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-medium">
                {(profile.full_name || profile.username)?.[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate">{profile.full_name || profile.username}</div>
                <div className="text-xs text-gray-400 truncate">@{profile.username}</div>
              </div>
            </div>
          )}
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-black hover:bg-gray-50 transition w-full">
            <LogOut size={16} /> Salir
          </button>
        </div>
      </aside>
      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}

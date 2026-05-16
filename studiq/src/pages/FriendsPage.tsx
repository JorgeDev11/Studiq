import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Profile, FriendRequest } from '../lib/supabase'
import { Search, UserPlus, Check, X } from 'lucide-react'

export default function FriendsPage() {
  const [tab, setTab] = useState<'search' | 'requests' | 'friends'>('friends')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Profile[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([])
  const [friends, setFriends] = useState<Profile[]>([])
  const [me, setMe] = useState<string | null>(null)
  const [sent, setSent] = useState<Set<string>>(new Set())

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id || null
      setMe(uid)
      if (!uid) return
      loadRequests(uid)
      loadFriends(uid)
    })
  }, [])

  const loadRequests = async (uid: string) => {
    const { data } = await supabase.from('friend_requests')
      .select('*, sender:profiles!sender_id(*)')
      .eq('receiver_id', uid).eq('status', 'pending')
    setRequests(data || [])
  }

  const loadFriends = async (uid: string) => {
    const { data } = await supabase.from('friend_requests')
      .select('*, sender:profiles!sender_id(*), receiver:profiles!receiver_id(*)')
      .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
      .eq('status', 'accepted')
    const list = (data || []).map((r: any) => r.sender_id === uid ? r.receiver : r.sender)
    setFriends(list)
  }

  const search = async () => {
    if (!query.trim()) return
    const { data } = await supabase.from('profiles')
      .select('*').ilike('username', `%${query}%`).neq('id', me!).limit(10)
    setResults(data || [])
  }

  const addFriend = async (userId: string) => {
    await supabase.from('friend_requests').insert({ sender_id: me, receiver_id: userId })
    setSent(prev => new Set([...prev, userId]))
  }

  const respond = async (id: string, status: 'accepted' | 'rejected') => {
    await supabase.from('friend_requests').update({ status }).eq('id', id)
    loadRequests(me!)
    if (status === 'accepted') loadFriends(me!)
  }

  const TABS = [
    { key: 'friends', label: 'Amigos' },
    { key: 'requests', label: `Solicitudes${requests.length > 0 ? ` (${requests.length})` : ''}` },
    { key: 'search', label: 'Buscar' },
  ]

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <h1 className="text-xl font-semibold mb-6">Amigos</h1>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg mb-6">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={`flex-1 text-sm py-1.5 rounded-md transition ${tab === t.key ? 'bg-white font-medium shadow-sm' : 'text-gray-500'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'search' && (
        <div>
          <div className="flex gap-2 mb-4">
            <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()}
              placeholder="Buscar por usuario..." className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            <button onClick={search} className="bg-black text-white px-4 py-2 rounded-lg text-sm">
              <Search size={14} />
            </button>
          </div>
          <div className="space-y-2">
            {results.map(u => (
              <div key={u.id} className="bg-white rounded-xl border border-gray-100 p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-medium">
                    {(u.full_name || u.username)?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{u.full_name || u.username}</div>
                    <div className="text-xs text-gray-400">@{u.username}</div>
                  </div>
                </div>
                <button onClick={() => addFriend(u.id)} disabled={sent.has(u.id)}
                  className="text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:border-gray-400 transition disabled:opacity-40">
                  {sent.has(u.id) ? 'Enviado' : 'Agregar'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'requests' && (
        <div className="space-y-2">
          {requests.map(r => (
            <div key={r.id} className="bg-white rounded-xl border border-gray-100 p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-medium">
                  {((r.sender as any)?.full_name || (r.sender as any)?.username)?.[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-medium">{(r.sender as any)?.full_name || (r.sender as any)?.username}</div>
                  <div className="text-xs text-gray-400">@{(r.sender as any)?.username}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => respond(r.id, 'accepted')} className="w-8 h-8 bg-black text-white rounded-lg flex items-center justify-center">
                  <Check size={14} />
                </button>
                <button onClick={() => respond(r.id, 'rejected')} className="w-8 h-8 border border-gray-200 rounded-lg flex items-center justify-center">
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
          {requests.length === 0 && <div className="text-center text-sm text-gray-300 py-8">Sin solicitudes pendientes</div>}
        </div>
      )}

      {tab === 'friends' && (
        <div className="space-y-2">
          {friends.map(f => (
            <div key={f.id} className="bg-white rounded-xl border border-gray-100 p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-medium">
                {(f.full_name || f.username)?.[0]?.toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium">{f.full_name || f.username}</div>
                <div className="text-xs text-gray-400">@{f.username}</div>
              </div>
            </div>
          ))}
          {friends.length === 0 && <div className="text-center text-sm text-gray-300 py-8">Aún no tienes amigos agregados</div>}
        </div>
      )}
    </div>
  )
}

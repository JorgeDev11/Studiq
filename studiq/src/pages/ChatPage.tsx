import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Message, Profile, Group } from '../lib/supabase'
import { Send, MessageCircle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'

export default function ChatPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [me, setMe] = useState<Profile | null>(null)
  const [friends, setFriends] = useState<Profile[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [activeType, setActiveType] = useState<'friend' | 'group' | null>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return
      supabase.from('profiles').select('*').eq('id', data.user.id).single()
        .then(({ data: p }) => setMe(p))
      loadFriends(data.user.id)
      loadGroups(data.user.id)
    })
  }, [])

  useEffect(() => {
    if (!id || !me) return
    // Determine if id is a group or friend
    const isGroup = groups.find(g => g.id === id)
    if (isGroup) {
      setActiveType('group')
      loadGroupMessages(id)
    } else {
      setActiveType('friend')
      loadDMs(id)
    }
  }, [id, me, groups])

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadFriends = async (uid: string) => {
    const { data } = await supabase.from('friend_requests')
      .select('*, sender:profiles!sender_id(*), receiver:profiles!receiver_id(*)')
      .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`).eq('status', 'accepted')
    setFriends((data || []).map((r: any) => r.sender_id === uid ? r.receiver : r.sender))
  }

  const loadGroups = async (uid: string) => {
    const { data } = await supabase.from('group_members').select('group:groups(*)').eq('user_id', uid)
    setGroups((data || []).map((d: any) => d.group))
  }

  const loadGroupMessages = async (groupId: string) => {
    const { data } = await supabase.from('messages').select('*, sender:profiles!sender_id(*)')
      .eq('group_id', groupId).order('created_at').limit(50)
    setMessages(data || [])
  }

  const loadDMs = async (friendId: string) => {
    if (!me) return
    const { data } = await supabase.from('messages').select('*, sender:profiles!sender_id(*)')
      .or(`and(sender_id.eq.${me.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${me.id})`)
      .order('created_at').limit(50)
    setMessages(data || [])
  }

  const send = async () => {
    if (!text.trim() || !me || !id) return
    const msg: any = { sender_id: me.id, content: text.trim(), type: 'text' }
    if (activeType === 'group') msg.group_id = id
    else msg.receiver_id = id
    await supabase.from('messages').insert(msg)
    setText('')
    if (activeType === 'group') loadGroupMessages(id)
    else loadDMs(id)
  }

  const activeName = id
    ? (groups.find(g => g.id === id)?.name || friends.find(f => f.id === id)?.full_name || friends.find(f => f.id === id)?.username)
    : null

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-56 bg-white border-r border-gray-100 flex flex-col">
        <div className="p-3 border-b border-gray-100">
          <div className="text-xs font-medium text-gray-400 uppercase tracking-wide px-2 mb-2">Grupos</div>
          {groups.map(g => (
            <button key={g.id} onClick={() => navigate(`/chat/${g.id}`)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${id === g.id ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
              {g.name}
            </button>
          ))}
        </div>
        <div className="p-3">
          <div className="text-xs font-medium text-gray-400 uppercase tracking-wide px-2 mb-2">Privados</div>
          {friends.map(f => (
            <button key={f.id} onClick={() => navigate(`/chat/${f.id}`)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${id === f.id ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
              {f.full_name || f.username}
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {id ? (
          <>
            <div className="h-12 border-b border-gray-100 bg-white flex items-center px-4">
              <span className="text-sm font-medium">{activeName}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map(msg => {
                const isMe = msg.sender_id === me?.id
                return (
                  <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                    {!isMe && (
                      <div className="w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs shrink-0">
                        {(msg.sender?.full_name || msg.sender?.username)?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className={`max-w-xs ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                      {!isMe && activeType === 'group' && (
                        <div className="text-xs text-gray-400 mb-1">{msg.sender?.full_name || msg.sender?.username}</div>
                      )}
                      <div className={`px-3 py-2 rounded-xl text-sm ${isMe ? 'bg-black text-white' : 'bg-white border border-gray-100 text-gray-800'}`}>
                        {msg.content}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={bottom} />
            </div>
            <div className="p-3 bg-white border-t border-gray-100 flex gap-2">
              <input value={text} onChange={e => setText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
                placeholder="Escribe un mensaje..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm" />
              <button onClick={send} className="bg-black text-white w-9 h-9 rounded-lg flex items-center justify-center">
                <Send size={14} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-300">
            <MessageCircle size={32} className="mb-2" />
            <span className="text-sm">Selecciona una conversación</span>
          </div>
        )}
      </div>
    </div>
  )
}

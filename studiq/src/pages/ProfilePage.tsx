import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Profile, Post } from '../lib/supabase'

export default function ProfilePage() {
  const { id } = useParams()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [me, setMe] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ full_name: '', bio: '' })

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id || null
      setMe(uid)
      const targetId = id || uid
      if (!targetId) return
      supabase.from('profiles').select('*').eq('id', targetId).single()
        .then(({ data: p }) => {
          setProfile(p)
          setForm({ full_name: p?.full_name || '', bio: p?.bio || '' })
        })
      supabase.from('posts').select('*').eq('user_id', targetId).order('created_at', { ascending: false })
        .then(({ data: ps }) => setPosts(ps || []))
    })
  }, [id])

  const save = async () => {
    if (!me) return
    await supabase.from('profiles').update(form).eq('id', me)
    setProfile(prev => prev ? { ...prev, ...form } : prev)
    setEditing(false)
  }

  if (!profile) return <div className="flex items-center justify-center h-64 text-sm text-gray-300">Cargando...</div>

  const isMe = me === profile.id

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <div className="bg-white rounded-xl border border-gray-100 p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-900 text-white flex items-center justify-center text-2xl font-semibold">
            {(profile.full_name || profile.username)?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            {editing ? (
              <div className="space-y-2">
                <input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Nombre" />
                <textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none" placeholder="Bio" rows={2} />
                <div className="flex gap-2">
                  <button onClick={save} className="bg-black text-white text-xs px-3 py-1.5 rounded-lg">Guardar</button>
                  <button onClick={() => setEditing(false)} className="text-xs text-gray-400 px-3 py-1.5 rounded-lg border">Cancelar</button>
                </div>
              </div>
            ) : (
              <>
                <div className="font-semibold">{profile.full_name || profile.username}</div>
                <div className="text-sm text-gray-400">@{profile.username}</div>
                {profile.bio && <div className="text-sm text-gray-600 mt-1">{profile.bio}</div>}
                {isMe && (
                  <button onClick={() => setEditing(true)} className="mt-2 text-xs text-gray-400 border border-gray-200 px-3 py-1.5 rounded-lg hover:border-gray-400 transition">
                    Editar perfil
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-50 flex gap-6">
          <div className="text-center">
            <div className="text-lg font-semibold">{posts.length}</div>
            <div className="text-xs text-gray-400">Publicaciones</div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {posts.map(post => (
          <div key={post.id} className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-sm text-gray-700">{post.content}</p>
            <div className="text-xs text-gray-300 mt-2">{new Date(post.created_at).toLocaleDateString('es')}</div>
          </div>
        ))}
        {posts.length === 0 && <div className="text-center text-sm text-gray-300 py-8">Sin publicaciones</div>}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Post, Profile } from '../lib/supabase'
import { Heart, Image as ImageIcon, X } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [me, setMe] = useState<Profile | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from('profiles').select('*').eq('id', data.user.id).single()
          .then(({ data: p }) => setMe(p))
      }
    })
    loadPosts()
  }, [])

  const loadPosts = async () => {
    const { data } = await supabase
      .from('posts')
      .select('*, user:profiles(*)')
      .order('created_at', { ascending: false })
      .limit(50)
    if (data) setPosts(data)
  }

  const publish = async () => {
    if (!content.trim() || !me) return
    setLoading(true)
    await supabase.from('posts').insert({ user_id: me.id, content: content.trim() })
    setContent('')
    await loadPosts()
    setLoading(false)
  }

  const like = async (post: Post) => {
    await supabase.rpc('toggle_like', { p_post_id: post.id, p_user_id: me!.id })
    await loadPosts()
  }

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <h1 className="text-xl font-semibold mb-6">Feed</h1>

      {/* Compose */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-6">
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="¿Qué estás estudiando?"
          rows={3}
          className="w-full text-sm resize-none text-gray-700 placeholder-gray-300"
        />
        <div className="flex justify-end mt-3">
          <button
            onClick={publish}
            disabled={loading || !content.trim()}
            className="bg-black text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 transition disabled:opacity-30"
          >
            Publicar
          </button>
        </div>
      </div>

      {/* Posts */}
      <div className="space-y-4">
        {posts.map(post => (
          <div key={post.id} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-medium">
                {(post.user?.full_name || post.user?.username)?.[0]?.toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium">{post.user?.full_name || post.user?.username}</div>
                <div className="text-xs text-gray-400">
                  {formatDistanceToNow(new Date(post.created_at), { locale: es, addSuffix: true })}
                </div>
              </div>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed mb-3">{post.content}</p>
            <button onClick={() => like(post)} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-black transition">
              <Heart size={14} />
              {post.likes_count}
            </button>
          </div>
        ))}
        {posts.length === 0 && (
          <div className="text-center text-sm text-gray-300 py-12">No hay publicaciones aún</div>
        )}
      </div>
    </div>
  )
}

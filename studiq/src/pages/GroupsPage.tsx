import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Group } from '../lib/supabase'
import { Plus, Hash } from 'lucide-react'

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [me, setMe] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [code, setCode] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id || null
      setMe(uid)
      if (!uid) return
      loadGroups(uid)
    })
  }, [])

  const loadGroups = async (uid: string) => {
    const { data } = await supabase.from('group_members')
      .select('group:groups(*)')
      .eq('user_id', uid)
    setGroups((data || []).map((d: any) => d.group))
  }

  const createGroup = async () => {
    if (!name.trim() || !me) return
    const { data: g } = await supabase.from('groups').insert({
      name: name.trim(), description: desc.trim(), owner_id: me
    }).select().single()
    if (g) {
      await supabase.from('group_members').insert({ group_id: g.id, user_id: me, role: 'owner' })
      setName(''); setDesc(''); setShowCreate(false)
      loadGroups(me)
    }
  }

  const joinGroup = async () => {
    if (!code.trim() || !me) return
    const { data: g } = await supabase.from('groups').select('*').eq('invite_code', code.trim()).single()
    if (!g) return alert('Código inválido')
    await supabase.from('group_members').insert({ group_id: g.id, user_id: me })
    setCode(''); setShowJoin(false)
    loadGroups(me)
  }

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">Grupos</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowJoin(!showJoin)} className="text-sm border border-gray-200 px-3 py-1.5 rounded-lg hover:border-gray-400 transition">
            Unirse
          </button>
          <button onClick={() => setShowCreate(!showCreate)} className="text-sm bg-black text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition flex items-center gap-1">
            <Plus size={14} /> Crear
          </button>
        </div>
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4 space-y-3">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Nombre del grupo"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Descripción (opcional)"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <button onClick={createGroup} className="bg-black text-white text-sm px-4 py-2 rounded-lg">Crear grupo</button>
        </div>
      )}

      {showJoin && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4 flex gap-2">
          <input value={code} onChange={e => setCode(e.target.value)} placeholder="Código de invitación"
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <button onClick={joinGroup} className="bg-black text-white text-sm px-4 py-2 rounded-lg">Unirse</button>
        </div>
      )}

      <div className="space-y-2">
        {groups.map(g => (
          <div key={g.id} className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center">
                <Hash size={16} className="text-gray-400" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium">{g.name}</div>
                {g.description && <div className="text-xs text-gray-400">{g.description}</div>}
              </div>
              <div className="text-xs text-gray-300 font-mono">{g.invite_code}</div>
            </div>
          </div>
        ))}
        {groups.length === 0 && <div className="text-center text-sm text-gray-300 py-8">No perteneces a ningún grupo aún</div>}
      </div>
    </div>
  )
}

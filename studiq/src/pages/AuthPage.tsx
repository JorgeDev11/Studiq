import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handle = async () => {
    setLoading(true)
    setError('')
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError('Correo o contraseña incorrectos')
    } else {
      const username = email.split('@')[0].replace(/[^a-z0-9]/gi, '').toLowerCase()
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { data: { username, full_name: username } }
      })
      if (error) setError('Error al crear cuenta. Intenta con otro correo.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-white flex">
      <div className="hidden lg:flex flex-1 bg-[#f0ede8] items-center justify-center p-16">
        <div>
          <div className="text-5xl font-bold tracking-tight text-black mb-4">StudiQ</div>
          <div className="text-lg text-gray-500 max-w-xs">Estudia junto a tus compañeros. Comparte, aprende y avanza.</div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="text-2xl font-semibold mb-1">{mode === 'login' ? 'Bienvenido' : 'Crear cuenta'}</div>
          <div className="text-sm text-gray-400 mb-8">{mode === 'login' ? 'Inicia sesión para continuar' : 'Regístrate gratis'}</div>
          
          <div className="space-y-3">
            <input
              type="email"
              placeholder="Correo electrónico"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:border-black transition"
            />
            <input
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handle()}
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:border-black transition"
            />
          </div>

          {error && <div className="mt-3 text-sm text-red-500">{error}</div>}

          <button
            onClick={handle}
            disabled={loading}
            className="mt-4 w-full bg-black text-white rounded-lg py-3 text-sm font-medium hover:bg-gray-800 transition disabled:opacity-50"
          >
            {loading ? '...' : mode === 'login' ? 'Entrar' : 'Registrarse'}
          </button>

          <div className="mt-4 text-center text-sm text-gray-400">
            {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
            <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="text-black font-medium underline">
              {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Profile = {
  id: string
  username: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  color: string
  online_at: string | null
  created_at: string
}

export type Group = {
  id: string
  name: string
  description: string | null
  invite_code: string
  owner_id: string
  color: string
  created_at: string
}

export type Message = {
  id: string
  group_id: string | null
  sender_id: string
  receiver_id: string | null
  content: string
  type: string
  created_at: string
  sender?: Profile
}

export type FriendRequest = {
  id: string
  sender_id: string
  receiver_id: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
  sender?: Profile
  receiver?: Profile
}

export type Post = {
  id: string
  user_id: string
  content: string
  image_url: string | null
  likes_count: number
  created_at: string
  user?: Profile
  liked?: boolean
}

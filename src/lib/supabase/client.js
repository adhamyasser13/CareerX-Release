import { createClient } from '@supabase/supabase-js'

let client

export function getSupabaseClient() {
  if (client) return client

  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.')
  }

  let parsedUrl
  try {
    parsedUrl = new URL(url)
  } catch {
    throw new Error('VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL.')
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL.')
  }
  let jwtRole
  if (key.split('.').length === 3) {
    try {
      const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      jwtRole = JSON.parse(atob(payload)).role
    } catch {
      throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY is invalid.')
    }
  }
  if (key.startsWith('sb_secret_') || (jwtRole && jwtRole !== 'anon')) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY must be a public key.')
  }

  client = createClient(url, key)
  return client
}

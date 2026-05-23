import { createClient } from '@supabase/supabase-js'

// Admin client (service role) - SERVER ONLY
let adminClient = null
export function getAdminClient() {
  if (!adminClient) {
    adminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )
  }
  return adminClient
}

// Verify a user's access token, return { user, profile } or null
export async function getUserFromRequest(request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) return null
  const admin = getAdminClient()
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data?.user) return null
  const { data: profile } = await admin
    .from('profiles')
    .select('id, email, role, full_name')
    .eq('id', data.user.id)
    .single()
  return { user: data.user, profile }
}

import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase is not configured yet')
  return supabase
}

export async function hasAnyAdmin() {
  if (!isSupabaseConfigured || !supabase) return false
  const { data, error } = await supabase.rpc('has_any_admin')
  if (error) throw new Error(error.message)
  return Boolean(data)
}

export async function claimInitialAdmin() {
  const client = requireClient()
  const { error } = await client.rpc('claim_initial_admin')
  if (error) throw new Error(error.message)
}

export async function listAdminTeam() {
  const client = requireClient()
  const { data, error } = await client.rpc('admin_list_team')
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({
    userId: r.user_id,
    email: r.email,
    fullName: r.full_name,
    role: r.role,
    createdAt: r.created_at,
  }))
}

export async function setTeamRoleByEmail(email, role) {
  const client = requireClient()
  const { error } = await client.rpc('admin_set_role_by_email', {
    p_email: email.trim(),
    p_role: role,
  })
  if (error) throw new Error(error.message)
}

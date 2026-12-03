import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Read before createClient: the client strips the token hash from the URL as it signs in.
// A password-reset link lands here with '#…type=recovery'.
export const openedFromRecoveryLink = /(^|[#&])type=recovery(&|$)/.test(window.location.hash)

export const isConfigured = Boolean(url && anonKey && !url.includes('your-project-ref'))

export const supabase: SupabaseClient = createClient(
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder-anon-key',
)

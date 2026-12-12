import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { config } from '../config'

export const supabase: SupabaseClient | null = config.cloudEnabled ? createClient(config.supabaseUrl!, config.supabaseKey!) : null

export function db(): SupabaseClient {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://grvsddlatmilvljurfsa.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdydnNkZGxhdG1pbHZsanVyZnNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NjY1NjksImV4cCI6MjA5MTA0MjU2OX0.AK3dwbtGM7Mn1DZqeF6Cr6397DbV6hwhC-AGjOWyTOc'

// ЯВНО вказуємо використовувати localStorage
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: localStorage
  }
})

// Додаємо функцію для діагностики
export const checkSupabaseStorage = () => {
  const key = `sb-${supabaseUrl.split('//')[1].split('.')[0]}-auth-token`
  const data = localStorage.getItem(key)
  console.log(`🔍 [checkSupabaseStorage] Key: ${key}`)
  console.log(`🔍 [checkSupabaseStorage] Data exists: ${!!data}`)
  if (data) {
    try {
      const parsed = JSON.parse(data)
      console.log(`🔍 [checkSupabaseStorage] Has user: ${!!parsed.user}`)
      console.log(`🔍 [checkSupabaseStorage] User email: ${parsed.user?.email}`)
      console.log(`🔍 [checkSupabaseStorage] Has access_token: ${!!parsed.access_token}`)
    } catch(e) {}
  }
  return data
}
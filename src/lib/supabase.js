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

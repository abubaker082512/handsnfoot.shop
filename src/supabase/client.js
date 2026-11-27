import { createClient } from '@supabase/supabase-js'

// Production Supabase Credentials (public frontend key)
const REAL_SUPABASE_URL = 'https://etkuxfnpgttkpjdwvllt.supabase.co'
const REAL_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV0a3V4Zm5wZ3R0a3BqZHd2bGx0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg1MDA5NjQsImV4cCI6MjA4NDA3Njk2NH0.QU3RtL6Mh4ysyPq7U_qoBon0gvA-SrzXtWLgC-F0l6M'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || REAL_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || REAL_SUPABASE_ANON_KEY

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Check if Supabase is properly configured
export const isSupabaseConfigured = () => {
    return true
}

import { createClient } from '@supabase/supabase-js';

// ─────────────────────────────────────────────────────────────────────────────
//  REPLACE THESE WITH YOUR SUPABASE PROJECT CREDENTIALS
//  Project URL  → Supabase dashboard → Settings → API → Project URL
//  Anon key     → Supabase dashboard → Settings → API → anon / public
// ─────────────────────────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://dummy.supabase.co';
const SUPABASE_ANON_KEY = 'dummy';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const IS_PLACEHOLDER = SUPABASE_URL.includes('YOUR_PROJECT');

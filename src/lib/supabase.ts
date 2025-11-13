import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase 环境变量未配置');
  console.error('VITE_SUPABASE_URL:', supabaseUrl ? '已设置' : '未设置');
  console.error('VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? '已设置' : '未设置');
  throw new Error('Supabase 环境变量未配置，请检查 Vercel 环境变量设置');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

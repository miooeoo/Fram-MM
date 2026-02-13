import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ⚠️ 사용자의 Supabase URL과 Key를 입력해야 합니다.
const SUPABASE_URL = 'https://yestfwjnvujqfkktmlhg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inllc3Rmd2pudnVqcWZra3RtbGhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAwOTIxNzksImV4cCI6MjA4NTY2ODE3OX0.XbglWGNcxyNe7NMP3W7ZQSm51QBneUVCe26_qGKHDiQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

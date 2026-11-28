import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://djzjbdzbcepkhhrlecpf.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRqempiZHpiY2Vwa2hocmxlY3BmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MTQxMzUsImV4cCI6MjExMTM5MDEzNX0.GZGdDYPWAQSQiCDuXdBBvlUt9tpveKxqrkokMvWLjNk'
);

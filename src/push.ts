import { supabase } from './supabase';

export async function sendDorfPush(title: string, body: string) {
  try {
    const { data } = await supabase.from('push_subs').select('sub');
    if (!data || data.length === 0) return;
    await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, subs: data.map((d: any) => d.sub) })
    });
  } catch (e) {
    console.error('Push-Fehler:', e);
  }
}

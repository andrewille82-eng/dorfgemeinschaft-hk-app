import { supabase } from './supabase';

export async function sendDorfPush(title: string, body: string) {
  try {
    const { data, error } = await supabase.from('push_subs').select('sub');
    if (error) {
      window.alert('Datenbank-Fehler: ' + error.message);
      return;
    }
    if (!data || data.length === 0) {
      window.alert('Noch kein Handy registriert! Bitte oben auf 🔔 Push tippen.');
      return;
    }
    const res = await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, subs: data.map((d: any) => d.sub) })
    });
    const info = await res.text();
    if (!res.ok) {
      window.alert('Vercel-Fehler (' + res.status + '): ' + info);
    }
  } catch (e: any) {
    window.alert('Netzwerk-Fehler: ' + e.message);
  }
}

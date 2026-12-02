import { supabase } from './supabase';

export async function sendDorfPush(title: string, body: string, tab = 'aktuelles') {
  try {
    const { data } = await supabase.from('push_subs').select('sub');
    if (!data || data.length === 0) return;
    await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, tab, subs: data.map((d: any) => d.sub) })
    });
  } catch (e) { console.error(e); }
}

export async function sendRolePush(roles: string[], title: string, body: string, tab = 'aktuelles') {
  try {
    const { data } = await supabase.from('push_subs').select('sub').in('role', roles);
    if (!data || data.length === 0) return;
    await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, tab, subs: data.map((d: any) => d.sub) })
    });
  } catch (e) { console.error(e); }
}

export async function sendVorstandPush(title: string, body: string) {
  return sendRolePush(['vorstand'], title, body, 'vorstand');
}

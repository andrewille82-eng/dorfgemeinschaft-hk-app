import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';

export const ADMIN_NAMES = ['André Wille', 'Thorsten Koch'];

export function AdminTab({ profile }: { profile: any }) {
  const [members, setMembers] = useState<any[]>([]);
  const isAdmin = ADMIN_NAMES.includes(profile?.full_name);

  const loadMembers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('full_name');
    if (data) setMembers(data);
  };

  useEffect(() => {
    if (isAdmin) loadMembers();
  }, [isAdmin]);

  if (!isAdmin) {
    return <div style={st.card}>Nur fuer Admins sichtbar.</div>;
  }

  const changeRole = async (id: string, newRole: string) => {
    await supabase.from('profiles').update({ role: newRole }).eq('id', id);
    loadMembers();
  };

  return (
    <div style={st.card}>
      <b>Mitglieder & Rollen verwalten (Admin)</b>
      <p style={{ color: '#64748b', margin: '4px 0 12px 0' }}>Lege fest, wer ins Festkomitee, Geraetewart, Toilettenwagen oder Vorstand gehoert:</p>
      {members.map(m => (
        <div key={m.id} style={{ padding: '10px 0', borderBottom: '1px solid #eee' }}>
          <div style={{ marginBottom: '4px' }}><b>{m.full_name}</b></div>
          <select value={m.role} onChange={e => changeRole(m.id, e.target.value)} style={{ ...st.inp, marginBottom: 0 }}>
            <option value="mitglied">Mitglied</option>
            <option value="festkomitee">Festkomitee</option>
            <option value="geraetewart">Geraetewart</option>
            <option value="toilettenwagen">Toilettenwagen</option>
            <option value="vorstand">Vorstand</option>
          </select>
        </div>
      ))}
    </div>
  );
}

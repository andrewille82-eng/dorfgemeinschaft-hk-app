import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';

export function VorstandTab({ profile }: { profile: any }) {
  const [members, setMembers] = useState<any[]>([]);
  const [vMsgs, setVMsgs] = useState<any[]>([]);
  const [vTxt, setVTxt] = useState('');
  const [files, setFiles] = useState([
    { id: 1, name: 'Protokoll_Nov.pdf', url: '' },
    { id: 2, name: 'Kassenbericht_Q4.xlsx', url: '' },
    { id: 3, name: 'Satzung_HK_eV.pdf', url: '' }
  ]);

  const loadData = async () => {
    const { data: profs } = await supabase.from('profiles').select('*').order('full_name');
    if (profs) setMembers(profs);
    const { data: msgs } = await supabase.from('messages').select('*').eq('is_vorstand_only', true).order('created_at', { ascending: true });
    if (msgs) setVMsgs(msgs);
  };

  useEffect(() => { if (profile?.role === 'vorstand') loadData(); }, [profile]);

  if (profile?.role !== 'vorstand') return <div style={st.card}>Nur fuer Vorstand sichtbar.</div>;

  const changeRole = async (id: string, newRole: string) => {
    await supabase.from('profiles').update({ role: newRole }).eq('id', id);
    loadData();
  };

  const sendVMsg = async () => {
    if (!vTxt.trim()) return;
    await supabase.from('messages').insert({ channel: 'vorstand', sender_name: profile.full_name, text: vTxt.trim(), is_vorstand_only: true });
    setVTxt('');
    loadData();
  };

  const downloadFile = (f: { name: string; url: string }) => {
    const a = document.createElement('a');
    a.href = f.url || 'data:text/plain;charset=utf-8,' + encodeURIComponent('Beispieldatei: ' + f.name);
    a.download = f.name;
    a.click();
  };

  return (
    <div>
      <div style={st.card}>
        <b>Mitglieder & Rollen verwalten</b>
        <p style={{ color: '#64748b', margin: '4px 0 10px 0' }}>Lege fest, wer ins Festkomitee, Geraetewart, Toilettenwagen oder Vorstand gehoert:</p>
        {members.map(m => (
          <div key={m.id} style={{ padding: '8px 0', borderBottom: '1px solid #eee' }}>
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

      <div style={st.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '6px' }}>
          <b>Dateiablage</b>
          <label style={{ ...st.btn, flexShrink: 0 }}>+ Datei<input type="file" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.item(0); if (f) setFiles([{ id: Date.now(), name: f.name, url: URL.createObjectURL(f) }, ...files]); }} /></label>
        </div>
        {files.map(f => (
          <div key={f.id} style={{ padding: '8px 0', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
            <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
              <button onClick={() => downloadFile(f)} style={{ background: '#d8f3dc', color: '#1b4332', border: 'none', borderRadius: '6px', padding: '6px 10px', fontWeight: 'bold', cursor: 'pointer' }}>↓ Laden</button>
              <button onClick={() => window.confirm(`Datei "${f.name}" entfernen?`) && setFiles(files.filter(x => x.id !== f.id))} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '6px', padding: '6px 10px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            </div>
          </div>
        ))}
      </div>

      <div style={st.card}>
        <b>Vorstands-Kanal (Live)</b>
        {vMsgs.map(m => (
          <div key={m.id} style={{ background: '#fffbeb', padding: '8px', margin: '6px 0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div>
              <div><b>{m.sender_name}:</b> {m.text}</div>
              <small style={{ color: '#92400e' }}>{new Date(m.created_at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small>
            </div>
            <button onClick={async () => { await supabase.from('messages').delete().eq('id', m.id); loadData(); }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer', flexShrink: 0 }}>✕</button>
          </div>
        ))}
        <div style={{ marginTop: '10px' }}>
          <input value={vTxt} onChange={e => setVTxt(e.target.value)} placeholder="Intern..." style={st.inp} />
          <button onClick={sendVMsg} style={{ ...st.btn, width: '100%' }}>Senden</button>
        </div>
      </div>
    </div>
  );
}

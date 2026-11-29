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
        <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 8px 0' }}>Lege fest, wer ins Festkomitee, Geraetewart oder Vorstand gehoert:</p>
        {members.map(m => (
          <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #eee', fontSize: '13px' }}>
            <span>{m.full_name}</span>
            <select value={m.role} onChange={e => changeRole(m.id, e.target.value)} style={{ padding: '4px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '12px' }}>
              <option value="mitglied">Mitglied</option>
              <option value="festkomitee">Festkomitee</option>
               <option value="toilettenwagen">Toilettenwagen</option>
              <option value="geraetewart">Geraetewart</option>
              <option value="vorstand">Vorstand</option>
            </select>
          </div>
        ))}
      </div>

      <div style={st.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <b>Dateiablage</b>
          <label style={st.btn}>+ Datei<input type="file" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.item(0); if (f) setFiles([{ id: Date.now(), name: f.name, url: URL.createObjectURL(f) }, ...files]); }} /></label>
        </div>
        {files.map(f => (
          <div key={f.id} style={{ fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '8px' }}>{f.name}</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button onClick={() => downloadFile(f)} style={{ background: '#d8f3dc', color: '#1b4332', border: 'none', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>↓ Laden</button>
              <button onClick={() => window.confirm(`Datei "${f.name}" entfernen?`) && setFiles(files.filter(x => x.id !== f.id))} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            </div>
          </div>
        ))}
      </div>

      <div style={st.card}>
        <b>Vorstands-Kanal (Live)</b>
        {vMsgs.map(m => (
          <div key={m.id} style={{ fontSize: '13px', background: '#fffbeb', padding: '6px', margin: '4px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><b>{m.sender_name}:</b> {m.text}<br /><small style={{ color: '#92400e', fontSize: '10px' }}>{new Date(m.created_at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div>
            <button onClick={async () => { await supabase.from('messages').delete().eq('id', m.id); loadData(); }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
          <input value={vTxt} onChange={e => setVTxt(e.target.value)} placeholder="Intern..." style={{ flex: 1, padding: '6px' }} />
          <button onClick={sendVMsg} style={st.btn}>Senden</button>
        </div>
      </div>
    </div>
  );
}

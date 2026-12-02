import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendVorstandPush } from './push';

export function VorstandTab({ profile }: { profile: any }) {
  const [vMsgs, setVMsgs] = useState<any[]>([]);
  const [vTxt, setVTxt] = useState('');
  const [files, setFiles] = useState([
    { id: 1, name: 'Protokoll_Nov.pdf', url: '' },
    { id: 2, name: 'Kassenbericht_Q4.xlsx', url: '' },
    { id: 3, name: 'Satzung_HK_eV.pdf', url: '' }
  ]);

  const loadData = async () => {
    const { data: msgs } = await supabase.from('messages').select('*').eq('is_vorstand_only', true).order('created_at', { ascending: false });
    if (msgs) setVMsgs(msgs);
  };

  useEffect(() => { if (profile?.role === 'vorstand') loadData(); }, [profile]);

  if (profile?.role !== 'vorstand') return <div style={st.card}>Nur fuer Vorstand sichtbar.</div>;

  const sendVMsg = async () => {
    if (!vTxt.trim()) return;
    const msgText = vTxt.trim();
    await supabase.from('messages').insert({ channel: 'vorstand', sender_name: profile.full_name, text: msgText, is_vorstand_only: true });
    await sendVorstandPush(`Vorstand (${profile.full_name})`, msgText);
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
        <div style={{ margin: '10px 0 12px 0', paddingBottom: '12px', borderBottom: '1px solid #cbd5e1' }}>
          <input value={vTxt} onChange={e => setVTxt(e.target.value)} placeholder="Intern schreiben..." style={st.inp} />
          <button onClick={sendVMsg} style={{ ...st.btn, width: '100%' }}>Senden</button>
        </div>
        {vMsgs.map((m, idx) => {
          const isNewest = idx === 0;
          return (
            <div key={m.id} style={{ background: isNewest ? '#fefce8' : '#fffbeb', border: isNewest ? '1px solid #eab308' : 'none', padding: '8px', margin: '6px 0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div>
                <div>
                  {isNewest && <span style={{ background: '#eab308', color: '#1b4332', padding: '1px 6px', borderRadius: '5px', fontWeight: 'bold', fontSize: '13px', marginRight: '6px' }}>NEU</span>}
                  <b>{m.sender_name}:</b> {m.text}
                </div>
                <small style={{ color: '#92400e' }}>{new Date(m.created_at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small>
              </div>
              <button onClick={async () => { await supabase.from('messages').delete().eq('id', m.id); loadData(); }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer', flexShrink: 0 }}>✕</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

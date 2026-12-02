import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendDorfPush, sendRolePush } from './push';

export function GruppenTab({ profile }: any) {
  const [channels, setChannels] = useState<string[]>([]);
  const [grp, setGrp] = useState('');
  const [msgs, setMsgs] = useState<any[]>([]);
  const [txt, setTxt] = useState('');
  const [newGrp, setNewGrp] = useState('');
  const isVorstand = profile?.role === 'vorstand';

  const loadChannels = async () => {
    const { data } = await supabase.from('channels').select('name');
    if (data) {
      const list = data.map((c: any) => c.name);
      setChannels(list);
      if (!grp || !list.includes(grp)) setGrp(list.at(0) || '');
    }
  };

  const loadMsgs = async (ch: string) => {
    if (!ch) return;
    const { data } = await supabase.from('messages').select('*').eq('channel', ch).eq('is_vorstand_only', false).order('created_at', { ascending: false });
    if (data) setMsgs(data);
  };

  useEffect(() => { loadChannels(); }, []);
  useEffect(() => { loadMsgs(grp); }, [grp]);

  const addChannel = async () => {
    const name = newGrp.trim();
    if (!name) return;
    await supabase.from('channels').insert({ name });
    setNewGrp('');
    await loadChannels();
    setGrp(name);
  };

  const removeChannel = async () => {
    if (!grp || !window.confirm(`Kanal "${grp}" wirklich komplett löschen?`)) return;
    await supabase.from('channels').delete().eq('name', grp);
    await supabase.from('messages').delete().eq('channel', grp);
    loadChannels();
  };

  const sendMsg = async () => {
    if (!txt.trim() || !grp) return;
    const msgText = txt.trim();
    await supabase.from('messages').insert({ channel: grp, sender_name: profile.full_name, text: msgText, is_vorstand_only: false });
    await sendDorfPush(`${grp} (${profile.full_name})`, msgText, 'gruppen');
    setTxt('');
    loadMsgs(grp);
  };

  return (
    <div style={st.card}>
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', marginBottom: '10px', paddingBottom: '6px' }}>
        {channels.map(g => (
          <button key={g} onClick={() => setGrp(g)} style={{ ...st.btn, background: grp === g ? '#1b4332' : '#ddd', color: grp === g ? '#fff' : '#000', whiteSpace: 'nowrap', flexShrink: 0 }}>{g}</button>
        ))}
      </div>

      {isVorstand && (
        <div style={{ marginBottom: '14px', borderBottom: '1px solid #cbd5e1', paddingBottom: '12px' }}>
          <input value={newGrp} onChange={e => setNewGrp(e.target.value)} placeholder="Neuer Kanal..." style={st.inp} />
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={addChannel} style={{ ...st.btn, flex: 1 }}>+ Kanal</button>
            {grp && <button onClick={removeChannel} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '8px', padding: '12px 14px', fontWeight: 'bold', cursor: 'pointer' }}>Löschen</button>}
          </div>
        </div>
      )}

      {grp ? (
        <div>
          <div style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid #cbd5e1' }}>
            <input value={txt} onChange={e => setTxt(e.target.value)} placeholder="Nachricht schreiben..." style={st.inp} />
            <button onClick={sendMsg} style={{ ...st.btn, width: '100%' }}>Senden</button>
          </div>

          {msgs.map((m, idx) => {
            const isNewest = idx === 0;
            return (
              <div key={m.id} style={{ borderBottom: '1px solid #eee', padding: '8px', marginBottom: '4px', borderRadius: isNewest ? '8px' : '0', background: isNewest ? '#fefce8' : 'transparent', border: isNewest ? '1px solid #eab308' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div>
                  <div>
                    {isNewest && <span style={{ background: '#eab308', color: '#1b4332', padding: '1px 6px', borderRadius: '5px', fontWeight: 'bold', fontSize: '13px', marginRight: '6px' }}>NEU</span>}
                    <b>{m.sender_name}:</b> {m.text}
                  </div>
                  <small style={{ color: '#64748b' }}>{new Date(m.created_at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small>
                </div>
                {isVorstand && <button onClick={async () => { await supabase.from('messages').delete().eq('id', m.id); loadMsgs(grp); }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer', flexShrink: 0 }}>✕</button>}
              </div>
            );
          })}
        </div>
      ) : <p style={{ color: '#64748b' }}>Keine Kanäle vorhanden.</p>}
    </div>
  );
}

export function PlanerTab({ profile }: any) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [ev, setEv] = useState('Dorffest');
  const [newEv, setNewEv] = useState('');
  const [nTask, setNTask] = useState('');
  const [nWho, setNWho] = useState('');
  const isVorstand = profile?.role === 'vorstand';

  const loadTasks = async () => {
    const { data } = await supabase.from('tasks').select('*').order('id');
    if (data) setTasks(data);
  };
  useEffect(() => { loadTasks(); }, []);

  const events = Array.from(new Set(['Dorffest', ...tasks.map(t => t.event_name), ...(newEv ? [] : [ev])])).filter(Boolean);

  const addTask = async (title: string, owner: string, eventName = ev) => {
    const who = owner || 'Offen';
    await supabase.from('tasks').insert({ event_name: eventName, title, owner: who, status: 'Offen' });
    await sendRolePush(
      ['festkomitee', 'vorstand'],
      `Planer (${eventName})`,
      `Neue Aufgabe: ${title} (${who})`,
      'planer'
    );
    loadTasks();
  };

  const eventTasks = tasks.filter(t => t.event_name === ev);

  return (
    <div style={st.card}>
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', marginBottom: '10px', paddingBottom: '6px' }}>
        {events.map(x => <button key={x} onClick={() => setEv(x)} style={{ ...st.btn, background: ev === x ? '#1b4332' : '#ddd', color: ev === x ? '#fff' : '#000', whiteSpace: 'nowrap', flexShrink: 0 }}>{x}</button>)}
      </div>

      {isVorstand && (
        <div style={{ marginBottom: '12px' }}>
          <input value={newEv} onChange={e => setNewEv(e.target.value)} placeholder="Neues Event..." style={st.inp} />
          <button onClick={() => { if (newEv.trim()) { setEv(newEv.trim()); addTask('Planung starten', 'Vorstand', newEv.trim()); setNewEv(''); } }} style={{ ...st.btn, width: '100%' }}>+ Event anlegen</button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '6px' }}>
        <small style={{ color: '#64748b' }}>Aufgabe antippen zum Abhaken</small>
        {isVorstand && ev && <button onClick={async () => { if (window.confirm(`Event "${ev}" entfernen?`)) { await supabase.from('tasks').delete().eq('event_name', ev); loadTasks(); } }} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '6px', padding: '6px 10px', fontWeight: 'bold', cursor: 'pointer', flexShrink: 0 }}>Event entfernen</button>}
      </div>

      {eventTasks.map((t, idx) => {
        const isLast = idx === eventTasks.length - 1;
        return (
          <div key={t.id} style={{ padding: '10px', margin: '8px 0', background: isLast ? '#fefce8' : '#f1f5f9', border: isLast ? '1px solid #eab308' : 'none', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div onClick={async () => { const next = t.status === 'Offen' ? 'In Arbeit' : t.status === 'In Arbeit' ? 'Erledigt' : 'Offen'; await supabase.from('tasks').update({ status: next }).eq('id', t.id); loadTasks(); }} style={{ flex: 1, cursor: 'pointer' }}>
              <div style={{ textDecoration: t.status === 'Erledigt' ? 'line-through' : 'none' }}>
                {isLast && <span style={{ background: '#eab308', color: '#1b4332', padding: '1px 6px', borderRadius: '5px', fontWeight: 'bold', fontSize: '13px', marginRight: '6px' }}>NEU</span>}
                {t.title} ({t.owner})
              </div>
              <b style={{ color: t.status === 'Erledigt' ? '#15803d' : '#b45309' }}>{t.status}</b>
            </div>
            {isVorstand && <button onClick={async () => { await supabase.from('tasks').delete().eq('id', t.id); loadTasks(); }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer', flexShrink: 0 }}>✕</button>}
          </div>
        );
      })}

      {isVorstand && (
        <div style={{ marginTop: '12px', borderTop: '1px solid #cbd5e1', paddingTop: '10px' }}>
          <input value={nTask} onChange={e => setNTask(e.target.value)} placeholder="Neue Aufgabe verteilen..." style={st.inp} />
          <input value={nWho} onChange={e => setNWho(e.target.value)} placeholder="Wer?" style={st.inp} />
          <button onClick={() => { if (nTask.trim()) { addTask(nTask.trim(), nWho.trim()); setNTask(''); setNWho(''); } }} style={{ ...st.btn, width: '100%' }}>+ Zuweisen</button>
        </div>
      )}
    </div>
  );
}

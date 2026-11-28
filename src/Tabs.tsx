import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';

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
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('channel', ch)
      .eq('is_vorstand_only', false)
      .order('created_at', { ascending: true });
    if (data) setMsgs(data);
  };

  useEffect(() => {
    loadChannels();
  }, []);
  useEffect(() => {
    loadMsgs(grp);
  }, [grp]);

  const addChannel = async () => {
    const name = newGrp.trim();
    if (!name) return;
    await supabase.from('channels').insert({ name });
    setNewGrp('');
    await loadChannels();
    setGrp(name);
  };

  const removeChannel = async () => {
    if (!grp || !window.confirm(`Kanal "${grp}" wirklich komplett löschen?`))
      return;
    await supabase.from('channels').delete().eq('name', grp);
    await supabase.from('messages').delete().eq('channel', grp);
    loadChannels();
  };

  const sendMsg = async () => {
    if (!txt.trim() || !grp) return;
    await supabase
      .from('messages')
      .insert({
        channel: grp,
        sender_name: profile.full_name,
        text: txt.trim(),
        is_vorstand_only: false,
      });
    setTxt('');
    loadMsgs(grp);
  };

  return (
    <div style={st.card}>
      <div
        style={{
          display: 'flex',
          gap: '4px',
          overflowX: 'auto',
          marginBottom: '8px',
          paddingBottom: '4px',
        }}
      >
        {channels.map((g) => (
          <button
            key={g}
            onClick={() => setGrp(g)}
            style={{
              ...st.btn,
              background: grp === g ? '#1b4332' : '#ddd',
              color: grp === g ? '#fff' : '#000',
              whiteSpace: 'nowrap',
            }}
          >
            {g}
          </button>
        ))}
      </div>
      {isVorstand && (
        <div
          style={{
            display: 'flex',
            gap: '4px',
            marginBottom: '10px',
            borderBottom: '1px solid #eee',
            paddingBottom: '8px',
          }}
        >
          <input
            value={newGrp}
            onChange={(e) => setNewGrp(e.target.value)}
            placeholder="Neuer Kanal..."
            style={{ flex: 1, padding: '6px', fontSize: '12px' }}
          />
          <button onClick={addChannel} style={st.btn}>
            + Kanal
          </button>
          {grp && (
            <button
              onClick={removeChannel}
              style={{
                background: '#fee2e2',
                color: '#b91c1c',
                border: 'none',
                borderRadius: '6px',
                padding: '0 8px',
                fontSize: '11px',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              Löschen
            </button>
          )}
        </div>
      )}
      {grp ? (
        <div>
          {msgs.map((m) => (
            <div
              key={m.id}
              style={{
                fontSize: '13px',
                borderBottom: '1px solid #eee',
                padding: '6px 0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div>
                  <b>{m.sender_name}:</b> {m.text}
                </div>
                <small style={{ color: '#64748b', fontSize: '11px' }}>
                  {new Date(m.created_at).toLocaleString('de-DE', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </small>
              </div>
              {isVorstand && (
                <button
                  onClick={async () => {
                    await supabase.from('messages').delete().eq('id', m.id);
                    loadMsgs(grp);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#b91c1c',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <div style={{ display: 'flex', gap: '4px', marginTop: '8px' }}>
            <input
              value={txt}
              onChange={(e) => setTxt(e.target.value)}
              placeholder="Nachricht..."
              style={{ flex: 1, padding: '6px' }}
            />
            <button onClick={sendMsg} style={st.btn}>
              Senden
            </button>
          </div>
        </div>
      ) : (
        <p style={{ fontSize: '13px', color: '#64748b' }}>
          Keine Kanäle vorhanden.
        </p>
      )}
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
  useEffect(() => {
    loadTasks();
  }, []);

  const events = Array.from(
    new Set([
      'Dorffest',
      ...tasks.map((t) => t.event_name),
      ...(newEv ? [] : [ev]),
    ])
  ).filter(Boolean);

  const addTask = async (title: string, owner: string, eventName = ev) => {
    await supabase
      .from('tasks')
      .insert({
        event_name: eventName,
        title,
        owner: owner || 'Offen',
        status: 'Offen',
      });
    loadTasks();
  };

  return (
    <div style={st.card}>
      <div
        style={{
          display: 'flex',
          gap: '4px',
          overflowX: 'auto',
          marginBottom: '8px',
        }}
      >
        {events.map((x) => (
          <button
            key={x}
            onClick={() => setEv(x)}
            style={{
              ...st.btn,
              background: ev === x ? '#1b4332' : '#ddd',
              color: ev === x ? '#fff' : '#000',
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {isVorstand && (
        <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
          <input
            value={newEv}
            onChange={(e) => setNewEv(e.target.value)}
            placeholder="Neues Event..."
            style={{ flex: 1, padding: '6px' }}
          />
          <button
            onClick={() => {
              if (newEv.trim()) {
                setEv(newEv.trim());
                addTask('Planung starten', 'Vorstand', newEv.trim());
                setNewEv('');
              }
            }}
            style={st.btn}
          >
            + Event
          </button>
        </div>
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '4px',
        }}
      >
        <small style={{ color: '#64748b' }}>Aufgabe antippen zum Abhaken</small>
        {isVorstand && ev && (
          <button
            onClick={async () => {
              if (window.confirm(`Event "${ev}" entfernen?`)) {
                await supabase.from('tasks').delete().eq('event_name', ev);
                loadTasks();
              }
            }}
            style={{
              background: '#fee2e2',
              color: '#b91c1c',
              border: 'none',
              borderRadius: '4px',
              padding: '2px 7px',
              fontSize: '11px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Event entfernen
          </button>
        )}
      </div>
      {tasks
        .filter((t) => t.event_name === ev)
        .map((t) => (
          <div
            key={t.id}
            style={{
              padding: '8px',
              margin: '6px 0',
              background: '#f1f5f9',
              borderRadius: '6px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
            }}
          >
            <div
              onClick={async () => {
                const next =
                  t.status === 'Offen'
                    ? 'In Arbeit'
                    : t.status === 'In Arbeit'
                    ? 'Erledigt'
                    : 'Offen';
                await supabase
                  .from('tasks')
                  .update({ status: next })
                  .eq('id', t.id);
                loadTasks();
              }}
              style={{
                flex: 1,
                display: 'flex',
                justifyContent: 'space-between',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  textDecoration:
                    t.status === 'Erledigt' ? 'line-through' : 'none',
                }}
              >
                {t.title} ({t.owner})
              </span>
              <b
                style={{
                  color: t.status === 'Erledigt' ? '#15803d' : '#b45309',
                  marginRight: '8px',
                }}
              >
                {t.status}
              </b>
            </div>
            {isVorstand && (
              <button
                onClick={async () => {
                  await supabase.from('tasks').delete().eq('id', t.id);
                  loadTasks();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#b91c1c',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      {isVorstand && (
        <div
          style={{
            marginTop: '10px',
            borderTop: '1px solid #eee',
            paddingTop: '8px',
          }}
        >
          <input
            value={nTask}
            onChange={(e) => setNTask(e.target.value)}
            placeholder="Neue Aufgabe verteilen..."
            style={st.inp}
          />
          <div style={{ display: 'flex', gap: '4px' }}>
            <input
              value={nWho}
              onChange={(e) => setNWho(e.target.value)}
              placeholder="Wer?"
              style={{ flex: 1, padding: '6px' }}
            />
            <button
              onClick={() => {
                if (nTask.trim()) {
                  addTask(nTask.trim(), nWho.trim());
                  setNTask('');
                  setNWho('');
                }
              }}
              style={st.btn}
            >
              + Zuweisen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

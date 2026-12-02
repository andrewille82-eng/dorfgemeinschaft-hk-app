import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendDorfPush } from './push';

export function KalenderTab({ profile }: { profile: any }) {
  const [events, setEvents] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('19:00');
  const [loc, setLoc] = useState('Lindenplatz');
  const [note, setNote] = useState('');
  const isVorstand = profile?.role === 'vorstand';

  const loadEvents = async () => {
    const { data } = await supabase.from('events').select('*').order('event_date', { ascending: true });
    if (data) setEvents(data);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const activeEvents = events.filter(ev => !ev.event_date || String(ev.event_date) >= todayIso);
  const newestId = activeEvents.length > 0 ? Math.max(...activeEvents.map(e => Number(e.id) || 0)) : 0;

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    const evTitle = title.trim();
    const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('de-DE', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    await supabase.from('events').insert({
      title: evTitle,
      event_date: date,
      event_time: time,
      location: loc,
      note
    });

    await sendDorfPush(
      `Neuer Termin: ${evTitle}`,
      `${formattedDate} um ${time} Uhr${loc ? ' • ' + loc : ''}`,
      'kalender'
    );

    setTitle('');
    setDate('');
    setNote('');
    loadEvents();
  };

  const downloadIcs = (ev: any) => {
    const d = ev.event_date.replace(/-/g, '');
    const t = (ev.event_time || '19:00').replace(':', '') + '00';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${d}T${t}`,
      `SUMMARY:${ev.title}`,
      `LOCATION:${ev.location || ''}`,
      `DESCRIPTION:${ev.note || 'Dorfgemeinschaft Helsinghausen Kreuzriehe e.V.'}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    a.download = `${ev.title.replace(/[^a-zA-Z0-9]/g, '_')}.ics`;
    a.click();
  };

  return (
    <div>
      {isVorstand && (
        <form onSubmit={addEvent} style={st.card}>
          <b>+ Neuen Termin in Dorf-Kalender eintragen</b>
          <input style={{ ...st.inp, marginTop: '8px' }} placeholder="Veranstaltung (z. B. Osterfeuer)..." value={title} onChange={e => setTitle(e.target.value)} required />
          <div style={{ display: 'flex', gap: '6px' }}>
            <input style={{ ...st.inp, flex: 1 }} type="date" value={date} onChange={e => setDate(e.target.value)} required />
            <input style={{ ...st.inp, width: '130px' }} type="time" value={time} onChange={e => setTime(e.target.value)} />
          </div>
          <input style={st.inp} placeholder="Ort (z. B. Lindenplatz / DGH)..." value={loc} onChange={e => setLoc(e.target.value)} />
          <input style={st.inp} placeholder="Kurze Info (optional)..." value={note} onChange={e => setNote(e.target.value)} />
          <button type="submit" style={{ ...st.btn, width: '100%' }}>Termin speichern</button>
        </form>
      )}

      {activeEvents.length === 0 ? (
        <div style={st.card}>Noch keine anstehenden Termine eingetragen.</div>
      ) : activeEvents.map(ev => {
        const isNewest = ev.id === newestId;
        return (
          <div key={ev.id} style={{ ...st.card, border: isNewest ? '2px solid #eab308' : 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                {isNewest && <span style={{ background: '#eab308', color: '#1b4332', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', marginRight: '8px' }}>NEU</span>}
                <b style={{ color: '#1b4332' }}>{new Date(ev.event_date + 'T00:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })} • {ev.event_time} Uhr</b>
              </div>
              {isVorstand && <button onClick={async () => { if (window.confirm('Termin entfernen?')) { await supabase.from('events').delete().eq('id', ev.id); loadEvents(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>}
            </div>
            <div style={{ fontWeight: 'bold', margin: '4px 0' }}>{ev.title}</div>
            {ev.location && <div style={{ color: '#475569' }}>Ort: {ev.location}</div>}
            {ev.note && <p style={{ margin: '4px 0' }}>{ev.note}</p>}
            <button onClick={() => downloadIcs(ev)} style={{ ...st.btn, marginTop: '8px', background: '#d8f3dc', color: '#1b4332', width: '100%' }}>+ In Handy-Kalender speichern</button>
          </div>
        );
      })}
    </div>
  );
}

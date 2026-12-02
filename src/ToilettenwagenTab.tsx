import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendRolePush } from './push';

export function ToilettenwagenTab({ profile }: { profile: any }) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [subTab, setSubTab] = useState<'aktuell' | 'vergangen'>('aktuell');
  const [renter, setRenter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [setupTime, setSetupTime] = useState('10:00');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const isVorstand = profile?.role === 'vorstand';

  const loadBookings = async () => {
    const { data } = await supabase.from('toilettenwagen').select('*').order('date_from', { ascending: true });
    if (data) setBookings(data);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  if (profile?.role !== 'vorstand' && profile?.role !== 'toilettenwagen') {
    return <div style={st.card}>Nur fuer Team Toilettenwagen und Vorstand sichtbar.</div>;
  }

  const fmtDate = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });

  const addBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renter.trim() || !dateFrom || !dateTo || !address.trim()) return;
    if (dateTo < dateFrom) {
      window.alert('Das "Bis-Datum" darf nicht vor dem "Von-Datum" liegen.');
      return;
    }

    const { data: existing } = await supabase.from('toilettenwagen').select('*');
    const conflict = (existing || []).find(
      (b: any) => !b.returned_by && dateFrom <= b.date_to && dateTo >= b.date_from
    );
    if (conflict) {
      window.alert(`Doppelbuchung verhindert!\nBereits vermietet an: ${conflict.renter} (${fmtDate(conflict.date_from)} bis ${fmtDate(conflict.date_to)}).`);
      return;
    }

    await supabase.from('toilettenwagen').insert({
      renter: renter.trim(),
      date_from: dateFrom,
      date_to: dateTo,
      setup_time: setupTime,
      address: address.trim(),
      phone: phone.trim(),
      setup_helpers: [],
      teardown_helpers: [],
      returned_by: ''
    });

    await sendRolePush(
      ['toilettenwagen', 'geraetewart', 'vorstand'],
      `Toilettenwagen vermietet: ${renter.trim()}`,
      `${fmtDate(dateFrom)} bis ${fmtDate(dateTo)} • Aufbau ${setupTime} Uhr (${address.trim()})`,
      'toilettenwagen'
    );

    setRenter('');
    setDateFrom('');
    setDateTo('');
    setAddress('');
    setPhone('');
    loadBookings();
  };

  const toggleHelper = async (b: any, field: 'setup_helpers' | 'teardown_helpers') => {
    const me = profile.full_name;
    const current: string[] = Array.isArray(b[field]) ? b[field] : [];
    const joining = !current.includes(me);
    const updated = joining ? [...current, me] : current.filter(n => n !== me);
    await supabase.from('toilettenwagen').update({ [field]: updated }).eq('id', b.id);
    const label = field === 'setup_helpers' ? 'Bringen & Aufbauen' : 'Abbauen & Abholen';
    await sendRolePush(
      ['toilettenwagen', 'geraetewart', 'vorstand'],
      `Toilettenwagen (${b.renter})`,
      joining ? `${me} übernimmt: ${label}` : `${me} hat sich ausgetragen: ${label}`,
      'toilettenwagen'
    );
    loadBookings();
  };

  const markReturned = async (b: any) => {
    if (!window.confirm(`Toilettenwagen von "${b.renter}" als zurückgenommen markieren?`)) return;
    await supabase
      .from('toilettenwagen')
      .update({ returned_by: profile.full_name, returned_at: new Date().toISOString() })
      .eq('id', b.id);
    await sendRolePush(
      ['toilettenwagen', 'geraetewart', 'vorstand'],
      'Toilettenwagen zurückgenommen',
      `Von ${b.renter} zurückgenommen durch ${profile.full_name}`,
      'toilettenwagen'
    );
    loadBookings();
  };

  const downloadIcs = (b: any) => {
    const d1 = b.date_from.replace(/-/g, '');
    const d2 = b.date_to.replace(/-/g, '');
    const t = (b.setup_time || '10:00').replace(':', '') + '00';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${d1}T${t}`,
      `DTEND:${d2}T${t}`,
      `SUMMARY:Toilettenwagen (${b.renter})`,
      `LOCATION:${b.address || ''}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    a.download = `Toilettenwagen_${b.renter.replace(/[^a-zA-Z0-9]/g, '_')}.ics`;
    a.click();
  };

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const fourWeeksAgo = now.getTime() - 28 * 24 * 60 * 60 * 1000;

  const isPast = (b: any) => Boolean(b.returned_by || (b.date_to && String(b.date_to) < todayIso));
  const within4Weeks = (b: any) =>
    (b.returned_at ? new Date(b.returned_at).getTime() : new Date(b.date_to + 'T23:59:59').getTime()) >= fourWeeksAgo;

  const activeList = [...bookings]
    .filter(b => !isPast(b))
    .sort((a, b) => String(a.date_from).localeCompare(String(b.date_from)));

  const pastList = [...bookings]
    .filter(b => isPast(b) && within4Weeks(b))
    .sort((a, b) => String(b.date_to).localeCompare(String(a.date_to)));

  const shownList = subTab === 'aktuell' ? activeList : pastList;
  const newestId = activeList.length > 0 ? Math.max(...activeList.map(b => Number(b.id) || 0)) : 0;

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', margin: '12px 12px 0 12px' }}>
        <button onClick={() => setSubTab('aktuell')} style={{ ...st.btn, flex: 1, background: subTab === 'aktuell' ? '#1b4332' : '#e2e8f0', color: subTab === 'aktuell' ? '#fff' : '#0f172a' }}>
          Aktuelle ({activeList.length})
        </button>
        <button onClick={() => setSubTab('vergangen')} style={{ ...st.btn, flex: 1, background: subTab === 'vergangen' ? '#1b4332' : '#e2e8f0', color: subTab === 'vergangen' ? '#fff' : '#0f172a' }}>
          Vergangene ({pastList.length})
        </button>
      </div>

      {subTab === 'aktuell' && isVorstand && (
        <form onSubmit={addBooking} style={st.card}>
          <b>+ Wagen vermietet eintragen</b>
          <input style={{ ...st.inp, marginTop: '8px' }} placeholder="An wen vermietet (Name / Verein)..." value={renter} onChange={e => setRenter(e.target.value)} required />
          <div style={{ display: 'flex', gap: '6px' }}>
            <div style={{ flex: 1 }}>
              <small style={{ color: '#475569' }}>Von:</small>
              <input style={st.inp} type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <small style={{ color: '#475569' }}>Bis:</small>
              <input style={st.inp} type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} required />
            </div>
          </div>
          <small style={{ color: '#475569' }}>Uhrzeit vor Ort aufbauen:</small>
          <input style={st.inp} type="time" value={setupTime} onChange={e => setSetupTime(e.target.value)} required />
          <input style={st.inp} placeholder="Adresse (Strasse, Ort)..." value={address} onChange={e => setAddress(e.target.value)} required />
          <input style={st.inp} type="tel" placeholder="Telefonnummer..." value={phone} onChange={e => setPhone(e.target.value)} />
          <button type="submit" style={{ ...st.btn, width: '100%' }}>Vermietung speichern</button>
        </form>
      )}

      {subTab === 'vergangen' && (
        <div style={{ margin: '8px 12px 0 12px', color: '#64748b' }}>
          <small>Einträge verschwinden nach 4 Wochen automatisch.</small>
        </div>
      )}

      {shownList.length === 0 ? (
        <div style={st.card}>{subTab === 'aktuell' ? 'Keine anstehenden Vermietungen.' : 'Keine vergangenen Vermietungen in den letzten 4 Wochen.'}</div>
      ) : (
        shownList.map(b => {
          const sList: string[] = Array.isArray(b.setup_helpers) ? b.setup_helpers : [];
          const tList: string[] = Array.isArray(b.teardown_helpers) ? b.teardown_helpers : [];
          const me = profile.full_name;
          const isNew = subTab === 'aktuell' && b.id === newestId;

          return (
            <div key={b.id} style={{ ...st.card, border: isNew ? '2px solid #eab308' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  {isNew && <span style={{ background: '#eab308', color: '#1b4332', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', marginRight: '8px' }}>NEU</span>}
                  <small style={{ color: subTab === 'aktuell' ? '#1b4332' : '#64748b', fontWeight: 'bold' }}>
                    {subTab === 'aktuell' ? 'WAGEN VERMIETET' : 'ABGESCHLOSSEN'}
                  </small>
                </div>
                {isVorstand && (
                  <button onClick={async () => { if (window.confirm('Eintrag loeschen?')) { await supabase.from('toilettenwagen').delete().eq('id', b.id); loadBookings(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
                )}
              </div>

              <div style={{ fontWeight: 'bold', margin: '4px 0' }}>An: {b.renter}</div>
              <div><b>Zeitraum:</b> {fmtDate(b.date_from)} bis {fmtDate(b.date_to)}</div>
              <div><b>Aufbau:</b> {b.setup_time} Uhr</div>

              {b.returned_by && (
                <div style={{ marginTop: '8px', background: '#d8f3dc', color: '#1b4332', padding: '8px', borderRadius: '8px', fontWeight: 'bold' }}>
                  ✓ Zurückgenommen durch: {b.returned_by}
                  {b.returned_at && (
<small style={{ fontWeight: 'normal' }}>am {new Date(b.returned_at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} Uhr
)}

)}
{subTab === 'aktuell' && (
<button onClick={() => downloadIcs(b)} style={{ ...st.btn, margin: '8px 0', background: '#fef08a', color: '#1b4332', width: '100%', border: '1px solid #eab308' }}>
📅 In Handy-Kalender

)}
<div style={{ marginTop: '6px' }}>Adresse: <a href={https://google.com{encodeURIComponent(b.address)}} target="_blank" rel="noreferrer" style={{ color: '#1b4332', fontWeight: 'bold' }}>{b.address}
{b.phone && Tel: <a href={tel:${b.phone}} style={{ color: '#1b4332', fontWeight: 'bold' }}>{b.phone}}
<div style={{ marginTop: '10px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
1. Bringen & Aufbauen:
<div style={{ margin: '4px 0' }}>{sList.length > 0 ? sList.join(', ') : 'Niemand eingetragen'}
{subTab === 'aktuell' && (
<button onClick={() => toggleHelper(b, 'setup_helpers')} style={{ ...st.btn, width: '100%', background: sList.includes(me) ? '#fee2e2' : '#d8f3dc', color: sList.includes(me) ? '#b91c1c' : '#1b4332' }}>
{sList.includes(me) ? 'Austragen' : '+ Melden'}

)}
<div style={{ marginTop: '8px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
2. Abbauen & Abholen:
<div style={{ margin: '4px 0' }}>{tList.length > 0 ? tList.join(', ') : 'Niemand eingetragen'}
{subTab === 'aktuell' && (
<button onClick={() => toggleHelper(b, 'teardown_helpers')} style={{ ...st.btn, width: '100%', background: tList.includes(me) ? '#fee2e2' : '#d8f3dc', color: tList.includes(me) ? '#b91c1c' : '#1b4332' }}>
{tList.includes(me) ? 'Austragen' : '+ Melden'}

)}
{!b.returned_by && (
<button onClick={() => markReturned(b)} style={{ ...st.btn, width: '100%', marginTop: '10px', background: '#eab308', color: '#1b4332' }}>
✓ Wagen zurückgenommen

)}

);
})
)}

);
}

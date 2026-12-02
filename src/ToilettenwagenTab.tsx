import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendRolePush } from './push';

export function ToilettenwagenTab({ profile }: { profile: any }) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [renter, setRenter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [setupTime, setSetupTime] = useState('10:00');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const isVorstand = profile?.role === 'vorstand';

  const loadBookings = async () => {
    const { data } = await supabase
      .from('toilettenwagen')
      .select('*')
      .order('date_from', { ascending: true })
      .order('setup_time', { ascending: true });
    if (data) setBookings(data);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  if (profile?.role !== 'vorstand' && profile?.role !== 'toilettenwagen') {
    return <div style={st.card}>Nur fuer Team Toilettenwagen und Vorstand sichtbar.</div>;
  }

  const newestId = bookings.length > 0 ? Math.max(...bookings.map(b => Number(b.id) || 0)) : 0;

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
      (b: any) => dateFrom <= b.date_to && dateTo >= b.date_from
    );

    if (conflict) {
      window.alert(
        `Doppelbuchung verhindert!\n\nDer Toilettenwagen ist in diesem Zeitraum bereits vermietet an:\n${conflict.renter} (${fmtDate(conflict.date_from)} bis ${fmtDate(conflict.date_to)}).`
      );
      return;
    }

    const rName = renter.trim();
    const rAddr = address.trim();

    await supabase.from('toilettenwagen').insert({
      renter: rName,
      date_from: dateFrom,
      date_to: dateTo,
      setup_time: setupTime,
      address: rAddr,
      phone: phone.trim(),
      setup_helpers: [],
      teardown_helpers: []
    });

    await sendRolePush(
      ['toilettenwagen', 'geraetewart', 'vorstand'],
      `Toilettenwagen vermietet: ${rName}`,
      `${fmtDate(dateFrom)} bis ${fmtDate(dateTo)} • Aufbau ${setupTime} Uhr (${rAddr})`,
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

    const taskLabel = field === 'setup_helpers' ? 'Bringen & Aufbauen' : 'Abbauen & Abholen';
    await sendRolePush(
      ['toilettenwagen', 'geraetewart', 'vorstand'],
      `Toilettenwagen (${b.renter})`,
      joining ? `${me} übernimmt: ${taskLabel}` : `${me} hat sich ausgetragen: ${taskLabel}`,
      'toilettenwagen'
    );

    loadBookings();
  };

  const downloadIcs = (b: any) => {
    const dStart = b.date_from.replace(/-/g, '');
    const dEnd = b.date_to.replace(/-/g, '');
    const t = (b.setup_time || '10:00').replace(':', '') + '00';
    const desc = `Toilettenwagen vermietet an: ${b.renter} (Zeitraum: ${fmtDate(b.date_from)} bis ${fmtDate(b.date_to)})${b.phone ? ' | Tel: ' + b.phone : ''}`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${dStart}T${t}`,
      `DTEND:${dEnd}T${t}`,
      `SUMMARY:Toilettenwagen Aufbau (${b.renter})`,
      `LOCATION:${b.address || ''}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    a.download = `Toilettenwagen_${b.renter.replace(/[^a-zA-Z0-9]/g, '_')}.ics`;
    a.click();
  };

  const sortedBookings = [...bookings].sort((a, b) =>
    String(a.date_from || '').localeCompare(String(b.date_from || ''))
  );

  return (
    <div>
      {isVorstand && (
        <form onSubmit={addBooking} style={st.card}>
          <b>+ Wagen vermietet eintragen</b>
          <input style={{ ...st.inp, marginTop: '8px' }} placeholder="An wen vermietet (Name / Verein)..." value={renter} onChange={e => setRenter(e.target.value)} required />
          <div style={{ display: 'flex', gap: '6px' }}>
            <div style={{ flex: 1 }}>
              <small style={{ color: '#475569' }}>Von Datum:</small>
              <input style={st.inp} type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <small style={{ color: '#475569' }}>Bis Datum:</small>
              <input style={st.inp} type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} required />
            </div>
          </div>
          <small style={{ color: '#475569' }}>Uhrzeit vor Ort aufbauen:</small>
          <input style={st.inp} type="time" value={setupTime} onChange={e => setSetupTime(e.target.value)} required />
          <input style={st.inp} placeholder="Adresse (Strasse, Ort)..." value={address} onChange={e => setAddress(e.target.value)} required />
          <input style={st.inp} type="tel" placeholder="Telefonnummer fuer Rueckfragen..." value={phone} onChange={e => setPhone(e.target.value)} />
          <button type="submit" style={{ ...st.btn, width: '100%' }}>Vermietung speichern</button>
        </form>
      )}

      {sortedBookings.length === 0 ? (
        <div style={st.card}>Aktuell keine Vermietungen fuer den Toilettenwagen eingetragen.</div>
      ) : sortedBookings.map(b => {
        const setupList: string[] = Array.isArray(b.setup_helpers) ? b.setup_helpers : [];
        const teardownList: string[] = Array.isArray(b.teardown_helpers) ? b.teardown_helpers : [];
        const me = profile.full_name;
        const isNewest = b.id === newestId;

        return (
          <div key={b.id} style={{ ...st.card, border: isNewest ? '2px solid #eab308' : 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                {isNewest && <span style={{ background: '#eab308', color: '#1b4332', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', marginRight: '8px' }}>NEU</span>}
                <small style={{ color: '#1b4332', fontWeight: 'bold' }}>WAGEN VERMIETET</small>
              </div>
              {isVorstand && (
                <button onClick={async () => { if (window.confirm('Eintrag loeschen?')) { await supabase.from('toilettenwagen').delete().eq('id', b.id); loadBookings(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
              )}
            </div>

            <div style={{ fontWeight: 'bold', margin: '4px 0' }}>An: {b.renter}</div>
            <div><b>Zeitraum:</b> {fmtDate(b.date_from)} bis {fmtDate(b.date_to)}</div>
            <div><b>Aufbau vor Ort:</b> {b.setup_time} Uhr</div>
            <button onClick={() => downloadIcs(b)} style={{ ...st.btn, margin: '8px 0', background: '#fef08a', color: '#1b4332', width: '100%', border: '1px solid #eab308' }}>
              📅 Termin & Uhrzeit in Handy-Kalender
            </button>
            <div><b>Adresse:</b> <a href={`https://google.com{encodeURIComponent(b.address)}`} target="_blank" rel="noreferrer" style={{ color: '#1b4332', fontWeight: 'bold' }}>{b.address}</a></div>
            {b.phone && <div><b>Rückfragen:</b> <a href={`tel:${b.phone}`} style={{ color: '#1b4332', fontWeight: 'bold' }}>{b.phone}</a></div>}

            <div style={{ marginTop: '12px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <div style={{ fontWeight: 'bold', color: '#1b4332', marginBottom: '6px' }}>1. Bringen & Aufbauen:</div>
              <div style={{ color: '#334155', marginBottom: '6px' }}>{setupList.length > 0 ? setupList.join(', ') : 'Noch niemand eingetragen'}</div>
              <button onClick={() => toggleHelper(b, 'setup_helpers')} style={{ ...st.btn, width: '100%', background: setupList.includes(me) ? '#fee2e2' : '#d8f3dc', color: setupList.includes(me) ? '#b91c1c' : '#1b4332' }}>
                {setupList.includes(me) ? 'Beim Aufbau austragen' : '+ Fuer Bringen & Aufbauen melden'}
              </button>
            </div>

            <div style={{ marginTop: '10px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <div style={{ fontWeight: 'bold', color: '#1b4332', marginBottom: '6px' }}>2. Abbauen & Abholen:</div>
              <div style={{ color: '#334155', marginBottom: '6px' }}>{teardownList.length > 0 ? teardownList.join(', ') : 'Noch niemand eingetragen'}</div>
              <button onClick={() => toggleHelper(b, 'teardown_helpers')} style={{ ...st.btn, width: '100%', background: teardownList.includes(me) ? '#fee2e2' : '#d8f3dc', color: teardownList.includes(me) ? '#b91c1c' : '#1b4332' }}>
                {teardownList.includes(me) ? 'Beim Abbau austragen' : '+ Fuer Abbauen & Abholen melden'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

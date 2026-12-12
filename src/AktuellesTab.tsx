import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendDorfPush } from './push';
import { ShiftBox } from './ShiftBox';

export function AktuellesTab({ profile }: { profile: any }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [openForm, setOpenForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaName, setMediaName] = useState('');
  const [isPoll, setIsPoll] = useState(false);
  const [opts, setOpts] = useState<string[]>(['', '']);
  const [isShiftEvent, setIsShiftEvent] = useState(false);
  const [shifts, setShifts] = useState<{ label: string; max: number }[]>([{ label: '', max: 2 }]);
  const isVorstand = profile?.role === 'vorstand';

  const loadPosts = async () => {
    const { data, error } = await supabase.from('posts').select('*').order('id', { ascending: false });
    if (error) return window.alert('Ladefehler: ' + error.message);
    if (data) setPosts(data);
  };

  useEffect(() => { loadPosts(); }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setMediaName(f.name);
    const reader = new FileReader();
    reader.onload = () => setMediaUrl(String(reader.result || ''));
    reader.readAsDataURL(f);
  };

  const addPost = async () => {
    if (!title.trim()) return;
    const postTitle = title.trim();
    const postBody = body.trim();
    const allOpts = isPoll ? opts.map(o => o.trim()).filter(Boolean) : [];
    const votes = allOpts.reduce((acc, o) => ({ ...acc, [o]: [] }), {});
    const cleanShifts = isShiftEvent
      ? shifts.filter(s => s.label.trim()).map((s, i) => ({ id: `${Date.now()}_${i}`, label: s.label.trim(), max: Math.max(1, Number(s.max) || 1), helpers: [] }))
      : [];

    const { error } = await supabase.from('posts').insert({
      title: postTitle, body: postBody, meta: `${profile.full_name} - ${new Date().toLocaleDateString('de-DE')}`,
      is_poll: isPoll, votes, shifts: cleanShifts, ...(mediaUrl ? { media_url: mediaUrl, media_name: mediaName } : {})
    });
    if (error) return window.alert('Speicherfehler: ' + error.message);

    const pTitle = isShiftEvent ? `Helfer-Schichten: ${postTitle}` : isPoll ? `Neue Umfrage: ${postTitle}` : `Neuer Beitrag: ${postTitle}`;
    await sendDorfPush(pTitle, postBody || 'Jetzt in der Vereins-App ansehen', 'aktuelles');

    setTitle(''); setBody(''); setMediaUrl(''); setMediaName('');
    setIsPoll(false); setOpts(['', '']); setIsShiftEvent(false); setShifts([{ label: '', max: 2 }]);
    setOpenForm(false);
    loadPosts();
  };

  const vote = async (post: any, option: string) => {
    const uid = profile.id;
    const nextVotes: Record<string, string[]> = {};
    for (const key of Object.keys(post.votes || {})) {
      nextVotes[key] = (post.votes[key] || []).filter((id: string) => id !== uid);
    }
    nextVotes[option] = [...(nextVotes[option] || []), uid];
    await supabase.from('posts').update({ votes: nextVotes }).eq('id', post.id);
    loadPosts();
  };

  return (
    <div>
      {isVorstand && (
        <div style={{ margin: '12px' }}>
          <button onClick={() => setOpenForm(!openForm)} style={{ width: '100%', background: '#eab308', color: '#1b4332', border: 'none', borderRadius: '10px', padding: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
            {openForm ? 'X Schliessen' : '+ Neuer Beitrag / Event / Umfrage'}
          </button>
          {openForm && (
            <div style={{ ...st.card, margin: '8px 0 0 0' }}>
              <input style={st.inp} placeholder="Titel / Event / Frage..." value={title} onChange={e => setTitle(e.target.value)} />
              <input style={st.inp} placeholder="Beschreibung / Datum / Ort..." value={body} onChange={e => setBody(e.target.value)} />
              <label style={{ display: 'block', background: '#f1f5f9', border: '1px dashed #94a3b8', borderRadius: '8px', padding: '10px', marginBottom: '8px', textAlign: 'center', cursor: 'pointer', color: '#1b4332', fontWeight: 'bold' }}>
                {mediaName ? `Datei: ${mediaName}` : '+ Foto / Video / Datei anhaengen'}
                <input type="file" style={{ display: 'none' }} onChange={handleFile} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={isShiftEvent} onChange={e => { setIsShiftEvent(e.target.checked); if (e.target.checked) setIsPoll(false); }} style={{ width: '20px', height: '20px' }} />
                <span>Als Event mit Helfer-Schichten anlegen</span>
              </label>
              {isShiftEvent && (
                <div style={{ marginBottom: '10px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  {shifts.map((s, i) => (
                    <div key={i} style={{ marginBottom: '8px' }}>
                      <input style={st.inp} value={s.label} onChange={e => { const n = [...shifts]; n[i].label = e.target.value; setShifts(n); }} placeholder={`Schicht ${i + 1} (z. B. Grill 18-20 Uhr)...`} />
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <small>Helfer:</small>
                        <input style={{ ...st.inp, width: '90px', marginBottom: 0 }} type="number" min="1" value={s.max} onChange={e => { const n = [...shifts]; n[i].max = Number(e.target.value); setShifts(n); }} />
                        {shifts.length > 1 && <button type="button" onClick={() => setShifts(shifts.filter((_, idx) => idx !== i))} style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '8px', padding: '8px 12px', fontWeight: 'bold', cursor: 'pointer' }}>X</button>}
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={() => setShifts([...shifts, { label: '', max: 2 }])} style={{ background: '#d8f3dc', color: '#1b4332', border: 'none', borderRadius: '8px', padding: '8px 12px', fontWeight: 'bold', cursor: 'pointer', width: '100%' }}>+ Weitere Schicht</button>
                </div>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={isPoll} onChange={e => { setIsPoll(e.target.checked); if (e.target.checked) setIsShiftEvent(false); }} style={{ width: '20px', height: '20px' }} />
                <span>Als Umfrage zum Abstimmen anlegen</span>
              </label>
              {isPoll && (
                <div style={{ marginBottom: '8px' }}>
                  {opts.map((o, i) => (
                    <input key={i} style={st.inp} value={o} onChange={e => { const next = [...opts]; next[i] = e.target.value; setOpts(next); }} placeholder={`Antwort ${i + 1}...`} />
                  ))}
                  <button type="button" onClick={() => setOpts([...opts, ''])} style={{ background: '#e2e8f0', color: '#0f172a', border: 'none', borderRadius: '8px', padding: '8px 12px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '6px' }}>+ Weitere Antwort</button>
                </div>
              )}
              <button onClick={addPost} style={{ ...st.btn, width: '100%' }}>Veroeffentlichen</button>
            </div>
          )}
        </div>
      )}

      {posts.map((p, idx) => (
        <div key={p.id} style={{ ...st.card, border: idx === 0 ? '2px solid #eab308' : 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              {idx === 0 && <span style={{ background: '#eab308', color: '#1b4332', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', marginRight: '8px' }}>NEU</span>}
              <small style={{ color: '#64748b' }}>{p.meta}</small>
            </div>
            {isVorstand && <button onClick={async () => { if (window.confirm('Beitrag loeschen?')) { await supabase.from('posts').delete().eq('id', p.id); loadPosts(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>X</button>}
          </div>
          <div style={{ fontWeight: 'bold', margin: '4px 0', color: '#1b4332' }}>{p.title}</div>
          {p.body && <p style={{ margin: '4px 0 8px 0' }}>{p.body}</p>}
          {p.media_url && (
            p.media_url.startsWith('data:image') ? <img src={p.media_url} alt="Bild" style={{ width: '100%', borderRadius: '8px', marginTop: '6px' }} />
            : p.media_url.startsWith('data:video') ? <video src={p.media_url} controls style={{ width: '100%', borderRadius: '8px', marginTop: '6px' }} />
            : <a href={p.media_url} download={p.media_name || 'Datei'} style={{ display: 'inline-block', marginTop: '6px', background: '#d8f3dc', color: '#1b4332', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', textDecoration: 'none' }}>Datei laden</a>
          )}
                <ShiftBox post={p} profile={profile} onReload={loadPosts} />
          {p.is_poll && p.votes && (
            <div style={{ marginTop: '8px' }}>
              {Object.entries(p.votes).map(([opt, voters]: [string, any]) => {
                const list = Array.isArray(voters) ? voters : [];
                const chosen = list.includes(profile.id);
                return (
                  <button key={opt} onClick={() => vote(p, opt)} style={{ display: 'flex', justifyContent: 'space-between', width: '100%', padding: '10px 12px', marginBottom: '6px', borderRadius: '8px', border: chosen ? '2px solid #1b4332' : '1px solid #cbd5e1', background: chosen ? '#d8f3dc' : '#f8fafc', color: '#0f172a', fontWeight: chosen ? 'bold' : 'normal', cursor: 'pointer' }}>
                    <span>{chosen ? '✓ ' : ''}{opt}</span>
                    <b>{list.length}</b>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}


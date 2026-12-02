import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendDorfPush } from './push';

export function AktuellesTab({ profile }: { profile: any }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [openForm, setOpenForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaName, setMediaName] = useState('');
  const [isPoll, setIsPoll] = useState(false);
  const [opts, setOpts] = useState<string[]>(['', '']);
  const isVorstand = profile?.role === 'vorstand';

  const loadPosts = async () => {
    const { data, error } = await supabase.from('posts').select('*').order('id', { ascending: false });
    if (error) {
      window.alert('Ladefehler posts: ' + error.message);
      return;
    }
    if (data) setPosts(data);
  };

  useEffect(() => {
    loadPosts();
  }, []);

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

    const { error } = await supabase.from('posts').insert({
      title: postTitle,
      body: postBody,
      meta: `${profile.full_name} • ${new Date().toLocaleDateString('de-DE')}`,
      is_poll: isPoll,
      votes,
      ...(mediaUrl ? { media_url: mediaUrl, media_name: mediaName } : {})
    });

    if (error) {
      window.alert('Speicherfehler posts: ' + error.message);
      return;
    }

    await sendDorfPush(
      isPoll ? `Neue Umfrage: ${postTitle}` : `Neuer Beitrag: ${postTitle}`,
      postBody || 'Jetzt in der Vereins-App ansehen',
      'aktuelles'
    );

    setTitle('');
    setBody('');
    setMediaUrl('');
    setMediaName('');
    setIsPoll(false);
    setOpts(['', '']);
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
          <button
            onClick={() => setOpenForm(!openForm)}
            style={{ width: '100%', background: '#eab308', color: '#1b4332', border: 'none', borderRadius: '10px', padding: '12px', fontWeight: 'bold', cursor: 'pointer', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.12)' }}
          >
            {openForm ? '✕ Schließen' : '+ Neuer Beitrag / Video / Datei / Umfrage'}
          </button>

          {openForm && (
            <div style={{ ...st.card, margin: '8px 0 0 0' }}>
              <input style={st.inp} placeholder="Titel / Frage..." value={title} onChange={e => setTitle(e.target.value)} />
              <input style={st.inp} placeholder="Beschreibung / Text..." value={body} onChange={e => setBody(e.target.value)} />

              <label style={{ display: 'block', background: '#f1f5f9', border: '1px dashed #94a3b8', borderRadius: '8px', padding: '10px', marginBottom: '8px', textAlign: 'center', cursor: 'pointer', color: '#1b4332', fontWeight: 'bold' }}>
                {mediaName ? `📎 ${mediaName}` : '📎 Foto / Video / Datei anhängen'}
                <input type="file" style={{ display: 'none' }} onChange={handleFile} />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={isPoll} onChange={e => setIsPoll(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                <span>Als Umfrage zum Abstimmen anlegen</span>
              </label>

              {isPoll && (
                <div style={{ marginBottom: '8px' }}>
                  {opts.map((o, i) => (
                    <input
                      key={i}
                      style={st.inp}
                      value={o}
                      onChange={e => {
                        const next = [...opts];
                        next[i] = e.target.value;
                        setOpts(next);
                      }}
                      placeholder={`Antwortmöglichkeit ${i + 1}...`}
                    />
                  ))}
                  <button type="button" onClick={() => setOpts([...opts, ''])} style={{ background: '#e2e8f0', color: '#0f172a', border: 'none', borderRadius: '8px', padding: '8px 12px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '6px' }}>+ Weitere Antwort</button>
                </div>
              )}

              <button onClick={addPost} style={{ ...st.btn, width: '100%' }}>Veröffentlichen</button>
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
            {isVorstand && (
              <button onClick={async () => { if (window.confirm('Beitrag löschen?')) { await supabase.from('posts').delete().eq('id', p.id); loadPosts(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            )}
          </div>
          <div style={{ fontWeight: 'bold', margin: '4px 0', color: '#1b4332' }}>{p.title}</div>
          {p.body && <p style={{ margin: '4px 0 8px 0' }}>{p.body}</p>}
          {p.media_url && (
            p.media_url.startsWith('data:image') ? (
              <img src={p.media_url} alt={p.media_name || 'Bild'} style={{ width: '100%', borderRadius: '8px', marginTop: '6px' }} />
            ) : p.media_url.startsWith('data:video') ? (
              <video src={p.media_url} controls style={{ width: '100%', borderRadius: '8px', marginTop: '6px' }} />
            ) : (
              <a href={p.media_url} download={p.media_name || 'Datei'} style={{ display: 'inline-block', marginTop: '6px', background: '#d8f3dc', color: '#1b4332', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', textDecoration: 'none' }}>
                ↓ {p.media_name || 'Datei herunterladen'}
              </a>
            )
          )}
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

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendDorfPush } from './push';

export function AktuellesTab({ profile }: { profile: any }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPoll, setIsPoll] = useState(false);
  const [opt1, setOpt1] = useState('Ja');
  const [opt2, setOpt2] = useState('Nein');
  const [opts, setOpts] = useState<string[]>([]);
  const isVorstand = profile?.role === 'vorstand';

  const loadPosts = async () => {
    const { data } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
    if (data) setPosts(data);
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const addPost = async () => {
    if (!title.trim()) return;
    const postTitle = title.trim();
    const postBody = body.trim();
    const allOpts = isPoll ? [opt1, opt2, ...opts].map(o => o.trim()).filter(Boolean) : [];
    const votes = allOpts.reduce((acc, o) => ({ ...acc, [o]: [] }), {});

    await supabase.from('posts').insert({
      title: postTitle,
      body: postBody,
      meta: `${profile.full_name} • ${new Date().toLocaleDateString('de-DE')}`,
      is_poll: isPoll,
      votes
    });

    await sendDorfPush(
      isPoll ? `Neue Umfrage: ${postTitle}` : `Neuer Beitrag: ${postTitle}`,
      postBody || 'Jetzt in der Vereins-App ansehen'
    );

    setTitle('');
    setBody('');
    setIsPoll(false);
    setOpts([]);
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
        <div style={st.card}>
          <b>+ Neuen Beitrag / Umfrage erstellen</b>
          <input style={{ ...st.inp, marginTop: '8px' }} placeholder="Titel / Frage..." value={title} onChange={e => setTitle(e.target.value)} />
          <input style={st.inp} placeholder="Beschreibung / Text..." value={body} onChange={e => setBody(e.target.value)} />
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={isPoll} onChange={e => setIsPoll(e.target.checked)} style={{ width: '20px', height: '20px' }} />
            <span>Als Umfrage zum Abstimmen anlegen</span>
          </label>
          {isPoll && (
            <div style={{ marginBottom: '8px' }}>
              <input style={st.inp} value={opt1} onChange={e => setOpt1(e.target.value)} placeholder="Antwort 1" />
              <input style={st.inp} value={opt2} onChange={e => setOpt2(e.target.value)} placeholder="Antwort 2" />
              {opts.map((o, i) => (
                <input key={i} style={st.inp} value={o} onChange={e => { const next = [...opts]; next[i] = e.target.value; setOpts(next); }} placeholder={`Antwort ${i + 3}`} />
              ))}
              <button type="button" onClick={() => setOpts([...opts, ''])} style={{ background: '#e2e8f0', color: '#0f172a', border: 'none', borderRadius: '8px', padding: '8px 12px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '6px' }}>+ Weitere Antwort</button>
            </div>
          )}
          <button onClick={addPost} style={{ ...st.btn, width: '100%' }}>Veröffentlichen</button>
        </div>
      )}

      {posts.length === 0 ? (
        <div style={st.card}>Noch keine Beiträge vorhanden.</div>
      ) : posts.map(p => (
        <div key={p.id} style={st.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <small style={{ color: '#64748b' }}>{p.meta}</small>
            {isVorstand && (
              <button onClick={async () => { if (window.confirm('Beitrag löschen?')) { await supabase.from('posts').delete().eq('id', p.id); loadPosts(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            )}
          </div>
          <div style={{ fontWeight: 'bold', margin: '4px 0', color: '#1b4332' }}>{p.title}</div>
          {p.body && <p style={{ margin: '4px 0 8px 0' }}>{p.body}</p>}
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

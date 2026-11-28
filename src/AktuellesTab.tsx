import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';

export function AktuellesTab({ profile }: any) {
  const [posts, setPosts] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [nType, setNType] = useState('event');
  const [nTitle, setNTitle] = useState('');
  const [nMeta, setNMeta] = useState('');
  const [nText, setNText] = useState('');
  const [nShifts, setNShifts] = useState('');
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const loadPosts = async () => {
    const { data } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setPosts(data);
  };
  useEffect(() => {
    loadPosts();
  }, []);

  const addPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle || (nType === 'file' && !rawFile)) return;
    setBusy(true);
    let file_url = '',
      file_name = '',
      is_pdf = false;
    if (nType === 'file' && rawFile) {
      const path = `${Date.now()}_${rawFile.name.replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      )}`;
      await supabase.storage.from('verein').upload(path, rawFile);
      file_url = supabase.storage.from('verein').getPublicUrl(path)
        .data.publicUrl;
      file_name = rawFile.name;
      is_pdf =
        rawFile.type === 'application/pdf' ||
        rawFile.name.toLowerCase().endsWith('.pdf');
    }
    const opts = nMeta
      .split(',')
      .map((x) => ({ l: x.trim(), voters: [] }))
      .filter((x) => x.l);
    if (nType === 'poll' && opts.length < 2) {
      setBusy(false);
      return;
    }
    const shifts = nShifts
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .map((name) => ({ name, helpers: [] }));
    await supabase.from('posts').insert({
      type: nType,
      title: nTitle,
      meta: nMeta,
      body: nText,
      file_url,
      file_name,
      is_pdf,
      data: nType === 'poll' ? { opts } : { shifts },
    });
    setNTitle('');
    setNMeta('');
    setNText('');
    setNShifts('');
    setRawFile(null);
    setShowNew(false);
    setBusy(false);
    loadPosts();
  };

  const toggleShift = async (p: any, idx: number) => {
    const me = profile.full_name;
    const shifts = (p.data?.shifts || []).map((sh: any, i: number) =>
      i !== idx
        ? sh
        : {
            ...sh,
            helpers: sh.helpers.includes(me)
              ? sh.helpers.filter((h: string) => h !== me)
              : [...sh.helpers, me],
          }
    );
    await supabase
      .from('posts')
      .update({ data: { ...p.data, shifts } })
      .eq('id', p.id);
    loadPosts();
  };

  const votePoll = async (p: any, idx: number) => {
    const uid = profile.id;
    const already = (p.data?.opts || []).some((o: any) =>
      (o.voters || []).includes(uid)
    );
    if (already) return;
    const opts = p.data.opts.map((o: any, i: number) =>
      i === idx ? { ...o, voters: [...(o.voters || []), uid] } : o
    );
    await supabase
      .from('posts')
      .update({ data: { ...p.data, opts } })
      .eq('id', p.id);
    loadPosts();
  };

  return (
    <div>
      {profile?.role === 'vorstand' && (
        <div style={{ margin: '10px' }}>
          <button
            onClick={() => setShowNew(!showNew)}
            style={{
              ...st.btn,
              width: '100%',
              background: '#eab308',
              color: '#1b4332',
              fontWeight: 'bold',
            }}
          >
            {showNew
              ? 'Schliessen'
              : '+ Neuer Beitrag / Video / Datei / Umfrage'}
          </button>
          {showNew && (
            <form
              onSubmit={addPost}
              style={{ ...st.card, margin: '8px 0 0 0' }}
            >
              <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                {[
                  ['event', 'Termin'],
                  ['video', 'Video'],
                  ['file', 'Bild/PDF'],
                  ['poll', 'Umfrage'],
                ].map(([k, l]) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => setNType(k)}
                    style={{
                      ...st.btn,
                      flex: 1,
                      background: nType === k ? '#1b4332' : '#ddd',
                      color: nType === k ? '#fff' : '#000',
                      padding: '6px 4px',
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <input
                style={st.inp}
                placeholder="Titel / Frage..."
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
              />
              {nType === 'file' ? (
                <label
                  style={{
                    display: 'block',
                    padding: '10px',
                    border: '2px dashed #1b4332',
                    borderRadius: '6px',
                    textAlign: 'center',
                    marginBottom: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: '#1b4332',
                    fontWeight: 'bold',
                  }}
                >
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) =>
                      setRawFile(e.target.files?.item(0) || null)
                    }
                    style={{ display: 'none' }}
                  />
                  {rawFile
                    ? 'Ausgewaehlt: ' + rawFile.name
                    : 'Bild oder PDF vom Geraet waehlen'}
                </label>
              ) : (
                <input
                  style={st.inp}
                  placeholder={
                    nType === 'poll'
                      ? 'Antworten mit Komma...'
                      : nType === 'video'
                      ? 'Video-Link...'
                      : 'Datum & Ort...'
                  }
                  value={nMeta}
                  onChange={(e) => setNMeta(e.target.value)}
                />
              )}
              {nType !== 'poll' && (
                <input
                  style={st.inp}
                  placeholder="Beschreibung..."
                  value={nText}
                  onChange={(e) => setNText(e.target.value)}
                />
              )}
              {nType === 'event' && (
                <input
                  style={st.inp}
                  placeholder="Helfer-Schichten mit Komma (optional)..."
                  value={nShifts}
                  onChange={(e) => setNShifts(e.target.value)}
                />
              )}
              <button
                disabled={busy}
                type="submit"
                style={{ ...st.btn, width: '100%' }}
              >
                {busy ? 'Speichert...' : 'Veroeffentlichen'}
              </button>
            </form>
          )}
        </div>
      )}
      {posts.map((p) => (
        <div key={p.id} style={st.card}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '4px',
            }}
          >
            <small style={{ color: '#1b4332', fontWeight: 'bold' }}>
              {p.type === 'file' ? 'INFO / AUSHANG' : p.type.toUpperCase()}
            </small>
            {profile?.role === 'vorstand' && (
              <button
                onClick={async () => {
                  if (window.confirm('Beitrag entfernen?')) {
                    await supabase.from('posts').delete().eq('id', p.id);
                    loadPosts();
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
                Entfernen
              </button>
            )}
          </div>
          <div style={{ fontWeight: 'bold' }}>{p.title}</div>
          {p.body && p.type !== 'event' && (
            <p style={{ fontSize: '13px', margin: '4px 0' }}>{p.body}</p>
          )}
          {p.type === 'video' && (
            <a
              href={p.meta}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'block',
                background: '#0f172a',
                color: '#fff',
                padding: '18px',
                textAlign: 'center',
                borderRadius: '6px',
                marginTop: '6px',
                textDecoration: 'none',
              }}
            >
              Video oeffnen
            </a>
          )}
          {p.type === 'event' && (
            <div>
              <p style={{ fontSize: '13px', margin: '4px 0' }}>
                <b>{p.meta}</b> - {p.body}
              </p>
              {p.data?.shifts?.length > 0 && (
                <div
                  style={{
                    marginTop: '8px',
                    background: '#f8fafc',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 'bold',
                      color: '#1b4332',
                      marginBottom: '4px',
                    }}
                  >
                    HELFER-LISTE (SCHICHTPLAN):
                  </div>
                  {p.data.shifts.map((sh: any, idx: number) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '5px 0',
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    >
                      <div>
                        <b>{sh.name}</b>
                        <div style={{ color: '#475569', fontSize: '11px' }}>
                          {sh.helpers.length > 0
                            ? sh.helpers.join(', ')
                            : 'Noch frei'}
                        </div>
                      </div>
                      <button
                        onClick={() => toggleShift(p, idx)}
                        style={{
                          background: sh.helpers.includes(profile.full_name)
                            ? '#fee2e2'
                            : '#d8f3dc',
                          color: sh.helpers.includes(profile.full_name)
                            ? '#b91c1c'
                            : '#1b4332',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        {sh.helpers.includes(profile.full_name)
                          ? 'Austragen'
                          : '+ Helfen'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {p.type === 'file' && p.file_url && (
            <div style={{ marginTop: '8px' }}>
              {p.is_pdf ? (
                <a
                  href={p.file_url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'block',
                    background: '#1b4332',
                    color: '#fff',
                    padding: '12px',
                    textAlign: 'center',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontWeight: 'bold',
                    fontSize: '13px',
                  }}
                >
                  PDF ansehen: {p.file_name}
                </a>
              ) : (
                <img
                  src={p.file_url}
                  alt={p.title}
                  style={{ width: '100%', borderRadius: '6px' }}
                />
              )}
            </div>
          )}
          {p.type === 'poll' &&
            (p.data?.opts || []).map((o: any, i: number) => {
              const voted = (p.data?.opts || []).some((x: any) =>
                (x.voters || []).includes(profile.id)
              );
              const myVote = (o.voters || []).includes(profile.id);
              return (
                <div
                  key={i}
                  onClick={() => votePoll(p, i)}
                  style={{
                    padding: '8px',
                    marginTop: '5px',
                    border: '1px solid #ccc',
                    borderRadius: '6px',
                    background: myVote ? '#d8f3dc' : '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  <span>{o.l}</span>
                  <b>
                    {voted ? (o.voters || []).length + ' Stimmen' : 'Waehlen'}
                  </b>
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { AuthScreen } from './AuthScreen';
import { st } from './data';
import { AktuellesTab } from './AktuellesTab';
import { GruppenTab, PlanerTab } from './Tabs';
import { VorstandTab } from './VorstandTab';
import { VerleihTab } from './VerleihTab';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [tab, setTab] = useState('aktuelles');
  const [logo, setLogo] = useState<string | null>(() =>
    localStorage.getItem('hk_logo')
  );
  const [unread, setUnread] = useState<Record<string, boolean>>({});

  const loadProfile = async (uid: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .single();
    if (data) setProfile(data);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) loadProfile(data.session.user.id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, s) => {
      setSession(s);
      if (s?.user) loadProfile(s.user.id);
      else setProfile(null);
    });

    // Live-Benachrichtigungen (roter Punkt bei neuen Beiträgen & Chats)
    const rt = supabase
      .channel('dorf-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        () => setUnread((u) => ({ ...u, aktuelles: true }))
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (p: any) => {
          const target = p.new?.is_vorstand_only ? 'vorstand' : 'gruppen';
          setUnread((u) => ({ ...u, [target]: true }));
        }
      )
      .subscribe();

    return () => {
           <div style={{ background: '#fff', padding: '10px', textAlign: 'center', borderBottom: '3px solid #1b4332' }}>
       <img src="/logo.png" alt="Dorfgemeinschaft Helsinghausen Kreuzriehe e.V." style={{ maxWidth: '260px', width: '100%' }} />
     </div>

    setTab(t);
    setUnread((u) => ({ ...u, [t]: false }));
  };

  const uploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.item(0);
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      setLogo(String(r.result));
      localStorage.setItem('hk_logo', String(r.result));
    };
    r.readAsDataURL(f);
  };

  if (!session || !profile)
    return <AuthScreen logo={logo} uploadLogo={uploadLogo} />;

  const role = profile.role;
  const visibleTabs = [
    'aktuelles',
    'gruppen',
    ...(role === 'festkomitee' || role === 'vorstand' ? ['planer'] : []),
    ...(role === 'geraetewart' || role === 'vorstand' ? ['verleih'] : []),
    ...(role === 'vorstand' ? ['vorstand'] : []),
  ];

  return (
    <div style={st.bg}>
      <div style={st.app}>
        <div
          style={{
            background: '#fff',
            padding: '10px',
            textAlign: 'center',
            borderBottom: '3px solid #1b4332',
          }}
        >
          <label style={{ cursor: 'pointer' }}>
            <input
              type="file"
              accept="image/*"
              onChange={uploadLogo}
              style={{ display: 'none' }}
            />
            {logo ? (
              <img
                src={logo}
                alt="Logo"
                style={{ maxWidth: '260px', width: '100%' }}
              />
            ) : (
              <div
                style={{
                  padding: '12px',
                  border: '2px dashed #1b4332',
                  color: '#1b4332',
                  fontWeight: 'bold',
                }}
              >
                Logo auswaehlen
              </div>
            )}
          </label>
        </div>
        <div
          style={{
            background: '#1b4332',
            color: '#fff',
            padding: '6px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
          }}
        >
          <span>
            <b style={{ color: '#fde047' }}>{profile.full_name}</b> (
            {role.toUpperCase()})
          </span>
          <button
            onClick={() => supabase.auth.signOut()}
            style={{
              background: '#eab308',
              color: '#1b4332',
              border: 'none',
              borderRadius: '8px',
              padding: '2px 8px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Abmelden
          </button>
        </div>
        {tab === 'aktuelles' && <AktuellesTab profile={profile} />}
        {tab === 'gruppen' && <GruppenTab profile={profile} />}
        {tab === 'planer' && <PlanerTab profile={profile} />}
        {tab === 'verleih' && <VerleihTab profile={profile} />}
        {tab === 'vorstand' && <VorstandTab profile={profile} />}
        <div style={st.nav}>
          {visibleTabs.map((t) => (
            <button
              key={t}
              onClick={() => openTab(t)}
              style={{
                background: 'none',
                border: 'none',
                fontWeight: tab === t ? 'bold' : 'normal',
                color: tab === t ? '#1b4332' : '#666',
                cursor: 'pointer',
                fontSize: '11px',
                position: 'relative',
              }}
            >
              {t.toUpperCase()}
              {unread[t] && tab !== t && (
                <span
                  style={{
                    color: '#dc2626',
                    fontSize: '16px',
                    marginLeft: '2px',
                  }}
                >
                  ●
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { AuthScreen } from './AuthScreen';
import { st } from './data';
import { AktuellesTab } from './AktuellesTab';
import { KalenderTab } from './KalenderTab';
import { GruppenTab, PlanerTab } from './Tabs';
import { VorstandTab } from './VorstandTab';
import { VerleihTab } from './VerleihTab';
import { ToilettenwagenTab } from './ToilettenwagenTab';

const VAPID_PUBLIC = 'BBrVRVjPskgdWMspbVmB_lX8YDqW2U7Gzr-In48llLZUwdWEuJYhJX0BjaimPdKEobzANbVmkcvqjmkaQbbUAN0';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [tab, setTab] = useState('aktuelles');
  const [unread, setUnread] = useState<Record<string, boolean>>({});

  const loadProfile = async (uid: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).single();
    if (data) setProfile(data);
  };

  const triggerPushAll = async (title: string, body: string) => {
    const { data } = await supabase.from('push_subs').select('sub');
    if (data && data.length > 0) {
      fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, subs: data.map((d: any) => d.sub) })
      }).catch(() => {});
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) loadProfile(data.session.user.id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, s) => {
      setSession(s);
      if (s?.user) loadProfile(s.user.id); else setProfile(null);
    });

    const rt = supabase.channel('dorf-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (p: any) => {
        setUnread(u => ({ ...u, aktuelles: true }));
        triggerPushAll('Neuer Beitrag: ' + (p.new?.title || 'Aktuelles'), p.new?.body || p.new?.meta || 'Jetzt in der Vereins-App ansehen');
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p: any) => {
        const target = p.new?.is_vorstand_only ? 'vorstand' : 'gruppen';
        setUnread(u => ({ ...u, [target]: true }));
        if (!p.new?.is_vorstand_only) {
          triggerPushAll(`${p.new?.channel} (${p.new?.sender_name})`, p.new?.text || '');
        }
      })
      .subscribe();

    return () => { sub.subscription.unsubscribe(); supabase.removeChannel(rt); };
  }, []);

  const enablePush = async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        window.alert('Auf dem iPhone bitte erst ueber Teilen -> Zum Home-Bildschirm ablegen und dort oeffnen.');
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        window.alert('Bitte Benachrichtigungen im Browser zulassen.');
        return;
      }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC)
      });
      const jsonSub = sub.toJSON();
      await supabase.from('push_subs').upsert({ endpoint: jsonSub.endpoint, sub: jsonSub });
      window.alert('Super! Dieses Smartphone erhaelt ab sofort Dorf-Benachrichtigungen!');
    } catch (e: any) {
      window.alert('Fehler: ' + e.message);
    }
  };

  const openTab = (t: string) => {
    setTab(t);
    setUnread(u => ({ ...u, [t]: false }));
  };

  if (!session || !profile) return <AuthScreen />;

  const role = profile.role;
  const visibleTabs = [
    'aktuelles',
    'kalender',
    'gruppen',
    ...(role === 'festkomitee' || role === 'vorstand' ? ['planer'] : []),
    ...(role === 'geraetewart' || role === 'vorstand' ? ['verleih'] : []),
    ...(role === 'toilettenwagen' || role === 'vorstand' ? ['toilettenwagen'] : []),
    ...(role === 'vorstand' ? ['vorstand'] : [])
  ];

  return (
    <div style={st.bg}>
      <div style={st.app}>
        <div style={{ background: '#fff', padding: '14px', textAlign: 'center', borderBottom: '4px solid #1b4332' }}>
          <img src="/logo.png" alt="Dorfgemeinschaft Helsinghausen Kreuzriehe e.V." style={{ maxWidth: '380px', width: '100%' }} />
        </div>
        <div style={{ background: '#1b4332', color: '#fff', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '16px', gap: '6px' }}>
          <span><b style={{ color: '#fde047' }}>{profile.full_name}</b> ({role.toUpperCase()})</span>
          <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
            <button onClick={enablePush} style={{ background: '#d8f3dc', color: '#1b4332', border: 'none', borderRadius: '8px', padding: '6px 10px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>🔔 Push</button>
            <button onClick={() => supabase.auth.signOut()} style={{ background: '#eab308', color: '#1b4332', border: 'none', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>Abmelden</button>
          </div>
        </div>
        {tab === 'aktuelles' && <AktuellesTab profile={profile} />}
        {tab === 'kalender' && <KalenderTab profile={profile} />}
        {tab === 'gruppen' && <GruppenTab profile={profile} />}
        {tab === 'planer' && <PlanerTab profile={profile} />}
        {tab === 'verleih' && <VerleihTab profile={profile} />}
        {tab === 'toilettenwagen' && <ToilettenwagenTab profile={profile} />}
        {tab === 'vorstand' && <VorstandTab profile={profile} />}
        <div style={st.nav}>
          {visibleTabs.map(t => (
            <button key={t} onClick={() => openTab(t)} style={{ background: 'none', border: 'none', fontWeight: tab === t ? 'bold' : 'normal', color: tab === t ? '#1b4332' : '#475569', cursor: 'pointer', fontSize: '15px', padding: '6px 4px', whiteSpace: 'nowrap', flexShrink: 0, position: 'relative' }}>
              {t.toUpperCase()}
              {unread[t] && tab !== t && <span style={{ color: '#dc2626', fontSize: '18px', marginLeft: '2px' }}>●</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

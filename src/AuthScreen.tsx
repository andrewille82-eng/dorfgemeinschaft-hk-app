import React, { useState } from 'react';
import { supabase } from './supabase';
import { st } from './data';

export function AuthScreen({ logo, uploadLogo }: any) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    if (isRegister) {
      if (!name.trim()) {
        setErr('Bitte deinen Namen angeben.');
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setErr(error.message);
        setLoading(false);
        return;
      }
      if (data.user) {
        const { data: first } = await supabase.rpc('is_first_user');
        await supabase.from('profiles').insert({
        <div style={{ background: '#fff', padding: '12px', textAlign: 'center', borderBottom: '3px solid #1b4332' }}>
       <img src="/logo.png" alt="Dorfgemeinschaft Helsinghausen Kreuzriehe e.V." style={{ maxWidth: '250px', width: '100%' }} />
     </div>
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setErr('Login fehlgeschlagen: E-Mail oder Passwort pruefen.');
    }
    setLoading(false);
  };

  return (
    <div style={st.bg}>
      <div style={st.app}>
        <div
          style={{
            background: '#fff',
            padding: '12px',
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
                style={{ maxWidth: '250px', width: '100%' }}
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
                Vereinslogo waehlen
              </div>
            )}
          </label>
        </div>
        <form onSubmit={submit} style={st.card}>
          <h3 style={{ margin: '0 0 8px 0', color: '#1b4332' }}>
            {isRegister ? 'Neu im Dorf registrieren' : 'Vereins-Login'}
          </h3>
          {isRegister && (
            <input
              style={st.inp}
              placeholder="Vor- und Nachname..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <input
            style={st.inp}
            type="email"
            placeholder="E-Mail-Adresse..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            style={st.inp}
            type="password"
            placeholder="Passwort (mind. 6 Zeichen)..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {err && (
            <div
              style={{
                color: '#b91c1c',
                fontSize: '12px',
                marginBottom: '8px',
              }}
            >
              {err}
            </div>
          )}
          <button
            disabled={loading}
            type="submit"
            style={{ ...st.btn, width: '100%', padding: '10px' }}
          >
            {loading
              ? 'Bitte warten...'
              : isRegister
              ? 'Konto erstellen'
              : 'Anmelden'}
          </button>
          <div
            onClick={() => {
              setIsRegister(!isRegister);
              setErr('');
            }}
            style={{
              marginTop: '12px',
              textAlign: 'center',
              fontSize: '12px',
              color: '#1b4332',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            {isRegister
              ? 'Schon registriert? Hier anmelden'
              : 'Noch kein Zugang? Hier registrieren'}
          </div>
        </form>
      </div>
    </div>
  );
}

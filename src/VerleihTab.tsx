import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';

export function VerleihTab({ profile }: { profile: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState('');
  const isVorstand = profile?.role === 'vorstand';

  const loadItems = async () => {
    const { data } = await supabase.from('inventory').select('*').order('id');
    if (data) setItems(data);
  };
  useEffect(() => { loadItems(); }, []);

  if (profile?.role !== 'vorstand' && profile?.role !== 'geraetewart') return <div style={st.card}>Nur fuer Vorstand und Geraetewarte sichtbar.</div>;

  const lendOut = async (id: number) => {
    const borrower = window.prompt('An welches Mitglied wird verliehen? (Name)');
    if (!borrower) return;
    const until_date = window.prompt('Geplante Rueckgabe am? (z. B. 15.06.)') || 'Offen';
    await supabase.from('inventory').update({ borrower, until_date, issued_by: profile.full_name }).eq('id', id);
    loadItems();
  };

  const takeBack = async (id: number) => {
    if (window.confirm('Gegenstand als zurueckgegeben markieren?')) {
      await supabase.from('inventory').update({ borrower: '', until_date: '', issued_by: '' }).eq('id', id);
      loadItems();
    }
  };

  return (
    <div style={st.card}>
      <b>Vereinseigentum & Verleih (Live)</b>
      <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 10px 0' }}>Zugriff: Vorstand & Geraetewarte</p>
      {isVorstand && (
        <div style={{ display: 'flex', gap: '4px', marginBottom: '12px' }}>
          <input value={newItem} onChange={e => setNewItem(e.target.value)} placeholder="Neues Vereinsinventar..." style={{ flex: 1, padding: '6px' }} />
          <button onClick={async () => { if (newItem.trim()) { await supabase.from('inventory').insert({ name: newItem.trim() }); setNewItem(''); loadItems(); } }} style={st.btn}>+ Inventar</button>
        </div>
      )}
      {items.map(item => {
        const isOut = Boolean(item.borrower);
        return (
          <div key={item.id} style={{ padding: '10px', marginBottom: '8px', borderRadius: '8px', background: isOut ? '#fffbeb' : '#f0fdf4', border: isOut ? '1px solid #fde68a' : '1px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
            <div>
              <b>{item.name}</b>
              <div style={{ fontSize: '11px', color: isOut ? '#92400e' : '#166534', marginTop: '2px' }}>{isOut ? `An: ${item.borrower} (bis ${item.until_date})` : 'Verfuegbar im Lager'}</div>
              {isOut && item.issued_by && <div style={{ fontSize: '11px', color: '#78350f' }}>Ausgabe durch: {item.issued_by}</div>}
            </div>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              {isOut ? <button onClick={() => takeBack(item.id)} style={{ background: '#eab308', color: '#1b4332', border: 'none', borderRadius: '6px', padding: '5px 8px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>Rueckgabe</button>
                : <button onClick={() => lendOut(item.id)} style={{ ...st.btn, fontSize: '11px', padding: '5px 8px' }}>Verleihen</button>}
              {isVorstand && <button onClick={async () => { if (window.confirm(`"${item.name}" loeschen?`)) { await supabase.from('inventory').delete().eq('id', item.id); loadItems(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

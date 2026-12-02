import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { st } from './data';
import { sendRolePush } from './push';

export function VerleihTab({ profile }: { profile: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState('');
  const [newQty, setNewQty] = useState('1');
  const isVorstand = profile?.role === 'vorstand';

  const loadItems = async () => {
    const { data } = await supabase.from('inventory').select('*').order('id');
    if (data) setItems(data);
  };

  useEffect(() => {
    loadItems();
  }, []);

  if (profile?.role !== 'vorstand' && profile?.role !== 'geraetewart') {
    return <div style={st.card}>Nur fuer Vorstand und Geraetewarte sichtbar.</div>;
  }

  const getLoans = (item: any) => {
    if (Array.isArray(item.loans) && item.loans.length > 0) return item.loans;
    if (item.borrower) {
      return [{ id: 'legacy', borrower: item.borrower, qty: item.total_qty || 1, until_date: item.until_date || 'Offen', issued_by: item.issued_by || '' }];
    }
    return [];
  };

  const lendOut = async (item: any) => {
    const total = item.total_qty || 1;
    const loans = getLoans(item);
    const lentSum = loans.reduce((sum: number, l: any) => sum + (Number(l.qty) || 1), 0);
    const available = Math.max(0, total - lentSum);

    if (available <= 0) {
      window.alert('Aktuell sind alle Stuecke verliehen.');
      return;
    }

    const borrower = window.prompt('An welches Mitglied wird verliehen? (Name)');
    if (!borrower || !borrower.trim()) return;

    let qty = 1;
    if (total > 1) {
      const rawQty = window.prompt(`Menge verliehen? (Verfuegbar: ${available} von ${total})`, '1');
      if (!rawQty) return;
      qty = parseInt(rawQty, 10);
      if (isNaN(qty) || qty < 1 || qty > available) {
        window.alert(`Bitte eine gueltige Menge zwischen 1 und ${available} eingeben.`);
        return;
      }
    }

    const until_date = window.prompt('Geplante Rueckgabe am? (z. B. 15.06.)') || 'Offen';
    const bName = borrower.trim();
    const nextLoans = [
      ...loans,
      { id: Date.now().toString(), borrower: bName, qty, until_date, issued_by: profile.full_name }
    ];

    await supabase.from('inventory').update({
      loans: nextLoans,
      borrower: '',
      until_date: '',
      issued_by: ''
    }).eq('id', item.id);

    await sendRolePush(
      ['geraetewart', 'vorstand'],
      `Verleih: ${item.name}`,
      `${qty} Stk. an ${bName} (bis ${until_date}) • Ausgabe: ${profile.full_name}`,
      'verleih'
    );

    loadItems();
  };

  const takeBack = async (item: any, loan: any) => {
    if (!window.confirm('Diese Ausleihe als zurueckgegeben markieren?')) return;
    const nextLoans = getLoans(item).filter((l: any) => l.id !== loan.id);
    await supabase.from('inventory').update({
      loans: nextLoans,
      borrower: '',
      until_date: '',
      issued_by: ''
    }).eq('id', item.id);

    await sendRolePush(
      ['geraetewart', 'vorstand'],
      `Rückgabe: ${item.name}`,
      `${loan.qty} Stk. von ${loan.borrower} zurückerhalten (${profile.full_name})`,
      'verleih'
    );

    loadItems();
  };

  const addItem = async () => {
    if (!newItem.trim()) return;
    const total_qty = Math.max(1, parseInt(newQty, 10) || 1);
    await supabase.from('inventory').insert({ name: newItem.trim(), total_qty, loans: [] });
    setNewItem('');
    setNewQty('1');
    loadItems();
  };

  return (
    <div style={st.card}>
      <b>Vereinseigentum & Verleih (Live)</b>
      <p style={{ color: '#64748b', margin: '2px 0 10px 0' }}>Zugriff: Vorstand & Geraetewarte</p>

      {isVorstand && (
        <div style={{ marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid #e2e8f0' }}>
          <input style={st.inp} value={newItem} onChange={e => setNewItem(e.target.value)} placeholder="Neues Vereinsinventar (z. B. Bierzeltgarnitur)..." />
          <div style={{ display: 'flex', gap: '6px' }}>
            <input style={{ ...st.inp, width: '130px', marginBottom: 0 }} type="number" min="1" value={newQty} onChange={e => setNewQty(e.target.value)} placeholder="Menge" />
            <button onClick={addItem} style={{ ...st.btn, flex: 1 }}>+ Inventar anlegen</button>
          </div>
        </div>
      )}

      {items.map(item => {
        const total = item.total_qty || 1;
        const loans = getLoans(item);
        const lentSum = loans.reduce((sum: number, l: any) => sum + (Number(l.qty) || 1), 0);
        const available = Math.max(0, total - lentSum);

        return (
          <div key={item.id} style={{ padding: '12px', marginBottom: '10px', borderRadius: '10px', background: available === 0 ? '#fffbeb' : '#f0fdf4', border: available === 0 ? '1px solid #fde68a' : '1px solid #bbf7d0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
              <div>
                <b>{item.name}</b>
                <div style={{ color: available === 0 ? '#92400e' : '#166534', marginTop: '2px' }}>
                  {available > 0 ? `Verfuegbar: ${available} von ${total} Stk.` : `Komplett verliehen (${total} Stk.)`}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                {available > 0 && (
                  <button onClick={() => lendOut(item)} style={st.btn}>+ Verleihen</button>
                )}
                {isVorstand && (
                  <button onClick={async () => { if (window.confirm(`"${item.name}" loeschen?`)) { await supabase.from('inventory').delete().eq('id', item.id); loadItems(); } }} style={{ background: 'none', border: 'none', color: '#b91c1c', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
                )}
              </div>
            </div>

            {loans.length > 0 && (
              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #cbd5e1' }}>
                {loans.map((l: any) => (
                  <div key={l.id} style={{ background: '#ffffff', padding: '8px', borderRadius: '8px', marginBottom: '6px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <div>
                      <div><b>{l.qty} Stk.</b> an <b>{l.borrower}</b> (bis {l.until_date})</div>
                      {l.issued_by && <small style={{ color: '#64748b' }}>Ausgabe: {l.issued_by}</small>}
                    </div>
                    <button onClick={() => takeBack(item, l)} style={{ background: '#eab308', color: '#1b4332', border: 'none', borderRadius: '8px', padding: '6px 10px', fontWeight: 'bold', cursor: 'pointer', flexShrink: 0 }}>Rueckgabe</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

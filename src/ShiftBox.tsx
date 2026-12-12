import { supabase } from './supabase';
import { st } from './data';

export function ShiftBox({ post, profile, onReload }: { post: any; profile: any; onReload: () => void }) {
  if (!Array.isArray(post.shifts) || post.shifts.length === 0) return null;

  const toggleShift = async (shiftId: string) => {
    const me = profile.full_name;
    const nextShifts = post.shifts.map((s: any) => {
      if (s.id !== shiftId) return s;
      const cur: string[] = Array.isArray(s.helpers) ? s.helpers : [];
      if (cur.includes(me)) return { ...s, helpers: cur.filter(n => n !== me) };
      if (cur.length >= (s.max || 1)) return s;
      return { ...s, helpers: [...cur, me] };
    });
    await supabase.from('posts').update({ shifts: nextShifts }).eq('id', post.id);
    onReload();
  };

  return (
    <div style={{ marginTop: '10px' }}>
      <b style={{ color: '#1b4332' }}>Helfer-Schichten:</b>
      {post.shifts.map((s: any) => {
        const helpers: string[] = Array.isArray(s.helpers) ? s.helpers : [];
        const max = s.max || 1;
        const joined = helpers.includes(profile.full_name);
        const full = helpers.length >= max;

        return (
          <div key={s.id} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', marginTop: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b>{s.label}</b>
              <span style={{ background: full ? '#dcfce7' : '#fef9c3', color: full ? '#166534' : '#854d0e', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold', fontSize: '15px' }}>
                {helpers.length}/{max}
              </span>
            </div>
            <div style={{ color: '#334155', margin: '4px 0 8px 0' }}>
              {helpers.length > 0 ? helpers.join(', ') : 'Noch kein Helfer eingetragen'}
            </div>
            {(joined || !full) && (
              <button onClick={() => toggleShift(s.id)} style={{ ...st.btn, width: '100%', background: joined ? '#fee2e2' : '#d8f3dc', color: joined ? '#b91c1c' : '#1b4332' }}>
                {joined ? 'Aus Schicht austragen' : '+ In diese Schicht eintragen'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

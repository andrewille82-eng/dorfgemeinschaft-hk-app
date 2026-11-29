export const initialPosts = [
  { id: 1, type: 'video', title: 'Grusswort Vorstand & Fruehjahrsputz', meta: 'https://youtube.com', text: 'Video vom Lindenplatz' },
  {
    id: 2,
    type: 'event',
    title: 'Gemuetlicher Kloenabend & Fruehjahrsputz',
    meta: 'Freitag, 19:00 Uhr - Lindenplatz / DGH',
    text: 'Treffpunkt fuer Helsinghausen und Kreuzriehe. Fuer Bratwurst ist gesorgt.',
    shifts: [
      { name: 'Aufbau & Tische (17:30)', helpers: ['Torsten K.'] },
      { name: 'Getraenke & Grill (19:00)', helpers: ['Sabine W.', 'Lukas M.'] },
      { name: 'Aufraeumen (22:00)', helpers: [] }
    ]
  },
  { id: 3, type: 'poll', title: 'Termin naechstes Dorffest?', voted: null as number | null, opts: [{ l: 'Sa, 14. Juni', v: 24 }, { l: 'Sa, 21. Juni', v: 31 }, { l: 'So, 22. Juni', v: 12 }] }
];

export const initialMsgs: Record<string, { text: string; time: string }[]> = {
  funk: [
    { text: 'Klaus M.: Wann steht der Gruenschnitt-Container?', time: '27.11. 10:15' },
    { text: 'Sabine W.: Ab Freitagmittag!', time: '27.11. 10:22' }
  ],
  hilfe: [
    { text: 'Heinz B.: Hilfe beim Schrank tragen gesucht.', time: '26.11. 17:40' },
    { text: 'Lukas K.: Bin um 10 Uhr da!', time: '26.11. 18:05' }
  ],
  flohmarkt: [
    { text: 'Anja S.: Zwei Kinderfahrraeder abzugeben!', time: '27.11. 09:30' }
  ]
};

export const initialTasks = [
  { id: 1, ev: 'Dorffest', t: 'Zelt reservieren', w: 'Torsten', s: 'Offen' },
  { id: 2, ev: 'Dorffest', t: 'Genehmigung anfragen', w: 'Vorstand', s: 'In Arbeit' },
  { id: 3, ev: 'Osterfeuer', t: 'Strauchschnitt planen', w: 'Heinrich', s: 'Offen' }
];

export const st = {
  bg: { background: '#f8fafc', minHeight: '100vh', width: '100%', overflowX: 'hidden' as const, fontFamily: 'sans-serif', fontSize: '22px' },
  app: { width: '100%', maxWidth: '100%', background: '#f8fafc', minHeight: '100vh', paddingBottom: '95px', overflowX: 'hidden' as const },
  card: { background: '#ffffff', margin: '12px', padding: '16px', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.1)', fontSize: '22px', lineHeight: '1.4', color: '#0f172a' },
  btn: { background: '#1b4332', color: '#ffffff', border: 'none', padding: '12px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold' },
  inp: { width: '100%', padding: '12px', marginBottom: '10px', borderRadius: '8px', border: '2px solid #94a3b8', boxSizing: 'border-box' as const, fontSize: '22px', background: '#ffffff', color: '#0f172a' },
  nav: { position: 'fixed' as const, bottom: 0, left: 0, right: 0, background: '#ffffff', display: 'flex', gap: '16px', overflowX: 'auto' as const, padding: '14px 16px', borderTop: '3px solid #1b4332', zIndex: 50, boxSizing: 'border-box' as const }
};




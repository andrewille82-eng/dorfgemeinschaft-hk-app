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
  bg: { background: '#e5e7eb', minHeight: '100vh', display: 'flex', justifyContent: 'center', fontFamily: 'sans-serif' },
  app: { width: '100%', maxWidth: '420px', background: '#f8fafc', minHeight: '100vh', paddingBottom: '70px' },
  card: { background: '#fff', margin: '10px', padding: '12px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  btn: { background: '#1b4332', color: '#fff', border: 'none', padding: '7px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' },
  inp: { width: '100%', padding: '7px', marginBottom: '6px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' as const },
  nav: { position: 'fixed' as const, bottom: 0, width: '100%', maxWidth: '420px', background: '#fff', display: 'flex', justifyContent: 'space-around', padding: '12px 0', borderTop: '1px solid #ddd' }
};

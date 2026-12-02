import webpush from 'web-push';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).end();

    const privKey = (process.env.VAPID_PRIVATE_KEY || '').trim().replace(/^["']|["']$/g, '');
    if (!privKey) {
      return res.status(500).json({ error: 'VAPID_PRIVATE_KEY fehlt in Vercel Environment Variables!' });
    }

    webpush.setVapidDetails(
      'mailto:vorstand@dorfgemeinschaft-hk.de',
      'BBrVRVjPskgdWMspbVmB_lX8YDqW2U7Gzr-In48llLZUwdWEuJYhJX0BjaimPdKEobzANbVmkcvqjmkaQbbUAN0',
      privKey
    );

    const { title, body, subs, tab } = req.body || {};
    if (!Array.isArray(subs) || subs.length === 0) {
      return res.status(400).json({ error: 'Keine Empfaenger uebergeben.' });
    }

    const payload = JSON.stringify({ title, body, tab: tab || 'aktuelles' });
    const results = await Promise.allSettled(
      subs.map((s) => webpush.sendNotification(s, payload))
    );

    const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason?.message || 'Fehler');
    if (failed.length === subs.length) {
      return res.status(500).json({ error: 'Zustellung fehlgeschlagen: ' + failed[0] });
    }

    return res.status(200).json({ ok: true, sent: subs.length - failed.length });
  } catch (err) {
    return res.status(500).json({ error: err?.message || String(err) });
  }
}

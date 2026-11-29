import webpush from 'web-push';

webpush.setVapidDetails(
  'mailto:vorstand@dorfgemeinschaft-hk.de',
  'BBrVRVjPskgdWMspbVmB_lX8YDqW2U7Gzr-In48llLZUwdWEuJYhJX0BjaimPdKEobzANbVmkcvqjmkaQbbUAN0',
  process.env.VAPID_PRIVATE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { title, body, subs } = req.body || {};
  if (!Array.isArray(subs)) return res.status(400).json({ error: 'Keine Abos' });

  await Promise.allSettled(
    subs.map((s) => webpush.sendNotification(s, JSON.stringify({ title, body })))
  );
  res.status(200).json({ ok: true, count: subs.length });
}

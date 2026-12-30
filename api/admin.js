import { neon } from '@neondatabase/serverless';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { password, action, id, cfg, photos, all } = req.body || {};
  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
    await new Promise(r => setTimeout(r, 1500));
    return res.status(401).json({ error: 'Password salah' });
  }
  const sql = neon(process.env.DATABASE_URL);
  if (action !== 'list' && !/^[a-z0-9-]{1,30}$/.test(id || '')) return res.status(400).json({ error: 'Outlet tidak valid' });
  if (action === 'save') {
    const c = JSON.stringify(cfg);
    await sql`insert into outlets (id, cfg) values (${id}, ${c}::jsonb) on conflict (id) do update set cfg = excluded.cfg`;
    // salin ke semua outlet, nama dan venue tetap
    if (all) await sql`update outlets o set
      cfg = ${c}::jsonb || jsonb_build_object('name', o.cfg->'name', 'venue', o.cfg->'venue'),
      photos = (select photos from outlets where id = ${id})
      where o.id <> ${id}`;
  }
  if (action === 'photos') {
    if (!Array.isArray(photos) || photos.length > 3 || !photos.every(p => String(p).startsWith('data:image/jpeg;base64,')))
      return res.status(400).json({ error: 'Foto tidak valid' });
    await sql`update outlets set photos = ${JSON.stringify(photos)}::jsonb, cfg = cfg || ${JSON.stringify({ ver: Date.now() })}::jsonb where id = ${id}`;
  }
  if (action === 'delete') await sql`delete from outlets where id = ${id}`;
  const list = await sql`select id, cfg from outlets order by id`;
  res.json({ list, now: Date.now() });
}

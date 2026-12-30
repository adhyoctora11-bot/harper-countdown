import { neon } from '@neondatabase/serverless';
export default async function handler(req, res) {
  const sql = neon(process.env.DATABASE_URL);
  const id = String(req.query.outlet || 'lobby');
  const [row] = req.query.photos
    ? await sql`select photos from outlets where id = ${id}`
    : await sql`select cfg from outlets where id = ${id}`;
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ...row, now: Date.now() });
}

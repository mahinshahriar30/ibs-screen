import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import { timingSafeEqual } from 'node:crypto';

const e = process.env;
const db = mysql.createPool({ host: e.DB_HOST, port: +(e.DB_PORT || 4000), user: e.DB_USER, password: e.DB_PASSWORD, database: e.DB_NAME || 'test', ssl: { minVersion: 'TLSv1.2' }, connectionLimit: 5 });
await db.query(`CREATE TABLE IF NOT EXISTS responses (id VARCHAR(40) PRIMARY KEY, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  lang VARCHAR(2), rules_version VARCHAR(10), age INT, gender VARCHAR(10), place VARCHAR(20), safety VARCHAR(100), pain VARCHAR(10),
  features VARCHAR(30), recent VARCHAR(3), onset VARCHAR(3), hard VARCHAR(5), loose VARCHAR(5), result VARCHAR(10), subtype VARCHAR(10))`);

const app = express();
app.use(cors({ origin: e.ALLOWED_ORIGIN || 'http://localhost:5173', exposedHeaders: ['x-total'] }));
app.use(express.json({ limit: '5kb' }));
app.get('/health', (req, res) => res.send('ok'));

const oneOf = (v, l) => l.includes(v);
const listOf = (v, l) => Array.isArray(v) && v.length > 0 && v.length <= l.length && v.every(x => l.includes(x));
app.post('/api/responses', async (req, res) => {
  const b = req.body || {}, a = b.answers || {}, age = Number(a.age);
  const valid = /^[a-z0-9]{8,40}$/.test(b.id) && oneOf(b.lang, ['en', 'bn']) && Number.isInteger(age) && age >= 18 && age <= 100
    && oneOf(a.gender, ['male', 'female']) && oneOf(a.place, ['university', 'medical'])
    && listOf(a.safety, ['blood', 'weight', 'night', 'fever', 'family', 'none']) && listOf(a.features, ['d1', 'd2', 'd3', 'none'])
    && oneOf(a.pain, ['<1', '1', '2-3', '4-6', 'daily']) && oneOf(a.recent, ['yes', 'no']) && oneOf(a.onset, ['yes', 'no'])
    && oneOf(a.hard, ['low', 'high']) && oneOf(a.loose, ['low', 'high']) && oneOf(b.result, ['positive', 'negative', 'urgent'])
    && (b.subtype === undefined || oneOf(b.subtype, ['IBS-C', 'IBS-D', 'IBS-M', 'IBS-U']));
  if (!valid) return res.sendStatus(400);
  try {
    await db.execute('INSERT IGNORE INTO responses (id,lang,rules_version,age,gender,place,safety,pain,features,recent,onset,hard,loose,result,subtype) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [b.id, b.lang, String(b.rulesVersion).slice(0, 10), age, a.gender, a.place, a.safety.join(';'), a.pain, a.features.join(';'), a.recent, a.onset, a.hard, a.loose, b.result, b.subtype ?? null]);
    res.sendStatus(201);
  } catch (err) { console.error(err.message); res.sendStatus(500); }
});

app.get('/api/export.csv', async (req, res) => {
  const given = Buffer.from(req.get('x-admin-password') || ''), real = Buffer.from(e.ADMIN_PASSWORD || '');
  if (!real.length || given.length !== real.length || !timingSafeEqual(given, real)) return res.sendStatus(401);
  try {
    const [rows, fields] = await db.query('SELECT * FROM responses ORDER BY created_at');
    const cols = fields.map(f => f.name);
    const cell = v => `"${String(v instanceof Date ? v.toISOString() : v ?? '').replaceAll('"', '""')}"`;
    res.set('x-total', String(rows.length)).type('text/csv').send([cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n'));
  } catch (err) { console.error(err.message); res.sendStatus(500); }
});

app.listen(e.PORT || 4000, () => console.log('API running'));
// Keep-awake: Render sets RENDER_EXTERNAL_URL automatically.
if (e.RENDER_EXTERNAL_URL) setInterval(() => fetch(e.RENDER_EXTERNAL_URL + '/health').catch(() => { }), 10 * 60 * 1000);

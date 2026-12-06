// API dell'invito di Simona e Marco.
// Le pagine statiche (public/) sono servite da Workers Static Assets;
// questo Worker risponde solo alle richieste /api/*.

const MAX_PHOTO_BYTES = 1_800_000;        // le foto stanno in D1 (max ~2 MB per riga); il browser le riduce prima
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SETTING_BYTES = 1_500_000;      // lo sfondo è un'immagine base64 compressa
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // sessione sposi: 12 ore
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 10;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }
    try {
      await ensureSchema(env);
      return await route(request, env, url);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'Errore interno' }, 500);
    }
  },
};

// Crea le tabelle al primo utilizzo (stesso schema di migrations/0001_init.sql),
// così il deploy dal pannello Cloudflare non richiede comandi aggiuntivi.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS guests (id TEXT PRIMARY KEY, data TEXT NOT NULL, table_id TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS wedding_tables (id TEXT PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL DEFAULT 10, position INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS challenges (id TEXT PRIMARY KEY, name TEXT NOT NULL, challenge TEXT NOT NULL, proof TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, r2_key TEXT NOT NULL, uploader TEXT, caption TEXT, content_type TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS photo_blobs (id TEXT PRIMARY KEY, data BLOB NOT NULL)`,
];
let schemaReady = null;

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      const done = await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'photo_blobs'").first();
      if (done) return;
      await env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql)));
      await env.DB.prepare(
        "INSERT OR IGNORE INTO wedding_tables (id, name, capacity, position) VALUES ('t1','Tavolo Olivo',10,1), ('t2','Tavolo Eucalipto',8,2), ('t3','Tavolo Lavanda',10,3)"
      ).run();
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'JSON non valido');
  }
}

const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 100)) : []);
const int = (v, min, max) => Math.min(max, Math.max(min, parseInt(v, 10) || 0));

async function route(request, env, url) {
  const { pathname } = url;
  const method = request.method;
  const parts = pathname.split('/').filter(Boolean); // ['api', ...]

  // ---------- Endpoint pubblici ----------
  if (pathname === '/api/config' && method === 'GET') {
    const rows = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('cms','style','layout')").all();
    const out = { cms: null, style: null, layout: null };
    for (const r of rows.results) out[r.key] = JSON.parse(r.value);
    return json(out);
  }

  if (pathname === '/api/rsvp' && method === 'POST') {
    const b = await readJson(request);
    const name = str(b.name, 120);
    if (!name) throw new HttpError(400, 'Il nome è obbligatorio');
    const attending = b.attendance === 'attending';
    const guest = {
      id: crypto.randomUUID(),
      name,
      contact: str(b.contact, 120),
      attendance: attending ? 'attending' : 'declined',
      mainDietary: strList(b.mainDietary),
      mainNotes: str(b.mainNotes),
      mainKidsMenu: attending && !!b.mainKidsMenu,
      hasPartner: attending && !!b.hasPartner,
      partnerName: attending && b.hasPartner ? str(b.partnerName, 120) : '',
      partnerDietary: attending && b.hasPartner ? strList(b.partnerDietary) : [],
      partnerNotes: attending && b.hasPartner ? str(b.partnerNotes) : '',
      partnerKidsMenu: attending && !!b.hasPartner && !!b.partnerKidsMenu,
      hasKids: attending && !!b.hasKids,
      kids: attending && b.hasKids && Array.isArray(b.kids)
        ? b.kids.slice(0, 10).map((k) => ({
            name: str(k && k.name, 80),
            age: k && Number.isInteger(k.age) && k.age >= 0 && k.age <= 17 ? k.age : null,
            notes: str(k && k.notes, 300),
            seat: ['sedia', 'seggiolone', 'carrozzina'].includes(k && k.seat) ? k.seat : 'sedia',
            kidsMenu: !!(k && k.kidsMenu) && Number.isInteger(k.age) && k.age > 10,
          }))
        : [],
      kidsCount: attending && b.hasKids ? int(Array.isArray(b.kids) && b.kids.length ? b.kids.length : b.kidsCount, 0, 10) : 0,
      highChairCount: attending && b.hasKids ? int(b.highChairCount, 0, 10) : 0,
      kidsNotes: attending && b.hasKids ? str(b.kidsNotes) : '',
      extraAdults: attending && Array.isArray(b.extraAdults)
        ? b.extraAdults.slice(0, 10).map((x) => ({
            name: str(x && x.name, 120),
            notes: str(x && x.notes, 300),
            kidsMenu: !!(x && x.kidsMenu),
          })).filter((x) => x.name)
        : [],
      song: attending ? str(b.song, 200) : '',
      message: str(b.message, 2000),
      submittedAt: new Date().toISOString(),
    };
    await env.DB.prepare('INSERT INTO guests (id, data) VALUES (?, ?)').bind(guest.id, JSON.stringify(guest)).run();
    return json({ ok: true, id: guest.id }, 201);
  }

  if (pathname === '/api/challenges' && method === 'POST') {
    const b = await readJson(request);
    const name = str(b.name, 120);
    const proof = str(b.proof, 1000);
    const challenge = str(b.challenge, 500);
    if (!name || !proof) throw new HttpError(400, 'Nome e prova sono obbligatori');
    await env.DB.prepare('INSERT INTO challenges (id, name, challenge, proof) VALUES (?, ?, ?, ?)')
      .bind(crypto.randomUUID(), name, challenge, proof)
      .run();
    return json({ ok: true }, 201);
  }

  if (pathname === '/api/photos' && method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, uploader, caption, created_at FROM photos ORDER BY created_at DESC LIMIT 500').all();
    return json({ photos: rows.results.map((p) => ({ ...p, url: `/api/photos/${p.id}/file` })) });
  }

  if (pathname === '/api/photos' && method === 'POST') {
    const form = await request.formData().catch(() => null);
    const file = form && form.get('file');
    if (!file || typeof file === 'string') throw new HttpError(400, 'Nessuna foto ricevuta');
    if (!PHOTO_TYPES.includes(file.type)) throw new HttpError(415, 'Formato non supportato (usa JPG, PNG o WebP)');
    if (file.size > MAX_PHOTO_BYTES) throw new HttpError(413, 'Foto troppo grande');
    const id = crypto.randomUUID();
    const bytes = new Uint8Array(await file.arrayBuffer());
    await env.DB.batch([
      env.DB.prepare('INSERT INTO photo_blobs (id, data) VALUES (?, ?)').bind(id, bytes),
      env.DB.prepare('INSERT INTO photos (id, r2_key, uploader, caption, content_type) VALUES (?, ?, ?, ?, ?)')
        .bind(id, 'd1', str(form.get('uploader'), 120), str(form.get('caption'), 300), file.type),
    ]);
    return json({ ok: true, id, url: `/api/photos/${id}/file` }, 201);
  }

  if (parts[1] === 'photos' && parts.length === 4 && parts[3] === 'file' && method === 'GET') {
    const row = await env.DB.prepare('SELECT p.content_type, b.data FROM photos p JOIN photo_blobs b ON b.id = p.id WHERE p.id = ?')
      .bind(parts[2])
      .first();
    if (!row) throw new HttpError(404, 'Foto non trovata');
    const headers = new Headers({
      'content-type': row.content_type,
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    });
    return new Response(new Uint8Array(row.data), { headers });
  }

  // ---------- Area sposi ----------
  if (pathname === '/api/admin/login' && method === 'POST') {
    return login(request, env);
  }

  if (parts[1] === 'admin') {
    await requireAdmin(request, env);
    return adminRoute(request, env, parts.slice(2), method);
  }

  throw new HttpError(404, 'Non trovato');
}

async function adminRoute(request, env, p, method) {
  const DB = env.DB;

  if (p[0] === 'data' && method === 'GET') {
    const [guests, tables, challenges] = await DB.batch([
      DB.prepare('SELECT id, data, table_id FROM guests ORDER BY created_at'),
      DB.prepare('SELECT id, name, capacity FROM wedding_tables ORDER BY position, name'),
      DB.prepare('SELECT id, name, challenge, proof, created_at FROM challenges ORDER BY created_at DESC'),
    ]);
    return json({
      guests: guests.results.map((r) => ({ ...JSON.parse(r.data), id: r.id, tableId: r.table_id })),
      tables: tables.results,
      challenges: challenges.results,
    });
  }

  if (p[0] === 'guests' && p[1]) {
    if (method === 'DELETE') {
      await DB.prepare('DELETE FROM guests WHERE id = ?').bind(p[1]).run();
      return json({ ok: true });
    }
    if (p[2] === 'table' && method === 'PUT') {
      const b = await readJson(request);
      const tableId = b.tableId ? str(b.tableId, 100) : null;
      await DB.prepare('UPDATE guests SET table_id = ? WHERE id = ?').bind(tableId, p[1]).run();
      return json({ ok: true });
    }
  }

  if (p[0] === 'tables') {
    if (!p[1] && method === 'POST') {
      const b = await readJson(request);
      const name = str(b.name, 80);
      if (!name) throw new HttpError(400, 'Nome tavolo obbligatorio');
      const id = 't_' + crypto.randomUUID().slice(0, 8);
      await DB.prepare('INSERT INTO wedding_tables (id, name, capacity, position) VALUES (?, ?, ?, (SELECT COALESCE(MAX(position),0)+1 FROM wedding_tables))')
        .bind(id, name, int(b.capacity, 1, 50) || 10)
        .run();
      return json({ ok: true, id }, 201);
    }
    if (p[1] && method === 'DELETE') {
      await DB.batch([
        DB.prepare('UPDATE guests SET table_id = NULL WHERE table_id = ?').bind(p[1]),
        DB.prepare('DELETE FROM wedding_tables WHERE id = ?').bind(p[1]),
      ]);
      return json({ ok: true });
    }
  }

  if (p[0] === 'challenges' && p[1] && method === 'DELETE') {
    await DB.prepare('DELETE FROM challenges WHERE id = ?').bind(p[1]).run();
    return json({ ok: true });
  }

  if (p[0] === 'photos' && p[1] && method === 'DELETE') {
    await DB.batch([
      DB.prepare('DELETE FROM photo_blobs WHERE id = ?').bind(p[1]),
      DB.prepare('DELETE FROM photos WHERE id = ?').bind(p[1]),
    ]);
    return json({ ok: true });
  }

  if (p[0] === 'settings' && (p[1] === 'cms' || p[1] === 'style' || p[1] === 'layout') && method === 'PUT') {
    const text = await request.text();
    if (text.length > MAX_SETTING_BYTES) throw new HttpError(413, 'Contenuto troppo grande');
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      throw new HttpError(400, 'JSON non valido');
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Formato non valido');
    await DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .bind(p[1], JSON.stringify(value))
      .run();
    return json({ ok: true });
  }

  if (p[0] === 'settings' && (p[1] === 'style' || p[1] === 'layout') && method === 'DELETE') {
    await DB.prepare('DELETE FROM settings WHERE key = ?').bind(p[1]).run();
    return json({ ok: true });
  }

  if (p[0] === 'pin' && method === 'POST') {
    const b = await readJson(request);
    const newPin = str(b.newPin, 64);
    if (newPin.length < 6) throw new HttpError(400, 'Il PIN deve avere almeno 6 caratteri');
    const salt = crypto.randomUUID();
    const hash = await hashPin(newPin, salt);
    await DB.prepare("INSERT INTO settings (key, value) VALUES ('pin_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .bind(JSON.stringify({ salt, hash }))
      .run();
    return json({ ok: true });
  }

  throw new HttpError(404, 'Non trovato');
}

// ---------- Autenticazione ----------
// Il PIN "di emergenza" è il secret ADMIN_PIN su Cloudflare e funziona sempre.
// Gli sposi possono impostare un PIN loro dall'area riservata (salvato come hash in D1).

async function login(request, env) {
  if (!env.ADMIN_PIN) throw new HttpError(500, 'ADMIN_PIN non configurato sul server');
  const DB = env.DB;
  const lockRow = await DB.prepare("SELECT value FROM settings WHERE key = 'login_lock'").first();
  const lock = lockRow ? JSON.parse(lockRow.value) : { fails: 0, until: 0 };
  if (lock.until > Date.now()) {
    const minutes = Math.ceil((lock.until - Date.now()) / 60000);
    throw new HttpError(429, `Troppi tentativi. Riprova tra ${minutes} minuti.`);
  }

  const { pin } = await readJson(request);
  const entered = str(pin, 64);
  let ok = entered.length > 0 && timingSafeEqual(entered, env.ADMIN_PIN);
  if (!ok && entered) {
    const row = await DB.prepare("SELECT value FROM settings WHERE key = 'pin_hash'").first();
    if (row) {
      const { salt, hash } = JSON.parse(row.value);
      ok = timingSafeEqual(await hashPin(entered, salt), hash);
    }
  }

  const next = ok
    ? { fails: 0, until: 0 }
    : { fails: lock.fails + 1, until: lock.fails + 1 >= MAX_FAILED_LOGINS ? Date.now() + LOCK_MINUTES * 60000 : 0 };
  if (next.until) next.fails = 0;
  await DB.prepare("INSERT INTO settings (key, value) VALUES ('login_lock', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(JSON.stringify(next))
    .run();

  if (!ok) throw new HttpError(401, 'PIN errato');
  const exp = Date.now() + TOKEN_TTL_MS;
  const token = `${exp}.${await sign(String(exp), env.ADMIN_PIN)}`;
  return json({ token, expiresAt: exp });
}

async function requireAdmin(request, env) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const [exp, sig] = token.split('.');
  if (!exp || !sig || !env.ADMIN_PIN || Number(exp) < Date.now()) throw new HttpError(401, 'Sessione scaduta, inserisci di nuovo il PIN');
  const expected = await sign(exp, env.ADMIN_PIN);
  if (!timingSafeEqual(sig, expected)) throw new HttpError(401, 'Sessione non valida');
}

async function sign(message, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('sm-admin:' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(sig);
}

async function hashPin(pin, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, base, 256);
  return toHex(bits);
}

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  return crypto.subtle.timingSafeEqual(x, y);
}

-- Schema iniziale dell'invito di Simona e Marco

CREATE TABLE IF NOT EXISTS guests (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,            -- risposta RSVP completa in JSON (allergie, accompagnatore, bambini, ...)
  table_id TEXT,                 -- tavolo assegnato dagli sposi
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wedding_tables (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 10,
  position INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO wedding_tables (id, name, capacity, position) VALUES
  ('t1', 'Tavolo Olivo', 10, 1),
  ('t2', 'Tavolo Eucalipto', 8, 2),
  ('t3', 'Tavolo Lavanda', 10, 3);

CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  challenge TEXT NOT NULL,
  proof TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL,
  uploader TEXT,
  caption TEXT,
  content_type TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Impostazioni modificabili dagli sposi: 'cms' (testi, IBAN, ...), 'style', 'pin_hash'
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Contenuto delle foto (salvato in D1, niente R2)
CREATE TABLE IF NOT EXISTS photo_blobs (
  id TEXT PRIMARY KEY,
  data BLOB NOT NULL
);

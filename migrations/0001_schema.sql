-- Moms Helper — initial schema
-- Auth is custom (magic link tokens in KV, sessions in KV)

CREATE TABLE IF NOT EXISTS users (
  id                  TEXT PRIMARY KEY,
  email               TEXT NOT NULL UNIQUE,
  name                TEXT NOT NULL,
  baby_dob            DATE NOT NULL,
  timezone            TEXT NOT NULL DEFAULT 'Australia/Sydney',
  checkin_time        TIME NOT NULL DEFAULT '10:00',
  quiet_start         TIME NOT NULL DEFAULT '22:00',
  quiet_end           TIME NOT NULL DEFAULT '07:00',
  plan                TEXT NOT NULL DEFAULT 'free',
  stripe_customer_id  TEXT,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS check_ins (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date          DATE NOT NULL,
  mood          INTEGER NOT NULL CHECK (mood BETWEEN 1 AND 5),
  note          TEXT,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, date)
);

CREATE TABLE IF NOT EXISTS reminders (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('medication','water','food','rest')),
  label         TEXT NOT NULL,
  time          TIME NOT NULL,
  days          TEXT NOT NULL DEFAULT '1111111',
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('mom','baby')),
  title         TEXT NOT NULL,
  date          DATE NOT NULL,
  time          TIME,
  notes         TEXT,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resources (
  id            TEXT PRIMARY KEY,
  category      TEXT NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  source_name   TEXT NOT NULL,
  url           TEXT NOT NULL,
  active        INTEGER NOT NULL DEFAULT 1,
  sort_order    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint      TEXT NOT NULL UNIQUE,
  p256dh_key    TEXT NOT NULL,
  auth_key      TEXT NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at  DATETIME
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_reminders_active_time ON reminders (active, time);
CREATE INDEX IF NOT EXISTS idx_check_ins_user_date ON check_ins (user_id, date);
CREATE INDEX IF NOT EXISTS idx_appointments_user_date ON appointments (user_id, date);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON push_subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources (category, active, sort_order);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

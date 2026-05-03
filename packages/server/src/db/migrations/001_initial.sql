CREATE TABLE IF NOT EXISTS rooms (
  id          VARCHAR(36)  PRIMARY KEY,
  node_id     VARCHAR(64)  NOT NULL,
  worker_id   INTEGER      NOT NULL,
  status      VARCHAR(16)  NOT NULL DEFAULT 'active',
  max_participants INTEGER NOT NULL DEFAULT 200,
  auto_record BOOLEAN      NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  closed_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS recordings (
  id               VARCHAR(36)  PRIMARY KEY,
  room_id          VARCHAR(36)  NOT NULL REFERENCES rooms(id),
  s3_key           VARCHAR(512),
  status           VARCHAR(32)  NOT NULL DEFAULT 'recording',
  duration_seconds INTEGER,
  file_size_bytes  BIGINT,
  started_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  completed_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS api_keys (
  id          VARCHAR(36)  PRIMARY KEY,
  key_hash    VARCHAR(64)  NOT NULL UNIQUE,
  name        VARCHAR(128),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  revoked_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS admin_users (
  id            VARCHAR(36)  PRIMARY KEY,
  username      VARCHAR(64)  NOT NULL UNIQUE,
  password_hash VARCHAR(128) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

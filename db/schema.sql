CREATE TABLE IF NOT EXISTS clients (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  api_key_hash TEXT NOT NULL UNIQUE,
  status       TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'disabled')),
  created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS routes (
  id          SERIAL PRIMARY KEY,
  path_prefix TEXT NOT NULL CHECK (path_prefix LIKE '/%'),
  http_method TEXT NOT NULL
    CHECK (http_method IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE')),
  target_url  TEXT NOT NULL,
  enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (path_prefix, http_method)
);

CREATE TABLE IF NOT EXISTS rate_limits (
  id             SERIAL PRIMARY KEY,
  client_id      INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  route_id       INT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  algorithm      TEXT NOT NULL
    CHECK (algorithm IN ('token_bucket', 'sliding_window', 'leaky_bucket')),
  max_requests   INT NOT NULL CHECK (max_requests > 0),
  window_seconds INT NOT NULL CHECK (window_seconds > 0),
  created_at     TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, route_id)
);
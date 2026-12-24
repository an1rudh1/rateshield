-- test API key: test-key-123
INSERT INTO clients (name, api_key_hash)
VALUES ('Test Client', encode(sha256('test-key-123'::bytea), 'hex'))
ON CONFLICT (api_key_hash) DO NOTHING;

INSERT INTO routes (path_prefix, http_method, target_url)
VALUES ('/users', 'GET', 'http://localhost:4000')
ON CONFLICT (path_prefix, http_method) DO NOTHING;

INSERT INTO rate_limits (client_id, route_id, algorithm, max_requests, window_seconds)
SELECT c.id, r.id, 'token_bucket', 5, 60
FROM clients c, routes r
WHERE c.name = 'Test Client' AND r.path_prefix = '/users' AND r.http_method = 'GET'
ON CONFLICT (client_id, route_id) DO NOTHING;
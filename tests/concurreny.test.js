// needs the gateway, mock backend, Redis and PostgreSQL to be running
const test = require("node:test");
const assert = require("node:assert");

try {
  process.loadEnvFile();
} catch {}

const BASE = "http://localhost:8080";

async function admin(method, url, body) {
  const res = await fetch(BASE + url, {
    method,
    headers: {
      "content-type": "application/json",
      "x-admin-key": process.env.ADMIN_KEY,
    },
    body: body && JSON.stringify(body),
  });
  return res.json();
}

for (const algorithm of ["token_bucket", "sliding_window", "leaky_bucket"]) {
  test(`${algorithm}: 500 requests, only 100 allowed`, async () => {
    // a fresh client every time, so old requests don't affect the result
    const client = await admin("POST", "/admin/clients", {
      name: `test-${algorithm}-${Date.now()}`,
    });
    const routes = await admin("GET", "/admin/routes");
    const route = routes.find(
      (r) => r.path_prefix === "/users" && r.http_method === "GET",
    );

    // long window, so almost nothing refills during the test
    await admin("PUT", "/admin/limits", {
      client_id: client.id,
      route_id: route.id,
      algorithm,
      max_requests: 100,
      window_seconds: 3600,
    });

    let allowed = 0;
    let blocked = 0;

    // 5 rounds of 100 requests sent together
    for (let round = 0; round < 5; round++) {
      const requests = Array.from({ length: 100 }, () =>
        fetch(`${BASE}/users`, { headers: { "x-api-key": client.apiKey } }),
      );

      for (const res of await Promise.all(requests)) {
        await res.arrayBuffer();
        if (res.status === 200) allowed++;
        if (res.status === 429) blocked++;
      }
    }

    console.log(`${algorithm}: allowed ${allowed}, blocked ${blocked}`);
    assert.strictEqual(allowed, 100);
    assert.strictEqual(blocked, 400);
  });
}

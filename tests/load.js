// run with: k6 run -e ADMIN_KEY=my-admin-123 tests/load.js
import http from "k6/http";
import { check } from "k6";

const BASE = "http://localhost:8080";

export const options = {
  vus: 50, // 50 users at the same time
  duration: "30s",
  summaryTrendStats: ["avg", "p(95)", "p(99)", "max"],
};

// runs once: makes a client with a very high limit, so we measure speed, not 429s
export function setup() {
  const params = {
    headers: {
      "content-type": "application/json",
      "x-admin-key": __ENV.ADMIN_KEY,
    },
  };

  const client = http
    .post(
      `${BASE}/admin/clients`,
      JSON.stringify({ name: `load-${Date.now()}` }),
      params,
    )
    .json();
  const routes = http.get(`${BASE}/admin/routes`, params).json();
  const route = routes.find(
    (r) => r.path_prefix === "/users" && r.http_method === "GET",
  );

  http.put(
    `${BASE}/admin/limits`,
    JSON.stringify({
      client_id: client.id,
      route_id: route.id,
      algorithm: "token_bucket",
      max_requests: 1000000,
      window_seconds: 60,
    }),
    params,
  );

  return { apiKey: client.apiKey };
}

export default function (data) {
  const res = http.get(`${BASE}/users`, {
    headers: { "x-api-key": data.apiKey },
  });
  check(res, { "status is 200": (r) => r.status === 200 });
}

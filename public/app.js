const message = document.getElementById("message");

// one helper for every admin API call
async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: {
      "content-type": "application/json",
      "x-admin-key": document.getElementById("adminKey").value,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function fillSelect(id, items, label) {
  const select = document.getElementById(id);
  select.replaceChildren(
    ...items.map((item) => new Option(label(item), item.id)),
  );
}

async function loadData() {
  const clients = await api("GET", "/admin/clients");
  const routes = await api("GET", "/admin/routes");
  const limits = await api("GET", "/admin/limits");

  fillSelect("clientSelect", clients, (c) => c.name);
  fillSelect("routeSelect", routes, (r) => `${r.http_method} ${r.path_prefix}`);

  const rows = limits.map((l) => {
    const row = document.createElement("tr");
    const cells = [
      l.client,
      `${l.http_method} ${l.path_prefix}`,
      l.algorithm,
      `${l.max_requests} per ${l.window_seconds}s`,
    ];
    for (const text of cells) {
      // textContent, so a name like <script> is shown as plain text
      row.insertCell().textContent = text;
    }
    return row;
  });
  document.getElementById("limitRows").replaceChildren(...rows);

  const s = await api("GET", "/admin/stats");
  document.getElementById("stats").textContent =
    `Allowed: ${s.allowed} | Blocked: ${s.blocked} | ` +
    `Request p95/p99: ${s.total.p95}/${s.total.p99} ms | ` +
    `Limit check p95/p99: ${s.check.p95}/${s.check.p99} ms`;
}

// same steps for all three forms
function handleForm(formId, method, url, successText) {
  const form = document.getElementById(formId);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const data = await api(
        method,
        url,
        Object.fromEntries(new FormData(form)),
      );
      message.textContent = successText(data);
      form.reset();
      await loadData();
    } catch (err) {
      message.textContent = err.message;
    }
  });
}

handleForm(
  "clientForm",
  "POST",
  "/admin/clients",
  (d) => `API key (copy it now): ${d.apiKey}`,
);
handleForm("routeForm", "POST", "/admin/routes", () => "Route added");
handleForm("limitForm", "PUT", "/admin/limits", () => "Limit saved");

document.getElementById("loadBtn").addEventListener("click", async () => {
  try {
    await loadData();
    message.textContent = "Loaded";
  } catch (err) {
    message.textContent = err.message;
  }
});

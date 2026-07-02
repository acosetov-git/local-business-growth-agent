const BASE = "/api";

export async function getConfig() {
  const r = await fetch(`${BASE}/config`);
  if (!r.ok) throw new Error("Could not load config");
  return r.json();
}

export async function generate(payload) {
  return post(`${BASE}/generate`, payload);
}

export async function compare(payload) {
  return post(`${BASE}/compare`, payload);
}

async function post(url, payload) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(data.detail || `Request failed (${r.status})`);
  }
  return data;
}

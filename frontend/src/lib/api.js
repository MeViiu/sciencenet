// W dev proxy Vite przekierowuje /api -> FastAPI; w produkcji ustaw VITE_API_URL.
export const API = import.meta.env.VITE_API_URL ?? "";

async function json(res) {
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail ?? `Błąd ${res.status}`);
  return res.status === 204 ? undefined : res.json();
}
const send = (method, url, body) =>
  fetch(`${API}${url}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(json);

export const listPhotos = (page = 1, q = "") =>
  fetch(`${API}/api/photos?page=${page}&page_size=24&q=${encodeURIComponent(q)}`).then(json);
export const createPhoto = (b) => send("POST", "/api/photos", b);
export const updatePhoto = (id, b) => send("PUT", `/api/photos/${id}`, b);
export const deletePhoto = (id) => fetch(`${API}/api/photos/${id}`, { method: "DELETE" }).then(json);

/** Strumieniowe wyszukiwanie: wyniki napływają pojedynczo (NDJSON). */
export async function streamSearch(q, signal, on) {
  const res = await fetch(`${API}/api/search/stream?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).detail ?? `Błąd ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      const ev = JSON.parse(line);
      if (ev.type === "meta") on.meta(ev.source, ev.total);
      else if (ev.type === "photo") on.photo(ev.data);
    }
  }
}

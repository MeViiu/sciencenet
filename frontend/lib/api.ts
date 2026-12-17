export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Photo = {
  id: number; nasa_id: string | null; title: string; description: string; keywords: string;
  image_url: string; thumb_url: string; center: string | null; date_created: string | null;
  source: "nasa" | "user"; created_at: string; updated_at: string;
};
export type PhotoInput = Pick<Photo, "title" | "description" | "keywords" | "image_url" | "thumb_url">;
export type Source = "db" | "nasa";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail ?? `Błąd ${res.status}`);
  return res.status === 204 ? (undefined as T) : res.json();
}

export const listPhotos = (page = 1, q = "") =>
  fetch(`${API}/api/photos?page=${page}&page_size=24&q=${encodeURIComponent(q)}`).then(r =>
    json<{ items: Photo[]; total: number }>(r));
export const createPhoto = (b: PhotoInput) =>
  fetch(`${API}/api/photos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => json<Photo>(r));
export const updatePhoto = (id: number, b: Partial<PhotoInput>) =>
  fetch(`${API}/api/photos/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(r => json<Photo>(r));
export const deletePhoto = (id: number) => fetch(`${API}/api/photos/${id}`, { method: "DELETE" }).then(r => json<void>(r));

/** Strumieniowe wyszukiwanie: wyniki napływają pojedynczo (NDJSON). */
export async function streamSearch(
  q: string, signal: AbortSignal,
  on: { meta: (source: Source, total: number) => void; photo: (p: Photo) => void },
) {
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

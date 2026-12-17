"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import PhotoCard from "@/components/PhotoCard";
import { Photo, PhotoInput, Source, createPhoto, deletePhoto, listPhotos, streamSearch, updatePhoto } from "@/lib/api";

// Lazy loading kodu: modale ładowane dopiero przy pierwszym użyciu.
const PhotoModal = dynamic(() => import("@/components/PhotoModal"));
const PhotoForm = dynamic(() => import("@/components/PhotoForm"));

type View = "search" | "library";

export default function Home() {
  const [view, setView] = useState<View>("search");
  const [q, setQ] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Photo | null>(null);
  const [editing, setEditing] = useState<Photo | "new" | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  const search = useCallback(async (query: string) => {
    ctrl.current?.abort();
    const c = (ctrl.current = new AbortController());
    setPhotos([]); setSource(null); setError(""); setLoading(true);
    try {
      await streamSearch(query, c.signal, {
        meta: (s, t) => { setSource(s); setTotal(t); },
        photo: p => setPhotos(prev => [...prev, p]),   // pojedynczo, w miarę napływu
      });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally { if (ctrl.current === c) setLoading(false); }
  }, []);

  const loadLibrary = useCallback(async () => {
    setError(""); setSource(null); setLoading(true);
    try { const r = await listPhotos(1, ""); setPhotos(r.items); setTotal(r.total); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (view === "library") loadLibrary(); else { ctrl.current?.abort(); setPhotos([]); setSource(null); setTotal(0); } }, [view, loadLibrary]);

  async function save(v: PhotoInput) {
    if (editing && editing !== "new") {
      const u = await updatePhoto(editing.id, v);
      setPhotos(ps => ps.map(p => (p.id === u.id ? u : p)));
    } else {
      const c = await createPhoto(v);
      if (view === "library") setPhotos(ps => [c, ...ps]);
    }
    setEditing(null); setSelected(null);
  }

  async function remove(p: Photo) {
    if (!confirm(`Usunąć „${p.title}”?`)) return;
    await deletePhoto(p.id);
    setPhotos(ps => ps.filter(x => x.id !== p.id));
    setSelected(null);
  }

  return (
    <main>
      <header>
        <h1>🔭 ScienceNet</h1>
        <nav>
          <button className={view === "search" ? "active" : ""} onClick={() => setView("search")}>Szukaj</button>
          <button className={view === "library" ? "active" : ""} onClick={() => setView("library")}>Moja biblioteka</button>
          <button onClick={() => setEditing("new")}>+ Dodaj</button>
        </nav>
      </header>

      {view === "search" && (
        <form className="search" onSubmit={e => { e.preventDefault(); if (q.trim()) search(q.trim()); }}>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="np. mars, nebula, apollo 11…" autoFocus />
          <button type="submit" disabled={loading}>Szukaj</button>
        </form>
      )}

      <p className="status">
        {error && <span className="error">{error}</span>}
        {source && <span className={`badge ${source}`}>{source === "db" ? "Z bazy danych" : "Z API NASA"}</span>}
        {(source || view === "library") && !error && <span> {photos.length}/{total} wyników{loading ? " · ładowanie…" : ""}</span>}
      </p>

      <section className="grid">
        {photos.map(p => <PhotoCard key={p.id} photo={p} onOpen={setSelected} />)}
      </section>
      {!loading && !error && photos.length === 0 && (view === "library" || source) && <p className="muted">Brak wyników.</p>}

      {selected && !editing && <PhotoModal photo={selected} onClose={() => setSelected(null)} onEdit={setEditing} onDelete={remove} />}
      {editing && <PhotoForm initial={editing === "new" ? undefined : editing} onSave={save} onCancel={() => setEditing(null)} />}
    </main>
  );
}

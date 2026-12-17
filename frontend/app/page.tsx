"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import PhotoCard from "@/components/PhotoCard";
import Starfield from "@/components/Starfield";
import Toasts, { Toast } from "@/components/Toasts";
import { Photo, PhotoInput, Source, createPhoto, deletePhoto, listPhotos, streamSearch, updatePhoto } from "@/lib/api";

// Lazy loading kodu: modale ładowane dopiero przy pierwszym użyciu.
const PhotoModal = dynamic(() => import("@/components/PhotoModal"));
const PhotoForm = dynamic(() => import("@/components/PhotoForm"));

type View = "search" | "library";
const TOPICS = [
  ["🔴", "mars"], ["🌌", "nebula"], ["🌙", "apollo 11"], ["🪐", "saturn"], ["☀️", "sun"],
  ["🚀", "artemis"], ["🔭", "hubble"], ["🛰️", "iss"], ["🌍", "earth"], ["💫", "galaxy"], ["☄️", "comet"], ["🕳️", "black hole"],
];

export default function Home() {
  const [view, setView] = useState<View>("search");
  const [q, setQ] = useState("");
  const [lastQ, setLastQ] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Photo | null>(null);
  const [editing, setEditing] = useState<Photo | "new" | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const ctrl = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const toast = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, text, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);

  const search = useCallback(async (query: string) => {
    ctrl.current?.abort();
    const c = (ctrl.current = new AbortController());
    setQ(query); setLastQ(query);
    setPhotos([]); setSource(null); setError(""); setLoading(true); setTotal(0);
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

  useEffect(() => {
    if (view === "library") loadLibrary();
    else { ctrl.current?.abort(); setPhotos([]); setSource(null); setTotal(0); setLastQ(""); setLoading(false); }
  }, [view, loadLibrary]);

  // Skrót "/" – fokus na wyszukiwarce
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") { e.preventDefault(); setView("search"); setTimeout(() => input.current?.focus(), 0); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  async function save(v: PhotoInput) {
    if (editing && editing !== "new") {
      const u = await updatePhoto(editing.id, v);
      setPhotos(ps => ps.map(p => (p.id === u.id ? u : p)));
      toast("Zapisano zmiany");
    } else {
      const c = await createPhoto(v);
      if (view === "library") { setPhotos(ps => [c, ...ps]); setTotal(t => t + 1); }
      toast("Dodano nowy wpis");
    }
    setEditing(null); setSelected(null);
  }

  async function remove(p: Photo) {
    if (!confirm(`Usunąć „${p.title}”?`)) return;
    try {
      await deletePhoto(p.id);
      setPhotos(ps => ps.filter(x => x.id !== p.id));
      setTotal(t => Math.max(0, t - 1));
      setSelected(null);
      toast("Usunięto wpis");
    } catch (e) { toast((e as Error).message, "err"); }
  }

  const surprise = () => search(TOPICS[Math.floor(Math.random() * TOPICS.length)][1]);
  const idx = selected ? photos.findIndex(p => p.id === selected.id) : -1;
  const step = (d: number) => () => { const n = photos[idx + d]; if (n) setSelected(n); };
  const showHero = view === "search" && !lastQ && !loading && photos.length === 0;
  const skeletons = loading && photos.length === 0 && !error;
  const pct = total ? Math.min(100, Math.round((photos.length / total) * 100)) : 0;

  return (
    <>
      <Starfield />
      <div className="aurora" aria-hidden />
      <main>
        <header>
          <h1 className="logo" onClick={() => setView("search")}>🪐 Science<b>Net</b></h1>
          {view === "search" ? (
            <form className="search" onSubmit={e => { e.preventDefault(); if (q.trim()) search(q.trim()); }}>
              <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Szukaj w NASA: mars, nebula, apollo 11…   ( / )" autoFocus />
              <button type="submit" disabled={loading}>{loading ? "Szukam…" : "Szukaj"}</button>
              <button type="button" className="ghost" onClick={surprise} disabled={loading} title="Losowy temat">🎲</button>
            </form>
          ) : <div className="search-spacer" />}
          <nav>
            <button className={view === "search" ? "active" : ""} onClick={() => setView("search")}>Szukaj</button>
            <button className={view === "library" ? "active" : ""} onClick={() => setView("library")}>Biblioteka</button>
            <button className="primary" onClick={() => setEditing("new")}>＋ Dodaj</button>
          </nav>
        </header>

        {view === "search" && (
          <div className="topics">
            {TOPICS.map(([e, t], i) => (
              <button key={t} className={`topic${lastQ === t ? " on" : ""}`} style={{ animationDelay: `${i * 45}ms` }}
                aria-pressed={lastQ === t} onClick={() => search(t)}>
                <span className="em">{e}</span>{t}
              </button>
            ))}
          </div>
        )}

        {showHero && (
          <section className="hero">
            <h2>Odkryj wszechświat</h2>
            <p>Zdjęcia NASA w jednym miejscu. Pierwsze zapytanie leci do NASA, kolejne z bazy.</p>
          </section>
        )}

        {view === "library" && <h2 className="section">📚 Moja biblioteka</h2>}

        <div className="status">
          {error && <span className="error">⚠ {error}</span>}
          {source && <span className={`badge ${source}`}>{source === "db" ? "⚡ Z bazy danych" : "🛰️ Z API NASA"}</span>}
          {(source || view === "library") && !error && <span className="count">{photos.length}{total ? ` / ${total}` : ""} wyników{loading && source ? " · strumieniowanie…" : ""}</span>}
        </div>
        {loading && source && <div className="progress"><i style={{ width: `${pct}%` }} /></div>}

        <section className="grid">
          {skeletons && Array.from({ length: 8 }, (_, i) => <div key={i} className="card sk"><div className="img-wrap skeleton" /><div className="card-body"><div className="sk-line" /><div className="sk-line short" /></div></div>)}
          {photos.map((p, i) => <PhotoCard key={p.id} photo={p} index={i} onOpen={setSelected} />)}
        </section>

        {!loading && !error && photos.length === 0 && (view === "library" || lastQ) && (
          <div className="empty"><div>🌑</div><p>{view === "library" ? "Biblioteka jest pusta – wyszukaj coś albo dodaj własny wpis." : `Brak wyników dla „${lastQ}”.`}</p></div>
        )}

        <footer>Dane: NASA Image and Video Library · FastAPI + Next.js</footer>

        {selected && !editing && (
          <PhotoModal photo={selected} onClose={() => setSelected(null)} onEdit={setEditing} onDelete={remove}
            onPrev={idx > 0 ? step(-1) : undefined} onNext={idx >= 0 && idx < photos.length - 1 ? step(1) : undefined} />
        )}
        {editing && <PhotoForm initial={editing === "new" ? undefined : editing} onSave={save} onCancel={() => setEditing(null)} />}
        <Toasts items={toasts} />
      </main>
    </>
  );
}

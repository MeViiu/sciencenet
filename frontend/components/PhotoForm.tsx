"use client";
import { useState } from "react";
import type { Photo, PhotoInput } from "@/lib/api";

export default function PhotoForm({ initial, onSave, onCancel }: {
  initial?: Photo; onSave: (v: PhotoInput) => Promise<void>; onCancel: () => void;
}) {
  const [v, setV] = useState<PhotoInput>({
    title: initial?.title ?? "", description: initial?.description ?? "", keywords: initial?.keywords ?? "",
    image_url: initial?.image_url ?? "", thumb_url: initial?.thumb_url ?? "",
  });
  const [err, setErr] = useState("");
  const set = (k: keyof PhotoInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  return (
    <div className="overlay" onClick={onCancel}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={async e => {
        e.preventDefault();
        try { await onSave({ ...v, thumb_url: v.thumb_url || v.image_url }); } catch (x) { setErr((x as Error).message); }
      }}>
        <h2>{initial ? "Edytuj wpis" : "Nowy wpis"}</h2>
        <label>Tytuł<input required value={v.title} onChange={set("title")} /></label>
        <label>Opis<textarea rows={4} value={v.description} onChange={set("description")} /></label>
        <label>Słowa kluczowe (po przecinku)<input value={v.keywords} onChange={set("keywords")} /></label>
        <label>URL zdjęcia<input type="url" value={v.image_url} onChange={set("image_url")} /></label>
        {err && <p className="error">{err}</p>}
        <div className="row"><button type="submit">Zapisz</button><button type="button" className="ghost" onClick={onCancel}>Anuluj</button></div>
      </form>
    </div>
  );
}

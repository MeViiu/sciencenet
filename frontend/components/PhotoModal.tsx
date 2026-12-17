"use client";
import { useEffect } from "react";
import type { Photo } from "@/lib/api";
import LazyImage from "./LazyImage";

export default function PhotoModal({ photo, onClose, onEdit, onDelete, onPrev, onNext }: {
  photo: Photo; onClose: () => void; onEdit: (p: Photo) => void; onDelete: (p: Photo) => void;
  onPrev?: () => void; onNext?: () => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose, onPrev, onNext]);

  return (
    <div className="overlay" onClick={onClose}>
      {onPrev && <button className="nav-arrow left" aria-label="Poprzednie" onClick={e => { e.stopPropagation(); onPrev(); }}>‹</button>}
      <div className="modal" key={photo.id} onClick={e => e.stopPropagation()}>
        <LazyImage src={photo.image_url || photo.thumb_url} alt={photo.title} />
        <h2>{photo.title}</h2>
        <p className="muted">{[photo.center, photo.date_created].filter(Boolean).join(" · ")}</p>
        <p>{photo.description || "Brak opisu."}</p>
        {photo.keywords && <p className="tags">{photo.keywords.split(",").map(k => <span key={k}>{k.trim()}</span>)}</p>}
        <div className="row">
          <button onClick={() => onEdit(photo)}>Edytuj</button>
          <button className="danger" onClick={() => onDelete(photo)}>Usuń</button>
          <button className="ghost" onClick={onClose}>Zamknij (Esc)</button>
        </div>
      </div>
      {onNext && <button className="nav-arrow right" aria-label="Następne" onClick={e => { e.stopPropagation(); onNext(); }}>›</button>}
    </div>
  );
}

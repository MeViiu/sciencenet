"use client";
import type { Photo } from "@/lib/api";
import LazyImage from "./LazyImage";

export default function PhotoCard({ photo, index, onOpen }: { photo: Photo; index: number; onOpen: (p: Photo) => void }) {
  return (
    <article className="card" style={{ animationDelay: `${(index % 8) * 45}ms` }}
      onClick={() => onOpen(photo)} tabIndex={0} onKeyDown={e => e.key === "Enter" && onOpen(photo)}>
      <LazyImage src={photo.thumb_url} alt={photo.title} />
      <span className={`chip-src ${photo.source}`}>{photo.source === "user" ? "Własne" : "NASA"}</span>
      <div className="card-body">
        <h3>{photo.title}</h3>
        <small>{photo.center ? `${photo.center} · ` : ""}{photo.date_created ?? ""}</small>
      </div>
    </article>
  );
}

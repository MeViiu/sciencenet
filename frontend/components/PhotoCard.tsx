"use client";
import type { Photo } from "@/lib/api";
import LazyImage from "./LazyImage";

export default function PhotoCard({ photo, onOpen }: { photo: Photo; onOpen: (p: Photo) => void }) {
  return (
    <article className="card" onClick={() => onOpen(photo)} tabIndex={0} onKeyDown={e => e.key === "Enter" && onOpen(photo)}>
      <LazyImage src={photo.thumb_url} alt={photo.title} />
      <div className="card-body">
        <h3>{photo.title}</h3>
        <small>{photo.source === "user" ? "Własne" : "NASA"}{photo.date_created ? ` · ${photo.date_created}` : ""}</small>
      </div>
    </article>
  );
}

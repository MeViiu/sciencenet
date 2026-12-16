import LazyImage from "./LazyImage.jsx";

export default function PhotoModal({ photo, onClose, onEdit, onDelete }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <LazyImage src={photo.image_url || photo.thumb_url} alt={photo.title} />
        <h2>{photo.title}</h2>
        <p className="muted">{photo.center ?? ""} {photo.date_created ?? ""}</p>
        <p>{photo.description || "Brak opisu."}</p>
        {photo.keywords && <p className="tags">{photo.keywords.split(",").map((k) => <span key={k}>{k.trim()}</span>)}</p>}
        <div className="row">
          <button onClick={() => onEdit(photo)}>Edytuj</button>
          <button className="danger" onClick={() => onDelete(photo)}>Usuń</button>
          <button className="ghost" onClick={onClose}>Zamknij</button>
        </div>
      </div>
    </div>
  );
}

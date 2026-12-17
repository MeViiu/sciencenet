import asyncio
import json
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from . import nasa
from .database import Base, engine, get_db
from .models import Photo, SearchLog
from .schemas import PhotoCreate, PhotoOut, PhotoPage, PhotoUpdate

STREAM_DELAY = 0.04  # sekundy między kolejnymi zdjęciami – efekt strumieniowania


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="ScienceNet API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?",
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------- helpers
def _like_filter(q: str):
    pattern = f"%{q}%"
    return or_(
        Photo.title.ilike(pattern),
        Photo.description.ilike(pattern),
        Photo.keywords.ilike(pattern),
    )


def _db_search(db: Session, q: str, limit: int = 60) -> list[Photo]:
    stmt = select(Photo).where(_like_filter(q)).order_by(Photo.id.desc()).limit(limit)
    return list(db.scalars(stmt))


def _store(db: Session, items: list[dict]) -> list[Photo]:
    """Zapisuje wyniki z NASA, pomijając już istniejące (po nasa_id)."""
    saved = []
    for it in items:
        existing = db.scalar(select(Photo).where(Photo.nasa_id == it["nasa_id"]))
        if existing:
            saved.append(existing)
            continue
        photo = Photo(**it, source="nasa")
        db.add(photo)
        saved.append(photo)
    db.commit()
    return saved


async def resolve_search(db: Session, q: str) -> tuple[str, list[Photo]]:
    """Najpierw baza danych; dopiero gdy brak wyników – API NASA (i zapis do bazy)."""
    key = q.strip().lower()
    rows = _db_search(db, key)
    if rows:
        return "db", rows
    if db.scalar(select(SearchLog).where(SearchLog.query == key)):
        return "db", []  # to zapytanie już było w NASA i nic nie zwróciło
    try:
        items = await nasa.search_nasa(key)
    except httpx.HTTPError as exc:
        raise HTTPException(502, f"API NASA niedostępne: {exc}") from exc
    rows = _store(db, items)
    db.add(SearchLog(query=key))
    db.commit()
    return "nasa", rows


# ---------------------------------------------------------------- search
@app.get("/api/search/stream")
async def search_stream(q: str = Query(min_length=1, max_length=256), db: Session = Depends(get_db)):
    """Strumień NDJSON: meta -> photo (pojedynczo) -> done."""
    source, rows = await resolve_search(db, q)
    payloads = [PhotoOut.model_validate(r).model_dump(mode="json") for r in rows]

    async def gen():
        yield json.dumps({"type": "meta", "source": source, "total": len(payloads)}) + "\n"
        for p in payloads:
            yield json.dumps({"type": "photo", "data": p}) + "\n"
            await asyncio.sleep(STREAM_DELAY)
        yield json.dumps({"type": "done"}) + "\n"

    return StreamingResponse(gen(), media_type="application/x-ndjson")


# ---------------------------------------------------------------- CRUD
@app.post("/api/photos", response_model=PhotoOut, status_code=201)
def create_photo(body: PhotoCreate, db: Session = Depends(get_db)):
    photo = Photo(**body.model_dump(), source="user")
    db.add(photo)
    db.commit()
    return photo


@app.get("/api/photos", response_model=PhotoPage)
def list_photos(
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Photo)
    if q:
        stmt = stmt.where(_like_filter(q))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(stmt.order_by(Photo.id.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return PhotoPage(items=items, total=total, page=page, page_size=page_size)


@app.get("/api/photos/{photo_id}", response_model=PhotoOut)
def get_photo(photo_id: int, db: Session = Depends(get_db)):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(404, "Nie znaleziono zdjęcia")
    return photo


@app.put("/api/photos/{photo_id}", response_model=PhotoOut)
def update_photo(photo_id: int, body: PhotoUpdate, db: Session = Depends(get_db)):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(404, "Nie znaleziono zdjęcia")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(photo, k, v)
    db.commit()
    return photo


@app.delete("/api/photos/{photo_id}", status_code=204)
def delete_photo(photo_id: int, db: Session = Depends(get_db)):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(404, "Nie znaleziono zdjęcia")
    db.delete(photo)
    db.commit()


@app.get("/api/health")
def health():
    return {"status": "ok"}

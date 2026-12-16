import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main, nasa
from app.database import Base, get_db

FAKE = [
    {"nasa_id": "A1", "title": "Mars rover", "description": "red", "keywords": "mars",
     "image_url": "http://x/a~medium.jpg", "thumb_url": "http://x/a~thumb.jpg",
     "center": "JPL", "date_created": "2020-01-01"},
    {"nasa_id": "A2", "title": "Mars dust", "description": "", "keywords": "",
     "image_url": "http://x/b~medium.jpg", "thumb_url": "http://x/b~thumb.jpg",
     "center": None, "date_created": None},
]


@pytest.fixture()
def client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, expire_on_commit=False)

    def override():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    calls = {"n": 0}

    async def fake_search(q, limit=30, client=None):
        calls["n"] += 1
        return FAKE

    monkeypatch.setattr(nasa, "search_nasa", fake_search)
    monkeypatch.setattr(main, "STREAM_DELAY", 0)
    main.app.dependency_overrides[get_db] = override
    c = TestClient(main.app)
    c.calls = calls
    yield c
    main.app.dependency_overrides.clear()


def stream(client, q):
    r = client.get("/api/search/stream", params={"q": q})
    assert r.status_code == 200
    return [json.loads(l) for l in r.text.splitlines()]


def test_first_search_hits_nasa_then_db(client):
    first = stream(client, "mars")
    assert first[0]["source"] == "nasa" and first[0]["total"] == 2
    assert [e["type"] for e in first] == ["meta", "photo", "photo", "done"]
    second = stream(client, "mars")
    assert second[0]["source"] == "db"
    assert client.calls["n"] == 1  # drugie zapytanie nie poszło do NASA


def test_crud(client):
    r = client.post("/api/photos", json={"title": "Moje", "description": "d"})
    assert r.status_code == 201
    pid = r.json()["id"]
    assert client.get(f"/api/photos/{pid}").json()["title"] == "Moje"
    r = client.put(f"/api/photos/{pid}", json={"title": "Zmienione"})
    assert r.json()["title"] == "Zmienione" and r.json()["description"] == "d"
    assert client.get("/api/photos").json()["total"] == 1
    assert client.delete(f"/api/photos/{pid}").status_code == 204
    assert client.get(f"/api/photos/{pid}").status_code == 404

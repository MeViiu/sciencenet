# ScienceNet
Stack: **Python (FastAPI)** + **JavaScript (React + Vite)**.

Portal naukowy: wyszukiwanie zdjęć z NASA (Image and Video Library, bez klucza API) z cache w bazie.

**Logika wyszukiwania:** najpierw baza danych; jeśli brak wyników → API NASA, wyniki zapisują się w bazie (kolejne zapytanie trafia już do bazy).
**Strumieniowanie:** `GET /api/search/stream?q=` zwraca NDJSON (meta → photo × N → done), UI dokłada karty pojedynczo.
**Lazy loading:** obrazy (IntersectionObserver + `loading="lazy"`) i komponenty (`React.lazy` + `Suspense`). **SPA:** jedna strona React (Vite, JavaScript), widoki przełączane po stronie klienta.
**CRUD:** `POST/GET/PUT/DELETE /api/photos` (+ UI: Dodaj / Edytuj / Usuń).

## Uruchomienie
```powershell
# backend
cd backend; python -m venv .venv; .\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --port 8000   # docs: http://localhost:8000/docs
# frontend (drugi terminal)
cd frontend; npm install; npm run dev                         # http://localhost:3000 (proxy /api -> :8000)
```
Testy: `cd backend; .\.venv\Scripts\python -m pytest`

## Dokumentacja (`docs/`)
`architektura.drawio` (architektura + ERD, draw.io) · `proces-wyszukiwania.bpmn` (import do Bizagi Modeler) · `backlog-jira.csv` (import do Jira/Asana) · `miro-warsztat.md`.

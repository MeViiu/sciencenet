# Diagramy UML – ScienceNet
Edytowalna wersja (draw.io, 4 strony): [`uml.drawio`](uml.drawio). Poniżej wersja Mermaid renderowana przez GitHub.

## 1. Przypadki użycia
```mermaid
flowchart LR
    U([Użytkownik]):::actor
    N([API NASA]):::actor
    subgraph S[ScienceNet]
        UC1((Wyszukaj zdjęcia))
        UC2((Przeglądaj wyniki<br/>lazy loading))
        UC3((Zobacz szczegóły))
        UC4((Dodaj własny wpis))
        UC5((Edytuj wpis))
        UC6((Usuń wpis))
        UC7((Pobierz z NASA<br/>i zapisz w bazie))
    end
    U --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6
    UC1 -. "«extend» brak w bazie" .-> UC7
    UC7 --- N
    classDef actor fill:#fff,stroke:#333;
```

## 2. Diagram klas
```mermaid
classDiagram
    class Photo {
        <<entity>>
        +int id
        +str nasa_id
        +str title
        +str description
        +str keywords
        +str image_url
        +str thumb_url
        +str center
        +str date_created
        +str source
        +datetime created_at
        +datetime updated_at
    }
    class SearchLog {
        <<entity>>
        +int id
        +str query
        +datetime created_at
    }
    class PhotoBase { <<schema>> +title +description +keywords +image_url +thumb_url }
    class PhotoCreate { <<schema>> }
    class PhotoUpdate { <<schema>> +pola opcjonalne }
    class PhotoOut { <<schema>> +id +nasa_id +source +created_at +updated_at }
    class PhotoPage { <<schema>> +items +total +page +page_size }
    class Router {
        <<FastAPI>>
        +create_photo()
        +list_photos()
        +get_photo()
        +update_photo()
        +delete_photo()
        +search_stream()
        -resolve_search()
    }
    class NasaClient { <<service>> +search_nasa(query, limit) }
    class NasaAPI { <<external>> images-api.nasa.gov }
    class Home { <<Next.js SPA>> -view -photos -source +search() +loadLibrary() +save() +remove() }
    class PhotoCard { <<component>> +photo +onOpen() }
    class LazyImage { <<component>> -visible -loaded }
    class PhotoModal { <<lazy>> +onEdit() +onDelete() }
    class PhotoForm { <<lazy>> +onSave() }
    class ApiModule { <<lib/api.ts>> +streamSearch() +listPhotos() +createPhoto() +updatePhoto() +deletePhoto() }

    PhotoCreate --|> PhotoBase
    PhotoOut --|> PhotoBase
    PhotoPage o-- PhotoOut
    Router --> Photo : zarządza
    Router --> SearchLog : zapisuje
    Router ..> PhotoCreate
    Router ..> PhotoUpdate
    Router ..> PhotoOut
    Router ..> NasaClient
    NasaClient ..> NasaAPI : HTTP GET
    Home *-- PhotoCard
    PhotoCard *-- LazyImage
    Home ..> PhotoModal
    Home ..> PhotoForm
    Home --> ApiModule
    ApiModule --> Router : REST + NDJSON
```

## 3. Sekwencja – wyszukiwanie (DB-first + streaming)
```mermaid
sequenceDiagram
    actor U as Użytkownik
    participant F as Frontend (Next.js)
    participant A as FastAPI
    participant D as Baza (SQLite)
    participant N as API NASA
    U->>F: wpisuje frazę
    F->>A: GET /api/search/stream?q=...
    A->>D: SELECT ... LIKE q
    D-->>A: wiersze
    alt brak wyników i zapytanie nowe
        A->>N: GET /search?q=...&media_type=image
        N-->>A: items (JSON)
        A->>D: INSERT photos + search_log
    end
    A-->>F: NDJSON: meta{source}
    loop dla każdego zdjęcia
        A-->>F: photo (pojedynczo)
        F-->>U: nowa karta (obraz ładowany leniwie)
    end
    A-->>F: done
```

## 4. Sekwencja – CRUD
```mermaid
sequenceDiagram
    actor U as Użytkownik
    participant F as Frontend
    participant A as FastAPI
    participant D as Baza
    U->>F: Dodaj / Edytuj / Usuń
    F->>A: POST /api/photos | PUT /api/photos/{id} | DELETE /api/photos/{id}
    A->>D: INSERT / UPDATE / DELETE
    D-->>A: OK
    A-->>F: 201 PhotoOut | 200 PhotoOut | 204
    F-->>U: zaktualizowana lista bez przeładowania (SPA)
```

## 5. Komponenty / wdrożenie
```mermaid
flowchart LR
    subgraph B[Przeglądarka]
        SPA[Next.js SPA<br/>React 19 + TypeScript]
    end
    subgraph S[Serwer :8000]
        API[FastAPI + Uvicorn]
        DB[(SQLite)]
    end
    NASA[[NASA Image and Video Library]]
    SPA <-->|REST/JSON + NDJSON| API
    API <-->|SQLAlchemy| DB
    API -.->|HTTPS httpx async| NASA
```

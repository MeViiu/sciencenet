"""Klient darmowego API NASA Image and Video Library (bez klucza)."""
import httpx

NASA_SEARCH_URL = "https://images-api.nasa.gov/search"


async def search_nasa(query: str, limit: int = 30, client: httpx.AsyncClient | None = None) -> list[dict]:
    params = {"q": query, "media_type": "image", "page_size": limit}
    own = client is None
    client = client or httpx.AsyncClient(timeout=20)
    try:
        resp = await client.get(NASA_SEARCH_URL, params=params)
        resp.raise_for_status()
        items = resp.json().get("collection", {}).get("items", [])
    finally:
        if own:
            await client.aclose()

    results = []
    for it in items:
        data = (it.get("data") or [{}])[0]
        links = it.get("links") or []
        thumb = next((l["href"] for l in links if l.get("rel") == "preview"), "")
        nasa_id = data.get("nasa_id")
        if not nasa_id or not thumb:
            continue
        results.append(
            {
                "nasa_id": nasa_id,
                "title": (data.get("title") or "Bez tytułu")[:512],
                "description": data.get("description") or "",
                "keywords": ", ".join(data.get("keywords") or []),
                # pełny rozmiar: wersja ~orig/~large wywiedziona z miniatury
                "image_url": thumb.replace("~thumb", "~medium"),
                "thumb_url": thumb,
                "center": data.get("center"),
                "date_created": (data.get("date_created") or "")[:10] or None,
            }
        )
    return results

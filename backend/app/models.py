from datetime import datetime

from sqlalchemy import DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class Photo(Base):
    """Zdjęcie/materiał naukowy – pobrany z NASA albo dodany ręcznie (CRUD)."""

    __tablename__ = "photos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nasa_id: Mapped[str | None] = mapped_column(String(128), unique=True, index=True, nullable=True)
    title: Mapped[str] = mapped_column(String(512), index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    keywords: Mapped[str] = mapped_column(Text, default="")  # po przecinku
    image_url: Mapped[str] = mapped_column(String(1024), default="")
    thumb_url: Mapped[str] = mapped_column(String(1024), default="")
    center: Mapped[str | None] = mapped_column(String(64), nullable=True)
    date_created: Mapped[str | None] = mapped_column(String(32), nullable=True)
    source: Mapped[str] = mapped_column(String(16), default="nasa")  # nasa | user
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())


class SearchLog(Base):
    """Zapamiętane zapytania, które już zostały wysłane do NASA."""

    __tablename__ = "search_log"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    query: Mapped[str] = mapped_column(String(256), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

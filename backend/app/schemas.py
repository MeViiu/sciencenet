from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PhotoBase(BaseModel):
    title: str = Field(min_length=1, max_length=512)
    description: str = ""
    keywords: str = ""
    image_url: str = ""
    thumb_url: str = ""
    center: str | None = None
    date_created: str | None = None


class PhotoCreate(PhotoBase):
    pass


class PhotoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=512)
    description: str | None = None
    keywords: str | None = None
    image_url: str | None = None
    thumb_url: str | None = None
    center: str | None = None
    date_created: str | None = None


class PhotoOut(PhotoBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nasa_id: str | None
    source: str
    created_at: datetime
    updated_at: datetime


class PhotoPage(BaseModel):
    items: list[PhotoOut]
    total: int
    page: int
    page_size: int

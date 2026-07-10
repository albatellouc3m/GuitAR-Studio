from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, HttpUrl


class SongOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str | None
    artist: str | None = None
    cover_url: str | None = None
    source_kind: str
    created_at: datetime


class SongDetailOut(BaseModel):
    id: str
    url: str | None
    title: str | None
    artist: str | None = None
    cover_url: str | None = None
    duration_ms: int | None = None
    status: str
    created_at: datetime


class UserSongOut(BaseModel):
    id: str
    song_id: str
    analysis_id: str
    saved_at: datetime
    song: SongDetailOut


class SubmitUrlIn(BaseModel):
    url: HttpUrl
    title: str | None = None


class SubmitResponse(BaseModel):
    analysis_id: UUID
    status: str

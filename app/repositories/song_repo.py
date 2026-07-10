from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Song


class SongRepo:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def create(
        self,
        owner_id: str,
        source_kind: str,
        source_url: str | None = None,
        title: str | None = None,
    ) -> Song:
        song = Song(
            owner_id=owner_id,
            source_kind=source_kind,
            source_url=source_url,
            title=title,
        )
        self._db.add(song)
        await self._db.flush()
        await self._db.refresh(song)
        return song

    async def get_by_id(self, id: str) -> Song | None:
        result = await self._db.execute(select(Song).where(Song.id == id))
        return result.scalar_one_or_none()

    async def list_by_user(self, owner_id: str) -> list[Song]:
        result = await self._db.execute(select(Song).where(Song.owner_id == owner_id))
        return list(result.scalars().all())

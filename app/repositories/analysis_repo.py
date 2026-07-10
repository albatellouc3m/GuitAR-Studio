from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Analysis


class AnalysisRepo:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def create(self, song_id: str) -> Analysis:
        analysis = Analysis(song_id=song_id, step="pending")
        self._db.add(analysis)
        await self._db.flush()
        await self._db.refresh(analysis)
        return analysis

    async def get_by_id(self, id: str) -> Analysis | None:
        result = await self._db.execute(select(Analysis).where(Analysis.id == id))
        return result.scalar_one_or_none()

    async def update_step(self, analysis: Analysis, step: str) -> Analysis:
        analysis.step = step
        await self._db.flush()
        await self._db.refresh(analysis)
        return analysis

    async def set_result(self, analysis: Analysis, result: dict) -> Analysis:
        analysis.result = result
        analysis.step = "done"
        await self._db.flush()
        await self._db.refresh(analysis)
        return analysis

    async def set_failed(self, analysis: Analysis, error_text: str) -> Analysis:
        analysis.step = "failed"
        analysis.error = error_text[:512]
        await self._db.flush()
        await self._db.refresh(analysis)
        return analysis

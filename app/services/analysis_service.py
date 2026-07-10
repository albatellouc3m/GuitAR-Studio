from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Analysis, User
from app.repositories.analysis_repo import AnalysisRepo
from app.repositories.song_repo import SongRepo


async def get_analysis(db: AsyncSession, analysis_id: str, current_user: User) -> Analysis:
    """Fetch Analysis by id and verify ownership.

    Raises 404 if the analysis does not exist.
    Raises 403 if the analysis belongs to a different user.
    """
    analysis_repo = AnalysisRepo(db)
    analysis = await analysis_repo.get_by_id(analysis_id)
    if analysis is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found",
        )

    song_repo = SongRepo(db)
    song = await song_repo.get_by_id(analysis.song_id)
    if song is None or song.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    return analysis

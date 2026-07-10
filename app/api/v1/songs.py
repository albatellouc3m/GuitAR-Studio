from fastapi import APIRouter, Depends, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user, get_db
from app.db.models import Analysis, Song, User
from app.schemas.song import SubmitResponse, SubmitUrlIn, UserSongOut, SongDetailOut
from app.services.song_service import SongService
from app.utils.itunes import fetch_cover_url, youtube_thumbnail_url

router = APIRouter(prefix="/songs", tags=["songs"])

_STEP_TO_STATUS = {"done": "done", "failed": "failed", "pending": "pending"}


@router.get("/", response_model=list[UserSongOut])
async def list_my_songs(
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> list[UserSongOut]:
    """Return all songs for the current user with their latest analysis."""
    latest = (
        select(Analysis.song_id, func.max(Analysis.created_at).label("max_created"))
        .group_by(Analysis.song_id)
        .subquery()
    )
    result = await db.execute(
        select(Song, Analysis)
        .join(Analysis, Analysis.song_id == Song.id)
        .join(
            latest,
            (latest.c.song_id == Analysis.song_id)
            & (Analysis.created_at == latest.c.max_created),
        )
        .where(Song.owner_id == current_user.id)
        .order_by(Song.created_at.desc())
    )
    rows = result.all()

    out: list[UserSongOut] = []
    for song, analysis in rows:
        duration_ms: int | None = None
        if isinstance(analysis.result, dict):
            duration_ms = analysis.result.get("duration_ms")

        out.append(
            UserSongOut(
                id=analysis.id,
                song_id=song.id,
                analysis_id=analysis.id,
                saved_at=analysis.created_at,
                song=SongDetailOut(
                    id=song.id,
                    url=song.source_url,
                    title=song.title,
                    artist=song.artist,
                    cover_url=song.cover_url,
                    duration_ms=duration_ms,
                    status=_STEP_TO_STATUS.get(analysis.step, "processing"),
                    created_at=song.created_at,
                ),
            )
        )
    return out


@router.post("/", response_model=SubmitResponse, status_code=status.HTTP_202_ACCEPTED)
async def submit_song_url(
    payload: SubmitUrlIn,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> SubmitResponse:
    """Submit a song by YouTube/URL for analysis."""
    service = SongService(db)
    analysis = await service.submit_url(current_user, str(payload.url), payload.title)
    return SubmitResponse(analysis_id=analysis.id, status=analysis.step)


@router.post("/refresh-covers", status_code=status.HTTP_200_OK)
async def refresh_missing_covers(
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> dict:
    """Backfill cover_url for songs that are missing it."""
    result = await db.execute(
        select(Song).where(Song.owner_id == current_user.id, Song.cover_url.is_(None))
    )
    songs = result.scalars().all()
    updated = 0
    for song in songs:
        cover: str | None = None
        if song.title:
            cover = fetch_cover_url(song.title, song.artist)
        if not cover and song.source_url:
            cover = youtube_thumbnail_url(song.source_url)
        if cover:
            song.cover_url = cover
            updated += 1
    await db.commit()
    return {"updated": updated, "total_missing": len(songs)}


@router.post("/upload", response_model=SubmitResponse, status_code=status.HTTP_202_ACCEPTED)
async def submit_song_upload(
    file: UploadFile,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> SubmitResponse:
    """Submit a song by uploading an audio file for analysis."""
    service = SongService(db)
    analysis = await service.submit_upload(current_user, file)
    return SubmitResponse(analysis_id=analysis.id, status=analysis.step)

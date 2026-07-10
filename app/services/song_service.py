from celery import chain as celery_chain
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.storage import get_storage
from app.db.models import Analysis, User
from app.repositories.analysis_repo import AnalysisRepo
from app.repositories.song_repo import SongRepo

_ALLOWED_CONTENT_TYPES = {
    "audio/mpeg",
    "audio/wav",
    "audio/x-wav",
    "audio/mp4",
    "audio/ogg",
}

_MAX_UPLOAD_BYTES = 100 * 1024 * 1024  # 100 MB


def _dispatch_pipeline(analysis_id: str, song_id: str, source_type: str, source_ref: str) -> None:
    from app.tasks.download import download_audio
    from app.tasks.fork import fork_after_download

    ctx = {
        "analysis_id": analysis_id,
        "song_id": song_id,
        "source_type": source_type,
        "source_ref": source_ref,
    }
    pipeline = celery_chain(
        download_audio.s(ctx),
        fork_after_download.s(),
    )
    pipeline.apply_async()


class SongService:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db
        self._song_repo = SongRepo(db)
        self._analysis_repo = AnalysisRepo(db)

    async def submit_url(self, user: User, url: str, title: str | None = None) -> Analysis:
        song = await self._song_repo.create(
            owner_id=user.id,
            source_kind="url",
            source_url=url,
            title=title,
        )
        analysis = await self._analysis_repo.create(song_id=song.id)

        _dispatch_pipeline(
            analysis_id=str(analysis.id),
            song_id=str(song.id),
            source_type="url",
            source_ref=url,
        )

        return analysis

    async def submit_upload(self, user: User, file: UploadFile) -> Analysis:
        if file.content_type not in _ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported content type: {file.content_type}",
            )

        contents = await file.read()
        if len(contents) > _MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="File exceeds 100 MB limit",
            )

        song = await self._song_repo.create(
            owner_id=user.id,
            source_kind="upload",
            title=file.filename,
        )

        storage = get_storage()
        await file.seek(0)
        audio_path = storage.save_upload(file, str(song.id))
        song.audio_path = audio_path
        await self._db.flush()

        analysis = await self._analysis_repo.create(song_id=song.id)

        _dispatch_pipeline(
            analysis_id=str(analysis.id),
            song_id=str(song.id),
            source_type="upload",
            source_ref=audio_path,
        )

        return analysis

import asyncio
import logging
import time
from collections.abc import AsyncIterator
from pathlib import Path

logger = logging.getLogger(__name__)

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.dependencies import get_current_user, get_db
from app.core.security import decode_token
from app.db.models import Analysis, User
from app.schemas.analysis import AnalysisOut, AnalysisResult, AnalysisStreamEvent
from app.services.analysis_service import get_analysis

router = APIRouter(prefix="/analysis", tags=["analysis"])

_TERMINAL_STEPS = frozenset({"done", "failed"})
_STREAM_MAX_LIFETIME = 600.0  # 10 minutes
_STREAM_POLL_INTERVAL = 0.5  # seconds between DB reads
_KEEPALIVE_INTERVAL = 15.0  # seconds between keep-alive comments


# ── helpers ──────────────────────────────────────────────────────────────────


def _extract_token(request: Request, query_token: str | None) -> str:
    """Return raw JWT string from Authorization header (priority) or ?token= param."""
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    if query_token:
        return query_token
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def _stream_events(
    analysis_id: str,
    owner_id: str,
    session_factory=None,
    max_lifetime: float = _STREAM_MAX_LIFETIME,
    poll_interval: float = _STREAM_POLL_INTERVAL,
    keepalive_interval: float = _KEEPALIVE_INTERVAL,
) -> AsyncIterator[str]:
    """Async generator that emits SSE frames for the given analysis."""
    if session_factory is None:
        from app.db.session import AsyncSessionLocal

        session_factory = AsyncSessionLocal

    deadline = time.monotonic() + max_lifetime
    last_keepalive = time.monotonic()
    fingerprint: tuple | None = None

    while True:
        now = time.monotonic()

        if now >= deadline:
            yield "event: timeout\ndata: {}\n\n"
            return

        async with session_factory() as session:
            row = await session.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()

        if analysis is None:
            return

        result_ready = analysis.result is not None
        error_ready = analysis.error is not None
        fp = (analysis.step, analysis.progress, result_ready, error_ready)

        # Critical: do NOT send "complete" when step=done but result is still null
        # (transient state between extract_midi and save_results).
        terminal = analysis.step in _TERMINAL_STEPS and (result_ready or error_ready)

        if fp != fingerprint:
            fingerprint = fp
            event_type = "complete" if terminal else "update"

            result_obj: AnalysisResult | None = None
            if result_ready:
                try:
                    result_obj = AnalysisResult.model_validate(analysis.result)
                except Exception as exc:
                    logger.warning("stream: result validation failed for %s: %s", analysis_id, exc)

            event = AnalysisStreamEvent(
                id=str(analysis.id),
                step=analysis.step,
                progress=analysis.progress,
                error=analysis.error,
                result=result_obj,
            )
            yield f"event: {event_type}\ndata: {event.model_dump_json()}\n\n"
            last_keepalive = now

            if terminal:
                return

        elif now - last_keepalive > keepalive_interval:
            yield ": keep-alive\n\n"
            last_keepalive = now

        await asyncio.sleep(poll_interval)


# ── routes ───────────────────────────────────────────────────────────────────


@router.get("/{analysis_id}", response_model=AnalysisOut)
async def read_analysis(
    analysis_id: str,
    db: AsyncSession = Depends(get_db),  # noqa: B008
    current_user: User = Depends(get_current_user),  # noqa: B008
) -> AnalysisOut:
    """Return the current status and result of an analysis (owner only)."""
    analysis = await get_analysis(db, analysis_id, current_user)
    return AnalysisOut.model_validate(analysis)


@router.get("/{analysis_id}/stream")
async def stream_analysis(
    analysis_id: str,
    request: Request,
    token: str | None = Query(default=None, include_in_schema=False),
    db: AsyncSession = Depends(get_db),  # noqa: B008
) -> StreamingResponse:
    """Server-Sent Events stream for real-time analysis progress and results.

    Accepts a JWT via ``Authorization: Bearer`` header (preferred) or the
    ``?token=`` query parameter (fallback for native EventSource callers).
    """
    # Resolve and validate the JWT before starting the stream so that
    # 401 / 404 are returned as normal HTTP responses, not inside the stream.
    raw_token = _extract_token(request, token)
    try:
        payload = decode_token(raw_token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    user_id: str | None = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )

    # Ownership check (return 404 for non-owners to avoid leaking existence)
    from app.repositories.analysis_repo import AnalysisRepo
    from app.repositories.song_repo import SongRepo

    analysis_repo = AnalysisRepo(db)
    analysis = await analysis_repo.get_by_id(analysis_id)
    if analysis is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")

    song_repo = SongRepo(db)
    song = await song_repo.get_by_id(str(analysis.song_id))
    if song is None or song.owner_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")

    return StreamingResponse(
        _stream_events(analysis_id, owner_id=user_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


def _resolve_token(request: Request, token: str | None) -> str:
    """Return raw JWT from Authorization header or ?token= query param."""
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    if token:
        return token
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def _auth_analysis(
    analysis_id: str,
    request: Request,
    token: str | None,
    db: AsyncSession,
) -> Analysis:
    """Authenticate via header or ?token=, verify ownership, return Analysis."""
    raw_token = _resolve_token(request, token)
    try:
        payload = decode_token(raw_token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    user_id: str | None = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    from app.repositories.analysis_repo import AnalysisRepo
    from app.repositories.song_repo import SongRepo

    analysis_repo = AnalysisRepo(db)
    analysis = await analysis_repo.get_by_id(analysis_id)
    if analysis is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")

    song_repo = SongRepo(db)
    song = await song_repo.get_by_id(str(analysis.song_id))
    if song is None or song.owner_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")

    return analysis


@router.get("/{analysis_id}/audio")
async def get_audio(
    analysis_id: str,
    request: Request,
    token: str | None = Query(default=None, include_in_schema=False),
    db: AsyncSession = Depends(get_db),  # noqa: B008
) -> FileResponse:
    """Stream the original downloaded audio for this analysis.

    Accepts JWT via ``Authorization: Bearer`` header or ``?token=`` query
    parameter so react-native-track-player can use the URL directly.
    """
    analysis = await _auth_analysis(analysis_id, request, token, db)

    settings = get_settings()
    audio_path = Path(settings.STORAGE_ROOT) / str(analysis.song_id) / "original.wav"
    if not audio_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audio file not yet available",
        )

    return FileResponse(
        str(audio_path),
        media_type="audio/wav",
        headers={"Accept-Ranges": "bytes"},
    )


@router.get("/{analysis_id}/stem/{stem_name}")
async def get_stem(
    analysis_id: str,
    stem_name: str,
    request: Request,
    token: str | None = Query(default=None, include_in_schema=False),
    db: AsyncSession = Depends(get_db),  # noqa: B008
) -> FileResponse:
    """Stream a separated stem (other, bass, drums, vocals).

    Accepts JWT via ``Authorization: Bearer`` header or ``?token=`` query
    parameter so react-native-track-player can use the URL directly.
    """
    ALLOWED = {"other", "bass", "drums", "vocals"}
    if stem_name not in ALLOWED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown stem: {stem_name}")

    analysis = await _auth_analysis(analysis_id, request, token, db)

    if analysis.step not in ("done",) or not analysis.result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stems not yet available",
        )

    stems: dict = analysis.result.get("stems", {})
    stem_path_str = stems.get(stem_name)
    if not stem_path_str:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Stem '{stem_name}' not found in result",
        )

    stem_path = Path(stem_path_str)
    if not stem_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stem file not found on disk",
        )

    return FileResponse(
        str(stem_path),
        media_type="audio/wav",
        headers={"Accept-Ranges": "bytes"},
    )

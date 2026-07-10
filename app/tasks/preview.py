"""
Fast-path preview task: analyse the first 30 s of the downloaded WAV
(no Demucs) and store a partial result so the client gets early feedback
while the full pipeline runs in the background.

Queue: medium  (madmom is CPU-bound but not as heavy as Demucs)
Side-effect only: returns ctx unchanged so the Celery chain continues.
"""

import contextlib
import logging
import os

from sqlalchemy import select

from app.celery_app import celery
from app.db.models import Analysis
from app.db.session_sync import get_sync_db
from app.tasks._audio_helpers import _extract_segment, _run_madmom_preview

logger = logging.getLogger(__name__)

_PREVIEW_DURATION_SEC = 30


@celery.task(name="app.tasks.preview.analyze_preview")
def analyze_preview(ctx: dict) -> dict:
    """
    Side-effect task: write a partial analysis result to DB, then return ctx unchanged.
    Inserted between download_audio and separate_stems in the pipeline chain.
    """
    analysis_id = ctx["analysis_id"]
    song_id = ctx["song_id"]
    audio_path = ctx["audio_path"]

    logger.info("analyze_preview started analysis_id=%s", analysis_id)

    segment_path: str | None = None
    try:
        segment_path = _extract_segment(audio_path, song_id, _PREVIEW_DURATION_SEC)
        preview_result = _run_madmom_preview(segment_path)

        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "partial"
                analysis.progress = 30
                analysis.result = preview_result
                db.flush()

        logger.info(
            "analyze_preview completed analysis_id=%s chords=%d bpm=%.1f",
            analysis_id,
            len(preview_result["chords"]),
            preview_result["bpm"],
        )

    except Exception as exc:
        # Non-fatal: log the error but let the main pipeline continue
        logger.warning(
            "analyze_preview failed analysis_id=%s error=%s — pipeline continues",
            analysis_id,
            exc,
        )

    finally:
        if segment_path and os.path.exists(segment_path):
            with contextlib.suppress(OSError):
                os.remove(segment_path)

    # Always return ctx unchanged so the chain proceeds to separate_stems
    return ctx

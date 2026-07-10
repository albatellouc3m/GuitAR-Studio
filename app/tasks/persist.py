import logging

from sqlalchemy import select

from app.celery_app import celery
from app.db.models import Analysis
from app.db.session_sync import get_sync_db

logger = logging.getLogger(__name__)


@celery.task(name="app.tasks.persist.save_results")
def save_results(ctx: dict) -> None:
    analysis_id = ctx["analysis_id"]
    song_id = ctx["song_id"]

    logger.info("save_results started analysis_id=%s song_id=%s", analysis_id, song_id)

    result = {
        "bpm": ctx.get("bpm"),
        "key": ctx.get("key"),
        "duration_ms": ctx.get("duration_ms"),
        "is_preview": False,
        "chords": ctx.get("chords", []),
        "melody": ctx.get("melody", []),
        "riff_pattern": ctx.get("riff_pattern"),
        "stems": {k: v for k, v in ctx.get("stems", {}).items() if k != "vocals"},
        "midi_path": ctx.get("midi_path"),
        "model": "madmom-CNN-CRF + basic-pitch",
    }

    try:
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is None:
                raise ValueError(f"Analysis {analysis_id} not found")
            analysis.result = result
            analysis.step = "done"
            analysis.progress = 100
            db.flush()

        logger.info("save_results completed analysis_id=%s", analysis_id)

    except Exception as exc:
        logger.error("save_results failed analysis_id=%s error=%s", analysis_id, exc)
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "failed"
                analysis.error = str(exc)[:512]
                db.flush()
        raise

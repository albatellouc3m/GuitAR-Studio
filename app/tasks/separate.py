import glob
import logging
from pathlib import Path

from sqlalchemy import select

from app.celery_app import celery
from app.core.config import get_settings
from app.db.models import Analysis
from app.db.session_sync import get_sync_db

logger = logging.getLogger(__name__)


@celery.task(name="app.tasks.separate.separate_stems")
def separate_stems(ctx: dict) -> dict:
    settings = get_settings()
    analysis_id = ctx["analysis_id"]
    song_id = ctx["song_id"]
    audio_path = ctx["audio_path"]

    logger.info("separate_stems started analysis_id=%s song_id=%s", analysis_id, song_id)

    out_dir = Path(settings.STORAGE_ROOT) / song_id / "stems"
    out_dir.mkdir(parents=True, exist_ok=True)

    with get_sync_db() as db:
        row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
        analysis = row.scalar_one_or_none()
        if analysis is None:
            raise ValueError(f"Analysis {analysis_id} not found")
        analysis.step = "separating"
        db.flush()

    try:
        from demucs.separate import main as demucs_main

        demucs_main(["--out", str(out_dir), audio_path])

        # Demucs writes: {out_dir}/htdemucs/{track_name}/{stem}.wav
        track_dirs = glob.glob(str(out_dir / "htdemucs" / "*/"))
        if not track_dirs:
            raise RuntimeError(f"Demucs produced no output in {out_dir}/htdemucs/")
        track_dir = Path(track_dirs[0])

        stems = {
            "drums": str(track_dir / "drums.wav"),
            "bass": str(track_dir / "bass.wav"),
            "other": str(track_dir / "other.wav"),
            "vocals": str(track_dir / "vocals.wav"),
        }

        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "analyzing"
                analysis.progress = 60
                db.flush()

        logger.info(
            "separate_stems completed analysis_id=%s stems=%s",
            analysis_id,
            list(stems.keys()),
        )
        ctx = dict(ctx)
        ctx["stems"] = stems
        return ctx

    except Exception as exc:
        logger.error("separate_stems failed analysis_id=%s error=%s", analysis_id, exc)
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "failed"
                analysis.error = str(exc)[:512]
                db.flush()
        raise

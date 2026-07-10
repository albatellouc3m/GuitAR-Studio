from app.celery_app import celery


@celery.task(name="app.tasks.stub_pipeline.run_stub_pipeline")
def run_stub_pipeline(ctx: dict) -> None:
    """Stub pipeline: immediately marks analysis as done with a fake result.

    Replaces the real audio chain for Phase 3. Phase 4 will replace this
    with the actual download → stems → chords → midi → persist chain.
    """
    from sqlalchemy import select

    from app.db.models import Analysis
    from app.db.session_sync import get_sync_db

    analysis_id: str = ctx["analysis_id"]

    fake_result = {
        "v": 1,
        "song_id": ctx.get("song_id", ""),
        "stems": {"drums": "", "bass": "", "other": ""},
        "chords": [],
        "midi_path": "",
    }

    with get_sync_db() as db:
        row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
        analysis = row.scalar_one_or_none()
        if analysis is None:
            return
        analysis.step = "done"
        analysis.result = fake_result
        db.flush()

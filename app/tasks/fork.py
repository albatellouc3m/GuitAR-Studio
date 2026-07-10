"""
Fork dispatcher task: runs immediately after download_audio and launches
both independent pipeline branches in parallel.

Queue: default  (trivial dispatch work — no audio processing or DB writes)
Side-effect only: returns None.
"""

import logging

from celery import chain as celery_chain

from app.celery_app import celery

logger = logging.getLogger(__name__)


@celery.task(name="app.tasks.fork.fork_after_download")
def fork_after_download(ctx: dict) -> None:
    """Terminal task: dispatches both pipeline branches. Returns nothing.

    Branch 1 — Chunk preview (self-scheduling, medium queue):
        analyze_chunk(start_sec=0) → analyze_chunk(30) → … until end or step="done"

    Branch 2 — Full heavy pipeline (default → heavy → medium → default):
        separate_stems → detect_chords → extract_midi → save_results
    """
    from app.tasks.chords import detect_chords
    from app.tasks.chunk_preview import analyze_chunk
    from app.tasks.midi import extract_midi
    from app.tasks.persist import save_results
    from app.tasks.separate import separate_stems

    logger.info("fork_after_download analysis_id=%s", ctx.get("analysis_id"))

    # Branch 1: progressive chunk preview (self-scheduling)
    analyze_chunk.apply_async(kwargs={"ctx": ctx, "start_sec": 0.0})

    # Branch 2: full heavy pipeline
    full = celery_chain(
        separate_stems.s(ctx),
        detect_chords.s(),
        extract_midi.s(),
        save_results.s(),
    )
    full.apply_async()

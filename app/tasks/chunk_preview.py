"""
Incremental chunk-preview task: extracts a 30-second audio segment,
runs madmom CNN+CRF chord detection, and merges results into the DB
progressively so the SSE stream surfaces them before the full pipeline
finishes.

Queue: medium  (CPU-bound madmom work, same tier as detect_chords)
Non-fatal: any exception logs a warning and stops the chunk chain without
           marking the analysis as failed. The heavy pipeline is unaffected.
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

MAX_CHUNKS = 30  # hard cap: 30 × 30 s = 15 minutes of audio
_CHUNK_DURATION_SEC = 30.0


@celery.task(name="app.tasks.chunk_preview.analyze_chunk")
def analyze_chunk(ctx: dict, start_sec: float) -> None:
    """Self-scheduling preview task.

    Extracts audio in the half-open window ``[start_sec, start_sec+30)``,
    runs madmom, merges chords into ``analyses.result`` with a window filter
    to guarantee no boundary duplicates, then self-schedules the next chunk.

    Short-circuits when:
    - analysis row not found
    - ``step`` is ``"done"`` or ``"failed"`` (heavy pipeline finished/errored)
    - ``chunk_index >= MAX_CHUNKS`` (hard cap)
    - ``start_sec >= audio_duration`` (audio exhausted)
    """
    analysis_id = ctx["analysis_id"]
    song_id = ctx["song_id"]
    audio_path = ctx["audio_path"]
    chunk_index = int(start_sec / _CHUNK_DURATION_SEC)

    segment_path: str | None = None
    try:
        # ── 1. Short-circuit check ────────────────────────────────────────────
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is None:
                return
            if analysis.step in ("done", "failed"):
                return
            if chunk_index >= MAX_CHUNKS:
                logger.warning(
                    "analyze_chunk hard cap reached analysis_id=%s chunk_index=%d",
                    analysis_id,
                    chunk_index,
                )
                return

        # ── 2. Extract segment and run madmom ────────────────────────────────
        segment_path = _extract_segment(audio_path, song_id, _CHUNK_DURATION_SEC, start_sec)
        preview = _run_madmom_preview(segment_path)

        # ── 3. Determine audio duration ──────────────────────────────────────
        import librosa

        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is None:
                return
            if analysis.step in ("done", "failed"):
                return

            existing_result = analysis.result or {}

            # Reuse cached duration_ms from DB; probe only on first chunk.
            duration_ms = existing_result.get("duration_ms") or int(
                librosa.get_duration(path=audio_path) * 1000
            )

            # ── 4. Window-filter merge ────────────────────────────────────────
            # Keep chords strictly before this window (from previous chunks),
            # then append the new chords for this window [start_sec, start_sec+30).
            existing_chords = existing_result.get("chords", [])
            window_start_ms = int(start_sec * 1000)
            kept_chords = [c for c in existing_chords if c["time_ms"] < window_start_ms]

            # Offset madmom timestamps (relative to segment start) to absolute
            # song time, then filter to this window to avoid boundary duplicates.
            chunk_duration_ms = int(_CHUNK_DURATION_SEC * 1000)
            new_chords = [
                {**c, "time_ms": c["time_ms"] + window_start_ms}
                for c in preview["chords"]
                if c["time_ms"] < chunk_duration_ms
            ]
            merged_chords = sorted(kept_chords + new_chords, key=lambda c: c["time_ms"])

            # ── 5. Compute progress (capped at 50 so heavy pipeline never appears
            #       to go backwards when it sets progress=60 after separate_stems) ─
            preview_analyzed_sec = start_sec + _CHUNK_DURATION_SEC
            duration_sec_total = duration_ms / 1000
            raw_progress = (
                int(preview_analyzed_sec / duration_sec_total * 100)
                if duration_sec_total > 0
                else 0
            )
            progress = min(raw_progress, 50)

            # ── 6. Persist ────────────────────────────────────────────────────
            analysis.result = {
                **existing_result,
                "bpm": preview["bpm"],
                "key": preview["key"],
                "duration_ms": duration_ms,
                "chords": merged_chords,
                "is_preview": True,
                "preview_analyzed_sec": preview_analyzed_sec,
                "model": "madmom-CNN-CRF (chunked preview)",
            }
            analysis.step = "chunking"
            analysis.progress = progress
            db.flush()

        logger.info(
            "analyze_chunk completed analysis_id=%s start_sec=%.0f chords=%d progress=%d",
            analysis_id,
            start_sec,
            len(merged_chords),
            progress,
        )

        # ── 7. Self-schedule next chunk ───────────────────────────────────────
        next_start = start_sec + _CHUNK_DURATION_SEC
        if next_start < duration_ms / 1000 and chunk_index + 1 < MAX_CHUNKS:
            with get_sync_db() as db:
                row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
                analysis = row.scalar_one_or_none()
                if analysis is not None and analysis.step not in ("done", "failed"):
                    analyze_chunk.apply_async(
                        kwargs={"ctx": ctx, "start_sec": next_start},
                        countdown=0,
                    )

    except Exception as exc:
        logger.warning(
            "analyze_chunk non-fatal error analysis_id=%s start_sec=%.0f error=%s",
            analysis_id,
            start_sec,
            exc,
        )
        # Do NOT re-raise — heavy pipeline must continue unaffected.

    finally:
        if segment_path and os.path.exists(segment_path):
            with contextlib.suppress(OSError):
                os.remove(segment_path)

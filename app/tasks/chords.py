import logging

from sqlalchemy import select

from app.celery_app import celery
from app.db.models import Analysis
from app.db.session_sync import get_sync_db
from app.tasks.chord_dictionary import NOTES, get_frets_for_chord, normalize_chord_name

logger = logging.getLogger(__name__)


@celery.task(name="app.tasks.chords.detect_chords")
def detect_chords(ctx: dict) -> dict:
    analysis_id = ctx["analysis_id"]
    other_stem_path = ctx["stems"]["other"]

    logger.info("detect_chords started analysis_id=%s", analysis_id)

    with get_sync_db() as db:
        row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
        analysis = row.scalar_one_or_none()
        if analysis is None:
            raise ValueError(f"Analysis {analysis_id} not found")
        analysis.step = "analyzing"
        db.flush()

    try:
        import librosa
        import numpy as np
        from madmom.features.chords import CNNChordFeatureProcessor, CRFChordRecognitionProcessor
        from madmom.processors import SequentialProcessor

        # ── Chord detection via madmom CNN+CRF on the isolated harmonic stem ──
        chordrec = SequentialProcessor(
            [
                CNNChordFeatureProcessor(),
                CRFChordRecognitionProcessor(),
            ]
        )
        chords_raw = chordrec(other_stem_path)

        # ── BPM: beat_track on first 60s to keep it fast ──
        y_bpm, sr = librosa.load(other_stem_path, sr=22050, duration=60, mono=True)
        tempo, _ = librosa.beat.beat_track(y=y_bpm, sr=sr)
        bpm = float(round(float(np.atleast_1d(tempo)[0]), 1))

        # ── Key: dominant chroma bin over full stem ──
        y_full, sr = librosa.load(other_stem_path, sr=22050, mono=True)
        chroma_avg = librosa.feature.chroma_cqt(y=y_full, sr=sr).mean(axis=1)
        key = NOTES[int(np.argmax(chroma_avg))]
        duration_ms = int(len(y_full) / sr * 1000)

        logger.info(
            "detect_chords madmom pass: %d raw segments, bpm=%.1f, key=%s",
            len(chords_raw),
            bpm,
            key,
        )

        # ── Build chord list, collapsing consecutive duplicates and silences ──
        chord_entries: list[dict] = []
        prev_chord: str | None = None

        for start_time, end_time, chord_label in chords_raw:
            chord_name = normalize_chord_name(chord_label)

            if chord_name == "N":
                prev_chord = chord_name
                continue
            if chord_name == prev_chord:
                continue

            frets, capo = get_frets_for_chord(chord_name)
            chord_entries.append(
                {
                    "time_ms": int(float(start_time) * 1000),
                    "chord": chord_name,
                    "chord_label": chord_label,
                    "frets": frets,
                    "capo": capo,
                    "duration_ms": int((float(end_time) - float(start_time)) * 1000),
                }
            )
            prev_chord = chord_name

        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "extracting"
                analysis.progress = 70
                db.flush()

        logger.info(
            "detect_chords completed analysis_id=%s chord_count=%d",
            analysis_id,
            len(chord_entries),
        )
        ctx = dict(ctx)
        ctx["chords"] = chord_entries
        ctx["bpm"] = bpm
        ctx["key"] = key
        ctx["duration_ms"] = duration_ms
        return ctx

    except Exception as exc:
        logger.error("detect_chords failed analysis_id=%s error=%s", analysis_id, exc)
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "failed"
                analysis.error = str(exc)[:512]
                db.flush()
        raise

import logging
from pathlib import Path

from sqlalchemy import select

from app.celery_app import celery
from app.core.config import get_settings
from app.db.models import Analysis
from app.db.session_sync import get_sync_db
from app.tasks.tab_layout import (
    detect_riff_pattern,
    filter_melody_from_chords,
    midi_notes_to_tab_dijkstra,
)

logger = logging.getLogger(__name__)

_MIDI_NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


@celery.task(name="app.tasks.midi.extract_midi")
def extract_midi(ctx: dict) -> dict:
    settings = get_settings()
    analysis_id = ctx["analysis_id"]
    song_id = ctx["song_id"]
    lead_stem = settings.LEAD_STEM
    lead_path = ctx["stems"][lead_stem]

    logger.info(
        "extract_midi started analysis_id=%s song_id=%s lead_stem=%s",
        analysis_id,
        song_id,
        lead_stem,
    )

    midi_out_dir = Path(settings.STORAGE_ROOT) / song_id / "midi"
    midi_out_dir.mkdir(parents=True, exist_ok=True)

    with get_sync_db() as db:
        row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
        analysis = row.scalar_one_or_none()
        if analysis is None:
            raise ValueError(f"Analysis {analysis_id} not found")
        analysis.step = "extracting"
        db.flush()

    try:
        from basic_pitch import ICASSP_2022_MODEL_PATH
        from basic_pitch.inference import predict

        # predict() returns (model_output, pretty_midi, note_events)
        _, midi_data, note_events = predict(
            lead_path,
            ICASSP_2022_MODEL_PATH,
            onset_threshold=0.5,
            frame_threshold=0.3,
            minimum_note_length=50,
            minimum_frequency=80,
            maximum_frequency=1200,
        )

        # Persist the MIDI file for download
        midi_path = str(midi_out_dir / "melody.mid")
        midi_data.write(midi_path)

        # Convert note_events → dicts with guitar position
        # note_events items: (start_time_s, end_time_s, pitch_midi, amplitude, pitchbend_or_None)
        raw_notes: list[dict] = []
        for event in note_events:
            start_s, end_s, pitch_midi, amplitude, *_ = event
            pitch_midi = int(pitch_midi)
            note_name = _MIDI_NOTE_NAMES[pitch_midi % 12]
            octave = pitch_midi // 12 - 1
            raw_notes.append(
                {
                    "time_ms": int(float(start_s) * 1000),
                    "duration_ms": int((float(end_s) - float(start_s)) * 1000),
                    "note": f"{note_name}{octave}",
                    "midi_pitch": pitch_midi,
                    "amplitude": float(amplitude),
                    "string": 1,  # placeholder — overwritten by dijkstra
                    "fret": 0,
                }
            )

        # Filter out chord tones, then optimise string/fret assignment
        chords = ctx.get("chords", [])
        melody_notes = filter_melody_from_chords(raw_notes, chords)
        melody_tab = midi_notes_to_tab_dijkstra(melody_notes)
        riff_pattern = detect_riff_pattern(melody_tab)

        logger.info(
            "extract_midi completed analysis_id=%s raw_notes=%d melody_notes=%d",
            analysis_id,
            len(raw_notes),
            len(melody_tab),
        )

        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.progress = 85
                db.flush()

        ctx = dict(ctx)
        ctx["midi_path"] = midi_path
        ctx["melody"] = melody_tab
        ctx["riff_pattern"] = riff_pattern
        return ctx

    except Exception as exc:
        logger.error("extract_midi failed analysis_id=%s error=%s", analysis_id, exc)
        with get_sync_db() as db:
            row = db.execute(select(Analysis).where(Analysis.id == analysis_id))
            analysis = row.scalar_one_or_none()
            if analysis is not None:
                analysis.step = "failed"
                analysis.error = str(exc)[:512]
                db.flush()
        raise

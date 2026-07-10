"""
Shared audio helpers for Celery tasks.

Private module (leading underscore) — internal to the tasks layer.
Do NOT import this module from outside `app/tasks/`.
"""

import os
import subprocess
import tempfile

from app.tasks.chord_dictionary import NOTES, get_frets_for_chord, normalize_chord_name

_PREVIEW_DURATION_SEC = 30


def _extract_segment(
    audio_path: str,
    song_id: str,
    duration_sec: float,
    start_sec: float = 0.0,
) -> str:
    """Extract a segment of `duration_sec` seconds starting at `start_sec` as a 44 100 Hz mono WAV.

    Uses ``-ss`` *before* ``-i`` (input seeking) for faster seeking on long files.
    """
    out_path = os.path.join(tempfile.gettempdir(), f"{song_id}_preview.wav")
    cmd = [
        "ffmpeg",
        "-y",
        "-ss",
        str(start_sec),
        "-i",
        audio_path,
        "-t",
        str(duration_sec),
        "-acodec",
        "pcm_s16le",
        "-ar",
        "44100",
        "-ac",
        "1",
        out_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg segment extraction failed: {result.stderr[:400]}")
    return out_path


def _run_madmom_preview(segment_path: str) -> dict:
    """Run madmom + librosa BPM/key on a short audio segment."""
    import librosa
    import numpy as np
    from madmom.features.chords import CNNChordFeatureProcessor, CRFChordRecognitionProcessor
    from madmom.processors import SequentialProcessor

    chordrec = SequentialProcessor(
        [
            CNNChordFeatureProcessor(),
            CRFChordRecognitionProcessor(),
        ]
    )
    chords_raw = chordrec(segment_path)

    y, sr = librosa.load(segment_path, sr=22050, mono=True)
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(round(float(np.atleast_1d(tempo)[0]), 1))
    chroma_avg = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    key = NOTES[int(np.argmax(chroma_avg))]
    duration_ms = int(len(y) / sr * 1000)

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

    return {
        "bpm": bpm,
        "key": key,
        "duration_ms": duration_ms,
        "chords": chord_entries,
        "melody": [],
        "riff_pattern": None,
        "stems": {},
        "midi_path": None,
        "model": "madmom-CNN-CRF (preview)",
        "is_preview": True,
        "preview_duration_sec": _PREVIEW_DURATION_SEC,
    }

"""
Chord data and utilities shared by the chord-detection and tab-layout tasks.

Sources: transposed from guitar-studio-backend/audio_service.py (App2).
"""

NOTES: list[str] = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# madmom uses flat names; map them to the sharps used in CHORD_POSITIONS
ENHARMONICS: dict[str, str] = {
    "Db": "C#",
    "Eb": "D#",
    "Fb": "E",
    "Gb": "F#",
    "Ab": "G#",
    "Bb": "A#",
    "Cb": "B",
    "E#": "F",
    "B#": "C",
}

# Frets for muted strings
NO_CHORD_FRETS: list[int] = [-1, -1, -1, -1, -1, -1]

# ─────────────────────────────────────────────────────────────
# CHORD_POSITIONS
# Format: chord_name → [(capo, [string6..string1 absolute frets])]
# -1 = muted string; first entry = preferred (lowest position)
# ─────────────────────────────────────────────────────────────
CHORD_POSITIONS: dict[str, list[tuple[int, list[int]]]] = {
    # ── Open majors ──
    "C": [(0, [-1, 3, 2, 0, 1, 0])],
    "D": [(0, [-1, -1, 0, 2, 3, 2])],
    "E": [(0, [0, 2, 2, 1, 0, 0])],
    "F": [(1, [1, 1, 2, 3, 3, 1]), (0, [-1, -1, 3, 2, 1, 1])],
    "G": [(0, [3, 2, 0, 0, 3, 3])],
    "A": [(0, [-1, 0, 2, 2, 2, 0])],
    "B": [(2, [2, 2, 4, 4, 4, 2])],
    # ── Barre majors ──
    "C#": [(4, [4, 4, 6, 6, 6, 4]), (9, [9, 9, 11, 11, 11, 9])],
    "Db": [(4, [4, 4, 6, 6, 6, 4])],
    "D#": [(6, [6, 6, 8, 8, 8, 6])],
    "Eb": [(6, [6, 6, 8, 8, 8, 6])],
    "F#": [(2, [2, 2, 4, 4, 4, 2]), (9, [9, 9, 11, 11, 11, 9])],
    "Gb": [(2, [2, 2, 4, 4, 4, 2])],
    "G#": [(4, [4, 4, 6, 6, 6, 4])],
    "Ab": [(4, [4, 4, 6, 6, 6, 4])],
    "A#": [(1, [1, 1, 3, 3, 3, 1])],
    "Bb": [(1, [1, 1, 3, 3, 3, 1])],
    # ── Open minors ──
    "Cm": [(3, [3, 3, 5, 5, 4, 3])],
    "Dm": [(0, [-1, -1, 0, 2, 3, 1])],
    "Em": [(0, [0, 2, 2, 0, 0, 0])],
    "Fm": [(1, [1, 1, 3, 3, 2, 1])],
    "Gm": [(3, [3, 3, 5, 5, 3, 3])],
    "Am": [(0, [-1, 0, 2, 2, 1, 0])],
    "Bm": [(2, [-1, 2, 4, 4, 3, 2])],
    # ── Barre minors ──
    "C#m": [(4, [-1, 4, 6, 6, 5, 4])],
    "Dbm": [(4, [-1, 4, 6, 6, 5, 4])],
    "D#m": [(6, [-1, 6, 8, 8, 7, 6])],
    "Ebm": [(6, [-1, 6, 8, 8, 7, 6])],
    "F#m": [(2, [-1, 2, 4, 4, 3, 2])],
    "Gbm": [(2, [-1, 2, 4, 4, 3, 2])],
    "G#m": [(4, [-1, 4, 6, 6, 5, 4])],
    "Abm": [(4, [-1, 4, 6, 6, 5, 4])],
    "A#m": [(1, [-1, 1, 3, 3, 2, 1])],
    "Bbm": [(1, [-1, 1, 3, 3, 2, 1])],
    # ── Dominant sevenths ──
    "G7": [(0, [3, 2, 0, 0, 0, 1])],
    "C7": [(0, [-1, 3, 2, 3, 1, 0])],
    "D7": [(0, [-1, -1, 0, 2, 1, 2])],
    "E7": [(0, [0, 2, 0, 1, 0, 0])],
    "A7": [(0, [-1, 0, 2, 0, 2, 0])],
    "B7": [(0, [-1, 2, 1, 2, 0, 2])],
    "F7": [(1, [1, 1, 2, 1, 1, 1])],
    "Ab7": [(4, [4, 4, 5, 4, 4, 4])],
    "Bb7": [(1, [1, 1, 3, 1, 3, 1])],
    # ── Sus / add ──
    "Dsus2": [(0, [-1, -1, 0, 2, 3, 0])],
    "Dsus4": [(0, [-1, -1, 0, 2, 3, 3])],
    "Asus2": [(0, [-1, 0, 2, 2, 0, 0])],
    "Asus4": [(0, [-1, 0, 2, 2, 3, 0])],
}

# Note-class sets (MIDI % 12) per chord — used by filter_melody_from_chords
CHORD_NOTES: dict[str, list[int]] = {
    # Majors
    "C": [0, 4, 7],
    "C#": [1, 5, 8],
    "D": [2, 6, 9],
    "D#": [3, 7, 10],
    "E": [4, 8, 11],
    "F": [5, 9, 0],
    "F#": [6, 10, 1],
    "G": [7, 11, 2],
    "G#": [8, 0, 3],
    "A": [9, 1, 4],
    "A#": [10, 2, 5],
    "B": [11, 3, 6],
    # Minors
    "Cm": [0, 3, 7],
    "C#m": [1, 4, 8],
    "Dm": [2, 5, 9],
    "D#m": [3, 6, 10],
    "Em": [4, 7, 11],
    "Fm": [5, 8, 0],
    "F#m": [6, 9, 1],
    "Gm": [7, 10, 2],
    "G#m": [8, 11, 3],
    "Am": [9, 0, 4],
    "A#m": [10, 1, 5],
    "Bm": [11, 2, 6],
    # Dominant sevenths
    "G7": [7, 11, 2, 5],
    "C7": [0, 4, 7, 10],
    "D7": [2, 6, 9, 0],
    "E7": [4, 8, 11, 2],
    "A7": [9, 1, 4, 7],
    "B7": [11, 3, 6, 9],
}


def normalize_chord_name(chord_label: str) -> str:
    """Convert a madmom chord label (e.g. 'F#:min', 'Ab:maj', 'N') to our naming scheme."""
    if chord_label in ("N", "X"):
        return "N"

    parts = chord_label.split(":")
    root = parts[0]
    quality = parts[1] if len(parts) > 1 else "maj"

    root = ENHARMONICS.get(root, root)

    if quality in ("maj", "major", ""):
        return root
    if quality in ("min", "minor", "m"):
        return root + "m"
    if quality in ("7", "dom7", "dominant7"):
        return root + "7"
    if quality in ("maj7", "major7"):
        return root + "maj7"
    if quality in ("min7", "minor7", "m7"):
        return root + "m7"
    if quality in ("dim", "diminished"):
        return root + "dim"
    if quality in ("aug", "augmented"):
        return root + "aug"
    if quality == "sus2":
        return root + "sus2"
    if quality == "sus4":
        return root + "sus4"
    return root


def get_frets_for_chord(chord_name: str) -> tuple[list[int], int]:
    """Return (absolute_frets, capo) for the lowest-position voicing of chord_name."""
    if chord_name == "N" or chord_name not in CHORD_POSITIONS:
        return NO_CHORD_FRETS, 0
    capo, frets = CHORD_POSITIONS[chord_name][0]
    return frets, capo

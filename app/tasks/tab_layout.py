"""
Guitar tab / melody utilities.

Ported from guitar-studio-backend/audio_service.py (App2).
All functions are pure Python — no heavy audio deps — so they're testable without mocks.
"""

from app.tasks.chord_dictionary import CHORD_NOTES

# Standard guitar tuning: string number → open-note MIDI pitch
_STRING_TUNING: dict[int, int] = {1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40}
_MAX_FRET = 19
_MIDI_NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


def filter_melody_from_chords(
    melody_notes: list[dict],
    chord_events: list[dict],
    tolerance_ms: int = 100,
) -> list[dict]:
    """
    Remove notes whose pitch class belongs to the active chord at that moment.

    Each chord_event must have: time_ms, chord, duration_ms.
    Each melody_note must have: time_ms, midi_pitch.
    """
    if not chord_events or not melody_notes:
        return melody_notes

    sorted_chords = sorted(chord_events, key=lambda x: x["time_ms"])

    # Build (start_ms, end_ms, chord_name) coverage spans
    coverage: list[tuple[int, int, str]] = []
    for i, chord in enumerate(sorted_chords):
        start = chord["time_ms"]
        end = (
            sorted_chords[i + 1]["time_ms"]
            if i + 1 < len(sorted_chords)
            else start + chord["duration_ms"] + 5000
        )
        coverage.append((start, end, chord["chord"]))

    riff_notes = []
    for note in melody_notes:
        note_time = note["time_ms"]
        note_class = note["midi_pitch"] % 12

        active_chord = None
        for start, end, chord_name in coverage:
            if start - tolerance_ms <= note_time <= end + tolerance_ms:
                active_chord = chord_name
                break

        if active_chord is None:
            riff_notes.append(note)
            continue

        chord_note_classes = CHORD_NOTES.get(active_chord, [])
        if note_class not in chord_note_classes:
            riff_notes.append(note)

    return riff_notes


def midi_to_guitar_position(midi_pitch: int) -> tuple[int, int]:
    """
    Map a MIDI pitch to the most comfortable (lowest-fret) guitar position.
    Returns (fret, string_number).
    """
    best_string = 1
    best_fret = 0
    min_fret = 999

    for string_num, open_note in _STRING_TUNING.items():
        fret = midi_pitch - open_note
        if 0 <= fret <= 12 and fret < min_fret:
            min_fret = fret
            best_fret = fret
            best_string = string_num

    # Fallback: allow higher frets if no position within 12 frets found
    if min_fret == 999:
        for string_num, open_note in _STRING_TUNING.items():
            fret = midi_pitch - open_note
            if fret >= 0 and fret < min_fret:
                min_fret = fret
                best_fret = fret
                best_string = string_num

    return best_fret, best_string


def midi_notes_to_tab_dijkstra(notes: list[dict]) -> list[dict]:
    """
    Assign optimal (string, fret) to each note by minimising hand-movement cost
    using a greedy single-step lookahead (Dijkstra-style transition cost).

    Each input note dict must have midi_pitch, time_ms, duration_ms.
    Returns the same notes with string and fret fields overwritten.
    """

    def _get_positions(midi_pitch: int) -> list[tuple[int, int]]:
        positions = []
        for string, open_note in _STRING_TUNING.items():
            fret = midi_pitch - open_note
            if 0 <= fret <= _MAX_FRET:
                positions.append((string, fret))
        return positions

    def _transition_cost(pos1: tuple[int, int], pos2: tuple[int, int]) -> float:
        s1, f1 = pos1
        s2, f2 = pos2
        fret_dist = abs(f2 - f1)
        string_dist = abs(s2 - s1)
        fret_penalty = fret_dist + (3 if fret_dist > 4 else 0)
        return fret_penalty + string_dist * 0.5

    if not notes:
        return []

    sorted_notes = sorted(notes, key=lambda n: n["time_ms"])
    result: list[dict] = []

    # Seed: pick the position with the lowest fret
    first = sorted_notes[0]
    positions = _get_positions(first["midi_pitch"])
    if not positions:
        return list(notes)
    current_pos = min(positions, key=lambda p: p[1])
    result.append({**first, "string": current_pos[0], "fret": current_pos[1]})

    for note in sorted_notes[1:]:
        positions = _get_positions(note["midi_pitch"])
        if not positions:
            result.append(note)
            continue
        best_pos = min(positions, key=lambda p: _transition_cost(current_pos, p))
        current_pos = best_pos
        result.append({**note, "string": best_pos[0], "fret": best_pos[1]})

    return result


def detect_riff_pattern(tab_notes: list[dict], min_occurrences: int = 3) -> dict:
    """
    Find the most-repeated fret sequence of length 4-16 across tab_notes.
    Returns {} if no pattern appears at least min_occurrences times.
    """
    from collections import Counter

    if len(tab_notes) < 4:
        return {}

    fret_seq = [n["fret"] for n in tab_notes]
    best_pattern: tuple | None = None
    best_count = 0

    for pattern_len in range(4, min(17, len(fret_seq))):
        counts: Counter = Counter()
        for i in range(len(fret_seq) - pattern_len + 1):
            counts[tuple(fret_seq[i : i + pattern_len])] += 1

        if not counts:
            continue
        most_common, count = counts.most_common(1)[0]
        if count >= min_occurrences and count > best_count:
            best_count = count
            best_pattern = most_common

    if best_pattern is None:
        return {}

    return {
        "fret_pattern": list(best_pattern),
        "occurrences": best_count,
        "pattern_length": len(best_pattern),
    }

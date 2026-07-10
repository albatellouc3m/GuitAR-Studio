import base64
import io

# Templates as plain lists — numpy is imported lazily inside validate_chord
# Each template is a 12-element chroma vector (C, C#, D, D#, E, F, F#, G, G#, A, A#, B).
# Values indicate the relative presence of each pitch class in that chord.
CHORD_TEMPLATES: dict[str, list[float]] = {
    # ── Open majors ──
    "C":   [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    "D":   [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    "E":   [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1],
    "F":   [1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0],
    "G":   [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    "A":   [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
    "B":   [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    # ── Open minors ──
    "Am":  [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.5],
    "Em":  [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0.5],
    "Dm":  [0, 0, 1, 0, 0, 0.5, 0, 0, 0, 1, 0, 0],
    "Bm":  [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    # ── Barre majors ──
    "A#":  [0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    "Bb":  [0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    "C#":  [0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    "Db":  [0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    "F#":  [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    "Gb":  [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    # ── Barre minors ──
    "C#m": [0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    "F#m": [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    "Gm":  [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
    # ── 7th chords (common in pop/rock) ──
    "G7":  [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0],
    "D7":  [0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0],
    "A7":  [0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0],
    "E7":  [0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1],
    "B7":  [0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0],
}

LEVEL_THRESHOLDS: dict[str, float] = {
    "acordes-abiertos": 0.70,
    "ritmos":           0.65,
    "cejilla":          0.60,
    "cancion":          0.68,
    "septimas":         0.62,
}


def validate_chord(
    audio_base64: str,
    expected_chord: str,
    level_slug: str,
) -> dict:
    """
    Returns: {detected_chord, confidence, is_correct, message}
    Never raises — always returns a valid dict.
    """
    try:
        import librosa
        import numpy as np
        import soundfile as sf

        wav_bytes = base64.b64decode(audio_base64)
        y, sr = sf.read(io.BytesIO(wav_bytes))
        if y.ndim > 1:
            y = y.mean(axis=1)
        if sr != 16000:
            y = librosa.resample(y, orig_sr=sr, target_sr=16000)
            sr = 16000

        rms = float(np.sqrt(np.mean(y ** 2)))
        if rms < 0.01:
            return {
                "detected_chord": "",
                "confidence": 0.0,
                "is_correct": False,
                "message": "No detecté audio suficiente. Toca el acorde con más fuerza.",
            }

        chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=512)
        chroma_mean = np.mean(chroma, axis=1)
        chroma_norm = chroma_mean / (np.max(chroma_mean) + 1e-6)

        best_chord, best_score = "", 0.0
        for chord, template in CHORD_TEMPLATES.items():
            t_arr = np.array(template)
            t_norm = t_arr / (np.max(t_arr) + 1e-6)
            score = float(
                np.dot(chroma_norm, t_norm)
                / (np.linalg.norm(chroma_norm) * np.linalg.norm(t_norm) + 1e-6)
            )
            if score > best_score:
                best_score, best_chord = score, chord

        threshold = LEVEL_THRESHOLDS.get(level_slug, 0.65)
        is_correct = best_chord == expected_chord and best_score >= threshold
        message = (
            f"¡Perfecto! Detecté {best_chord} con {int(best_score * 100)}% de confianza."
            if is_correct
            else f"Detecté {best_chord or 'ruido'}. Sigue practicando."
        )
        return {
            "detected_chord": best_chord,
            "confidence": round(best_score, 3),
            "is_correct": is_correct,
            "message": message,
        }
    except Exception:
        return {
            "detected_chord": "",
            "confidence": 0.0,
            "is_correct": False,
            "message": "Error al procesar el audio. Inténtalo de nuevo.",
        }

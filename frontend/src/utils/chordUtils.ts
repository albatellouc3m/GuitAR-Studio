import type { ChordEntry } from '../types/models';
import type { FretboardData } from '../types/learningModels';

/**
 * Binary search: find the index of the active chord at `currentTimeMs`.
 * Returns -1 if before first chord.
 */
export function findActiveChordIndex(chords: ChordEntry[], currentTimeMs: number): number {
  if (chords.length === 0) return -1;

  let lo = 0;
  let hi = chords.length - 1;
  let result = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (chords[mid].time_ms <= currentTimeMs) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  // Hold the last-started chord until the next one begins — don't expire
  // on duration_ms, because madmom sometimes leaves gaps between segments.
  return result;
}

/**
 * Format fret array as a human-readable tab string.
 * frets[0] = low E string (string 6), frets[5] = high e string (string 1)
 */
export function fretsToTabString(frets: number[]): string {
  return frets
    .map(f => (f === -1 ? 'x' : f === 0 ? '0' : String(f)))
    .join('-');
}

/**
 * Convert a FretboardData (módulo de aprendizaje) a ChordEntry (formato del puente AR).
 *
 * FretboardData.fingers:
 *   string 1 = cuerda 1 (Mi agudo / high E), string 6 = cuerda 6 (Mi grave / low E)
 *   fret  0  = cuerda al aire,  -1 = cuerda apagada
 *
 * ChordEntry.frets  →  array de 6 elementos:
 *   índice 0 = cuerda 6 (Mi grave),  índice 5 = cuerda 1 (Mi agudo)
 *   -1 = apagada, 0 = al aire, n = traste pulsado
 */
export function fretboardToChordEntry(data: FretboardData): ChordEntry {
  // Todas las cuerdas empiezan apagadas; sólo se marcan las que aparecen en fingers
  const frets: number[] = [-1, -1, -1, -1, -1, -1];

  for (const finger of data.fingers) {
    // cuerda 1 (high E) → índice 5,  cuerda 6 (low E) → índice 0
    const idx = 6 - finger.string;
    if (idx >= 0 && idx < 6) {
      frets[idx] = finger.fret; // 0=al aire, -1=apagada, n=traste
    }
  }

  // Si hay cejilla, rellenar las cuerdas intermedias que no tienen dedo explícito
  if (data.barre) {
    for (let s = data.barre.to_string; s <= data.barre.from_string; s++) {
      const idx = 6 - s;
      if (idx >= 0 && idx < 6 && frets[idx] === -1) {
        frets[idx] = data.barre.fret;
      }
    }
  }

  return {
    time_ms: 0,
    duration_ms: 4000,
    chord: data.chord_name,
    confidence: 1,
    frets,
  };
}

/** Returns the lowest and highest non-muted fret values (for SVG window). */
export function fretWindow(frets: number[]): { minFret: number; maxFret: number } {
  const pressed = frets.filter(f => f > 0);
  if (pressed.length === 0) return { minFret: 0, maxFret: 4 };
  const minFret = Math.min(...pressed);
  const maxFret = Math.max(...pressed);
  return { minFret, maxFret };
}
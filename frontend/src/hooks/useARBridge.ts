const STRING_SPACING = 0.009; // ~9 mm between strings at nut
const SCALE_LENGTH   = 0.648; // 25.5" standard electric/acoustic scale in metres

// Distance from nut to the centre of fret space N.
// Uses the 12th-root-of-2 rule: fret wire N is at scale * (1 - 2^(-N/12)).
// We place the marker dot at the midpoint between fret wires N-1 and N.
function fretCenter(fret: number): number {
  const nutToWire = (n: number) => SCALE_LENGTH * (1 - Math.pow(2, -n / 12));
  return (nutToWire(fret - 1) + nutToWire(fret)) / 2;
}

// ── Legacy API (kept for backward compatibility — 7 existing tests rely on it) ─

export interface ARMarker {
  stringIndex: number;
  fret: number;
  x: number;
  z: number;
}

export function buildMarkers(frets: number[]): ARMarker[] {
  return frets
    .map((fret, stringIndex) => ({ fret, stringIndex }))
    .filter(({ fret }) => fret > 0)
    .map(({ fret, stringIndex }) => ({
      stringIndex,
      fret,
      x: stringIndex * STRING_SPACING,
      z: fretCenter(fret),
    }));
}

// ── Rich API used by GuitarARScene (includes barre + open/muted) ─────────────

export interface ARBarre {
  fret:            number;
  fromStringIndex: number; // lowest (leftmost in physical guitar) string index
  toStringIndex:   number; // highest string index
  x_start:         number; // world x of fromStringIndex
  x_end:           number; // world x of toStringIndex
  z:               number; // fretCenter of barre fret
}

export interface ARChordLayout {
  /** Individual finger dots (fretted strings that are NOT part of the barre). */
  dots:         ARMarker[];
  /** Barre bar, or null when no barre is detected. */
  barre:        ARBarre | null;
  /** String indices (0-based) where fret === 0 (open string). */
  openStrings:  number[];
  /** String indices (0-based) where fret === -1 (muted / not played). */
  mutedStrings: number[];
}

/**
 * Converts a 6-element frets array into the full chord layout needed by the
 * AR scene: individual dots, a barre bar when detected, open strings, and
 * muted strings.
 *
 * Barre detection: when 2+ strings share the minimum fret > 0 a ViroBox bar
 * is preferred over individual spheres (this covers F, Bm and similar shapes).
 * The bar spans from the lowest to the highest string index at that fret.
 */
export function fretsToMarkers(frets: number[]): ARChordLayout {
  const indexed = frets.map((fret, idx) => ({ fret, idx }));

  // Open / muted split
  const openStrings  = indexed.filter(({ fret }) => fret === 0).map(({ idx }) => idx);
  const mutedStrings = indexed.filter(({ fret }) => fret === -1).map(({ idx }) => idx);

  // Fretted strings (fret > 0)
  const fretted = indexed.filter(({ fret }) => fret > 0);

  if (fretted.length === 0) {
    return { dots: [], barre: null, openStrings, mutedStrings };
  }

  // Minimum fret among all pressed strings — the barre candidate fret
  const minFret = Math.min(...fretted.map(({ fret }) => fret));
  const atMinFret = fretted.filter(({ fret }) => fret === minFret);

  let barre: ARBarre | null = null;
  let barreIndices = new Set<number>();

  if (atMinFret.length >= 2) {
    const fromIdx = Math.min(...atMinFret.map(({ idx }) => idx));
    const toIdx   = Math.max(...atMinFret.map(({ idx }) => idx));
    barre = {
      fret:            minFret,
      fromStringIndex: fromIdx,
      toStringIndex:   toIdx,
      x_start:         fromIdx * STRING_SPACING,
      x_end:           toIdx   * STRING_SPACING,
      z:               fretCenter(minFret),
    };
    barreIndices = new Set(atMinFret.map(({ idx }) => idx));
  }

  // Individual dots — fretted strings that are not part of the barre
  const dots: ARMarker[] = fretted
    .filter(({ idx }) => !barreIndices.has(idx))
    .map(({ fret, idx }) => ({
      stringIndex: idx,
      fret,
      x: idx * STRING_SPACING,
      z: fretCenter(fret),
    }));

  return { dots, barre, openStrings, mutedStrings };
}

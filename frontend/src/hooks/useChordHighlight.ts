import { useEffect, useRef } from 'react';
import { findActiveChordIndex } from '../utils/chordUtils';
import { usePlayerStore } from '../store/playerStore';
import type { ChordEntry } from '../types/models';

/**
 * Advance chord display ahead of the real playhead to compensate for:
 *   1. madmom's 100ms frame resolution (onset quantization)
 *   2. Android ExoPlayer audio output buffer (~50-100ms)
 *
 * Increase if chords still lag; decrease if they appear too early.
 */
const CHORD_LOOKAHEAD_MS = 250;

/**
 * RAF loop that keeps activeChordIndex accurate at 60fps.
 *
 * Deliberately does NOT write interpolatedTimeMs to the store — that stays
 * on the 100ms useProgress tick so TabViewerScreen only re-renders on actual
 * chord changes (not every 16ms), preventing JS-thread overload on Android.
 *
 * Timing model:
 *   playheadMs = currentTimeMs + (Date.now() - lastSyncedAt)  [playing]
 *   playheadMs = currentTimeMs                                  [paused/seeking]
 *
 * The playhead is monotonically clamped: if useProgress briefly reports a
 * position behind the interpolated value (platform jitter), we ignore the
 * regression so the active chord never flips back to the previous one.
 */
export function useChordHighlight(chords: ChordEntry[]): void {
  const rafRef          = useRef<number | null>(null);
  const lastPlayheadRef = useRef(0);

  useEffect(() => {
    if (chords.length === 0) return;
    lastPlayheadRef.current = 0;

    const tick = () => {
      const { currentTimeMs, lastSyncedAt, isPlaying } = usePlayerStore.getState();

      // Reset the monotonic anchor to the real position when paused or mid-seek.
      if (!isPlaying || lastSyncedAt === 0) {
        lastPlayheadRef.current = currentTimeMs;
      }

      const rawMs = isPlaying && lastSyncedAt > 0
        ? currentTimeMs + (Date.now() - lastSyncedAt)
        : currentTimeMs;

      // Clamp: never let the playhead go backward due to useProgress jitter.
      const playheadMs = Math.max(lastPlayheadRef.current, rawMs);
      lastPlayheadRef.current = playheadMs;

      const idx = findActiveChordIndex(chords, playheadMs + CHORD_LOOKAHEAD_MS);
      if (idx !== usePlayerStore.getState().activeChordIndex) {
        usePlayerStore.setState({ activeChordIndex: idx });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [chords]);
}

import { create } from 'zustand';

type PlayerStatus = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'ended';

interface PlayerState {
  status: PlayerStatus;
  currentTimeMs: number;
  /** Date.now() when currentTimeMs was last set. 0 = unsynced (seek in flight or paused). */
  lastSyncedAt: number;
  isPlaying: boolean;
  /**
   * Set from useProgress (100ms tick) — safe for seek bar / beat stripe.
   * The RAF in useChordHighlight reads currentTimeMs+lastSyncedAt directly and
   * does NOT write here, keeping TabViewerScreen off the 60fps re-render path.
   */
  interpolatedTimeMs: number;
  durationMs: number;
  activeChordIndex: number;
  setStatus: (status: PlayerStatus) => void;
  setDurationMs: (ms: number) => void;
  setActiveChordIndex: (index: number) => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  status: 'idle',
  currentTimeMs: 0,
  lastSyncedAt: 0,
  isPlaying: false,
  interpolatedTimeMs: 0,
  durationMs: 0,
  activeChordIndex: -1,

  setStatus:           status  => set({ status }),
  setDurationMs:       ms      => set({ durationMs: ms }),
  setActiveChordIndex: index   => set({ activeChordIndex: index }),
  reset: () => set({
    status: 'idle', currentTimeMs: 0, lastSyncedAt: 0,
    isPlaying: false, interpolatedTimeMs: 0, durationMs: 0, activeChordIndex: -1,
  }),
}));

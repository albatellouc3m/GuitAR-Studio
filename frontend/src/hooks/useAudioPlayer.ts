import { useCallback, useEffect, useState } from 'react';
import TrackPlayer, {
  State,
  usePlaybackState,
  useProgress,
} from 'react-native-track-player';
import { usePlayerStore } from '../store/playerStore';

export function useAudioPlayer(stemUrl?: string) {
  const { state: playbackState } = usePlaybackState();
  const { position, duration }   = useProgress(100);
  const setDurationMs            = usePlayerStore(s => s.setDurationMs);
  const setStatus                = usePlayerStore(s => s.setStatus);
  const [ready, setReady]        = useState(false);

  // Batch position + timestamp + interpolated time into a single store update
  // so the seek bar and beat stripe update at 100ms, not 60fps.
  useEffect(() => {
    const ms = Math.round(position * 1000);
    usePlayerStore.setState({ currentTimeMs: ms, interpolatedTimeMs: ms, lastSyncedAt: Date.now() });
  }, [position]);

  useEffect(() => {
    if (duration > 0) setDurationMs(Math.round(duration * 1000));
  }, [duration, setDurationMs]);

  useEffect(() => {
    const playing = playbackState === State.Playing;
    usePlayerStore.setState({ isPlaying: playing, ...(playing ? {} : { lastSyncedAt: 0 }) });
    if (playbackState === State.Playing)      setStatus('playing');
    else if (playbackState === State.Paused)  setStatus('paused');
    else if (playbackState === State.Ended)   setStatus('ended');
  }, [playbackState, setStatus]);

  const load = useCallback(async (url: string, title?: string) => {
    setStatus('loading');
    await TrackPlayer.reset();
    await TrackPlayer.add({ url, title: title ?? 'Guitar track', artist: 'GuitarAR' });
    setReady(true);
    setStatus('ready');
  }, [setStatus]);

  useEffect(() => {
    if (stemUrl) load(stemUrl);
  }, [stemUrl, load]);

  const play  = useCallback(() => TrackPlayer.play(), []);
  const pause = useCallback(() => TrackPlayer.pause(), []);

  const seekTo = useCallback((ms: number) => {
    // Zero lastSyncedAt so the RAF interpolation freezes until the next
    // position report arrives, preventing an overshoot after seeking.
    usePlayerStore.setState({ lastSyncedAt: 0 });
    TrackPlayer.seekTo(ms / 1000);
  }, []);

  const reset = useCallback(async () => {
    await TrackPlayer.reset();
    setReady(false);
    usePlayerStore.getState().reset();
  }, []);

  return { ready, play, pause, seekTo, reset };
}

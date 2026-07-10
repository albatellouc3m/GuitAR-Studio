import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { tunerEngine } from '../audio/tunerEngine';
import type { NoteEvent } from '../audio/tunerEngine';
import type { NoteName } from '../audio/noteUtils';

interface TunerState {
  note: NoteName | null;
  octave: number | null;
  cents: number;
  frequency: number | null;
  isInTune: boolean;
  isListening: boolean;
  error: string | null;
}

export function useTuner() {
  const [state, setState] = useState<TunerState>({
    note: null, octave: null, cents: 0,
    frequency: null, isInTune: false,
    isListening: false, error: null,
  });
  const activeRef = useRef(false);

  const start = useCallback(async () => {
    if (activeRef.current) return;
    activeRef.current = true;
    setState(prev => ({ ...prev, isListening: true, error: null }));
    try {
      await tunerEngine.start((ev: NoteEvent) => {
        if (!activeRef.current) return;
        setState({
          note: ev.note,
          octave: ev.octave,
          cents: ev.cents,
          frequency: ev.frequency,
          isInTune: Math.abs(ev.cents) <= 10,
          isListening: true,
          error: null,
        });
      });
    } catch (err) {
      activeRef.current = false;
      const msg = err instanceof Error ? err.message : String(err);
      setState(prev => ({ ...prev, isListening: false, error: msg }));
    }
  }, []);

  const stop = useCallback(() => {
    activeRef.current = false;
    tunerEngine.stop();
    setState(prev => ({ ...prev, isListening: false }));
  }, []);

  const openSettings = useCallback(() => Linking.openSettings(), []);

  useEffect(() => {
    start();
    return () => { stop(); };
  }, [start, stop]);

  return { ...state, start, stop, openSettings };
}

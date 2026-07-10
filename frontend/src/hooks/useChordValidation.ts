import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { learningService } from '../api/learningService';

export type ChordValidationState =
  | 'idle'
  | 'recording'
  | 'analyzing'
  | 'correct'
  | 'incorrect'
  | 'error';

const MAX_ATTEMPTS = 3;
const RECORD_DURATION_MS = 2500;

// react-native-audio-record typings are not included — use require to avoid TS errors
// eslint-disable-next-line @typescript-eslint/no-require-imports
const AudioRecord = require('react-native-audio-record').default ?? require('react-native-audio-record');

async function readFileAsBase64(filePath: string): Promise<string> {
  // react-native-audio-record returns a file:// path
  // Use fetch + blob + FileReader (available in React Native's JSC)
  try {
    const uri = filePath.startsWith('file://') ? filePath : `file://${filePath}`;
    const res = await fetch(uri);
    const blob = await res.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Strip the data:...;base64, prefix
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    throw new Error('No se pudo leer el archivo de audio');
  }
}

export function useChordValidation(lessonSlug: string, expectedChord: string | null) {
  const [state, setState] = useState<ChordValidationState>('idle');
  const [detectedChord, setDetectedChord] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const isRecordingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startRecording = useCallback(async () => {
    if (state === 'recording' || state === 'analyzing') return;
    if (!expectedChord) return;

    try {
      setState('recording');
      isRecordingRef.current = true;

      AudioRecord.init({
        sampleRate: 16000,
        channels: 1,
        bitsPerSample: 16,
        audioSource: Platform.OS === 'android' ? 6 : 0, // MIC_UNPROCESSED on Android, default on iOS
      });

      AudioRecord.start();

      timerRef.current = setTimeout(async () => {
        if (!isRecordingRef.current) return;
        isRecordingRef.current = false;

        try {
          const audioFile: string = await AudioRecord.stop();
          setState('analyzing');

          let audio_base64: string;
          // Some versions of react-native-audio-record return base64 directly
          if (audioFile && !audioFile.includes('/') && !audioFile.startsWith('file')) {
            audio_base64 = audioFile;
          } else {
            audio_base64 = await readFileAsBase64(audioFile);
          }

          const result = await learningService.validateChord({
            audio_base64,
            expected_chord: expectedChord,
            lesson_slug: lessonSlug,
          });

          setDetectedChord(result.detected_chord);
          setConfidence(result.confidence);
          setMessage(result.message);

          if (result.is_correct) {
            setState('correct');
          } else {
            setAttempts(prev => prev + 1);
            setState('incorrect');
          }
        } catch (err) {
          setState('error');
          setMessage(err instanceof Error ? err.message : 'Error al procesar el audio');
        }
      }, RECORD_DURATION_MS);
    } catch (err) {
      isRecordingRef.current = false;
      setState('error');
      setMessage(err instanceof Error ? err.message : 'Error al iniciar la grabación');
    }
  }, [state, expectedChord, lessonSlug]);

  const reset = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    isRecordingRef.current = false;
    setState('idle');
    setDetectedChord('');
    setConfidence(0);
    setMessage('');
  }, []);

  return {
    state,
    detectedChord,
    confidence,
    attempts,
    message,
    maxAttempts: MAX_ATTEMPTS,
    startRecording,
    reset,
  };
}

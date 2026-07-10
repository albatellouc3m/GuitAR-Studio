import { AppState, PermissionsAndroid, Platform } from 'react-native';
import AudioRecord from 'react-native-audio-record';
import { detectPitch } from './pitchDetector';
import { freqToNote } from './noteUtils';
import type { NoteInfo } from './noteUtils';

export interface NoteEvent extends NoteInfo {
  frequency: number;
}

const SAMPLE_RATE = 44100;
const WINDOW_SIZE = 4096;
const DEBOUNCE_MS = 80;

let onNoteCallback: ((e: NoteEvent) => void) | null = null;
let onRawPCMCallback: ((buf: Float32Array) => void) | null = null;
let sampleBuffer = new Float32Array(WINDOW_SIZE);
let bufferFill = 0;
let lastEmitTime = 0;
let lastNoteKey = '';
let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;
let running = false;

function decodeBase64PCM(b64: string): Float32Array {
  const binary = globalThis.atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768.0;
  return float32;
}

function processChunk(b64: string): void {
  if (!running) return;
  const samples = decodeBase64PCM(b64);
  onRawPCMCallback?.(samples);

  const incoming = samples.length;
  if (incoming >= WINDOW_SIZE) {
    sampleBuffer.set(samples.slice(incoming - WINDOW_SIZE));
    bufferFill = WINDOW_SIZE;
  } else {
    const shift = bufferFill + incoming - WINDOW_SIZE;
    if (shift > 0) sampleBuffer.copyWithin(0, shift, bufferFill);
    const offset = Math.max(0, WINDOW_SIZE - incoming - Math.max(0, WINDOW_SIZE - bufferFill - incoming));
    sampleBuffer.set(samples, Math.min(bufferFill, WINDOW_SIZE - incoming));
    bufferFill = Math.min(bufferFill + incoming, WINDOW_SIZE);
  }

  if (bufferFill < WINDOW_SIZE) return;

  const freq = detectPitch(sampleBuffer, SAMPLE_RATE);
  if (freq === null) return;

  const now = Date.now();
  const noteInfo = freqToNote(freq);
  const noteKey = `${noteInfo.note}${noteInfo.octave}`;
  if (now - lastEmitTime < DEBOUNCE_MS && noteKey === lastNoteKey) return;

  lastEmitTime = now;
  lastNoteKey = noteKey;
  onNoteCallback?.({ ...noteInfo, frequency: freq });
}

export const tunerEngine = {
  async start(
    onNote: (e: NoteEvent) => void,
    onRawPCM?: (buf: Float32Array) => void,
  ): Promise<void> {
    if (running) return;

    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone permission',
          message: 'GuitarAR needs the microphone to detect your tuning.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new Error(
          granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
            ? 'NEVER_ASK_AGAIN'
            : 'DENIED',
        );
      }
    }

    onNoteCallback = onNote;
    onRawPCMCallback = onRawPCM ?? null;
    sampleBuffer = new Float32Array(WINDOW_SIZE);
    bufferFill = 0;
    lastEmitTime = 0;
    lastNoteKey = '';
    running = true;

    AudioRecord.init({
      sampleRate: SAMPLE_RATE,
      channels: 1,
      bitsPerSample: 16,
      audioSource: 6,
      wavFile: '',
    });
    AudioRecord.on('data', processChunk);
    await AudioRecord.start();

    appStateSubscription = AppState.addEventListener('change', state => {
      if (state !== 'active') tunerEngine.stop();
    });
  },

  stop(): void {
    if (!running) return;
    running = false;
    AudioRecord.stop();
    onNoteCallback = null;
    onRawPCMCallback = null;
    appStateSubscription?.remove();
    appStateSubscription = null;
  },
};

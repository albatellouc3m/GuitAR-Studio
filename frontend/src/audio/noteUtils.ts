export const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'] as const;
export type NoteName = typeof NOTE_NAMES[number];

export interface NoteInfo {
  note: NoteName;
  octave: number;
  cents: number;
  midiNote: number;
  targetFreq: number;
}

export interface TuningPreset {
  name: string;
  strings: number[];
}

export const TUNING_PRESETS: TuningPreset[] = [
  { name: 'Standard', strings: [82.41, 110.00, 146.83, 196.00, 246.94, 329.63] },
  { name: 'Drop D',   strings: [73.42, 110.00, 146.83, 196.00, 246.94, 329.63] },
  { name: 'Open G',   strings: [73.42, 98.00,  146.83, 196.00, 196.00, 293.66] },
  { name: 'DADGAD',   strings: [73.42, 110.00, 146.83, 196.00, 220.00, 293.66] },
];

export const STRING_NAMES_STANDARD = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];

export function freqToNote(hz: number): NoteInfo {
  const midiNote = Math.round(69 + 12 * Math.log2(hz / 440));
  const noteIndex = ((midiNote % 12) + 12) % 12;
  const octave = Math.floor(midiNote / 12) - 1;
  const targetFreq = 440 * Math.pow(2, (midiNote - 69) / 12);
  const cents = getCentsDeviation(hz, targetFreq);
  return { note: NOTE_NAMES[noteIndex], octave, cents, midiNote, targetFreq };
}

export function getCentsDeviation(hz: number, targetHz: number): number {
  const cents = 1200 * Math.log2(hz / targetHz);
  return Math.max(-100, Math.min(100, cents));
}

export function nearestString(hz: number, tuning: TuningPreset): number {
  let best = 0;
  let bestDist = Infinity;
  tuning.strings.forEach((f, i) => {
    const dist = Math.abs(Math.log2(hz / f));
    if (dist < bestDist) { bestDist = dist; best = i; }
  });
  return best;
}

export interface User {
  id: string;
  email: string;
  username: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Song {
  id: string;
  url: string;
  title: string | null;
  artist: string | null;
  cover_url: string | null;
  duration_ms: number | null;
  status: 'pending' | 'processing' | 'done' | 'failed';
  created_at: string;
}

export interface UserSong {
  id: string;
  song_id: string;
  analysis_id: string;
  saved_at: string;
  song: Song;
}

export interface ChordEntry {
  time_ms: number;
  duration_ms: number;
  chord: string;
  confidence: number;
  frets: number[];   // 6 elements; index 0 = string 6 (low E); -1 = muted
}

export interface MelodyNote {
  time_ms: number;
  duration_ms: number;
  midi: number;
  confidence: number;
}

export interface RiffPattern {
  time_ms: number;
  tab: string;
}

export interface AnalysisResult {
  bpm: number;
  key: string;
  duration_ms: number;
  chords: ChordEntry[];
  melody: MelodyNote[];
  stems: Record<string, string>;
  /** True when the result is a partial/preview from the chunk branch */
  is_preview?: boolean;
  /** Seconds of audio analyzed so far (chunk branch) */
  preview_analyzed_sec?: number;
  /** Total duration used for preview progress estimation */
  preview_duration_sec?: number;
}

export type AnalysisStep =
  | 'pending'
  | 'downloading'
  | 'separating'
  | 'chunking'
  | 'analyzing'
  | 'extracting'
  | 'partial'
  | 'done'
  | 'failed';

export interface Analysis {
  id: string;
  song_id: string;
  step: AnalysisStep;
  progress: number;
  error: string | null;
  result: AnalysisResult | null;
  created_at: string;
}

export interface AnalysisStreamEvent {
  id: string;
  step: AnalysisStep;
  progress: number;
  error: string | null;
  result: AnalysisResult | null;
}

export interface LearningLevel {
  id: string;
  slug: string;
  title: string;
  description: string;
  order: number;
}

export interface Lesson {
  id: string;
  level_id: string;
  title: string;
  description: string;
  song_id: string | null;
  order: number;
}

export interface UserProgress {
  lesson_id: string;
  completed: boolean;
  score: number | null;
  completed_at: string | null;
}

export interface Badge {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  earned_at: string | null;
}
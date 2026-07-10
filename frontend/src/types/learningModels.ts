// Learning feature types matching the backend Pydantic schemas

export type LevelStatus = 'locked' | 'not_started' | 'in_progress' | 'completed';
export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export interface FingerPosition {
  string: number;   // 1 = high E, 6 = low E
  fret: number;     // 0 = open, -1 = muted
  finger?: number;  // 1=index, 2=middle, 3=ring, 4=pinky
}

export interface BarreData {
  fret: number;
  from_string: number;
  to_string: number;
}

export interface FretboardData {
  chord_name: string;
  fingers: FingerPosition[];
  barre?: BarreData;
}

export interface LessonContent {
  explanation: string;
  fretboard?: FretboardData;
  tips?: string[];
}

export interface LevelWithProgress {
  id: string;
  slug: string;
  title: string;
  description: string;
  level_order: number;
  total_lessons: number;
  completed_lessons: number;
  status: LevelStatus;
}

export interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  lesson_order: number;
  expected_chord: string | null;
  status: LessonStatus | null;
}

export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  lesson_order: number;
  total_lessons: number;
  level_slug: string;
  level_title: string;
  content: LessonContent;
  expected_chord: string | null;
  tab_notation: string | null;
  status: LessonStatus;
}

export interface ValidateChordRequest {
  audio_base64: string;
  expected_chord: string;
  lesson_slug: string;
}

export interface ValidateChordResponse {
  detected_chord: string;
  confidence: number;
  is_correct: boolean;
  message: string;
}

export interface CompleteLessonResponse {
  lesson_slug: string;
  level_completed: boolean;
  next_lesson_slug: string | null;
}

export interface UserProgressSummary {
  current_level_slug: string | null;
  current_level_title: string | null;
  current_level_order: number | null;
  current_lesson_slug: string | null;
  progress_pct: number;
  streak_days: number;
  total_completed_lessons: number;
  badges: string[];
}

export interface BadgeOut {
  slug: string;
  title: string;
  description: string;
  icon: string;
  earned_at: string | null;
}

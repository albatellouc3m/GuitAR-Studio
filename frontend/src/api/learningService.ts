import { apiClient } from './client';
import type {
  BadgeOut,
  LevelWithProgress,
  LessonDetail,
  ValidateChordRequest,
  ValidateChordResponse,
  UserProgressSummary,
  CompleteLessonResponse,
  LessonSummary,
} from '../types/learningModels';

export const learningService = {
  getLevels: (): Promise<LevelWithProgress[]> =>
    apiClient.get<LevelWithProgress[]>('/learning/levels').then(r => r.data),

  getLevelLessons: (slug: string): Promise<LessonSummary[]> =>
    apiClient.get<LessonSummary[]>(`/learning/levels/${slug}/lessons`).then(r => r.data),

  getLesson: (slug: string): Promise<LessonDetail> =>
    apiClient.get<LessonDetail>(`/learning/lessons/${slug}`).then(r => r.data),

  completeLesson: (slug: string): Promise<CompleteLessonResponse> =>
    apiClient.post<CompleteLessonResponse>(`/learning/lessons/${slug}/complete`).then(r => r.data),

  validateChord: (body: ValidateChordRequest): Promise<ValidateChordResponse> =>
    apiClient.post<ValidateChordResponse>('/learning/validate-chord', body).then(r => r.data),

  getProgress: (): Promise<UserProgressSummary> =>
    apiClient.get<UserProgressSummary>('/learning/progress').then(r => r.data),

  getBadges: (): Promise<BadgeOut[]> =>
    apiClient.get<BadgeOut[]>('/learning/badges').then(r => r.data),
};

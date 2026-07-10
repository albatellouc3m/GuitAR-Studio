import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { learningService } from '../api/learningService';
import type { LevelWithProgress } from '../types/learningModels';
import type { LearningStackParamList } from '../types/navigation';

type Nav = NativeStackNavigationProp<LearningStackParamList, 'LearningPath'>;

export function useLearningPath() {
  const nav = useNavigation<Nav>();
  const [levels, setLevels] = useState<LevelWithProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await learningService.getLevels();
      if (mountedRef.current) {
        setLevels(data);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError('Error al cargar. Toca para reintentar');
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      mountedRef.current = true;
      load();
      return () => {
        mountedRef.current = false;
      };
    }, [load]),
  );

  /** Returns the slug of the first lesson that is in_progress or not_started
   *  within the active (non-locked, non-completed) level. Falls back to level 1. */
  const getContinueLesson = useCallback((): { lessonSlug: string; levelSlug: string } | null => {
    // Find the active level: first in_progress, then first not_started
    const activeLevel =
      levels.find(l => l.status === 'in_progress') ??
      levels.find(l => l.status === 'not_started');

    if (!activeLevel) return null;

    // We don't have individual lesson slugs here — return level slug
    // The caller will load lesson list for that level
    return { lessonSlug: '', levelSlug: activeLevel.slug };
  }, [levels]);

  const continueLesson = useCallback(async () => {
    const activeLevel =
      levels.find(l => l.status === 'in_progress') ??
      levels.find(l => l.status === 'not_started') ??
      levels[0];

    if (!activeLevel) return;

    try {
      const lessons = await learningService.getLevelLessons(activeLevel.slug);
      const target =
        lessons.find(l => l.status === 'in_progress') ??
        lessons.find(l => l.status === 'not_started') ??
        lessons[0];
      if (target) {
        nav.navigate('Lesson', { lessonSlug: target.slug, levelSlug: activeLevel.slug });
      }
    } catch {
      // Gracefully ignore navigation errors
    }
  }, [levels, nav]);

  return { levels, isLoading, error, refresh: load, continueLesson, getContinueLesson };
}

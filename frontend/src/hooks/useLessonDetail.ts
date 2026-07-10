import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { learningService } from '../api/learningService';
import type { LessonDetail } from '../types/learningModels';
import type { LearningStackParamList } from '../types/navigation';

type Nav = NativeStackNavigationProp<LearningStackParamList, 'Lesson'>;

export function useLessonDetail(lessonSlug: string) {
  const nav = useNavigation<Nav>();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await learningService.getLesson(lessonSlug);
        if (mountedRef.current) setLesson(data);
      } catch (err) {
        if (mountedRef.current) {
          setError(err instanceof Error ? err.message : 'Error al cargar la lección');
        }
      } finally {
        if (mountedRef.current) setIsLoading(false);
      }
    };
    load();
    return () => { mountedRef.current = false; };
  }, [lessonSlug]);

  const complete = useCallback(async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      const result = await learningService.completeLesson(lessonSlug);
      if (mountedRef.current) {
        if (result.next_lesson_slug) {
          nav.replace('Lesson', {
            lessonSlug: result.next_lesson_slug,
            levelSlug: lesson?.level_slug ?? '',
          });
        } else {
          nav.navigate('LearningPath');
        }
      }
    } catch {
      // Error completing — stay on screen
    } finally {
      if (mountedRef.current) setIsCompleting(false);
    }
  }, [lessonSlug, isCompleting, nav, lesson]);

  return { lesson, isLoading, error, isCompleting, complete };
}

import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/core';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path } from 'react-native-svg';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { LessonHeader } from '../../components/learning/LessonHeader';
import { FretboardDiagram } from '../../components/learning/FretboardDiagram';
import { TabNotation } from '../../components/learning/TabNotation';
import { ChordRecorder } from '../../components/learning/ChordRecorder';
import { useLessonDetail } from '../../hooks/useLessonDetail';
import { fretboardToChordEntry } from '../../utils/chordUtils';
import type { LearningStackParamList } from '../../types/navigation';

type Route = RouteProp<LearningStackParamList, 'Lesson'>;
type Nav = NativeStackNavigationProp<LearningStackParamList, 'Lesson'>;

export function LessonScreen() {
  const { params } = useRoute<Route>();
  const nav = useNavigation<Nav>();
  const { lessonSlug, levelSlug: _levelSlug } = params;

  const { lesson, isLoading, error, isCompleting, complete } = useLessonDetail(lessonSlug);

  const handleBack = useCallback(() => {
    nav.navigate('LearningPath');
  }, [nav]);

  // Navegar a la vista AR 3D con el acorde actual de la lección
  const handleARPress = useCallback(() => {
    if (!lesson?.content?.fretboard) return;
    const chordEntry = fretboardToChordEntry(lesson.content.fretboard);
    nav.navigate('AR', {
      chords: [chordEntry],
      songTitle: `${lesson.title} — ${lesson.content.fretboard.chord_name}`,
    });
  }, [nav, lesson]);

  // ── Estado de carga ─────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#F2B263" />
        </View>
      </SafeAreaView>
    );
  }

  // ── Estado de error ─────────────────────────────────────────────────────────
  if (error || !lesson) {
    return (
      <SafeAreaView style={styles.root}>
        <LessonHeader
          title="Error"
          lessonNumber={0}
          totalLessons={0}
          onBack={handleBack}
        />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error ?? 'No se pudo cargar la lección'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const { content } = lesson;
  const hasFretboard = Boolean(content.fretboard);

  // ── Renderizado principal ────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />
      <LessonHeader
        title={lesson.title}
        lessonNumber={lesson.lesson_order}
        totalLessons={lesson.total_lessons}
        onBack={handleBack}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Explicación ───────────────────────────────────────────────────── */}
        {content.explanation ? (
          <View style={styles.section}>
            {content.explanation.split('\n').map((line, i) => (
              <Text key={i} style={[styles.explanation, line === '' && styles.spacer]}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}

        {/* ── Diagrama de trastes + botón AR ────────────────────────────────── */}
        {hasFretboard ? (
          <View style={styles.section}>
            {/* Cabecera: nombre del acorde + botón AR */}
            <View style={styles.fretboardHeader}>
              <Text style={styles.sectionTitle}>{content.fretboard!.chord_name}</Text>
              <TouchableOpacity
                style={styles.arBtn}
                onPress={handleARPress}
                activeOpacity={0.82}
                accessibilityLabel="Ver acorde en AR 3D"
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  {/* Icono de cubo/3D simplificado */}
                  <Path
                    d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"
                    stroke="#F2E6C2"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Path
                    d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"
                    stroke="#F2E6C2"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                </Svg>
                <Text style={styles.arBtnText}>Ver en 3D</Text>
              </TouchableOpacity>
            </View>

            <FretboardDiagram data={content.fretboard!} />
          </View>
        ) : null}

        {/* ── Tablatura ─────────────────────────────────────────────────────── */}
        {lesson.tab_notation ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tablatura</Text>
            <TabNotation notation={lesson.tab_notation} />
          </View>
        ) : null}

        {/* ── Consejos ──────────────────────────────────────────────────────── */}
        {content.tips && content.tips.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Consejos</Text>
            {content.tips.map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <Text style={styles.tipBullet}>•</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* ── Grabador de acorde / botón de completar ───────────────────────── */}
        <View style={[styles.section, styles.actionSection]}>
          {lesson.expected_chord ? (
            <ChordRecorder
              lessonSlug={lesson.slug}
              expectedChord={lesson.expected_chord}
              onCorrect={complete}
            />
          ) : (
            <TouchableOpacity
              style={[styles.completeBtn, isCompleting && styles.completeBtnDisabled]}
              onPress={complete}
              disabled={isCompleting}
              activeOpacity={0.85}
            >
              {isCompleting ? (
                <ActivityIndicator color="#F2E6C2" />
              ) : (
                <Text style={styles.completeBtnText}>Marcar como completado</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Estilos ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#100E11' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 32 },

  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  section: {
    marginHorizontal: 20,
    marginTop: 20,
  },
  actionSection: {
    marginTop: 28,
  },

  // ── Fretboard header ────────────────────────────────────────────────────────
  fretboardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  // ── Botón AR ────────────────────────────────────────────────────────────────
  arBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#731425',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#731425',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  arBtnText: {
    fontFamily: 'System',
    fontWeight: '700',
    fontSize: 13,
    color: '#F2E6C2',
    letterSpacing: 0.3,
  },

  // ── Tipografía general ──────────────────────────────────────────────────────
  sectionTitle: {
    fontFamily: 'System',
    fontWeight: '700',
    fontSize: 18,
    color: '#F2E6C2',
    // marginBottom se mueve al fretboardHeader cuando hay cabecera custom
  },

  explanation: {
    fontFamily: 'System',
    fontSize: 15,
    color: '#C0B5B3',
    lineHeight: 24,
  },
  spacer: {
    height: 8,
  },

  tipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tipBullet: {
    fontFamily: 'System',
    fontSize: 15,
    color: '#F2B263',
    lineHeight: 22,
  },
  tipText: {
    fontFamily: 'System',
    fontSize: 14,
    color: '#C0B5B3',
    flex: 1,
    lineHeight: 22,
  },

  errorText: {
    fontFamily: 'System',
    fontSize: 15,
    color: '#E05252',
    textAlign: 'center',
  },

  // ── Botón completar ─────────────────────────────────────────────────────────
  completeBtn: {
    backgroundColor: '#731425',
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#731425',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  completeBtnDisabled: {
    opacity: 0.6,
  },
  completeBtnText: {
    fontFamily: 'System',
    fontWeight: '700',
    fontSize: 16,
    color: '#F2E6C2',
  },
});

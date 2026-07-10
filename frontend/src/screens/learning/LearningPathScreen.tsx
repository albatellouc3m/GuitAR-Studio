import React from 'react';
import {
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path } from 'react-native-svg';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { LevelNode } from '../../components/learning/LevelNode';
import { useLearningPath } from '../../hooks/useLearningPath';
import { learningService } from '../../api/learningService';
import type { LearningStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<LearningStackParamList, 'LearningPath'>;

// ── Skeleton node (loading state) ─────────────────────────────────────────────

function SkeletonNode({ isLeft }: { isLeft: boolean }) {
  const anim = React.useRef(new Animated.Value(0.4)).current;

  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 0.8, duration: 600, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  return (
    <View style={[styles.nodeRow, isLeft ? styles.nodeLeft : styles.nodeRight]}>
      <View style={isLeft ? styles.nodeContentL : styles.nodeContentR}>
        <Animated.View style={[styles.skeletonDot, { opacity: anim }]} />
        <Animated.View style={[styles.skeletonLabel, { opacity: anim }]} />
      </View>
    </View>
  );
}

// ── Screen ─────────────────────────────────────────────────────────────────────

export function LearningPathScreen() {
  const nav = useNavigation<Nav>();
  const { levels, isLoading, error, refresh, continueLesson } = useLearningPath();

  // Find the currently active level for the streak card
  const activeLevel =
    levels.find(l => l.status === 'in_progress') ??
    levels.find(l => l.status === 'not_started') ??
    levels[0];

  const progressPct =
    activeLevel && activeLevel.total_lessons > 0
      ? Math.round((activeLevel.completed_lessons / activeLevel.total_lessons) * 100)
      : 0;

  const handleLevelPress = async (slug: string) => {
    try {
      const lessons = await learningService.getLevelLessons(slug);
      const target =
        lessons.find(l => l.status === 'in_progress') ??
        lessons.find(l => l.status === 'not_started') ??
        lessons[0];
      if (target) {
        nav.navigate('Lesson', { lessonSlug: target.slug, levelSlug: slug });
      }
    } catch {
      // Gracefully ignore
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <StarBackdrop />

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.subtitle}>tu camino</Text>
          <Text style={styles.title}>Aprende</Text>
        </View>

        {/* Level / streak card */}
        <View style={styles.streakCard}>
          <View style={styles.streakBadge}>
            <Text style={styles.streakBadgeText}>
              {activeLevel ? `N${activeLevel.level_order}` : '—'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.streakTitle}>
              {activeLevel ? `Nivel ${activeLevel.level_order} · ${activeLevel.title}` : 'Cargando...'}
            </Text>
            <View style={{ marginTop: 6 }}>
              <ProgressBar progress={progressPct} height={6} />
            </View>
          </View>
          <View style={styles.streakCount}>
            <Text style={styles.streakNum}>{activeLevel?.completed_lessons ?? 0}</Text>
            <Text style={styles.streakLabel}>LECCIONES</Text>
          </View>
        </View>

        {/* Tuner quick access */}
        <TouchableOpacity style={styles.tunerBtn} onPress={() => nav.navigate('Tuner')} activeOpacity={0.85}>
          <View style={styles.tunerBtnIcon}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M3 12h3M9 12h2M14 12h2M19 12h2" stroke="#F2E6C2" strokeWidth={1.8} strokeLinecap="round" />
              <Path d="M7 9v6M12 7v10M17 9v6" stroke="#F2E6C2" strokeWidth={1.8} strokeLinecap="round" />
            </Svg>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tunerBtnLabel}>Afinador</Text>
            <Text style={styles.tunerBtnSub}>afina cuerda a cuerda</Text>
          </View>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path d="M9 5l7 7-7 7" stroke="#8C8884" strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>

        {/* Level nodes */}
        <View style={styles.chapters}>
          {error ? (
            <TouchableOpacity style={styles.errorCard} onPress={refresh}>
              <Text style={styles.errorText}>{error}</Text>
            </TouchableOpacity>
          ) : isLoading ? (
            // Skeleton
            <>
              <SkeletonNode isLeft={true} />
              <SkeletonNode isLeft={false} />
              <SkeletonNode isLeft={true} />
            </>
          ) : (
            levels.map((level, i) => (
              <LevelNode
                key={level.id}
                level={level}
                index={i}
                isLeft={i % 2 === 0}
                onPress={() => handleLevelPress(level.slug)}
              />
            ))
          )}

          {/* Continue CTA */}
          <TouchableOpacity style={styles.continueBtn} onPress={continueLesson} activeOpacity={0.85}>
            <Text style={styles.continueBtnText}>Continúa la lección</Text>
            <View style={styles.continueBtnCircle}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M5 12h14M13 5l7 7-7 7" stroke="#F2E6C2" strokeWidth={2.4} strokeLinecap="round" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#100E11' },
  scroll: { paddingBottom: 24 },

  header:   { paddingHorizontal: 22, paddingTop: 8 },
  subtitle: { fontFamily: 'System', fontSize: 13, color: '#8C8884' },
  title:    { fontFamily: 'System', fontWeight: '700', fontSize: 30, color: '#F2E6C2', marginTop: 2 },

  streakCard: {
    marginHorizontal: 22, marginTop: 14,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526', borderRadius: 24,
    padding: 14, paddingHorizontal: 18,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  streakBadge: {
    width: 46, height: 46, borderRadius: 14,
    backgroundColor: '#731425',
    justifyContent: 'center', alignItems: 'center',
  },
  streakBadgeText: { fontFamily: 'System', fontWeight: '700', fontSize: 13, color: '#F2E6C2' },
  streakTitle:     { fontFamily: 'System', fontWeight: '600', fontSize: 15, color: '#F2E6C2' },
  streakCount:     { alignItems: 'center' },
  streakNum:       { fontFamily: 'System', fontWeight: '700', fontSize: 18, color: '#F2B263' },
  streakLabel:     { fontFamily: 'System', fontWeight: '500', fontSize: 9.5, color: '#8C8884', letterSpacing: 1 },

  tunerBtn: {
    marginHorizontal: 22, marginTop: 12,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526', borderRadius: 18,
    padding: 14, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  tunerBtnIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#2D4459',
    justifyContent: 'center', alignItems: 'center',
  },
  tunerBtnLabel: { fontFamily: 'System', fontWeight: '600', fontSize: 15, color: '#F2E6C2' },
  tunerBtnSub:   { fontFamily: 'System', fontSize: 12, color: '#8C8884', marginTop: 1 },

  chapters: { paddingHorizontal: 22, marginTop: 18 },

  errorCard: {
    backgroundColor: '#1A1718',
    borderWidth: 1,
    borderColor: '#E05252',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  errorText: {
    fontFamily: 'System',
    fontSize: 14,
    color: '#E05252',
    textAlign: 'center',
  },

  skeletonDot: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: '#2A2526',
    flexShrink: 0,
  },
  skeletonLabel: {
    height: 16, width: 120, borderRadius: 8,
    backgroundColor: '#2A2526',
  },

  nodeRow:      { marginBottom: 18 },
  nodeLeft:     { alignItems: 'flex-start' },
  nodeRight:    { alignItems: 'flex-end' },
  nodeContentL: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  nodeContentR: { flexDirection: 'row-reverse', alignItems: 'center', gap: 14 },

  continueBtn: {
    marginTop: 12, height: 56, backgroundColor: '#731425', borderRadius: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingLeft: 22, paddingRight: 6,
    shadowColor: '#731425', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 18,
    elevation: 8,
  },
  continueBtnText:   { fontFamily: 'System', fontWeight: '700', fontSize: 17, color: '#F2E6C2' },
  continueBtnCircle: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
  },
});

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Svg, Path } from 'react-native-svg';
import { learningService } from '../../api/learningService';
import { songService } from '../../api/songService';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { COLORS } from '../../utils/constants';
import type { BadgeOut, LevelWithProgress, UserProgressSummary } from '../../types/learningModels';

// ── Level row ─────────────────────────────────────────────────────────────────

function LevelRow({ level }: { level: LevelWithProgress }) {
  const pct = level.total_lessons > 0
    ? Math.round((level.completed_lessons / level.total_lessons) * 100)
    : 0;
  const done = level.status === 'completed';
  const locked = level.status === 'locked';

  return (
    <View style={[styles.levelRow, locked && styles.levelRowLocked]}>
      <View style={styles.levelDot}>
        {done
          ? <Text style={styles.levelDotCheck}>✓</Text>
          : <Text style={styles.levelDotNum}>{level.level_order}</Text>}
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.levelLabelRow}>
          <Text style={[styles.levelTitle, locked && styles.levelTitleLocked]} numberOfLines={1}>
            {level.title}
          </Text>
          <Text style={styles.levelPct}>{locked ? '🔒' : `${pct}%`}</Text>
        </View>
        {!locked && (
          <View style={styles.levelTrack}>
            <View style={[styles.levelFill, { width: `${pct}%` as any }]} />
          </View>
        )}
        <Text style={styles.levelSub}>
          {locked
            ? 'Completa el nivel anterior para desbloquear'
            : `${level.completed_lessons} / ${level.total_lessons} lecciones`}
        </Text>
      </View>
    </View>
  );
}

// ── Earned badge pill ─────────────────────────────────────────────────────────

function EarnedBadge({ badge }: { badge: BadgeOut }) {
  return (
    <View style={styles.earnedBadge}>
      <Text style={styles.earnedBadgeIcon}>{badge.icon}</Text>
      <Text style={styles.earnedBadgeTitle}>{badge.title}</Text>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export function ProgressScreen() {
  const nav = useNavigation();

  const [loading,     setLoading]     = useState(true);
  const [summary,     setSummary]     = useState<UserProgressSummary | null>(null);
  const [levels,      setLevels]      = useState<LevelWithProgress[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<BadgeOut[]>([]);
  const [songCount,   setSongCount]   = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const [summRes, levRes, bdgRes, songRes] = await Promise.allSettled([
      learningService.getProgress(),
      learningService.getLevels(),
      learningService.getBadges(),
      songService.getMySongs(),
    ]);
    if (summRes.status === 'fulfilled') setSummary(summRes.value);
    if (levRes.status  === 'fulfilled') setLevels(levRes.value);
    if (bdgRes.status  === 'fulfilled') setEarnedBadges(bdgRes.value.filter((b: BadgeOut) => b.earned_at !== null));
    if (songRes.status === 'fulfilled') setSongCount(songRes.value.length);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const streak    = summary?.streak_days ?? 0;
  const lessonsDone = summary?.total_completed_lessons ?? 0;
  const pct       = Math.round(summary?.progress_pct ?? 0);

  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()} activeOpacity={0.8}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path d="M19 12H5M12 19l-7-7 7-7" stroke={COLORS.cream} strokeWidth={2.4} strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mi Progreso</Text>
        <View style={{ width: 44 }} />
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={COLORS.gold} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Stats cards */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{songCount}</Text>
              <Text style={styles.statLabel}>Canciones</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{lessonsDone}</Text>
              <Text style={styles.statLabel}>Lecciones</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{streak > 0 ? `🔥${streak}` : '—'}</Text>
              <Text style={styles.statLabel}>Racha</Text>
            </View>
          </View>

          {/* Global progress bar */}
          <View style={styles.globalProgress}>
            <View style={styles.globalProgressHeader}>
              <Text style={styles.globalProgressLabel}>Progreso total</Text>
              <Text style={styles.globalProgressPct}>{pct}%</Text>
            </View>
            <View style={styles.globalTrack}>
              <View style={[styles.globalFill, { width: `${pct}%` as any }]} />
            </View>
            {summary?.current_level_title && (
              <Text style={styles.currentLevelText}>
                Ahora en: {summary.current_level_title}
              </Text>
            )}
          </View>

          {/* Levels */}
          <Text style={styles.sectionTitle}>NIVELES</Text>
          <View style={styles.levelsCard}>
            {levels.map((l, i) => (
              <View key={l.id}>
                <LevelRow level={l} />
                {i < levels.length - 1 && <View style={styles.levelDivider} />}
              </View>
            ))}
          </View>

          {/* Earned badges */}
          {earnedBadges.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>LOGROS DESBLOQUEADOS</Text>
              <View style={styles.earnedBadgesWrap}>
                {earnedBadges.map((b: BadgeOut) => (
                  <EarnedBadge key={b.slug} badge={b} />
                ))}
              </View>
            </>
          )}

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: COLORS.bg },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll:  { paddingBottom: 40 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingTop: 16, paddingBottom: 8,
  },
  backBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.stroke,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 18, color: COLORS.cream },

  statsRow: {
    flexDirection: 'row', marginHorizontal: 22, marginTop: 16,
    backgroundColor: COLORS.surface, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.stroke, paddingVertical: 18,
  },
  statCard:    { flex: 1, alignItems: 'center', gap: 3 },
  statValue:   { fontFamily: 'System', fontWeight: '800', fontSize: 24, color: COLORS.cream },
  statLabel:   { fontFamily: 'System', fontSize: 11, color: COLORS.textDim },
  statDivider: { width: 1, backgroundColor: COLORS.stroke, marginVertical: 4 },

  globalProgress: { marginHorizontal: 22, marginTop: 16 },
  globalProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  globalProgressLabel: { fontFamily: 'System', fontWeight: '600', fontSize: 12, color: COLORS.textDim },
  globalProgressPct:   { fontFamily: 'System', fontWeight: '700', fontSize: 12, color: COLORS.gold },
  globalTrack: { height: 8, backgroundColor: COLORS.stroke, borderRadius: 999, overflow: 'hidden' },
  globalFill:  { height: '100%' as any, backgroundColor: COLORS.gold, borderRadius: 999 },
  currentLevelText: { fontFamily: 'System', fontSize: 11, color: COLORS.textDim, marginTop: 6 },

  sectionTitle: {
    fontFamily: 'System', fontWeight: '700', fontSize: 11,
    color: COLORS.textDim, letterSpacing: 1.2,
    marginHorizontal: 22, marginTop: 24, marginBottom: 10,
  },

  levelsCard: {
    marginHorizontal: 22, backgroundColor: COLORS.surface,
    borderRadius: 20, borderWidth: 1, borderColor: COLORS.stroke, overflow: 'hidden',
  },
  levelRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16 },
  levelRowLocked: { opacity: 0.5 },
  levelDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: COLORS.blood, justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  levelDotCheck: { fontSize: 16, color: '#fff', fontWeight: '800' },
  levelDotNum:   { fontFamily: 'System', fontWeight: '700', fontSize: 14, color: '#fff' },
  levelLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  levelTitle:       { flex: 1, fontFamily: 'System', fontWeight: '600', fontSize: 14, color: COLORS.cream },
  levelTitleLocked: { color: COLORS.textDim },
  levelPct:  { fontFamily: 'System', fontWeight: '700', fontSize: 12, color: COLORS.gold },
  levelTrack: { height: 4, backgroundColor: COLORS.stroke, borderRadius: 999, overflow: 'hidden' },
  levelFill:  { height: '100%' as any, backgroundColor: COLORS.gold, borderRadius: 999 },
  levelSub:   { fontFamily: 'System', fontSize: 11, color: COLORS.textDim },
  levelDivider: { height: 1, backgroundColor: COLORS.stroke, marginHorizontal: 16 },

  earnedBadgesWrap: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginHorizontal: 22,
  },
  earnedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(242,178,99,0.12)',
    borderRadius: 20, borderWidth: 1, borderColor: 'rgba(242,178,99,0.3)',
    paddingHorizontal: 14, paddingVertical: 8,
  },
  earnedBadgeIcon:  { fontSize: 18 },
  earnedBadgeTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 12, color: COLORS.gold },
});

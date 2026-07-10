import React, { useEffect, useRef } from 'react';
import {
  Animated, SafeAreaView, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { Svg, Path } from 'react-native-svg';
import { useAnalysisStream } from '../../hooks/useAnalysisStream';
import { analysisService } from '../../api/analysisService';
import { AnalyzingLoader } from '../../components/ui/AnalyzingLoader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import type { HomeStackParamList } from '../../types/navigation';

type Nav  = NativeStackNavigationProp<HomeStackParamList, 'AnalysisStatus'>;
type Route = RouteProp<HomeStackParamList, 'AnalysisStatus'>;

const STEPS = [
  { key: 'downloading', label: 'Descargando audio',    desc: 'extrayendo el audio de YouTube' },
  { key: 'chunking',    label: 'Acordes rápidos',       desc: 'primera pasada: vista previa de acordes' },
  { key: 'separating',  label: 'Análisis completo',     desc: 'separando pistas y refinando acordes' },
];

const STEP_TO_IDX: Record<string, number> = {
  pending: 0, downloading: 0,
  chunking: 1, partial: 1,
  separating: 2, analyzing: 2, extracting: 2,
};


const BAR_HEIGHTS = [16, 22, 28, 36, 44, 36, 28, 22, 16];
const BAR_COLORS  = ['#4a0f15','#731425','#b85630','#F2B263','#F2E6C2','#F2B263','#b85630','#731425','#4a0f15'];

function WaveBars() {
  const scales = useRef(BAR_HEIGHTS.map(() => new Animated.Value(1))).current;
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const anims: Animated.CompositeAnimation[] = [];
    scales.forEach((scale, i) => {
      const a = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.6, duration: 400, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1.0, duration: 400, useNativeDriver: true }),
        ])
      );
      anims.push(a);
      timers.push(setTimeout(() => a.start(), i * 100));
    });
    return () => {
      timers.forEach(t => clearTimeout(t));
      anims.forEach(a => a.stop());
    };
  }, []);
  return (
    <View style={styles.waveBarsRow}>
      {scales.map((scale, i) => (
        <Animated.View
          key={i}
          style={[styles.waveBarNew, {
            height: BAR_HEIGHTS[i],
            backgroundColor: BAR_COLORS[i],
            transform: [{ scaleY: scale }],
          }]}
        />
      ))}
    </View>
  );
}

export function AnalysisStatusScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const { analysisId, songUrl, songTitle, songArtist } = params;
  const { step, progress, error, result, isPreview, isComplete, isFailed } = useAnalysisStream(analysisId);

  // Fast path: on mount, check if the analysis is already done so we never
  // leave a completed analysis stuck on the loading screen.
  useEffect(() => {
    let cancelled = false;
    analysisService.getAnalysis(analysisId).then(analysis => {
      if (!cancelled && analysis.step === 'done' && analysis.result) {
        nav.replace('TabViewer', { analysisId, result: analysis.result, songUrl, songTitle, songArtist });
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  // Run once on mount only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisId]);

  // Live path: SSE stream signals completion while the analysis runs.
  useEffect(() => {
    if (!isPreview && !isComplete) return;
    if (result) {
      nav.replace('TabViewer', { analysisId, result, songUrl, songTitle, songArtist });
      return;
    }
    // Fallback: stream sent complete/preview but result was null (validation failure).
    let cancelled = false;
    analysisService.getAnalysis(analysisId).then(analysis => {
      if (!cancelled && analysis.result) {
        nav.replace('TabViewer', { analysisId, result: analysis.result, songUrl, songTitle, songArtist });
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [isPreview, isComplete, result, analysisId, songUrl, songTitle, songArtist, nav]);

  const activeIdx = STEP_TO_IDX[step] ?? 0;

  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()} activeOpacity={0.8}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Path d="M19 12H5M12 19l-7-7 7-7" stroke="#F2E6C2" strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Analizando</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <AnalyzingLoader />
          <WaveBars />
        </View>

        {/* Steps */}
        <View style={styles.stepsCard}>
          {STEPS.map((s, i) => {
            const state = i < activeIdx ? 'done' : i === activeIdx ? 'active' : 'pending';
            return (
              <View key={s.key} style={[styles.stepRow, i < STEPS.length - 1 && styles.stepDivider]}>
                <View style={[styles.dot,
                  state === 'done'   && styles.dotDone,
                  state === 'active' && styles.dotActive,
                ]}>
                  {state === 'done' && (
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                      <Path d="M5 12l5 5L20 7" stroke="#2C0001" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  )}
                  {state === 'active' && <View style={styles.spinner} />}
                  {state === 'pending' && <Text style={styles.dotNum}>{i + 1}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepLabel, state === 'pending' && { color: '#5a5450' }]}>{s.label}</Text>
                  <Text style={styles.stepDesc}>{s.desc}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Progress */}
        <View style={styles.pctSection}>
          <View style={styles.pctRow}>
            <Text style={styles.pctLabel}>Progreso total</Text>
            <Text style={styles.pctValue}>{Math.round(progress)}%</Text>
          </View>
          <ProgressBar progress={progress} height={8} />
        </View>

        {isFailed && (
          <View style={styles.errorBox}>
            <Text style={styles.errorTxt}>{error ?? 'El análisis falló. Inténtalo de nuevo.'}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => nav.goBack()} activeOpacity={0.85}>
              <Text style={styles.retryBtnText}>Volver</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#100E11' },
  scroll: { paddingBottom: 24 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingTop: 8,
  },
  backBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontFamily: 'System', fontWeight: '600', fontSize: 16, color: '#F2E6C2' },
  hero:        { alignItems: 'center', paddingTop: 32, paddingBottom: 8 },
  waveBarsRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 24, height: 60 },
  waveBarNew:  { width: 4, borderRadius: 2 },
  stepsCard: {
    marginHorizontal: 22, marginTop: 24,
    backgroundColor: '#1A1718', borderRadius: 28, borderWidth: 1, borderColor: '#2A2526',
    paddingHorizontal: 22, paddingVertical: 4,
  },
  stepRow:    { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  stepDivider:{ borderBottomWidth: 1, borderBottomColor: '#2A2526' },
  dot: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  dotDone:    { backgroundColor: '#9BD49B' },
  dotActive:  { backgroundColor: '#F2B263' },
  spinner: {
    width: 14, height: 14, borderRadius: 7,
    borderWidth: 3, borderColor: '#2C0001', borderTopColor: 'transparent',
  },
  dotNum:    { fontFamily: 'System', fontWeight: '700', fontSize: 13, color: '#5a5450' },
  stepLabel: { fontFamily: 'System', fontWeight: '600', fontSize: 15, color: '#F2E6C2' },
  stepDesc:  { fontFamily: 'System', fontSize: 11.5, color: '#8C8884', marginTop: 2 },
  pctSection: { paddingHorizontal: 22, marginTop: 20 },
  pctRow:     { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  pctLabel:   { fontFamily: 'System', fontWeight: '500', fontSize: 12, color: '#8C8884' },
  pctValue:   { fontFamily: 'System', fontWeight: '700', fontSize: 12, color: '#F2B263' },
  errorBox: {
    marginHorizontal: 22, marginTop: 20,
    backgroundColor: '#1A1718', borderRadius: 18, borderWidth: 1, borderColor: '#2A2526',
    padding: 20, alignItems: 'center', gap: 14,
  },
  errorTxt:     { fontFamily: 'System', color: '#E05252', fontSize: 14, textAlign: 'center' },
  retryBtn:     { height: 44, paddingHorizontal: 24, backgroundColor: '#731425', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  retryBtnText: { fontFamily: 'System', fontWeight: '700', fontSize: 15, color: '#F2E6C2' },
});

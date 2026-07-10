import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  SafeAreaView, StyleSheet, Text,
  TouchableOpacity, View, FlatList,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NavigationProp, RouteProp } from '@react-navigation/native';
import { Svg, Path } from 'react-native-svg';
import { useAnalysisStream } from '../../hooks/useAnalysisStream';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { useChordHighlight } from '../../hooks/useChordHighlight';
import { usePlayerStore } from '../../store/playerStore';
import { ChordDiagram } from '../../components/chord/ChordDiagram';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { analysisService } from '../../api/analysisService';
import type { HomeStackParamList } from '../../types/navigation';
import type { ChordEntry } from '../../types/models';

type Nav = NavigationProp<HomeStackParamList>;

type Route = RouteProp<HomeStackParamList, 'TabViewer'>;

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

function ChordPill({ label, state }: { label: string; state: 'past' | 'current' | 'upcoming' }) {
  return (
    <View style={[
      styles.pill,
      state === 'current' && styles.pillCurrent,
      state === 'past'    && styles.pillPast,
    ]}>
      <Text style={[
        styles.pillText,
        state === 'current' && styles.pillTextCurrent,
        state === 'past'    && styles.pillTextPast,
      ]}>
        {label}
      </Text>
    </View>
  );
}

export function TabViewerScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const { analysisId, result: initialResult, songUrl, songTitle, songArtist } = params;

  // Keep polling until full analysis is done (preview → complete)
  const { result: liveResult, progress: analysisProgress } = useAnalysisStream(analysisId);
  const result  = liveResult ?? initialResult;
  const preview = result.is_preview === true;

  // Build audio URL with embedded token for TrackPlayer
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  useEffect(() => {
    // Use stem endpoint once available; fall back to original audio during preview
    const hasStem = !preview && Object.keys(result.stems ?? {}).length > 0;
    if (hasStem) {
      const stemName = result.stems['other'] ? 'other' : 'bass';
      analysisService.getStemUrl(analysisId, stemName).then(setAudioUrl);
    } else {
      analysisService.getAudioUrl(analysisId).then(setAudioUrl);
    }
  }, [analysisId, preview, result.stems]);

  const { play, pause, seekTo, ready } = useAudioPlayer(audioUrl);
  useChordHighlight(result.chords);

  const status           = usePlayerStore(s => s.status);
  const currentTimeMs    = usePlayerStore(s => s.interpolatedTimeMs);
  const durationMs       = usePlayerStore(s => s.durationMs);
  const activeChordIndex = usePlayerStore(s => s.activeChordIndex);

  const activeIdx  = Math.max(0, activeChordIndex);
  const curChord   = result.chords[activeIdx]   ?? null;
  const prevChord  = result.chords[activeIdx - 1] ?? null;
  const nextChord  = result.chords[activeIdx + 1] ?? null;

  const beatProgress = curChord && curChord.duration_ms > 0
    ? Math.max(0, Math.min(1, (currentTimeMs - curChord.time_ms) / curChord.duration_ms))
    : 0;

  const totalMs = durationMs > 0 ? durationMs : (result.duration_ms ?? 0);
  const seekPct = totalMs > 0 ? currentTimeMs / totalMs : 0;

  // Chord ribbon: auto-scroll to active
  const ribbonRef = useRef<FlatList<ChordEntry>>(null);
  useEffect(() => {
    if (activeIdx > 0 && result.chords.length > 0) {
      ribbonRef.current?.scrollToIndex({
        index: Math.min(activeIdx, result.chords.length - 1),
        animated: true,
        viewPosition: 0.5,
      });
    }
  }, [activeIdx, result.chords.length]);

  const togglePlay = useCallback(() => {
    if (status === 'playing') pause(); else play();
  }, [status, play, pause]);

  const songLabel = songTitle ?? 'Canción analizada';

  const hasAR = result.chords.some(c => c.frets.some(f => f > 0));
  const openAR = useCallback(() => {
    nav.navigate('AR', { chords: result.chords, songTitle: songLabel });
  }, [nav, result.chords, songLabel]);

  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => nav.goBack()} activeOpacity={0.8}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path d="M19 12H5M12 19l-7-7 7-7" stroke="#F2E6C2" strokeWidth={2.4} strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{songLabel}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {songArtist ? `${songArtist} · ` : ''}{result.key} · {result.bpm} BPM
          </Text>
        </View>
        {hasAR ? (
          <TouchableOpacity style={styles.arBtn} onPress={openAR} activeOpacity={0.8}>
            <Text style={styles.arBtnText}>AR</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerBtn} />
        )}
      </View>

      {/* Hero band */}
      <View style={styles.heroBand}>
        <Svg style={styles.heroBandStar as any} viewBox="0 0 100 100" width={90}>
          <Path d="M50 4 L60 32 L92 36 L68 58 L76 92 L50 76 L24 92 L32 58 L8 36 L40 32 Z"
            fill="#fff" opacity={0.15} />
        </Svg>
        <View style={{ flex: 1, zIndex: 1 }}>
          <Text style={styles.heroBandTag}>
            {preview ? 'VISTA PREVIA' : 'ANÁLISIS COMPLETO'}
          </Text>
          <Text style={styles.heroBandInfo}>
            {result.chords.length} acordes · {result.key} · {result.bpm} BPM
          </Text>
        </View>
        {preview && (
          <View style={styles.previewBadge}>
            <Text style={styles.previewBadgeText}>{analysisProgress}%</Text>
          </View>
        )}
      </View>

      {/* Analysis progress bar — only visible during preview */}
      {preview && (
        <View style={styles.analysisProgressWrap}>
          <View style={styles.analysisProgressTrack}>
            <View style={[styles.analysisProgressFill, { width: `${analysisProgress}%` as any }]} />
          </View>
          <Text style={styles.analysisProgressLabel}>
            Analizando pistas completas… {analysisProgress}%
          </Text>
        </View>
      )}

      {/* Chord ribbon */}
      <View style={styles.ribbonWrap}>
        <Text style={styles.ribbonLabel}>ACORDES</Text>
        <FlatList
          ref={ribbonRef}
          data={result.chords}
          keyExtractor={(_: ChordEntry, i: number) => String(i)}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.ribbonContent}
          getItemLayout={(_: ArrayLike<ChordEntry> | null | undefined, index: number) => ({
            length: 52, offset: 52 * index, index,
          })}
          onScrollToIndexFailed={() => {}}
          renderItem={({ item, index }: { item: ChordEntry; index: number }) => (
            <ChordPill
              label={item.chord}
              state={index < activeIdx ? 'past' : index === activeIdx ? 'current' : 'upcoming'}
            />
          )}
        />
      </View>

      {/* Big chord card */}
      <View style={styles.chordCard}>
        {/* Beat progress stripe */}
        <View style={styles.beatTrack}>
          <View style={[styles.beatFill, { width: `${beatProgress * 100}%` as any }]} />
        </View>

        <View style={styles.chordRow}>
          <View style={[styles.chordSide, { opacity: prevChord ? 0.5 : 0.15 }]}>
            <Text style={styles.chordSideName}>{prevChord?.chord ?? '—'}</Text>
            {prevChord && <ChordDiagram chord={prevChord} size={0.55} />}
            <Text style={styles.chordSideTag}>ANTERIOR</Text>
          </View>

          <View style={styles.chordMain}>
            <Text style={[styles.chordMainName, { color: curChord ? '#F2B263' : '#5a5450' }]}>
              {curChord?.chord ?? '—'}
            </Text>
            {curChord && <ChordDiagram chord={curChord} size={1} active />}
            <Text style={styles.chordMainTag}>AHORA</Text>
          </View>

          <View style={[styles.chordSide, { opacity: nextChord ? 0.7 : 0.15 }]}>
            <Text style={[styles.chordSideName, { color: '#F2E6C2' }]}>{nextChord?.chord ?? '—'}</Text>
            {nextChord && <ChordDiagram chord={nextChord} size={0.55} />}
            <Text style={styles.chordSideTag}>SIGUIENTE</Text>
          </View>
        </View>
      </View>

      {/* Transport */}
      <View style={styles.transport}>
        {/* Seek bar */}
        <View style={styles.seekRow}>
          <View style={styles.seekTrack}>
            <View style={[styles.seekFill, { width: `${seekPct * 100}%` as any }]} />
          </View>
          <View style={styles.seekTimes}>
            <Text style={styles.seekTime}>{formatMs(currentTimeMs)}</Text>
            <Text style={styles.seekTime}>{formatMs(totalMs)}</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.ctrlBtn}
            onPress={() => {
              if (activeIdx > 0) seekTo(result.chords[activeIdx - 1].time_ms);
            }}
            activeOpacity={0.8}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="#F2E6C2">
              <Path d="M19 20L9 12l10-8v16zM5 19V5h2v14H5z" />
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.playBtn, !ready && styles.playBtnLoading]}
            onPress={togglePlay}
            disabled={!ready}
            activeOpacity={0.85}
          >
            {!ready ? (
              <View style={styles.spinner} />
            ) : (
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="#2C0001">
                {status === 'playing'
                  ? <Path d="M6 5h3v14H6zM15 5h3v14h-3z" />
                  : <Path d="M8 5v14l11-7z" />
                }
              </Svg>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.ctrlBtn}
            onPress={() => {
              if (activeIdx < result.chords.length - 1)
                seekTo(result.chords[activeIdx + 1].time_ms);
            }}
            activeOpacity={0.8}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="#F2E6C2">
              <Path d="M5 4l10 8-10 8V4zm12 0h2v16h-2z" />
            </Svg>
          </TouchableOpacity>
        </View>

        {preview && (
          <Text style={styles.previewHint}>
            Reproduciendo audio original · las pistas separadas estarán disponibles al terminar
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#100E11' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingTop: 8,
  },
  headerBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center',
  },
  arBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#731425',
    justifyContent: 'center', alignItems: 'center',
  },
  arBtnText: { fontFamily: 'System', fontWeight: '700', fontSize: 13, color: '#fff', letterSpacing: 0.5 },
  headerCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  headerTitle:  { fontFamily: 'System', fontWeight: '700', fontSize: 17, color: '#F2E6C2' },
  headerSub:    { fontFamily: 'System', fontSize: 12, color: '#8C8884', marginTop: 1 },

  heroBand: {
    marginHorizontal: 22, marginTop: 14,
    height: 64, borderRadius: 18, overflow: 'hidden',
    backgroundColor: '#731425',
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 12,
    position: 'relative',
  },
  heroBandStar: { position: 'absolute', right: -10, top: -10 },
  heroBandTag:  { fontFamily: 'System', fontWeight: '700', fontSize: 10, color: 'rgba(255,255,255,0.7)', letterSpacing: 1.2 },
  heroBandInfo: { fontFamily: 'System', fontWeight: '600', fontSize: 13, color: '#fff', marginTop: 2 },
  previewBadge: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  previewBadgeText: { fontFamily: 'System', fontWeight: '700', fontSize: 13, color: '#F2B263' },

  analysisProgressWrap: { paddingHorizontal: 22, marginTop: 8 },
  analysisProgressTrack: {
    height: 3, backgroundColor: '#2A2526', borderRadius: 999, overflow: 'hidden',
  },
  analysisProgressFill: { height: '100%' as any, backgroundColor: '#F2B263', borderRadius: 999 },
  analysisProgressLabel: {
    fontFamily: 'System', fontSize: 10.5, color: '#8C8884', marginTop: 4, letterSpacing: 0.3,
  },

  ribbonWrap:    { paddingLeft: 22, marginTop: 12 },
  ribbonLabel:   { fontFamily: 'System', fontWeight: '600', fontSize: 11, color: '#8C8884', letterSpacing: 1.2, marginBottom: 8 },
  ribbonContent: { paddingRight: 22, gap: 6 },
  pill: {
    minWidth: 46, height: 34, borderRadius: 10, paddingHorizontal: 12,
    backgroundColor: '#211D1D', borderWidth: 1, borderColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center',
  },
  pillCurrent: {
    backgroundColor: '#F2B263', borderColor: '#F2B263',
    shadowColor: '#F2B263', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 10, elevation: 4,
  },
  pillPast:        { opacity: 0.35 },
  pillText:        { fontFamily: 'System', fontWeight: '700', fontSize: 13, color: '#F2E6C2' },
  pillTextCurrent: { color: '#2C0001' },
  pillTextPast:    { color: '#F2E6C2' },

  chordCard: {
    marginHorizontal: 22, marginTop: 12,
    backgroundColor: '#1A1718', borderRadius: 28, borderWidth: 1, borderColor: '#2A2526',
    overflow: 'hidden',
  },
  beatTrack: { height: 3, backgroundColor: '#2A2526' },
  beatFill:  { height: '100%' as any, backgroundColor: '#F2B263' },
  chordRow:  {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingTop: 16, paddingBottom: 12,
  },
  chordSide:     { alignItems: 'center', minWidth: 70 },
  chordSideName: { fontFamily: 'System', fontWeight: '600', fontSize: 24, color: '#C0B5B3', marginBottom: 4 },
  chordSideTag:  { fontFamily: 'System', fontWeight: '500', fontSize: 9, color: '#5a5450', letterSpacing: 1, marginTop: 4 },
  chordMain:     { flex: 1, alignItems: 'center' },
  chordMainName: { fontFamily: 'System', fontWeight: '700', fontSize: 58, lineHeight: 64 },
  chordMainTag:  { fontFamily: 'System', fontWeight: '700', fontSize: 10, color: '#F2B263', letterSpacing: 1.2, marginTop: 2 },

  transport: { paddingHorizontal: 22, marginTop: 12 },

  seekRow:   { marginBottom: 4 },
  seekTrack: { height: 4, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999, overflow: 'hidden' },
  seekFill:  { height: '100%' as any, backgroundColor: '#F2B263', borderRadius: 999 },
  seekTimes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  seekTime:  { fontFamily: 'System', fontWeight: '500', fontSize: 11, color: '#8C8884' },

  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, marginTop: 14 },
  ctrlBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center',
  },
  playBtn: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#F2B263',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#F2B263', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45, shadowRadius: 20, elevation: 8,
  },
  playBtnLoading: { backgroundColor: '#3a2e1a' },
  spinner: {
    width: 24, height: 24, borderRadius: 12,
    borderWidth: 3, borderColor: '#F2B263', borderTopColor: 'transparent',
  },

  previewHint: {
    textAlign: 'center', marginTop: 10,
    fontFamily: 'System', fontSize: 11, color: '#5a5450', lineHeight: 16,
  },
});

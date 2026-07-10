import React, { useEffect, useState } from 'react';
import {
  Image,
  SafeAreaView, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path, Circle } from 'react-native-svg';
import { songService } from '../../api/songService';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { resolveCoverUrl } from '../../utils/coverUrl';
import type { ExploreStackParamList } from '../../types/navigation';
import type { UserSong } from '../../types/models';

type Nav = NativeStackNavigationProp<ExploreStackParamList, 'Analyzer'>;

const COVER_COLORS = ['#731425', '#2D4459', '#490206', '#3a5470', '#73654a'];

export function AnalyzerScreen() {
  const nav = useNavigation<Nav>();
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [songs, setSongs] = useState<UserSong[]>([]);

  const isValid = url.startsWith('http');

  useEffect(() => {
    const load = async () => {
      try { await songService.refreshCovers(); } catch { /* non-critical */ }
      try { const data = await songService.getMySongs(); setSongs(data); } catch { /* ignore */ }
    };
    load();
  }, []);

  const onAnalyze = async () => {
    if (!isValid) return;
    setError('');
    setSubmitting(true);
    try {
      const { analysis_id } = await songService.submit(url);
      nav.navigate('AnalysisStatus', { analysisId: analysis_id, songUrl: url });
    } catch {
      setError('No se pudo analizar la canción. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <StarBackdrop />

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.subtitle}>analizador IA</Text>
          <Text style={styles.title}>Reconoce{'\n'}una canción</Text>
        </View>

        {/* Input card */}
        <View style={styles.inputCard}>
          <View style={styles.ytPreview}>
            <View style={styles.ytIcon}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="#fff">
                <Path d="M8 5v14l11-7z" />
              </Svg>
            </View>
            <Text style={styles.ytHint}>
              {isValid ? 'enlace detectado · listo para analizar' : 'pega un enlace de YouTube para empezar'}
            </Text>
          </View>

          <View style={[styles.urlRow, isValid && styles.urlRowValid]}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"
                stroke={isValid ? '#F2B263' : '#8C8884'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
                stroke={isValid ? '#F2B263' : '#8C8884'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="Pega el enlace de Youtube"
              placeholderTextColor="#8C8884"
              autoCapitalize="none"
              keyboardType="url"
              style={styles.urlInput}
            />
          </View>

          {error !== '' && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[styles.analyzeBtn, isValid && styles.analyzeBtnActive]}
            onPress={onAnalyze}
            disabled={!isValid || submitting}
            activeOpacity={0.85}
          >
            <Text style={[styles.analyzeBtnText, !isValid && styles.analyzeBtnTextDisabled]}>
              {submitting ? 'Analizando…' : 'Analizar'}
            </Text>
            <View style={styles.analyzeBtnCircle}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M5 12h14M13 5l7 7-7 7" stroke={isValid ? '#F2E6C2' : '#5a5450'} strokeWidth={2.4} strokeLinecap="round" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>

        {/* Canciones analizadas */}
        {songs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>TUS CANCIONES</Text>
            {songs.map((s, i) => {
              const title    = s.song.title  ?? s.song.url ?? '—';
              const artist   = s.song.artist ?? '—';
              const color    = COVER_COLORS[i % COVER_COLORS.length];
              const coverUri = resolveCoverUrl(s.song.cover_url, s.song.url);
              return (
                <TouchableOpacity
                  key={s.id}
                  style={styles.songRow}
                  activeOpacity={0.8}
                  onPress={() => nav.navigate('AnalysisStatus', { analysisId: s.analysis_id, songUrl: s.song.url ?? '', songTitle: s.song.title ?? undefined, songArtist: s.song.artist ?? undefined })}
                >
                  <View style={[styles.cover, { backgroundColor: color }]}>
                    {coverUri ? (
                      <Image source={{ uri: coverUri }} style={styles.coverImg} />
                    ) : (
                      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                        <Path d="M9 17V5l11-2v12" stroke="#F2E6C2" strokeWidth={1.8} strokeLinecap="round" />
                        <Circle cx={6} cy={17} r={3} fill="#F2E6C2" />
                        <Circle cx={17} cy={15} r={3} fill="#F2E6C2" />
                      </Svg>
                    )}
                  </View>
                  <View style={styles.songInfo}>
                    <Text style={styles.songTitle} numberOfLines={1}>{title}</Text>
                    <Text style={styles.songArtist} numberOfLines={1}>{artist}</Text>
                  </View>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path d="M9 5l7 7-7 7" stroke="#8C8884" strokeWidth={2} strokeLinecap="round" />
                  </Svg>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {songs.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Analiza tu primera canción{'\n'}pegando un enlace de YouTube</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#100E11' },
  scroll: { paddingBottom: 32 },

  header:   { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 4 },
  subtitle: { fontFamily: 'System', fontSize: 13, color: '#8C8884' },
  title:    { fontFamily: 'System', fontWeight: '700', fontSize: 30, color: '#F2E6C2', lineHeight: 32, marginTop: 2 },

  inputCard: {
    margin: 22, marginTop: 20,
    backgroundColor: '#1A1718', borderRadius: 28, borderWidth: 1, borderColor: '#2A2526',
    padding: 18,
  },
  ytPreview: {
    height: 120, borderRadius: 18, marginBottom: 14,
    backgroundColor: '#2C0001',
    borderWidth: 1, borderStyle: 'dashed', borderColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  ytIcon: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: '#FF0033',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 10,
  },
  ytHint: { fontFamily: 'System', fontWeight: '500', fontSize: 12, color: '#8C8884', textAlign: 'center' },

  urlRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#0E0C0D', borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: '#2A2526',
  },
  urlRowValid: { borderColor: '#F2B263' },
  urlInput: { flex: 1, fontFamily: 'System', fontWeight: '500', fontSize: 14, color: '#F2E6C2' },

  errorText: { color: '#E05252', fontSize: 12, marginTop: 8, fontFamily: 'System' },

  analyzeBtn: {
    width: '100%', height: 54, marginTop: 14, borderRadius: 18,
    backgroundColor: '#2A2526',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingLeft: 22, paddingRight: 6,
  },
  analyzeBtnActive: {
    backgroundColor: '#731425',
    shadowColor: '#731425',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  analyzeBtnText:         { fontFamily: 'System', fontWeight: '700', fontSize: 17, color: '#F2E6C2' },
  analyzeBtnTextDisabled: { color: '#5a5450' },
  analyzeBtnCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
  },

  section:      { paddingHorizontal: 22, marginTop: 8 },
  sectionLabel: {
    fontFamily: 'System', fontWeight: '600', fontSize: 11, color: '#8C8884',
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10,
  },

  songRow: {
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526', borderRadius: 18,
    padding: 12, paddingHorizontal: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  cover: {
    width: 50, height: 50, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden', flexShrink: 0,
  },
  coverImg: { width: 50, height: 50 },
  songInfo: { flex: 1 },
  songTitle:  { fontFamily: 'System', fontWeight: '600', fontSize: 14, color: '#F2E6C2' },
  songArtist: { fontFamily: 'System', fontSize: 11.5, color: '#8C8884', marginTop: 2 },

  emptyState: { paddingHorizontal: 22, paddingTop: 32, alignItems: 'center' },
  emptyText:  { fontFamily: 'System', fontSize: 14, color: '#8C8884', textAlign: 'center', lineHeight: 22 },
});

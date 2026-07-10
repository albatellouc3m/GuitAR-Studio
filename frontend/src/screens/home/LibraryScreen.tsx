import React, { useEffect, useState } from 'react';
import {
  Dimensions, Image, SafeAreaView, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Svg, Path, Circle, Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { StarBackdrop } from '../../components/common/StarBackdrop';
import { songService } from '../../api/songService';
import { resolveCoverUrl } from '../../utils/coverUrl';
import type { HomeStackParamList } from '../../types/navigation';
import type { UserSong } from '../../types/models';

type Nav = NativeStackNavigationProp<HomeStackParamList, 'Library'>;

const CARD_GAP  = 12;
const H_PAD     = 22;
const CARD_W    = (Dimensions.get('window').width - H_PAD * 2 - CARD_GAP) / 2;
const GRAD_COLORS = ['#731425', '#2D4459', '#490206', '#3a5470', '#73654a', '#2C3E1A'];

export function LibraryScreen() {
  const nav = useNavigation<Nav>();
  const [songs, setSongs]     = useState<UserSong[]>([]);
  const [q, setQ]             = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        await songService.refreshCovers();
      } catch { /* non-critical */ }
      try {
        const data = await songService.getMySongs();
        setSongs(data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = songs.filter(s => {
    if (!q) return true;
    const ql = q.toLowerCase();
    return (
      (s.song.title  ?? '').toLowerCase().includes(ql) ||
      (s.song.artist ?? '').toLowerCase().includes(ql)
    );
  });

  return (
    <SafeAreaView style={styles.root}>
      <StarBackdrop />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()} activeOpacity={0.8}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path d="M19 12H5M12 19l-7-7 7-7" stroke="#F2E6C2" strokeWidth={2.4} strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>

        <View style={styles.searchRow}>
          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
            <Circle cx={11} cy={11} r={8} stroke="#8C8884" strokeWidth={2} />
            <Path d="M21 21l-4.35-4.35" stroke="#8C8884" strokeWidth={2} strokeLinecap="round" />
          </Svg>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="buscar canciones..."
            placeholderTextColor="#8C8884"
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Grid */}
      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {loading && (
          <Text style={styles.empty}>Cargando…</Text>
        )}
        {!loading && filtered.length === 0 && (
          <Text style={styles.empty}>
            {songs.length === 0 ? 'Aún no has analizado ninguna canción' : 'Sin resultados'}
          </Text>
        )}
        {!loading && filtered.length > 0 && (
          <View style={styles.gridRow}>
            {filtered.map((s, i) => {
              const title    = s.song.title  ?? s.song.url ?? '—';
              const artist   = s.song.artist ?? '—';
              const color    = GRAD_COLORS[i % GRAD_COLORS.length];
              const coverUri = resolveCoverUrl(s.song.cover_url, s.song.url);
              return (
                <TouchableOpacity
                  key={s.id}
                  style={styles.card}
                  activeOpacity={0.85}
                  onPress={() => nav.navigate('AnalysisStatus', { analysisId: s.analysis_id, songUrl: s.song.url ?? '', songTitle: s.song.title ?? undefined, songArtist: s.song.artist ?? undefined })}
                >
                  <View style={[styles.cover, { backgroundColor: color }]}>
                    {coverUri ? (
                      <Image source={{ uri: coverUri }} style={styles.coverImg} />
                    ) : (
                      <>
                        <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as any} viewBox="0 0 160 160">
                          <Defs>
                            <LinearGradient id={`lg${i}`} x1="0" y1="0" x2="1" y2="1">
                              <Stop offset="0%" stopColor={color} />
                              <Stop offset="100%" stopColor="#100E11" />
                            </LinearGradient>
                          </Defs>
                          <Rect x="0" y="0" width="160" height="160" fill={`url(#lg${i})`} />
                        </Svg>
                        <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" style={{ opacity: 0.4 }}>
                          <Path d="M9 17V5l11-2v12" stroke="#F2E6C2" strokeWidth={1.5} strokeLinecap="round" />
                          <Circle cx={6} cy={17} r={3} fill="#F2E6C2" />
                          <Circle cx={17} cy={15} r={3} fill="#F2E6C2" />
                        </Svg>
                      </>
                    )}
                    <View style={styles.playBtn}>
                      <Svg width={9} height={10} viewBox="0 0 11 13">
                        <Path d="M0 0 L11 6.5 L0 13 Z" fill="#2C0001" />
                      </Svg>
                    </View>
                  </View>
                  <Text style={styles.cardTitle}  numberOfLines={1}>{title}</Text>
                  <Text style={styles.cardArtist} numberOfLines={1}>{artist}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#100E11' },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: H_PAD, paddingTop: 8, paddingBottom: 14,
  },
  backBtn: {
    width: 42, height: 42, borderRadius: 21, flexShrink: 0,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526',
    justifyContent: 'center', alignItems: 'center',
  },
  searchRow: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526',
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontFamily: 'System', fontWeight: '500', fontSize: 14, color: '#F2E6C2' },

  grid:    { paddingHorizontal: H_PAD, paddingBottom: 24 },
  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP },

  card:    { width: CARD_W },
  cover: {
    width: CARD_W, height: CARD_W, borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'center', alignItems: 'center',
  },
  coverImg: { position: 'absolute', top: 0, left: 0, width: CARD_W, height: CARD_W },
  playBtn: {
    position: 'absolute', bottom: 8, right: 8,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#F2B263',
    justifyContent: 'center', alignItems: 'center',
  },
  cardTitle:  { fontFamily: 'System', fontWeight: '600', fontSize: 14, color: '#F2E6C2', marginTop: 10, paddingHorizontal: 4 },
  cardArtist: { fontFamily: 'System', fontSize: 11.5, color: '#8C8884', marginTop: 3, paddingHorizontal: 4 },

  empty: { textAlign: 'center', color: '#8C8884', paddingTop: 60, fontFamily: 'System', fontSize: 14 },
});

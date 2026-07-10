import React from 'react';
import {
  SafeAreaView, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  Svg, Path, Rect, Circle, Line, G, Defs, LinearGradient, Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useTuner } from '../../hooks/useTuner';
import { nearestString, TUNING_PRESETS } from '../../audio/noteUtils';
import { StarBackdrop } from '../../components/common/StarBackdrop';

const STRINGS = [
  { name: 'E', octave: '2' },
  { name: 'A', octave: '2' },
  { name: 'D', octave: '3' },
  { name: 'G', octave: '3' },
  { name: 'B', octave: '3' },
  { name: 'e', octave: '4' },
];

function Headstock({ activeIdx }: { activeIdx: number }) {
  const W = 280, H = 370;
  return (
    <Svg viewBox={`0 0 ${W} ${H}`} width="100%" height={320}>
      <Defs>
        <LinearGradient id="hwood" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#3a1a14" />
          <Stop offset="50%" stopColor="#4d2418" />
          <Stop offset="100%" stopColor="#2a120c" />
        </LinearGradient>
        <LinearGradient id="hneck" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#3d1c14" />
          <Stop offset="100%" stopColor="#2a1410" />
        </LinearGradient>
      </Defs>

      {/* Headstock body */}
      <Path
        d="M70 0 L210 0 L218 14 L228 80 L226 240 L218 280 L195 295 L85 295 L62 280 L54 240 L52 80 L62 14 Z"
        fill="url(#hwood)" stroke="#1a0a08" strokeWidth={1}
      />

      {/* Neck extension */}
      <Rect x={100} y={290} width={80} height={80} fill="url(#hneck)" />
      <Line x1={100} y1={350} x2={180} y2={350} stroke="#c9c9c9" strokeWidth={2} />

      {/* Nut */}
      <Rect x={98} y={288} width={84} height={8} rx={2} fill="#e8e1c8" />

      {/* ALBA star logo */}
      <G transform="translate(140, 30)">
        <Path
          d="M0 -10 L3 -3 L11 -3 L4.5 2 L7 10 L0 5 L-7 10 L-4.5 2 L-11 -3 L-3 -3 Z"
          fill="#F2B263" opacity={0.55}
        />
      </G>
      <SvgText
        x={140} y={60} textAnchor="middle"
        fontWeight="700" fontSize={11}
        fill="#F2B263" opacity={0.7} letterSpacing={2}
      >
        ALBA
      </SvgText>

      {/* Strings */}
      {STRINGS.map((s, i) => {
        const x = 110 + i * 12;
        const isActive = i === activeIdx;
        return (
          <G key={s.name}>
            <Line
              x1={i < 3 ? 80 : 200} y1={90 + (i % 3) * 60}
              x2={x} y2={290}
              stroke={isActive ? '#F2E6C2' : '#9a8e85'}
              strokeWidth={isActive ? 1.8 : 0.9}
              opacity={isActive ? 1 : 0.7}
            />
            <Line
              x1={x} y1={290} x2={x} y2={370}
              stroke={isActive ? '#F2E6C2' : '#9a8e85'}
              strokeWidth={isActive ? 2 : 1}
              opacity={isActive ? 1 : 0.7}
            />
          </G>
        );
      })}

      {/* Left tuning pegs (strings 0,1,2) */}
      {[0, 1, 2].map(i => {
        const cy = 90 + i * 60;
        const isActive = activeIdx === i;
        return (
          <G key={`L${i}`}>
            <Line x1={28} y1={cy} x2={80} y2={cy} stroke="#bfb5a5" strokeWidth={3} strokeLinecap="round" />
            <Circle
              cx={28} cy={cy} r={isActive ? 16 : 14}
              fill={isActive ? '#F2B263' : '#1a1417'}
              stroke={isActive ? '#F2E6C2' : '#5a5450'} strokeWidth={2}
            />
            <G transform={`translate(28, ${cy})`}>
              <Rect x={-3} y={-12} width={6} height={24} rx={2} fill={isActive ? '#2C0001' : '#2a2426'} />
            </G>
          </G>
        );
      })}

      {/* Right tuning pegs (strings 3,4,5) */}
      {[0, 1, 2].map(i => {
        const idx = i + 3;
        const cy = 90 + i * 60;
        const isActive = activeIdx === idx;
        return (
          <G key={`R${i}`}>
            <Line x1={200} y1={cy} x2={252} y2={cy} stroke="#bfb5a5" strokeWidth={3} strokeLinecap="round" />
            <Circle
              cx={252} cy={cy} r={isActive ? 16 : 14}
              fill={isActive ? '#F2B263' : '#1a1417'}
              stroke={isActive ? '#F2E6C2' : '#5a5450'} strokeWidth={2}
            />
            <G transform={`translate(252, ${cy})`}>
              <Rect x={-3} y={-12} width={6} height={24} rx={2} fill={isActive ? '#2C0001' : '#2a2426'} />
            </G>
          </G>
        );
      })}
    </Svg>
  );
}

export function TunerScreen() {
  const nav = useNavigation();
  const { note, cents, frequency, isInTune, error, openSettings } = useTuner();

  const clampedCents = Math.max(-50, Math.min(50, cents));
  const activeIdx = frequency !== null
    ? nearestString(frequency, TUNING_PRESETS[0])
    : 0;

  const inTune = isInTune;
  const flat = clampedCents < -5;
  const tuneColor = inTune ? '#9BD49B' : '#F2B263';
  const status = inTune ? 'afinada' : flat ? 'baja la nota' : 'sube la nota';
  const noteLabel = note ?? (frequency !== null ? '?' : '—');
  const noteTranslateY = -clampedCents * 0.45;
  const needleLeftPct = `${50 + clampedCents}%` as any;

  const activeString = STRINGS[Math.max(0, activeIdx)];

  if (error === 'NEVER_ASK_AGAIN') {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.permContainer}>
          <Text style={styles.permTitle}>Micrófono bloqueado</Text>
          <Text style={styles.permDesc}>
            El acceso al micrófono fue denegado permanentemente. Habilítalo en Ajustes.
          </Text>
          <TouchableOpacity style={styles.permBtn} onPress={openSettings} activeOpacity={0.85}>
            <Text style={styles.permBtnText}>Abrir Ajustes</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (error === 'DENIED') {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.permContainer}>
          <Text style={styles.permTitle}>Permiso requerido</Text>
          <Text style={styles.permDesc}>
            El afinador necesita acceso al micrófono para funcionar.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <StarBackdrop />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()} activeOpacity={0.8}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Path d="M19 12H5M12 19l-7-7 7-7" stroke="#F2E6C2" strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Afina</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Pitch card */}
        <View style={styles.pitchCard}>
          {/* Top row: string label + status */}
          <View style={styles.pitchTopRow}>
            <Text style={styles.stringLabel}>
              cuerda · {activeString.name}{activeString.octave}
            </Text>
            <Text style={[styles.statusText, { color: tuneColor }]}>{status}</Text>
          </View>

          {/* Floating note name */}
          <View style={styles.noteArea}>
            <View style={[styles.noteWrap, { transform: [{ translateY: noteTranslateY }] }]}>
              <Text style={[styles.noteText, { color: tuneColor }]}>{noteLabel}</Text>
            </View>
            <Text style={styles.hzLabel}>
              {frequency !== null ? `${frequency.toFixed(2)} Hz` : '— Hz'}
            </Text>
            <Text style={[styles.centsLabel, { color: tuneColor }]}>
              {clampedCents >= 0 ? '+' : ''}{clampedCents.toFixed(0)}¢
            </Text>
          </View>

          {/* Cents meter */}
          <View style={styles.meterWrap}>
            {/* Ticks */}
            <View style={styles.ticks}>
              {Array.from({ length: 21 }).map((_, i) => {
                const isCenter = i === 10;
                const isMajor = i % 5 === 0;
                return (
                  <View
                    key={i}
                    style={[
                      styles.tick,
                      { height: isCenter ? 26 : isMajor ? 16 : 8 },
                      isCenter && styles.tickCenter,
                    ]}
                  />
                );
              })}
            </View>
            {/* In-tune zone */}
            <View style={styles.inTuneZone} />
            {/* Needle */}
            <View
              style={[
                styles.needle,
                { left: needleLeftPct, backgroundColor: tuneColor,
                  shadowColor: tuneColor },
              ]}
            />
          </View>
          <View style={styles.meterLabels}>
            <Text style={styles.meterLabel}>♭ -50</Text>
            <Text style={styles.meterLabel}>0</Text>
            <Text style={styles.meterLabel}>+50 ♯</Text>
          </View>
        </View>

        {/* String selector */}
        <View style={styles.stringsWrap}>
          <View style={styles.stringsRow}>
            {STRINGS.map((s, i) => {
              const isActive = i === activeIdx;
              return (
                <View
                  key={s.name}
                  style={[
                    styles.stringBtn,
                    isActive && styles.stringBtnActive,
                  ]}
                >
                  <Text style={[styles.stringBtnName, isActive && styles.stringBtnNameActive]}>
                    {s.name}
                  </Text>
                  <Text style={[styles.stringBtnOctave, isActive && styles.stringBtnOctaveActive]}>
                    {s.octave}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.autoHint}>
            toca cualquier cuerda · cambiamos de nota automáticamente
          </Text>
        </View>

        {/* Headstock */}
        <View style={styles.headstockWrap}>
          <Headstock activeIdx={activeIdx} />
        </View>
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
  headerTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 26, color: '#F2E6C2' },

  pitchCard: {
    marginHorizontal: 22, marginTop: 16,
    backgroundColor: '#1A1718', borderRadius: 28, borderWidth: 1, borderColor: '#2A2526',
    paddingHorizontal: 20, paddingTop: 24, paddingBottom: 18,
  },
  pitchTopRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6,
  },
  stringLabel: { fontFamily: 'System', fontSize: 11.5, color: '#8C8884', letterSpacing: 1.2 },
  statusText:  { fontFamily: 'System', fontWeight: '600', fontSize: 12 },

  noteArea: { position: 'relative', height: 130, justifyContent: 'center', alignItems: 'center' },
  noteWrap: { justifyContent: 'center', alignItems: 'center' },
  noteText: { fontFamily: 'System', fontWeight: '700', fontSize: 110, lineHeight: 120 },
  hzLabel: {
    position: 'absolute', right: 0, top: 0,
    fontFamily: 'System', fontWeight: '500', fontSize: 12, color: '#8C8884',
  },
  centsLabel: {
    position: 'absolute', left: 0, top: 0,
    fontFamily: 'System', fontWeight: '600', fontSize: 13,
  },

  meterWrap: {
    position: 'relative', height: 36, marginTop: 6,
    justifyContent: 'center',
  },
  ticks: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  tick: {
    width: 1, backgroundColor: '#5a5450', opacity: 0.7,
  },
  tickCenter: { backgroundColor: '#F2E6C2', opacity: 1 },
  inTuneZone: {
    position: 'absolute', top: 6, bottom: 6,
    left: '47%', right: '47%',
    backgroundColor: 'rgba(155, 212, 155, 0.12)',
    borderRadius: 2, borderWidth: 1, borderColor: 'rgba(155, 212, 155, 0.25)',
  },
  needle: {
    position: 'absolute', top: 0, bottom: 0,
    width: 3, marginLeft: -1.5, borderRadius: 2,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 10,
    elevation: 4,
  },
  meterLabels: {
    flexDirection: 'row', justifyContent: 'space-between', marginTop: 4,
  },
  meterLabel: { fontFamily: 'System', fontSize: 10, color: '#706B68' },

  stringsWrap: { paddingHorizontal: 22, marginTop: 18 },
  stringsRow:  { flexDirection: 'row', gap: 6 },
  stringBtn: {
    flex: 1, height: 50,
    backgroundColor: '#1A1718', borderWidth: 1, borderColor: '#2A2526',
    borderRadius: 16, justifyContent: 'center', alignItems: 'center',
  },
  stringBtnActive: {
    backgroundColor: '#F2B263', borderColor: '#F2B263',
    shadowColor: '#F2B263', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 4,
  },
  stringBtnName: { fontFamily: 'System', fontWeight: '700', fontSize: 18, color: '#F2E6C2' },
  stringBtnNameActive: { color: '#2C0001' },
  stringBtnOctave: { fontFamily: 'System', fontWeight: '500', fontSize: 9, color: '#8C8884', marginTop: -2 },
  stringBtnOctaveActive: { color: 'rgba(44,0,1,0.65)' },

  autoHint: {
    textAlign: 'center', marginTop: 10,
    fontFamily: 'System', fontSize: 11.5, color: '#8C8884', letterSpacing: 0.6,
  },

  headstockWrap: { paddingHorizontal: 60, marginTop: 12 },

  permContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16,
  },
  permTitle: { fontFamily: 'System', fontWeight: '700', fontSize: 20, color: '#F2E6C2', textAlign: 'center' },
  permDesc:  { fontFamily: 'System', fontSize: 14, color: '#8C8884', textAlign: 'center', lineHeight: 20 },
  permBtn: {
    height: 48, paddingHorizontal: 28, backgroundColor: '#731425', borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  permBtnText: { fontFamily: 'System', fontWeight: '700', fontSize: 15, color: '#F2E6C2' },
});

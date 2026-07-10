import React, { useMemo, useState } from 'react';
import {
  NativeModules, PermissionsAndroid, Platform,
  SafeAreaView, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import TrackPlayer from 'react-native-track-player';
import { ViroARSceneNavigator } from '@viro-community/react-viro';
import { GuitarARScene } from '../../components/ar/GuitarARScene';
import { ARErrorBoundary } from '../../components/ar/ARErrorBoundary';
import { FretboardDiagram } from '../../components/learning/FretboardDiagram';
import { usePlayerStore } from '../../store/playerStore';
import { COLORS } from '../../utils/constants';
import type { HomeStackParamList } from '../../types/navigation';
import type { ChordEntry } from '../../types/models';
import type { FretboardData, FingerPosition, BarreData } from '../../types/learningModels';

type Route = RouteProp<HomeStackParamList, 'AR'>;
type PermState = 'pending' | 'granted' | 'denied';

// How many ms before the next chord to show the ghost preview in the AR scene.
const ANTICIPATION_MS = 500;

// ── Viro availability check ──────────────────────────────────────────────────

function isViroAvailable(): boolean {
  return !!(
    NativeModules.VRTMaterialManager &&
    NativeModules.VRTARSceneNavigatorModule
  );
}

// ── frets[] → FretboardData (for the 2D fallback) ───────────────────────────

function fretsToFretboardData(chord: ChordEntry): FretboardData {
  const fingers: FingerPosition[] = chord.frets.map((fret, idx) => ({
    string: 6 - idx,
    fret,
  }));
  const frettedFrets = fingers.filter(f => f.fret > 0).map(f => f.fret);
  const minFret = frettedFrets.length ? Math.min(...frettedFrets) : 0;
  const barreStrings = fingers.filter(f => f.fret === minFret);
  let barre: BarreData | undefined;
  if (minFret > 0 && barreStrings.length >= 2) {
    barre = {
      fret:        minFret,
      from_string: Math.max(...barreStrings.map(f => f.string)),
      to_string:   Math.min(...barreStrings.map(f => f.string)),
    };
  }
  return { chord_name: chord.chord, fingers, barre };
}

// ── Fallback screen (no ARCore) ──────────────────────────────────────────────

function ARFallback({
  chords, activeChordIndex, isPlaying, interpolatedTimeMs, durationMs, onBack,
}: {
  chords:             ChordEntry[];
  activeChordIndex:   number;
  isPlaying:          boolean;
  interpolatedTimeMs: number;
  durationMs:         number;
  onBack:             () => void;
}) {
  const chord          = chords[Math.max(0, activeChordIndex)] ?? chords[0];
  const nextChord      = chords[activeChordIndex + 1]?.chord ?? null;
  const fretboardData  = chord ? fretsToFretboardData(chord) : null;
  const progress       = durationMs > 0
    ? Math.min((interpolatedTimeMs / durationMs) * 100, 100)
    : 0;

  return (
    <SafeAreaView style={styles.fallbackRoot}>
      <TouchableOpacity style={styles.backCircle} onPress={onBack} activeOpacity={0.8}>
        <Text style={styles.backArrow}>{'←'}</Text>
      </TouchableOpacity>

      <Text style={styles.fallbackTitle}>Vista de acordes</Text>
      <Text style={styles.fallbackNote}>
        AR no disponible en este dispositivo.{'\n'}Mostrando diagrama interactivo.
      </Text>

      <ScrollView contentContainerStyle={styles.fallbackContent}>
        {chord && (
          <>
            <View style={styles.chordRow}>
              <Text style={styles.currentChordText}>{chord.chord}</Text>
              {nextChord && (
                <Text style={styles.nextChordText}>{' → '}{nextChord}</Text>
              )}
            </View>
            {fretboardData && <FretboardDiagram data={fretboardData} size={1.4} />}
          </>
        )}
      </ScrollView>

      {/* Progress + play/pause */}
      <View style={styles.fallbackControls}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
        </View>
        <TouchableOpacity
          style={styles.playBtn}
          onPress={() => isPlaying ? TrackPlayer.pause() : TrackPlayer.play()}
          activeOpacity={0.8}
        >
          <Text style={styles.playBtnText}>{isPlaying ? '⏸' : '▶'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ── Main AR screen ───────────────────────────────────────────────────────────

export function ARScreen() {
  const nav        = useNavigation();
  const { params } = useRoute<Route>();
  const { chords } = params;

  const [permState,     setPermState]     = useState<PermState>('pending');
  const [anchored,      setAnchored]      = useState(false);
  const [isFixed,       setIsFixed]       = useState(false);
  const [nudgePending, setNudgePending] = useState<
    {dx:number;dy:number;dz:number;dRotX:number;dRotZ:number;seq:number} | null
  >(null);

  const nudge = (dx: number, dy: number, dz: number, dRotX = 0, dRotZ = 0) =>
    setNudgePending(p => ({ dx, dy, dz, dRotX, dRotZ, seq: (p?.seq ?? 0) + 1 }));

  const activeChordIndex  = usePlayerStore(s => s.activeChordIndex);
  const interpolatedTimeMs = usePlayerStore(s => s.interpolatedTimeMs);
  const durationMs        = usePlayerStore(s => s.durationMs);
  const isPlaying         = usePlayerStore(s => s.isPlaying);

  const activeChord = chords[activeChordIndex]?.chord ?? '';
  const nextChord   = chords[activeChordIndex + 1]?.chord ?? null;

  const progress = durationMs > 0
    ? Math.min((interpolatedTimeMs / durationMs) * 100, 100)
    : 0;

  // Ghost chord index: the next chord if it starts within ANTICIPATION_MS
  const ghostChordIndex = useMemo<number | null>(() => {
    const nextIdx = activeChordIndex + 1;
    if (nextIdx >= chords.length) { return null; }
    const timeUntil = chords[nextIdx].time_ms - interpolatedTimeMs;
    return timeUntil > 0 && timeUntil <= ANTICIPATION_MS ? nextIdx : null;
  }, [activeChordIndex, interpolatedTimeMs, chords]);

  const handlePlayPause = () => {
    isPlaying ? TrackPlayer.pause() : TrackPlayer.play();
  };

  const handleBack = () => {
    TrackPlayer.pause();
    nav.goBack();
  };

  // Camera permission ─────────────────────────────────────────────────────────
  React.useEffect(() => {
    if (Platform.OS !== 'android') { setPermState('granted'); return; }
    PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
      title:          'Permiso de cámara',
      message:        'GuitarAR necesita la cámara para el overlay AR.',
      buttonPositive: 'Permitir',
      buttonNegative: 'Cancelar',
    }).then(r =>
      setPermState(r === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied'),
    );
  }, []);

  if (permState === 'pending') {
    return (
      <View style={styles.center}>
        <Text style={styles.infoText}>Solicitando permiso de cámara…</Text>
      </View>
    );
  }

  if (permState === 'denied') {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.infoText}>
          Permiso de cámara denegado.{'\n'}Actívalo en Ajustes para usar el modo AR.
        </Text>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.8}>
          <Text style={styles.backBtnText}>Volver</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!isViroAvailable()) {
    return (
      <ARFallback
        chords={chords}
        activeChordIndex={activeChordIndex}
        isPlaying={isPlaying}
        interpolatedTimeMs={interpolatedTimeMs}
        durationMs={durationMs}
        onBack={handleBack}
      />
    );
  }

  // ── AR mode ─────────────────────────────────────────────────────────────────

  return (
    <ARErrorBoundary onBack={handleBack}>
      <View style={styles.root}>
        <ViroARSceneNavigator
          style={StyleSheet.absoluteFill}
          initialScene={{ scene: GuitarARScene as any }}
          autofocus
          viroAppProps={{
            chords,
            activeChordIndex,
            ghostChordIndex,
            isFixed,
            onAnchored:  () => setAnchored(true),
            nudgePending,
          }}
        />

        {/* Crosshair — shows until the fretboard node is placed */}
        {!anchored && (
          <View style={styles.crosshairWrap} pointerEvents="none">
            <View style={styles.crosshairH} />
            <View style={styles.crosshairV} />
          </View>
        )}

        {/* HUD — all 2D React Native components rendered on top of the scene */}
        <SafeAreaView style={styles.overlay} pointerEvents="box-none">

          {/* Top bar: back button */}
          <TouchableOpacity
            style={styles.backCircle}
            onPress={handleBack}
            activeOpacity={0.8}
          >
            <Text style={styles.backArrow}>{'←'}</Text>
          </TouchableOpacity>

          {/* Bottom HUD */}
          <View style={styles.bottomHUD} pointerEvents="box-none">

            {/* Chord names row: current → next */}
            <View style={styles.chordRow} pointerEvents="none">
              <Text style={styles.currentChordText}>
                {activeChord || '—'}
              </Text>
              {nextChord && (
                <Text style={styles.nextChordText}>
                  {' → '}{nextChord}
                </Text>
              )}
            </View>

            {/* Nudge grid — only shown while the node can still be repositioned */}
            {anchored && !isFixed && (
              <View style={styles.nudgeGrid} pointerEvents="box-none">

                {/* Row 1: translation */}
                <View style={styles.nudgeRow}>
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(-0.02, 0, 0)}>
                    <Text style={styles.nudgeBtnText}>{'◂'}</Text>
                  </TouchableOpacity>
                  <View style={styles.nudgeYCol}>
                    <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0.02, 0)}>
                      <Text style={styles.nudgeBtnText}>{'▴'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, -0.02, 0)}>
                      <Text style={styles.nudgeBtnText}>{'▾'}</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0.02, 0, 0)}>
                    <Text style={styles.nudgeBtnText}>{'▸'}</Text>
                  </TouchableOpacity>
                  <View style={styles.nudgeSep} />
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0, 0.03)}>
                    <Text style={styles.nudgeBtnText}>{'⊕'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0, -0.03)}>
                    <Text style={styles.nudgeBtnText}>{'⊖'}</Text>
                  </TouchableOpacity>
                </View>

                {/* Row 2: rotation (X = inclinar, Z = rodar; Y = gesto dos dedos) */}
                <View style={styles.nudgeRow}>
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0, 0, -10, 0)}>
                    <Text style={styles.nudgeBtnText}>{'↗'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0, 0, 10, 0)}>
                    <Text style={styles.nudgeBtnText}>{'↙'}</Text>
                  </TouchableOpacity>
                  <Text style={styles.nudgeLabel}>Inclinar</Text>
                  <View style={styles.nudgeSep} />
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0, 0, 0, -10)}>
                    <Text style={styles.nudgeBtnText}>{'↺'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.nudgeBtn} onPress={() => nudge(0, 0, 0, 0, 10)}>
                    <Text style={styles.nudgeBtnText}>{'↻'}</Text>
                  </TouchableOpacity>
                  <Text style={styles.nudgeLabel}>Rodar</Text>
                </View>

                <Text style={styles.nudgeHint}>Mover: ← ↑ → ↓ · cerca/lejos: ⊕⊖ · Y: 2 dedos</Text>
              </View>
            )}

            {/* Song progress bar */}
            <View style={styles.progressTrack} pointerEvents="none">
              <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
            </View>

            {/* Controls row: play/pause + placement state button */}
            <View style={styles.actionsRow} pointerEvents="box-none">
              <TouchableOpacity
                style={styles.playBtn}
                onPress={handlePlayPause}
                activeOpacity={0.8}
              >
                <Text style={styles.playBtnText}>{isPlaying ? '⏸' : '▶'}</Text>
              </TouchableOpacity>

              {!anchored ? (
                // Hint while the user hasn't placed the node yet
                <Text style={styles.hintInline} numberOfLines={2}>
                  Apunta al mástil de tu guitarra y toca la pantalla para colocar la guía
                </Text>
              ) : !isFixed ? (
                <TouchableOpacity
                  style={styles.controlBtn}
                  onPress={() => setIsFixed(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.controlBtnText}>Fijar posición</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.controlBtnSecondary}
                  onPress={() => setIsFixed(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.controlBtnText}>Reajustar</Text>
                </TouchableOpacity>
              )}
            </View>

          </View>
        </SafeAreaView>
      </View>
    </ARErrorBoundary>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },

  center: {
    flex: 1, backgroundColor: COLORS.bg,
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },

  // ── Fallback ────────────────────────────────────────────────────────────────
  fallbackRoot:     { flex: 1, backgroundColor: COLORS.bg, padding: 16 },
  fallbackTitle:    {
    color: COLORS.gold, fontSize: 20, fontWeight: '700',
    textAlign: 'center', marginTop: 12, marginBottom: 4,
  },
  fallbackNote:     {
    color: COLORS.cream, fontSize: 13, textAlign: 'center',
    opacity: 0.7, marginBottom: 24, lineHeight: 19,
  },
  fallbackContent:  { alignItems: 'center', paddingBottom: 32 },
  fallbackControls: { padding: 16, gap: 12, alignItems: 'center' },

  // ── AR overlay ──────────────────────────────────────────────────────────────
  overlay: { ...StyleSheet.absoluteFillObject, padding: 16 },

  backCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(16,14,17,0.75)',
    borderWidth: 1, borderColor: 'rgba(242,230,194,0.25)',
    justifyContent: 'center', alignItems: 'center',
    alignSelf: 'flex-start',
  },
  backArrow: { color: COLORS.cream, fontSize: 20 },

  // Bottom HUD container — docked to the bottom of the overlay SafeAreaView
  bottomHUD: {
    marginTop: 'auto',
    backgroundColor: 'rgba(16,14,17,0.82)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(242,230,194,0.15)',
    padding: 16,
    gap: 10,
  },

  // Chord names
  chordRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  currentChordText: {
    color: COLORS.gold, fontSize: 42, fontWeight: '700', lineHeight: 48,
  },
  nextChordText: {
    color: COLORS.cream, fontSize: 22, fontWeight: '600', opacity: 0.7,
  },

  // Progress bar
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(242,230,194,0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.gold,
    borderRadius: 2,
  },

  // Nudge grid
  nudgeGrid: { gap: 4 },
  nudgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nudgeYCol: { gap: 4 },
  nudgeSep: { width: 1, height: 36, backgroundColor: 'rgba(242,230,194,0.2)' },
  nudgeBtn: {
    width: 36, height: 36, borderRadius: 8,
    backgroundColor: 'rgba(242,178,99,0.12)',
    borderWidth: 1, borderColor: 'rgba(242,178,99,0.4)',
    justifyContent: 'center', alignItems: 'center',
  },
  nudgeBtnText: { color: COLORS.gold, fontSize: 16, fontWeight: '700' },
  nudgeLabel: {
    color: COLORS.cream, fontSize: 10, opacity: 0.6,
    alignSelf: 'center', marginHorizontal: 2,
  },
  nudgeHint: {
    color: COLORS.cream, fontSize: 10, opacity: 0.5,
    textAlign: 'center',
  },

  // Actions row: play/pause + hint/fix button
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(242,178,99,0.15)',
    borderWidth: 1, borderColor: COLORS.gold,
    justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  playBtnText: { color: COLORS.gold, fontSize: 18 },

  hintInline: {
    color: COLORS.cream, fontSize: 12, lineHeight: 16,
    opacity: 0.7, flex: 1,
  },

  controlBtn: {
    flex: 1,
    backgroundColor: 'rgba(16,14,17,0.8)',
    borderRadius: 22, paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.gold,
  },
  controlBtnSecondary: {
    flex: 1,
    backgroundColor: 'rgba(16,14,17,0.8)',
    borderRadius: 22, paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(242,230,194,0.35)',
  },
  controlBtnText: { color: COLORS.gold, fontWeight: '700', fontSize: 14 },

  // Crosshair
  crosshairWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center', alignItems: 'center',
  },
  crosshairH: {
    position: 'absolute', width: 32, height: 2,
    backgroundColor: 'rgba(242,230,194,0.8)',
  },
  crosshairV: {
    position: 'absolute', width: 2, height: 32,
    backgroundColor: 'rgba(242,230,194,0.8)',
  },

  // Status messages
  infoText: {
    color: COLORS.cream, fontSize: 16,
    textAlign: 'center', lineHeight: 24, marginBottom: 24,
  },
  backBtn: {
    backgroundColor: COLORS.blood, borderRadius: 12,
    paddingHorizontal: 28, paddingVertical: 12,
  },
  backBtnText: { color: COLORS.onBlood, fontWeight: '700', fontSize: 15 },
});

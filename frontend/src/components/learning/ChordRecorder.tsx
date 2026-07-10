import React, { useEffect, useRef } from 'react';
import {
  Animated,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useChordValidation } from '../../hooks/useChordValidation';

interface Props {
  lessonSlug: string;
  expectedChord: string;
  onCorrect: () => void;
}

function WaveBar({ delay }: { delay: number }) {
  const anim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 300, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  return (
    <Animated.View
      style={[
        styles.waveBar,
        { transform: [{ scaleY: anim }] },
      ]}
    />
  );
}

export function ChordRecorder({ lessonSlug, expectedChord, onCorrect }: Props) {
  const {
    state,
    detectedChord,
    message,
    attempts,
    maxAttempts,
    startRecording,
    reset,
  } = useChordValidation(lessonSlug, expectedChord);

  // Fire onCorrect callback once when state turns correct
  const calledCorrect = useRef(false);
  useEffect(() => {
    if (state === 'correct' && !calledCorrect.current) {
      calledCorrect.current = true;
      // Small delay for the user to see the success state
      const t = setTimeout(onCorrect, 1200);
      return () => clearTimeout(t);
    }
  }, [state, onCorrect]);

  if (state === 'idle' || state === 'error') {
    return (
      <View style={styles.container}>
        {state === 'error' && (
          <Text style={styles.errorText}>{message || 'Error. Inténtalo de nuevo.'}</Text>
        )}
        <TouchableOpacity style={styles.recordBtn} onPress={startRecording} activeOpacity={0.85}>
          <Text style={styles.recordBtnText}>Escuchar mi acorde</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (state === 'recording') {
    return (
      <View style={styles.container}>
        <View style={styles.waveContainer}>
          <WaveBar delay={0} />
          <WaveBar delay={100} />
          <WaveBar delay={200} />
          <WaveBar delay={100} />
          <WaveBar delay={0} />
        </View>
        <View style={[styles.recordBtn, styles.recordBtnDisabled]}>
          <Text style={styles.recordBtnText}>Escuchando... 2s</Text>
        </View>
      </View>
    );
  }

  if (state === 'analyzing') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#F2B263" />
        <Text style={styles.analyzingText}>Analizando...</Text>
      </View>
    );
  }

  if (state === 'correct') {
    return (
      <View style={styles.container}>
        <View style={styles.resultRow}>
          <View style={[styles.resultIcon, styles.resultIconSuccess]}>
            <Text style={styles.resultIconText}>✓</Text>
          </View>
          <Text style={styles.successText}>{message}</Text>
        </View>
      </View>
    );
  }

  // incorrect state
  return (
    <View style={styles.container}>
      <View style={styles.resultRow}>
        <View style={[styles.resultIcon, styles.resultIconError]}>
          <Text style={styles.resultIconText}>✗</Text>
        </View>
        <Text style={styles.errorText}>
          {detectedChord
            ? `Detecté ${detectedChord}. Sigue practicando.`
            : message}
        </Text>
      </View>
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={styles.retryBtn}
          onPress={reset}
          activeOpacity={0.85}
        >
          <Text style={styles.retryBtnText}>Intentar de nuevo</Text>
        </TouchableOpacity>
        {attempts >= maxAttempts && (
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={onCorrect}
            activeOpacity={0.85}
          >
            <Text style={styles.skipBtnText}>Saltar por ahora</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 8,
  },

  recordBtn: {
    backgroundColor: '#731425',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 20,
    minWidth: 220,
    alignItems: 'center',
    shadowColor: '#731425',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  recordBtnDisabled: {
    opacity: 0.7,
  },
  recordBtnText: {
    fontFamily: 'System',
    fontWeight: '700',
    fontSize: 16,
    color: '#F2E6C2',
  },

  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
  },
  waveBar: {
    width: 5,
    height: 32,
    backgroundColor: '#F2B263',
    borderRadius: 3,
  },

  analyzingText: {
    fontFamily: 'System',
    fontSize: 14,
    color: '#8C8884',
    marginTop: 8,
  },

  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
  },
  resultIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  resultIconSuccess: { backgroundColor: '#9BD49B' },
  resultIconError:   { backgroundColor: '#E05252' },
  resultIconText: {
    fontFamily: 'System',
    fontWeight: '700',
    fontSize: 18,
    color: '#F2E6C2',
  },

  successText: {
    fontFamily: 'System',
    fontSize: 14,
    color: '#9BD49B',
    flex: 1,
    lineHeight: 20,
  },
  errorText: {
    fontFamily: 'System',
    fontSize: 14,
    color: '#E05252',
    flex: 1,
    lineHeight: 20,
  },

  btnRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  retryBtn: {
    backgroundColor: '#731425',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 16,
    alignItems: 'center',
  },
  retryBtnText: {
    fontFamily: 'System',
    fontWeight: '600',
    fontSize: 14,
    color: '#F2E6C2',
  },
  skipBtn: {
    borderWidth: 1,
    borderColor: '#2A2526',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 16,
    alignItems: 'center',
  },
  skipBtnText: {
    fontFamily: 'System',
    fontWeight: '500',
    fontSize: 14,
    color: '#8C8884',
  },
});

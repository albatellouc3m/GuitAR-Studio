import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Svg, Path, Rect } from 'react-native-svg';
import type { LevelWithProgress } from '../../types/learningModels';

type LevelStatus = LevelWithProgress['status'];

interface Props {
  level: LevelWithProgress;
  index: number;
  isLeft: boolean;
  onPress: () => void;
}

const STATUS_COLORS: Record<LevelStatus, { bg: string; fg: string }> = {
  completed:   { bg: '#F2B263', fg: '#2C0001' },
  in_progress: { bg: '#731425', fg: '#F2E6C2' },
  not_started: { bg: '#1A1718', fg: '#C0B5B3' },
  locked:      { bg: '#1A1718', fg: '#5a5450' },
};

function StatusIcon({ status }: { status: LevelStatus }) {
  if (status === 'completed') {
    return (
      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
        <Path
          d="M5 12l5 5L20 7"
          stroke="#2C0001"
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (status === 'in_progress') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="#F2E6C2">
        <Path d="M8 5v14l11-7z" />
      </Svg>
    );
  }

  if (status === 'not_started') {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2 L14 9 L21 9 L15.5 13.5 L17.5 21 L12 16.5 L6.5 21 L8.5 13.5 L3 9 L10 9 Z"
          fill="#C0B5B3"
        />
      </Svg>
    );
  }

  // locked
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Rect x={5} y={11} width={14} height={10} rx={2} stroke="#5a5450" strokeWidth={2.4} />
      <Path d="M8 11V7a4 4 0 1 1 8 0v4" stroke="#5a5450" strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function LevelNode({ level, index, isLeft, onPress }: Props) {
  const { status } = level;
  const colors = STATUS_COLORS[status];
  const isLocked = status === 'locked';
  const isInProgress = status === 'in_progress';
  const pulseAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (!isInProgress) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.5, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isInProgress, pulseAnim]);

  const progressText =
    level.total_lessons > 0
      ? `${level.completed_lessons}/${level.total_lessons}`
      : undefined;

  const labelBlock = (
    <View style={{ flex: 1, alignItems: isLeft ? 'flex-start' : 'flex-end' }}>
      <Text style={[styles.nodeLabel, isLocked && styles.nodeLabelLocked]}>
        {level.title}
      </Text>
      {isInProgress && (
        <Text style={styles.nodeSub}>continúa aquí</Text>
      )}
      {progressText && !isInProgress && (
        <Text style={styles.nodeSub}>{progressText}</Text>
      )}
    </View>
  );

  const dotBlock = (
    <View
      style={[
        styles.nodeDot,
        {
          backgroundColor: colors.bg,
          borderStyle: status === 'not_started' ? 'dashed' : 'solid',
          borderWidth: status === 'not_started' ? 2 : 0,
          borderColor: '#5a5450',
          opacity: isLocked ? 0.4 : 1,
        },
      ]}
    >
      {isInProgress && (
        <Animated.View style={[styles.nodePulse, { opacity: pulseAnim }]} />
      )}
      <StatusIcon status={status} />
    </View>
  );

  return (
    <TouchableOpacity
      style={[styles.nodeRow, isLeft ? styles.nodeLeft : styles.nodeRight]}
      onPress={isLocked ? undefined : onPress}
      activeOpacity={isLocked ? 1 : 0.8}
    >
      <View style={isLeft ? styles.nodeContentL : styles.nodeContentR}>
        {isLeft ? (
          <>
            {dotBlock}
            {labelBlock}
          </>
        ) : (
          <>
            {labelBlock}
            {dotBlock}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  nodeRow:      { marginBottom: 18 },
  nodeLeft:     { alignItems: 'flex-start' },
  nodeRight:    { alignItems: 'flex-end' },
  nodeContentL: { flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '85%' },
  nodeContentR: { flexDirection: 'row-reverse', alignItems: 'center', gap: 14, maxWidth: '85%' },
  nodeDot: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    position: 'relative',
  },
  nodePulse: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: '#F2B263',
    top: -10,
    left: -10,
  },
  nodeLabel: {
    fontFamily: 'System',
    fontWeight: '600',
    fontSize: 15,
    color: '#F2E6C2',
  },
  nodeLabelLocked: { color: '#5a5450' },
  nodeSub: {
    fontFamily: 'System',
    fontSize: 11.5,
    color: '#8C8884',
    marginTop: 2,
  },
});

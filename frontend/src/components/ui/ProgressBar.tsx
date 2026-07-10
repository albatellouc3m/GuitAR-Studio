import React from 'react';
import { View, StyleSheet } from 'react-native';

interface Props {
  progress: number; // 0–100
  height?: number;
  color?: string;
}

export function ProgressBar({ progress, height = 8, color = '#F2B263' }: Props) {
  const pct = Math.min(100, Math.max(0, progress));
  return (
    <View style={[styles.track, { height }]}>
      <View style={[styles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.20)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Svg, Path } from 'react-native-svg';

interface Props {
  title: string;
  lessonNumber: number;
  totalLessons: number;
  onBack: () => void;
}

export function LessonHeader({ title, lessonNumber, totalLessons, onBack }: Props) {
  return (
    <View style={styles.row}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path
            d="M19 12H5M11 6l-6 6 6 6"
            stroke="#C0B5B3"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </TouchableOpacity>

      <Text style={styles.title} numberOfLines={1}>{title}</Text>

      <View style={styles.counter}>
        <Text style={styles.counterText}>
          {lessonNumber} / {totalLessons}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1A1718',
    borderWidth: 1,
    borderColor: '#2A2526',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  title: {
    flex: 1,
    fontFamily: 'System',
    fontWeight: '700',
    fontSize: 17,
    color: '#F2E6C2',
    textAlign: 'center',
  },
  counter: {
    flexShrink: 0,
    minWidth: 38,
    alignItems: 'flex-end',
  },
  counterText: {
    fontFamily: 'System',
    fontSize: 13,
    color: '#8C8884',
    fontWeight: '500',
  },
});

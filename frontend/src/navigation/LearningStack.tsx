import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LearningPathScreen } from '../screens/learning/LearningPathScreen';
import { LessonScreen } from '../screens/learning/LessonScreen';
import { TunerScreen } from '../screens/learning/TunerScreen';
import { TabViewerScreen } from '../screens/tabviewer/TabViewerScreen';
import { ARScreen } from '../screens/ar/ARScreen';
import type { LearningStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<LearningStackParamList>();

export function LearningStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#100E11' } }}>
      <Stack.Screen name="LearningPath" component={LearningPathScreen} />
      <Stack.Screen name="Lesson"       component={LessonScreen} />
      <Stack.Screen name="Tuner"        component={TunerScreen} />
      <Stack.Screen name="TabViewer"    component={TabViewerScreen} />
      <Stack.Screen name="AR"          component={ARScreen} />
    </Stack.Navigator>
  );
}

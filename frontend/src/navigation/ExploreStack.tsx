import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AnalyzerScreen } from '../screens/explore/AnalyzerScreen';
import { AnalysisStatusScreen } from '../screens/home/AnalysisStatusScreen';
import { TabViewerScreen } from '../screens/tabviewer/TabViewerScreen';
import { ARScreen } from '../screens/ar/ARScreen';
import type { ExploreStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<ExploreStackParamList>();

export function ExploreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#100E11' } }}>
      <Stack.Screen name="Analyzer"       component={AnalyzerScreen} />
      <Stack.Screen name="AnalysisStatus" component={AnalysisStatusScreen} />
      <Stack.Screen name="TabViewer"      component={TabViewerScreen} />
      <Stack.Screen name="AR"            component={ARScreen} />
    </Stack.Navigator>
  );
}

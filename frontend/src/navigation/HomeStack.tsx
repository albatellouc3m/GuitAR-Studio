import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/home/HomeScreen';
import { LibraryScreen } from '../screens/home/LibraryScreen';
import { AnalysisStatusScreen } from '../screens/home/AnalysisStatusScreen';
import { TabViewerScreen } from '../screens/tabviewer/TabViewerScreen';
import { TunerScreen } from '../screens/learning/TunerScreen';
import { ARScreen } from '../screens/ar/ARScreen';
import type { HomeStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#100E11' } }}>
      <Stack.Screen name="Home"           component={HomeScreen} />
      <Stack.Screen name="Library"        component={LibraryScreen} />
      <Stack.Screen name="Tuner"          component={TunerScreen} />
      <Stack.Screen name="AnalysisStatus" component={AnalysisStatusScreen} />
      <Stack.Screen name="TabViewer"      component={TabViewerScreen} />
      <Stack.Screen name="AR"            component={ARScreen} />
    </Stack.Navigator>
  );
}

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeStack } from './HomeStack';
import { ExploreStack } from './ExploreStack';
import { LearningStack } from './LearningStack';
import { ProfileStack } from './ProfileStack';
import HomeIcon from '../assets/images/home.svg';
import GuitarIcon from '../assets/images/guitarBLANCA.svg';
import MusicIcon from '../assets/images/notamusicaBLANCA.svg';
import PerfilIcon from '../assets/images/perfilBLANCO.svg';
import type { MainTabParamList } from '../types/navigation';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabConfig = { label: string; Icon: React.FC<{ width: number; height: number }>; left: boolean };

const TAB_CONFIG: Record<string, TabConfig> = {
  HomeTab:     { label: 'Home',      Icon: HomeIcon as any,   left: true  },
  LearningTab: { label: 'Aprende',   Icon: GuitarIcon as any, left: true  },
  ExploreTab:  { label: 'Canciones', Icon: MusicIcon as any,  left: false },
  ProfileTab:  { label: 'Perfil',    Icon: PerfilIcon as any, left: false },
};

const BUBBLE_LEFT: object  = { borderTopLeftRadius: 10, borderTopRightRadius: 0,  borderBottomLeftRadius: 10, borderBottomRightRadius: 15 };
const BUBBLE_RIGHT: object = { borderTopLeftRadius: 0,  borderTopRightRadius: 10, borderBottomLeftRadius: 15, borderBottomRightRadius: 10 };

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
        tabBarButton: (props) => {
          const focused = props.accessibilityState?.selected ?? false;
          const cfg = TAB_CONFIG[route.name];
          if (!cfg) return null;
          const { label, Icon, left } = cfg;
          const bubbleRadius = left ? BUBBLE_LEFT : BUBBLE_RIGHT;

          return (
            <TouchableOpacity
              style={styles.tabItem}
              onPress={props.onPress as any}
              activeOpacity={0.7}
            >
              {focused ? (
                <View style={[styles.bubble, bubbleRadius]}>
                  <Text style={styles.bubbleLabel}>{label}</Text>
                </View>
              ) : (
                <Icon width={24} height={24} />
              )}
            </TouchableOpacity>
          );
        },
      })}
    >
      <Tab.Screen name="HomeTab"     component={HomeStack} />
      <Tab.Screen name="LearningTab" component={LearningStack} />
      <Tab.Screen name="ExploreTab"  component={ExploreStack} />
      <Tab.Screen name="ProfileTab"  component={ProfileStack} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#363636',
    borderTopWidth: 0,
    height: 68,
    paddingHorizontal: 12,
    paddingBottom: 10,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: 50,
  },
  bubble: {
    backgroundColor: '#731425',
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bubbleLabel: {
    fontFamily: 'System',
    fontWeight: '600',
    fontSize: 13,
    color: '#F2F2F2',
  },
});

export interface ExpoProjectFile {
  path: string;
  label: string;
  language: 'json' | 'tsx' | 'ts';
  code: string;
}

export const EXPO_SDK58_FILES: ExpoProjectFile[] = [
  {
    path: 'package.json',
    label: 'package.json',
    language: 'json',
    code: `{
  "name": "kova-expense-tracker",
  "version": "1.0.0",
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web"
  },
  "dependencies": {
    "expo": "~58.0.0",
    "expo-blur": "~18.0.0",
    "expo-haptics": "~18.0.0",
    "expo-router": "~8.0.0",
    "expo-sqlite": "~19.0.0",
    "expo-status-bar": "~6.0.0",
    "lucide-react-native": "^0.546.0",
    "react": "19.0.1",
    "react-native": "0.82.0",
    "react-native-gesture-handler": "~2.26.0",
    "react-native-reanimated": "~4.0.0",
    "react-native-safe-area-context": "~5.4.0",
    "react-native-svg": "~16.0.0"
  }
}`,
  },
  {
    path: 'app.json',
    label: 'app.json',
    language: 'json',
    code: `{
  "expo": {
    "name": "Kova",
    "slug": "kova-expense-tracker",
    "version": "1.0.0",
    "scheme": "kova",
    "orientation": "portrait",
    "userInterfaceStyle": "automatic",
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.kova.expensetracker"
    },
    "android": {
      "adaptiveIcon": {
        "backgroundColor": "#090A0E"
      },
      "package": "com.kova.expensetracker"
    },
    "plugins": [
      "expo-router",
      "expo-sqlite"
    ]
  }
}`,
  },
  {
    path: 'components/HapticButton.tsx',
    label: 'components/HapticButton.tsx',
    language: 'tsx',
    code: `import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

export type HapticType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error';

interface HapticButtonProps extends PressableProps {
  haptic?: HapticType;
  hapticsEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function fireHaptic(type: HapticType = 'light', enabled = true) {
  if (!enabled) return;
  switch (type) {
    case 'selection':
      Haptics.selectionAsync();
      break;
    case 'light':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'medium':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'heavy':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      break;
    case 'success':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'warning':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
    case 'error':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      break;
  }
}

export function HapticButton({
  haptic = 'light',
  hapticsEnabled = true,
  onPressIn,
  style,
  children,
  ...rest
}: HapticButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPressIn={(e) => {
        scale.value = withSpring(0.95, { damping: 18, stiffness: 380 });
        fireHaptic(haptic, hapticsEnabled);
        onPressIn?.(e);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 340 });
      }}
      style={[animatedStyle, style]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}`,
  },
  {
    path: 'components/FloatingNativeTabBar.tsx',
    label: 'components/FloatingNativeTabBar.tsx',
    language: 'tsx',
    code: `import React from 'react';
import { Platform, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BarChart3,
  LayoutGrid,
  ListOrdered,
  PiggyBank,
  Plus,
  Settings,
} from 'lucide-react-native';
import { HapticButton } from './HapticButton';

const ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  index: LayoutGrid,
  activity: ListOrdered,
  budgets: PiggyBank,
  analytics: BarChart3,
  settings: Settings,
};

export function FloatingNativeTabBar({
  state,
  descriptors,
  navigation,
  onQuickAdd,
}: BottomTabBarProps & { onQuickAdd: () => void }) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(16, insets.bottom + 8) }]}
    >
      <BlurView
        intensity={isDark ? 65 : 85}
        tint={isDark ? 'dark' : 'light'}
        style={[
          styles.dock,
          {
            backgroundColor: isDark
              ? 'rgba(19, 21, 27, 0.84)'
              : 'rgba(255, 255, 255, 0.86)',
            borderColor: isDark
              ? 'rgba(255, 255, 255, 0.12)'
              : 'rgba(15, 23, 42, 0.08)',
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const isFocused = state.index === index;
          const Icon = ICONS[route.name] ?? LayoutGrid;
          const tint = isFocused
            ? isDark
              ? '#10B981'
              : '#059669'
            : isDark
            ? '#94A3B8'
            : '#64748B';

          return (
            <HapticButton
              key={route.key}
              haptic={isFocused ? 'light' : 'selection'}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              style={[
                styles.tabItem,
                isFocused && {
                  backgroundColor: isDark
                    ? 'rgba(16, 185, 129, 0.14)'
                    : 'rgba(5, 150, 105, 0.1)',
                },
              ]}
            >
              <Icon size={20} color={tint} strokeWidth={isFocused ? 2.4 : 1.9} />
              <Text style={[styles.tabLabel, { color: tint }]} numberOfLines={1}>
                {label}
              </Text>
            </HapticButton>
          );
        })}
      </BlurView>

      <HapticButton
        haptic="medium"
        onPress={onQuickAdd}
        style={[
          styles.fab,
          { backgroundColor: isDark ? '#10B981' : '#0F172A' },
        ]}
      >
        <Plus size={24} color={isDark ? '#090A0E' : '#FFFFFF'} strokeWidth={2.4} />
      </HapticButton>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 5,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.16,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
      },
      android: { elevation: 8 },
    }),
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 22,
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});`,
  },
  {
    path: 'app/(tabs)/_layout.tsx',
    label: 'app/(tabs)/_layout.tsx',
    language: 'tsx',
    code: `import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { FloatingNativeTabBar } from '../../components/FloatingNativeTabBar';
import { AddTransactionSheet } from '../../components/AddTransactionSheet';

export default function TabsLayout() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <FloatingNativeTabBar
            {...props}
            onQuickAdd={() => setSheetOpen(true)}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: 'Overview' }} />
        <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
        <Tabs.Screen name="budgets" options={{ title: 'Budgets' }} />
        <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>

      <AddTransactionSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
}`,
  },
  {
    path: 'theme/colors.ts',
    label: 'theme/colors.ts',
    language: 'ts',
    code: `export const ThemePalette = {
  light: {
    background: '#F7F8FA',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F9',
    text: '#0F172A',
    textMuted: '#64748B',
    border: 'rgba(15, 23, 42, 0.08)',
    accent: '#059669',
    danger: '#DC2626',
    warning: '#D97706',
  },
  dark: {
    background: '#090A0E',
    surface: '#13151B',
    surfaceMuted: '#1B1E27',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    border: 'rgba(255, 255, 255, 0.09)',
    accent: '#10B981',
    danger: '#F43F5E',
    warning: '#FBBF24',
  },
} as const;`,
  },
];

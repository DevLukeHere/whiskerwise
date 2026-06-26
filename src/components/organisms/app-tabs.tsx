import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform, useColorScheme } from 'react-native';

import { Colors } from '@/theme';

// iOS uses native SF Symbols; Android keeps template PNGs (no SF Symbols there).
// Swap the Android `src` for a Material `drawable` once those resources exist.
const homeIcon = Platform.select({
  ios: { sf: 'house' as const },
  default: {
    src: require('@/assets/images/tabIcons/home.png'),
    renderingMode: 'template' as const,
  },
});

const exploreIcon = Platform.select({
  ios: { sf: 'safari' as const },
  default: {
    src: require('@/assets/images/tabIcons/explore.png'),
    renderingMode: 'template' as const,
  },
});

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon {...homeIcon} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon {...exploreIcon} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import {
  radius,
  spacing,
  type,
  type CockpitAlertState,
  type NavTab,
  type Theme,
} from '../theme';

interface BottomNavProps {
  theme: Theme;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  alertState: CockpitAlertState;
  bottomInset: number;
}

export function BottomNav({
  theme,
  activeTab,
  onSelectTab,
  alertState,
  bottomInset,
}: BottomNavProps) {
  const isCritical = alertState === 'critical';

  const tabs: { id: NavTab; label: string; icon: IconName }[] = [
    { id: 'survie', label: 'SURVIE', icon: isCritical ? 'alert' : 'compass-outline' },
    { id: 'paquetage', label: 'PAQUETAGE', icon: 'format-list-checks' },
    { id: 'audio', label: 'AUDIO', icon: 'music-note' },
    { id: 'star-cmd', label: 'STAR CMD', icon: 'satellite-variant' },
  ];

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Navigation principale"
      style={[
        styles.nav,
        {
          backgroundColor: theme.surfaceContainer,
          borderTopColor: theme.outline,
          paddingBottom: bottomInset + spacing.sm,
        },
      ]}
    >
      <View style={styles.inner}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const useErrorAccent = tab.id === 'survie' && isCritical;

          let backgroundColor = 'transparent';
          let borderColor = 'transparent';
          let foreground = theme.onSurfaceVariant;

          if (isActive && useErrorAccent) {
            backgroundColor = theme.errorContainer;
            borderColor = theme.error;
            foreground = theme.onErrorContainer;
          } else if (isActive) {
            backgroundColor = theme.primaryContainer;
            borderColor = theme.primary;
            foreground = theme.onPrimaryContainer;
          } else if (useErrorAccent) {
            foreground = theme.error;
          }

          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              onPress={() => onSelectTab(tab.id)}
              style={({ pressed }) => [
                styles.tab,
                {
                  backgroundColor,
                  borderColor,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Icon name={tab.icon} size={20} color={foreground} />
              <Text style={[type.labelSm, { color: foreground }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  inner: {
    flexDirection: 'row',
    gap: spacing.sm,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  tab: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.base,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
  },
});

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import {
  radius,
  spacing,
  tabularNums,
  type,
  type CockpitAlertState,
  type DisplayMode,
  type Theme,
} from '../theme';

interface GlobalHeaderProps {
  theme: Theme;
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  alertState: CockpitAlertState;
  latencySec: string;
  online?: boolean;
  topInset: number;
}

const MODES: { id: DisplayMode; label: string; icon: IconName }[] = [
  { id: 'dark', label: 'SOMBRE', icon: 'weather-night' },
  { id: 'light', label: 'LIGHT', icon: 'white-balance-sunny' },
  { id: 'low-load', label: 'ÉPURÉ', icon: 'eye-off-outline' },
];

export function GlobalHeader({
  theme,
  displayMode,
  onChangeDisplayMode,
  alertState,
  latencySec,
  online = true,
  topInset,
}: GlobalHeaderProps) {
  const isCritical = alertState === 'critical';
  const linkLabel = online ? latencySec : 'HORS LIGNE';
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const batteryLevel = isCritical ? '78%' : '89%';
  const batteryIcon: IconName = isCritical ? 'battery-medium' : 'battery-high';

  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: topInset + spacing.sm,
          backgroundColor: theme.surfaceContainer,
          borderBottomColor: theme.outline,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.leftGroup}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isCritical ? theme.error : theme.success },
            ]}
          />
          <Text style={[type.labelLg, { color: theme.onSurface }]}>SOLVIA</Text>
          <View
            style={[
              styles.satBadge,
              {
                backgroundColor: theme.primaryContainer,
                borderColor: theme.primary,
              },
            ]}
          >
            <Text style={[type.monoSm, tabularNums, { color: theme.onPrimaryContainer }]}>
              SAT • {linkLabel}
            </Text>
          </View>
        </View>

        <View style={styles.rightGroup}>
          <Text style={[type.monoMd, tabularNums, { color: theme.onSurface }]}>
            {currentTime}
          </Text>
          <View style={styles.battery}>
            <Icon
              name={batteryIcon}
              size={18}
              color={isCritical ? theme.warning : theme.success}
            />
            <Text
              style={[
                type.monoSm,
                tabularNums,
                { color: isCritical ? theme.warning : theme.success },
              ]}
            >
              {batteryLevel}
            </Text>
          </View>
        </View>
      </View>

      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Modes d'affichage cockpit"
        style={styles.modeRow}
      >
        {MODES.map((mode) => {
          const active = displayMode === mode.id;
          const foreground = active ? theme.onPrimary : theme.onSurface;
          return (
            <Pressable
              key={mode.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={mode.label}
              onPress={() => onChangeDisplayMode(mode.id)}
              style={({ pressed }) => [
                styles.modeButton,
                {
                  backgroundColor: active
                    ? theme.primary
                    : theme.surfaceContainerHigh,
                  borderColor: active ? theme.primary : theme.outline,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Icon name={mode.icon} size={16} color={foreground} />
              <Text style={[type.labelSm, { color: foreground }]}>{mode.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  satBadge: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  battery: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modeButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.xs,
  },
});

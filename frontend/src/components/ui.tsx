import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { IconName } from './Icon';
import { Icon } from './Icon';
import { radius, spacing, type, type TelemetryTone, type Theme } from '../theme';

export function Card({
  theme,
  children,
  style,
  borderColor,
}: {
  theme: Theme;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  borderColor?: string;
}) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surfaceContainer,
          borderColor: borderColor ?? theme.outline,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionLabel({ theme, children }: { theme: Theme; children: string }) {
  return (
    <Text style={[type.labelSm, { color: theme.onSurfaceVariant }]}>{children}</Text>
  );
}

export function ProgressBar({
  theme,
  value,
  color,
  height = 8,
}: {
  theme: Theme;
  value: number;
  color: string;
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View
      style={{
        width: '100%',
        height,
        borderRadius: radius.full,
        backgroundColor: theme.surfaceContainerHigh,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          borderRadius: radius.full,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function badgeColors(theme: Theme, tone: TelemetryTone) {
  switch (tone) {
    case 'success':
      return {
        bg: theme.successContainer,
        text: theme.onSuccessContainer,
        border: theme.success,
      };
    case 'warning':
      return {
        bg: theme.warningContainer,
        text: theme.onWarningContainer,
        border: theme.warning,
      };
    case 'error':
      return {
        bg: theme.errorContainer,
        text: theme.onErrorContainer,
        border: theme.error,
      };
    default:
      return {
        bg: theme.primaryContainer,
        text: theme.onPrimaryContainer,
        border: theme.primary,
      };
  }
}

export function Badge({
  theme,
  label,
  tone,
}: {
  theme: Theme;
  label: string;
  tone: TelemetryTone;
}) {
  const colors = badgeColors(theme, tone);
  return (
    <View
      style={{
        backgroundColor: colors.bg,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.sm,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text style={[type.labelSm, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function ActionButton({
  label,
  icon,
  onPress,
  backgroundColor,
  foregroundColor,
  borderColor,
  disabled,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  backgroundColor: string;
  foregroundColor: string;
  borderColor?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: radius.base,
        backgroundColor,
        borderWidth: borderColor ? 1 : 0,
        borderColor,
        opacity: disabled ? 0.6 : pressed ? 0.85 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
      })}
    >
      {icon ? <Icon name={icon} size={18} color={foregroundColor} /> : null}
      <Text
        style={[
          type.labelLg,
          {
            color: foregroundColor,
            textTransform: 'uppercase',
            textAlign: 'center',
            flexShrink: 1,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
});

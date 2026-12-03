import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { IconName } from './Icon';
import type { CampProtocolItem, ChecklistItem } from '../types/cockpit';
import {
  radius,
  spacing,
  tabularNums,
  TONE_COLOR,
  type,
  type MissionProfileId,
  type PaquetageContextTab,
  type TelemetryTone,
  type Theme,
} from '../theme';
import { Icon } from './Icon';
import { Badge, Card, ProgressBar, SectionLabel } from './ui';

interface ChecklistPaquetageViewProps {
  theme: Theme;
  contextTab: PaquetageContextTab;
  onSelectContextTab: (tab: PaquetageContextTab) => void;
  missionProfile: MissionProfileId;
  onSelectMissionProfile: (profile: MissionProfileId) => void;
  checklistItems: ChecklistItem[];
  onToggleChecklistItem: (id: string) => void;
  campProtocols: CampProtocolItem[];
  onToggleCampProtocol: (id: string) => void;
}

function ChecklistRow({
  theme,
  icon,
  title,
  subtitle,
  checked,
  status,
  onPress,
  borderColor,
}: {
  theme: Theme;
  icon: IconName;
  title: string;
  subtitle: string;
  checked: boolean;
  status: { label: string; tone: TelemetryTone };
  onPress: () => void;
  borderColor: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: theme.surfaceContainer,
          borderColor,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={styles.rowLeft}>
        <View
          style={[
            styles.rowIcon,
            {
              backgroundColor: checked
                ? theme.successContainer
                : theme.surfaceContainerHigh,
              borderColor: checked ? theme.success : theme.outline,
            },
          ]}
        >
          <Icon
            name={checked ? 'check' : icon}
            size={24}
            color={checked ? theme.success : TONE_COLOR(theme, status.tone)}
          />
        </View>
        <View style={styles.rowText}>
          <Text style={[type.titleSm, { color: theme.onSurface }]} numberOfLines={1}>
            {title}
          </Text>
          <Text
            style={[type.monoSm, tabularNums, { color: theme.onSurfaceVariant }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
      </View>
      <Badge theme={theme} label={status.label} tone={status.tone} />
    </Pressable>
  );
}

export function ChecklistPaquetageView({
  theme,
  contextTab,
  onSelectContextTab,
  missionProfile,
  onSelectMissionProfile,
  checklistItems,
  onToggleChecklistItem,
  campProtocols,
  onToggleCampProtocol,
}: ChecklistPaquetageViewProps) {
  const isShort = missionProfile === 'short';
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  // Les items propres à un autre profil sont marqués « N/A » : ils ne doivent
  // pas peser dans la jauge de conformité du profil courant.
  const visibleItems = checklistItems.filter((item) => {
    const status = isShort ? item.statusShort : item.statusRaid;
    return status.label !== 'N/A';
  });
  const checkedCount = visibleItems.filter((item) =>
    isShort ? item.checkedShort : item.checkedRaid
  ).length;
  const totalCount = visibleItems.length;
  const anomalyCount = totalCount - checkedCount;
  const readinessPct = Math.round((checkedCount / totalCount) * 100);
  const allReady = anomalyCount === 0;
  const gaugeColor = allReady ? theme.success : theme.warning;
  const gaugeText = allReady
    ? `${readinessPct}% PRÊT — CONFORMITÉ TOTALE`
    : `${readinessPct}% PRÊT — ${anomalyCount} ${
        anomalyCount > 1 ? 'ANOMALIES CRITIQUES' : 'ANOMALIE CRITIQUE'
      }`;

  const tabs: { id: PaquetageContextTab; label: string }[] = [
    { id: 'paquetage', label: 'PRÉPARATION SORTIE' },
    { id: 'protocoles', label: 'PROTOCOLES CAMP' },
  ];

  return (
    <View style={[styles.content, isWide && styles.contentWide]}>
      <View style={[styles.column, isWide && { flex: 2 }]}>
        <View
          accessibilityRole="tablist"
          style={[
            styles.segmented,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outline,
            },
          ]}
        >
          {tabs.map((tab) => {
            const active = contextTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => onSelectContextTab(tab.id)}
                style={[
                  styles.segment,
                  {
                    backgroundColor: active ? theme.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    type.labelSm,
                    { color: active ? theme.onPrimary : theme.onSurfaceVariant },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {contextTab === 'paquetage' ? (
          <View style={styles.section}>
            <SectionLabel theme={theme}>PROFIL DE MISSION</SectionLabel>

            <View style={styles.profileRow}>
              {[
                {
                  id: 'short' as MissionProfileId,
                  title: 'Sortie courte (4h)',
                  subtitle: 'À pied • Léger',
                },
                {
                  id: 'raid' as MissionProfileId,
                  title: 'Raid QrX16 (4j)',
                  subtitle: 'Autonomie totale',
                },
              ].map((profile) => {
                const active = (profile.id === 'short') === isShort;
                return (
                  <Pressable
                    key={profile.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={profile.title}
                    onPress={() => onSelectMissionProfile(profile.id)}
                    style={[
                      styles.profileButton,
                      {
                        backgroundColor: active
                          ? theme.primaryContainer
                          : theme.surfaceContainer,
                        borderColor: active ? theme.primary : theme.outline,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.titleSm,
                        {
                          color: active
                            ? theme.onPrimaryContainer
                            : theme.onSurface,
                        },
                      ]}
                    >
                      {profile.title}
                    </Text>
                    <Text
                      style={[
                        type.bodySm,
                        {
                          color: active
                            ? theme.onPrimaryContainer
                            : theme.onSurfaceVariant,
                        },
                      ]}
                    >
                      {profile.subtitle}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Card theme={theme} borderColor={gaugeColor}>
              <View style={styles.spaceBetween}>
                <Text
                  style={[type.labelLg, styles.gaugeText, { color: gaugeColor }]}
                >
                  {gaugeText}
                </Text>
                <Text style={[type.monoMd, tabularNums, { color: gaugeColor }]}>
                  {checkedCount}/{totalCount}
                </Text>
              </View>
              <ProgressBar theme={theme} value={readinessPct / 100} color={gaugeColor} height={12} />
            </Card>

            <SectionLabel theme={theme}>PAQUETAGE & DOUBLE VALIDATION</SectionLabel>

            {visibleItems.map((item) => {
              const checked = isShort ? item.checkedShort : item.checkedRaid;
              const status = checked
                ? { label: 'Opérationnel', tone: 'success' as const }
                : isShort
                  ? item.statusShort
                  : item.statusRaid;
              const subtitle = isShort ? item.subtitleShort : item.subtitleRaid;
              const borderColor = checked
                ? theme.outline
                : status.tone === 'error'
                  ? theme.error
                  : theme.warning;

              return (
                <ChecklistRow
                  key={item.id}
                  theme={theme}
                  icon={item.icon}
                  title={item.title}
                  subtitle={subtitle}
                  checked={checked}
                  status={status}
                  onPress={() => onToggleChecklistItem(item.id)}
                  borderColor={borderColor}
                />
              );
            })}
          </View>
        ) : (
          <View style={styles.section}>
            <SectionLabel theme={theme}>MAINTENANCE CAMP QUOTIDIENNE</SectionLabel>

            {campProtocols.map((protocol) => {
              const status = protocol.checked
                ? protocol.doneStatus
                : protocol.pendingStatus;
              const borderColor = protocol.checked
                ? theme.outline
                : protocol.pendingStatus.tone === 'warning'
                  ? theme.warning
                  : theme.outline;

              return (
                <ChecklistRow
                  key={protocol.id}
                  theme={theme}
                  icon={protocol.icon}
                  title={protocol.title}
                  subtitle={
                    protocol.checked ? protocol.subtitleDone : protocol.subtitle
                  }
                  checked={protocol.checked}
                  status={status}
                  onPress={() => onToggleCampProtocol(protocol.id)}
                  borderColor={borderColor}
                />
              );
            })}
          </View>
        )}
      </View>

      {!theme.hideSecondary && (
        <View style={[styles.column, isWide && { flex: 1 }]}>
          <Card theme={theme}>
            <View style={styles.spaceBetween}>
              <SectionLabel theme={theme}>CAPACITÉ MULE QrX16</SectionLabel>
              <Text style={[type.monoMd, tabularNums, { color: theme.primary }]}>
                {isShort ? '0 / 90 kg' : '68 / 90 kg'}
              </Text>
            </View>
            <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>
              {isShort
                ? 'Sortie légère à pied — Mule QrX16 stationnée au camp de base.'
                : 'Marge disponible pour +2L eau et batterie de secours GPS avant départ.'}
            </Text>
          </Card>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.page,
    gap: spacing.lg,
  },
  contentWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  column: {
    gap: spacing.lg,
    width: '100%',
  },
  section: {
    gap: spacing.md,
  },
  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  profileRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  profileButton: {
    flex: 1,
    minHeight: 56,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
    flex: 1,
  },
  rowIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flexShrink: 1,
    gap: 2,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  gaugeText: {
    flexShrink: 1,
  },
});

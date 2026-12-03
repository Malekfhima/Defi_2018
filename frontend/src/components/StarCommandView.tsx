import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { BIOMETRIC_GAUGES } from '../data/cockpitData';
import type { BiometricGauge } from '../types/cockpit';
import {
  radius,
  spacing,
  tabularNums,
  TONE_COLOR,
  type,
  type CockpitAlertState,
  type TelemetryTone,
  type Theme,
} from '../theme';
import { Icon } from './Icon';
import { ActionButton, Badge, Card, SectionLabel } from './ui';

interface StarCommandViewProps {
  theme: Theme;
  alertState: CockpitAlertState;
  sosSent: boolean;
  onTriggerSos: () => void;
  onResetSos: () => void;
  gauges?: BiometricGauge[];
  stream?: string;
  latencySec?: string;
  onSync?: () => Promise<void> | void;
  onStartVigilance?: () => Promise<void> | void;
  onConfirmVigilance?: () => Promise<void> | void;
}

const RING_SIZE = 56;
const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function BiometricRing({
  progress,
  color,
}: {
  progress: number;
  color: string;
}) {
  return (
    <Svg width={RING_SIZE} height={RING_SIZE} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={RING_RADIUS} fill="none" stroke="#94A3B8" strokeWidth={4} opacity={0.3} />
      <Circle
        cx={32}
        cy={32}
        r={RING_RADIUS}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={`${RING_CIRCUMFERENCE * progress} ${RING_CIRCUMFERENCE}`}
        transform="rotate(-90 32 32)"
      />
    </Svg>
  );
}

export function StarCommandView({
  theme,
  alertState,
  sosSent,
  onTriggerSos,
  onResetSos,
  gauges: liveGauges,
  stream,
  latencySec = '1.1s',
  onSync,
  onStartVigilance,
  onConfirmVigilance,
}: StarCommandViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [syncConfirmed, setSyncConfirmed] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const isCritical = alertState === 'critical';
  const isLive = Boolean(liveGauges && liveGauges.length > 0);

  const gauges = (liveGauges && liveGauges.length > 0 ? liveGauges : BIOMETRIC_GAUGES).map(
    (gauge) => {
      if (isLive || !isCritical) return gauge;
      if (gauge.id === 'hr') {
        return {
          ...gauge,
          value: '128',
          progress: 0.82,
          valueTone: 'error' as TelemetryTone,
          strokeColor: theme.error,
        };
      }
      if (gauge.id === 'hyd') {
        return { ...gauge, value: '64%', progress: 0.58 };
      }
      return gauge;
    }
  );

  useEffect(() => {
    if (!modalOpen) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onTriggerSos();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [modalOpen, onTriggerSos]);

  useEffect(() => {
    if (!syncConfirmed) return;
    const timer = setTimeout(() => setSyncConfirmed(false), 2500);
    return () => clearTimeout(timer);
  }, [syncConfirmed]);

  const openVigilanceModal = () => {
    setCountdown(30);
    setModalOpen(true);
    void Promise.resolve(onStartVigilance?.()).catch(() => undefined);
  };

  const confirmConsciousness = () => {
    setModalOpen(false);
    setCountdown(30);
    onResetSos();
    void Promise.resolve(onConfirmVigilance?.()).catch(() => undefined);
  };

  const handleSync = () => {
    setSyncConfirmed(true);
    void Promise.resolve(onSync?.()).catch(() => setSyncConfirmed(false));
  };

  const hrValue = isCritical ? 128 : 114;
  const hydValue = isCritical ? 64 : 76;
  const telemetryJson =
    stream ||
    JSON.stringify({
      id: 'SOLVIA',
      hr: hrValue,
      vig: 88,
      hyd: hydValue,
      gps: '-24.636,15.312',
      tx: sosSent ? 'SOS' : 'OK',
    });

  return (
    <>
      <View style={[styles.content, isWide && styles.contentWide]}>
        <View style={[styles.column, isWide && { flex: 2 }]}>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <SectionLabel theme={theme}>BIOMÉTRIE AUTOMATIQUE</SectionLabel>
              <Text style={[type.labelSm, { color: theme.success }]}>ZÉRO SAISIE</Text>
            </View>

            <View style={styles.gaugeGrid}>
              {gauges.map((gauge) => {
                const valueColor = TONE_COLOR(theme, gauge.valueTone);
                const unitColor =
                  gauge.unitTone === 'muted'
                    ? theme.onSurfaceVariant
                    : TONE_COLOR(theme, gauge.unitTone);
                return (
                  <Card key={gauge.id} theme={theme} style={styles.gaugeCard}>
                    <BiometricRing progress={gauge.progress} color={gauge.strokeColor} />
                    <View style={styles.gaugeText}>
                      <Text
                        style={[type.labelSm, { color: theme.onSurfaceVariant }]}
                        numberOfLines={1}
                      >
                        {gauge.label}
                      </Text>
                      <View style={styles.gaugeValueRow}>
                        <Text style={[type.monoLg, tabularNums, { color: valueColor }]}>
                          {gauge.value}
                        </Text>
                        <Text style={[type.monoSm, { color: unitColor }]}>
                          {gauge.unit}
                        </Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          </View>

          <Card theme={theme}>
            <View style={styles.sectionHeader}>
              <View style={styles.inlineGroup}>
                <Icon
                  name="heart-pulse"
                  size={22}
                  color={sosSent ? theme.error : theme.success}
                />
                <Text style={[type.titleSm, { color: theme.onSurface }]}>
                  Capteur Anti-Malaise
                </Text>
              </View>
              <Badge
                theme={theme}
                label={sosSent ? 'SOS ACTIF' : 'ACTIF'}
                tone={sosSent ? 'error' : 'success'}
              />
            </View>

            <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>
              Déclenche une alerte SOS automatique vers Star Command après 30s sans
              réponse en cas de chute ou d'immobilité prolongée.
            </Text>

            <ActionButton
              icon="bell-ring-outline"
              label="SIMULER UNE BAISSE DE VIGILANCE"
              onPress={openVigilanceModal}
              backgroundColor={theme.warningContainer}
              foregroundColor={theme.onWarningContainer}
              borderColor={theme.warning}
            />
          </Card>
        </View>

        <View style={[styles.column, isWide && { flex: 1 }]}>
          <Card
            theme={theme}
            borderColor={sosSent ? theme.error : theme.primary}
          >
            <View style={styles.sectionHeader}>
              <View style={styles.inlineGroup}>
                <Icon
                  name="satellite-variant"
                  size={22}
                  color={sosSent ? theme.error : theme.primary}
                />
                <Text style={[type.titleSm, { color: theme.onSurface }]}>
                  STAR COMMAND (QG)
                </Text>
              </View>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: sosSent ? theme.error : theme.success },
                ]}
              />
            </View>

            <View
              style={[
                styles.linkBanner,
                {
                  backgroundColor: sosSent
                    ? theme.errorContainer
                    : theme.primaryContainer,
                  borderColor: sosSent ? theme.error : theme.primary,
                },
              ]}
            >
              <Text
                style={[
                  type.monoSm,
                  tabularNums,
                  {
                    color: sosSent
                      ? theme.onErrorContainer
                      : theme.onPrimaryContainer,
                  },
                ]}
              >
                {sosSent
                  ? `SOS TRANSMIS VERS QG • LATENCE ${latencySec}`
                  : `LIAISON SATELLITE ACTIVE • LATENCE ${latencySec}`}
              </Text>
            </View>

            {!theme.hideSecondary && (
              <View
                style={[
                  styles.jsonBlock,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.outline,
                  },
                ]}
              >
                <Text style={[type.monoSm, { color: theme.primary }]}>
                  {telemetryJson}
                </Text>
              </View>
            )}

            <ActionButton
              icon={syncConfirmed ? 'check-circle' : 'sync'}
              label={
                syncConfirmed
                  ? `SYNCHRONISATION QG OK • ${latencySec}`
                  : 'FORCER SYNCHRONISATION QG'
              }
              onPress={handleSync}
              backgroundColor={syncConfirmed ? theme.success : theme.primary}
              foregroundColor={syncConfirmed ? theme.onSuccess : theme.onPrimary}
            />
          </Card>
        </View>
      </View>

      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <View
          style={[styles.modalBackdrop, { backgroundColor: theme.background }]}
        >
          <View
            accessibilityViewIsModal
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: theme.error,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Icon name="alert" size={44} color={theme.error} />
              <Text style={[type.headlineMd, styles.centerText, { color: theme.error }]}>
                VÉRIFICATION DE VIGILANCE
              </Text>
            </View>

            <View style={styles.modalBody}>
              <Text style={[type.monoXl, tabularNums, { color: theme.onSurface }]}>
                {countdown > 0 ? `${countdown}s` : 'SOS ENVOYÉ'}
              </Text>
              <Text
                style={[
                  type.bodyMd,
                  styles.centerText,
                  { color: theme.onSurfaceVariant },
                ]}
              >
                Envoi automatique d'un SOS satellite vers Star Command à la fin du
                compte à rebours.
              </Text>
            </View>

            <ActionButton
              icon="check-circle"
              label="CONFIRMER CONSCIENCE (JE VAIS BIEN)"
              onPress={confirmConsciousness}
              backgroundColor={theme.success}
              foregroundColor={theme.onSuccess}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() => setModalOpen(false)}
              style={styles.modalCancel}
            >
              <Text style={[type.labelSm, { color: theme.onSurfaceVariant }]}>
                FERMER SANS ENVOYER
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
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
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  inlineGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  gaugeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gaugeCard: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  gaugeText: {
    flexShrink: 1,
    gap: 2,
  },
  gaugeValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  linkBanner: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  jsonBlock: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 2,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  modalHeader: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  modalBody: {
    alignItems: 'center',
    gap: spacing.md,
  },
  centerText: {
    textAlign: 'center',
  },
  modalCancel: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
});

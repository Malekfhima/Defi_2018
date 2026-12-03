import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Polygon, Text as SvgText } from 'react-native-svg';
import { CRITICAL_TELEMETRY, NOMINAL_TELEMETRY } from '../data/cockpitData';
import { formatCoordinates } from '../data/liveData';
import type { Telemetry } from '../api/solvia';
import type { TelemetryMetric } from '../types/cockpit';
import {
  fonts,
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
import { ActionButton, Card, ProgressBar, SectionLabel } from './ui';

interface CockpitSurvieViewProps {
  theme: Theme;
  alertState: CockpitAlertState;
  onToggleAlertState: (next: CockpitAlertState) => void;
  metrics?: TelemetryMetric[];
  telemetry?: Telemetry | null;
  muleRecalled: boolean;
  onToggleMuleRecall: () => void;
  thermalShelterActive: boolean;
  onToggleThermalShelter: () => void;
}

const CARD_BORDER_TONE = (
  theme: Theme,
  tone: NonNullable<TelemetryMetric['borderTone']>
) => {
  if (tone === 'warning') return theme.warning;
  if (tone === 'error') return theme.error;
  return theme.outline;
};

function VectorCompass({ theme, isCritical }: { theme: Theme; isCritical: boolean }) {
  return (
    <Svg viewBox="0 0 100 100" width={96} height={96} aria-hidden>
      <Circle cx={50} cy={50} r={44} fill="none" stroke={theme.outline} strokeWidth={2} />
      <Circle
        cx={50}
        cy={50}
        r={28}
        fill="none"
        stroke={theme.outline}
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {!isCritical ? (
        <>
          {[
            { label: 'N', x: 50, y: 16 },
            { label: 'E', x: 86, y: 54 },
            { label: 'S', x: 50, y: 92 },
            { label: 'O', x: 14, y: 54 },
          ].map((point) => (
            <SvgText
              key={point.label}
              x={point.x}
              y={point.y}
              textAnchor="middle"
              fill={theme.onSurfaceVariant}
              fontSize={10}
              fontFamily={fonts.spaceGrotesk}
            >
              {point.label}
            </SvgText>
          ))}
          <Polygon
            points="50,18 57,54 50,48 43,54"
            fill={theme.primary}
            transform="rotate(42 50 50)"
          />
        </>
      ) : (
        <>
          <Circle cx={50} cy={24} r={5} fill={theme.error} />
          <Circle cx={50} cy={24} r={9} fill="none" stroke={theme.error} strokeWidth={1.5} />
          <Polygon
            points="50,22 56,54 50,48 44,54"
            fill={theme.primary}
            transform="rotate(42 50 50)"
          />
        </>
      )}
    </Svg>
  );
}

function MetricCard({
  theme,
  metric,
  isCritical,
}: {
  theme: Theme;
  metric: TelemetryMetric;
  isCritical: boolean;
}) {
  const toneColor = TONE_COLOR(theme, metric.tone);
  const iconColor =
    metric.id === 'vent' && !isCritical ? theme.primary : toneColor;

  return (
    <Card
      theme={theme}
      borderColor={CARD_BORDER_TONE(theme, metric.borderTone ?? 'default')}
      style={styles.metricCard}
    >
      <View style={styles.metricHeader}>
        <View style={styles.metricTitle}>
          <Icon name={metric.icon} size={18} color={iconColor} />
          <Text style={[type.labelSm, { color: theme.onSurfaceVariant }]}>
            {metric.label}
          </Text>
        </View>
        <Text style={[type.labelSm, { color: toneColor }]} numberOfLines={1}>
          {metric.statusLabel}
        </Text>
      </View>
      <View style={styles.metricValues}>
        <Text
          style={[
            type.monoLg,
            tabularNums,
            { color: isCritical ? toneColor : theme.onSurface },
          ]}
        >
          {metric.value}
        </Text>
        <Text
          style={[type.monoSm, tabularNums, { color: TONE_COLOR(theme, metric.deltaTone) }]}
        >
          {metric.delta}
        </Text>
      </View>
    </Card>
  );
}

function InfoRow({
  theme,
  label,
  value,
  valueColor,
  withBorder,
}: {
  theme: Theme;
  label: string;
  value: string;
  valueColor: string;
  withBorder?: boolean;
}) {
  return (
    <View
      style={[
        styles.infoRow,
        withBorder && { borderBottomWidth: 1, borderBottomColor: theme.outline },
      ]}
    >
      <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>{label}</Text>
      <Text style={[type.monoMd, tabularNums, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

export function CockpitSurvieView({
  theme,
  alertState,
  onToggleAlertState,
  metrics: liveMetrics,
  telemetry,
  muleRecalled,
  onToggleMuleRecall,
  thermalShelterActive,
  onToggleThermalShelter,
}: CockpitSurvieViewProps) {
  const isCritical = alertState === 'critical';
  const metrics =
    liveMetrics && liveMetrics.length > 0
      ? liveMetrics
      : isCritical
        ? CRITICAL_TELEMETRY
        : NOMINAL_TELEMETRY;
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const robot = telemetry?.robots.qrX16;
  const sentinel = telemetry?.robots.ch2019;
  const batteryPct = Math.round(robot?.batteryPct ?? 84);
  const payloadKg = Math.round(robot?.payloadKg ?? 68);
  const sentinelBattery = Math.round(sentinel?.batteryPct ?? 62);
  const sentinelPerimeter = Math.round(sentinel?.perimeterM ?? 25);
  const position = telemetry?.position;
  const coordinates = position ? formatCoordinates(position) : "24°38'12\"S • 15°18'44\"E";
  const heading = position
    ? `${String(Math.round(position.headingDeg)).padStart(3, '0')}° ${position.sector}`
    : '042° NE';
  const distanceBase = position ? `${position.distanceToBaseKm.toFixed(1)} km` : '1.4 km';
  const distanceHelipad = position
    ? `${position.distanceToHelipadKm.toFixed(1)} km`
    : '3.8 km';
  const environmentSummary = telemetry
    ? `AIR ${Math.round(telemetry.environment.airTempC)}°C • HYGRO. ${Math.round(
        telemetry.environment.humidityPct
      )}% • VENT ${Math.round(telemetry.environment.windKmh)} km/h`
    : "Fenêtre thermique ouverte jusqu'à 16h00 • Secteur Nord dégagé";
  const criticalHeadline = telemetry
    ? `SOL ${Math.round(telemetry.environment.soilTempC)}°C / AIR ${Math.round(
        telemetry.environment.airTempC
      )}°C — ${telemetry.risk.recommendation || 'REPORTER LE DÉPART'}`
    : 'SOL +70°C / AIR +47°C — REPORTER LE DÉPART';

  const pulse = useRef(new Animated.Value(0)).current;
  const showPulse = isCritical && !thermalShelterActive;

  useEffect(() => {
    if (!showPulse) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [showPulse, pulse]);

  return (
    <View style={[styles.content, isWide && styles.contentWide]}>
      <View style={[styles.column, isWide && { flex: 2 }]}>
        {!isCritical ? (
          <View
            accessibilityLabel="Statut décisionnel prioritaire"
            style={[
              styles.decisionBanner,
              {
                backgroundColor: theme.successContainer,
                borderColor: theme.success,
              },
            ]}
          >
            <Icon name="shield-check" size={28} color={theme.success} />
            <View style={styles.flexColumn}>
              <Text style={[type.labelSm, { color: theme.onSuccessContainer }]}>
                DÉCISION OPÉRATIONNELLE • NOMINAL
              </Text>
              <Text style={[type.headlineMd, { color: theme.onSuccessContainer }]}>
                CONDITIONS DE RAID FAVORABLES
              </Text>
              <Text style={[type.bodySm, { color: theme.onSuccessContainer }]}>
                {environmentSummary}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.criticalGroup}>
            <View
              style={[
                styles.vitalCard,
                {
                  backgroundColor: theme.errorContainer,
                  borderColor: theme.error,
                },
              ]}
            >
              {showPulse && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.halo,
                    { borderColor: theme.error, opacity: pulse },
                  ]}
                />
              )}
              <View style={styles.criticalHeader}>
                <Icon name="alert" size={32} color={theme.error} />
                <View style={styles.flexColumn}>
                  <Text style={[type.labelSm, { color: theme.error }]}>
                    ALERTE VITALE • COUP DE CHALEUR
                  </Text>
                  <Text
                    style={[type.headlineMd, { color: theme.onErrorContainer }]}
                  >
                    {criticalHeadline}
                  </Text>
                  {thermalShelterActive && (
                    <Text style={[type.bodySm, { color: theme.onErrorContainer }]}>
                      Abri thermique déployé • Hydratation prioritaire toutes les 15 min
                    </Text>
                  )}
                </View>
              </View>
              <ActionButton
                icon={thermalShelterActive ? 'check-circle' : 'shield'}
                label={
                  thermalShelterActive
                    ? 'PROTOCOLE ABRI THERMIQUE ACTIF'
                    : 'ACTIVER PROTOCOLE ABRI THERMIQUE'
                }
                onPress={onToggleThermalShelter}
                backgroundColor={thermalShelterActive ? theme.success : theme.error}
                foregroundColor={
                  thermalShelterActive ? theme.onSuccess : theme.onError
                }
              />
            </View>

            <View
              style={[
                styles.hazardBanner,
                {
                  backgroundColor: theme.warningContainer,
                  borderColor: theme.warning,
                },
              ]}
            >
              <Icon name="radar" size={26} color={theme.warning} />
              <View style={styles.flexColumn}>
                <Text style={[type.labelSm, { color: theme.warning }]}>
                  SENTINELLE CH2019 • MENACE FAUNE
                </Text>
                <Text style={[type.titleSm, { color: theme.onWarningContainer }]}>
                  Serpent détecté à 12m Nord — RESTER EN ZONE SÛRE
                </Text>
              </View>
            </View>
          </View>
        )}

        {!theme.hideSecondary && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <SectionLabel theme={theme}>TÉLÉMÉTRIE ENVIRONNEMENTALE</SectionLabel>
              <Text
                style={[
                  type.monoSm,
                  tabularNums,
                  { color: isCritical ? theme.error : theme.primary },
                ]}
              >
                {isCritical ? 'SEUIL DÉPASSÉ' : 'MAJ 00:04'}
              </Text>
            </View>
            <View style={styles.metricGrid}>
              {metrics.map((metric) => (
                <MetricCard
                  key={metric.id}
                  theme={theme}
                  metric={metric}
                  isCritical={isCritical}
                />
              ))}
            </View>
          </View>
        )}

        {!theme.hideSecondary && (
          <Card theme={theme}>
            <View style={styles.sectionHeader}>
              <View style={styles.inlineGroup}>
                <Icon name="compass-outline" size={20} color={theme.primary} />
                <SectionLabel theme={theme}>RADAR GPS</SectionLabel>
              </View>
              <Text
                style={[type.monoSm, tabularNums, { color: theme.primary }]}
                numberOfLines={1}
              >
                {coordinates}
              </Text>
            </View>

            <View style={styles.radarBody}>
              <VectorCompass theme={theme} isCritical={isCritical} />
              <View style={[styles.flexColumn, styles.radarInfo]}>
                {!isCritical ? (
                  <InfoRow
                    theme={theme}
                    label="CAP ACTUEL"
                    value={heading}
                    valueColor={theme.primary}
                    withBorder
                  />
                ) : (
                  <InfoRow
                    theme={theme}
                    label="MENACE NORD"
                    value="12 m N"
                    valueColor={theme.error}
                    withBorder
                  />
                )}
                <InfoRow
                  theme={theme}
                  label="Camp de Base"
                  value={distanceBase}
                  valueColor={theme.onSurface}
                />
                <InfoRow
                  theme={theme}
                  label="Hélisurface évac."
                  value={distanceHelipad}
                  valueColor={theme.warning}
                />
              </View>
            </View>
          </Card>
        )}
      </View>

      <View style={[styles.column, isWide && { flex: 1 }]}>
        <View style={styles.sectionHeader}>
          <SectionLabel theme={theme}>
            {isCritical ? 'ACTIONS ROBOTS' : 'INTEROPÉRABILITÉ ROBOTS'}
          </SectionLabel>
          <Text
            accessibilityRole="button"
            onPress={() => onToggleAlertState(isCritical ? 'nominal' : 'critical')}
            style={[
              type.labelSm,
              styles.link,
              { color: theme.primary },
            ]}
          >
            {isCritical ? 'ÉTAT NOMINAL' : 'VOIR ÉTAT ALERTE'}
          </Text>
        </View>

        <Card theme={theme}>
          <View style={styles.sectionHeader}>
            <View style={styles.inlineGroup}>
              <Icon name="robot-outline" size={24} color={theme.primary} />
              <View style={styles.flexColumn}>
                <Text style={[type.titleSm, { color: theme.onSurface }]}>
                  QrX16 • Mule 4x4
                </Text>
                <Text
                  style={[
                    type.bodySm,
                    {
                      color: muleRecalled
                        ? theme.error
                        : isCritical
                          ? theme.warning
                          : theme.success,
                    },
                  ]}
                >
                  {muleRecalled
                    ? 'Transit auto • Hélisurface'
                    : isCritical
                      ? "En attente d'ordre"
                      : robot?.note || 'Asservissement actif'}
                </Text>
              </View>
            </View>
            <Text style={[type.monoMd, tabularNums, { color: theme.success }]}>
              {batteryPct}%
            </Text>
          </View>

          {!isCritical && (
            <ProgressBar theme={theme} value={batteryPct / 100} color={theme.success} />
          )}

          <View style={styles.spaceBetween}>
            <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>
              Charge utile
            </Text>
            <Text style={[type.monoMd, tabularNums, { color: theme.onSurface }]}>
              {payloadKg} kg
            </Text>
          </View>

          <ActionButton
            icon="home-export-outline"
            label={
              muleRecalled
                ? 'RAPPEL EN COURS • HÉLISURFACE'
                : 'RAPPEL AUTOMATIQUE VERS HÉLISURFACE'
            }
            onPress={onToggleMuleRecall}
            backgroundColor={
              isCritical || muleRecalled ? theme.error : theme.errorContainer
            }
            foregroundColor={
              isCritical || muleRecalled ? theme.onError : theme.onErrorContainer
            }
            borderColor={isCritical || muleRecalled ? undefined : theme.error}
          />
        </Card>

        {!isCritical && !theme.hideSecondary && (
          <Card theme={theme}>
            <View style={styles.sectionHeader}>
              <View style={styles.inlineGroup}>
                <Icon name="radar" size={24} color={theme.primary} />
                <View style={styles.flexColumn}>
                  <Text style={[type.titleSm, { color: theme.onSurface }]}>
                    CH2019 • Sentinelle
                  </Text>
                  <Text style={[type.bodySm, { color: theme.primary }]}>
                    {sentinel?.note || `Périmètre actif • ${sentinelPerimeter}m`}
                  </Text>
                </View>
              </View>
              <Text style={[type.monoMd, tabularNums, { color: theme.warning }]}>
                {sentinelBattery}%
              </Text>
            </View>

            <ProgressBar theme={theme} value={sentinelBattery / 100} color={theme.warning} />

            <View style={styles.spaceBetween}>
              <Text style={[type.bodySm, { color: theme.onSurfaceVariant }]}>
                Dernier scan radar
              </Text>
              <Text style={[type.monoSm, tabularNums, { color: theme.success }]} numberOfLines={1}>
                {sentinel?.lastScanAt ? 'SCAN RÉCENT • RAS' : '00:12 • RAS'}
              </Text>
            </View>
          </Card>
        )}
      </View>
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
  flexColumn: {
    flexDirection: 'column',
    gap: spacing.xs,
    flexShrink: 1,
  },
  inlineGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
  decisionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  criticalGroup: {
    gap: spacing.md,
  },
  vitalCard: {
    borderWidth: 2,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  halo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  criticalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  hazardBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCard: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: spacing.md,
    gap: spacing.sm,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  metricTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  metricValues: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  radarBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  radarInfo: {
    flex: 1,
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  link: {
    textDecorationLine: 'underline',
    flexShrink: 1,
    textAlign: 'right',
  },
});

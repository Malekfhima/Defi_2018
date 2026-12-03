import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { AudioView } from './src/components/AudioView';
import { BottomNav } from './src/components/BottomNav';
import { ChecklistPaquetageView } from './src/components/ChecklistPaquetageView';
import { CockpitSurvieView } from './src/components/CockpitSurvieView';
import { GlobalHeader } from './src/components/GlobalHeader';
import { StarCommandView } from './src/components/StarCommandView';
import { INITIAL_CAMP_PROTOCOLS, INITIAL_CHECKLIST_ITEMS } from './src/data/cockpitData';
import {
  buildBiometricGauges,
  buildCampProtocols,
  buildChecklistItems,
  buildStarCommandStream,
  buildTelemetryMetrics,
  checklistMode,
  formatLatency,
} from './src/data/liveData';
import { useSolviaLive } from './src/hooks/useSolviaLive';
import { getTheme } from './src/theme';
import type {
  CampProtocolItem,
  ChecklistItem,
} from './src/types/cockpit';
import type {
  CockpitAlertState,
  DisplayMode,
  MissionProfileId,
  NavTab,
  PaquetageContextTab,
} from './src/theme';

function AppShell() {
  const insets = useSafeAreaInsets();
  const live = useSolviaLive();

  const [displayMode, setDisplayMode] = useState<DisplayMode>('dark');
  const [activeTab, setActiveTab] = useState<NavTab>('survie');
  const [demoAlertState, setDemoAlertState] = useState<CockpitAlertState>('nominal');
  const [muleRecalled, setMuleRecalled] = useState(false);
  const [thermalShelterActive, setThermalShelterActive] = useState(false);

  const [contextTab, setContextTab] = useState<PaquetageContextTab>('paquetage');
  const [missionProfile, setMissionProfile] = useState<MissionProfileId>('raid');
  const [demoChecklistItems, setDemoChecklistItems] =
    useState<ChecklistItem[]>(INITIAL_CHECKLIST_ITEMS);
  const [demoCampProtocols, setDemoCampProtocols] =
    useState<CampProtocolItem[]>(INITIAL_CAMP_PROTOCOLS);

  const [sosSent, setSosSent] = useState(false);

  const theme = getTheme(displayMode);
  const usingLive = live.online;

  const liveChecklistItems = usingLive
    ? buildChecklistItems(live.checklists.short_walk, live.checklists.raid_4_days)
    : [];
  const liveCampProtocols = usingLive
    ? buildCampProtocols(live.checklists.raid_4_days ?? live.checklists.short_walk)
    : [];

  const checklistItems = liveChecklistItems.length > 0 ? liveChecklistItems : demoChecklistItems;
  const campProtocols = liveCampProtocols.length > 0 ? liveCampProtocols : demoCampProtocols;

  const riskCritical =
    Boolean(live.telemetry?.risk.heatstrokeRisk) ||
    live.alerts.some((alert) => alert.severity === 'critical');
  const alertState: CockpitAlertState = usingLive
    ? riskCritical
      ? 'critical'
      : 'nominal'
    : demoAlertState;

  const metrics = usingLive
    ? buildTelemetryMetrics(live.telemetry, live.previousTelemetry)
    : undefined;
  const gauges = usingLive ? buildBiometricGauges(live.telemetry) : undefined;
  const telemetryStream = usingLive ? buildStarCommandStream(live.telemetry) : '';

  const handleToggleChecklistItem = useCallback(
    (id: string) => {
      if (!usingLive) {
        setDemoChecklistItems((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            if (missionProfile === 'short') {
              return { ...item, checkedShort: !item.checkedShort };
            }
            return { ...item, checkedRaid: !item.checkedRaid };
          })
        );
        return;
      }

      const mode = checklistMode(missionProfile);
      const checklist = live.checklists[mode];
      const item = checklist?.items.find((candidate) => candidate.key === id);
      if (!item) return;

      const evaluation = checklist?.compliance.itemStatuses.find(
        (status) => status.key === id
      );
      const checked = evaluation?.status === 'ok';

      const patch = checked
        ? { present: false, operational: false }
        : {
            present: true,
            operational: true,
            ...(item.requiredQuantity > 0
              ? { quantity: Math.max(item.quantity, item.requiredQuantity) }
              : {}),
            ...(typeof item.minBatteryPct === 'number'
              ? { batteryPct: Math.max(item.batteryPct ?? 0, item.minBatteryPct) }
              : {}),
          };

      void live.toggleItem(mode, id, patch).catch(() => undefined);
    },
    [usingLive, missionProfile, live.checklists, live.toggleItem]
  );

  const handleToggleCampProtocol = useCallback(
    (id: string) => {
      if (!usingLive) {
        setDemoCampProtocols((prev) =>
          prev.map((protocol) =>
            protocol.id === id ? { ...protocol, checked: !protocol.checked } : protocol
          )
        );
        return;
      }

      const mode = checklistMode(missionProfile);
      const checklist = live.checklists[mode];
      const task = checklist?.campTasks.find((candidate) => candidate.key === id);
      if (!task) return;
      void live.toggleCampTask(mode, id, !task.done).catch(() => undefined);
    },
    [usingLive, missionProfile, live.checklists, live.toggleCampTask]
  );

  const handleToggleAlertState = useCallback(
    (next: CockpitAlertState) => {
      if (!usingLive) {
        setDemoAlertState(next);
        return;
      }
      void live
        .simulateAlert(next === 'critical' ? 'heatstroke' : 'clear')
        .catch(() => undefined);
    },
    [usingLive, live.simulateAlert]
  );

  const handleToggleMuleRecall = useCallback(() => {
    if (!usingLive) {
      setMuleRecalled((value) => !value);
      return;
    }
    if (muleRecalled) return;
    void live
      .recallMule()
      .then(() => setMuleRecalled(true))
      .catch(() => undefined);
  }, [usingLive, muleRecalled, live.recallMule]);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      <GlobalHeader
        theme={theme}
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
        alertState={alertState}
        latencySec={usingLive ? formatLatency(live.frames) : '1.1s'}
        online={usingLive}
        topInset={insets.top}
      />

      <ScrollView
        key={activeTab}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 8 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'survie' && (
          <CockpitSurvieView
            theme={theme}
            alertState={alertState}
            onToggleAlertState={handleToggleAlertState}
            metrics={metrics}
            telemetry={live.telemetry}
            muleRecalled={muleRecalled}
            onToggleMuleRecall={handleToggleMuleRecall}
            thermalShelterActive={thermalShelterActive}
            onToggleThermalShelter={() =>
              setThermalShelterActive((value) => !value)
            }
          />
        )}

        {activeTab === 'paquetage' && (
          <ChecklistPaquetageView
            theme={theme}
            contextTab={contextTab}
            onSelectContextTab={setContextTab}
            missionProfile={missionProfile}
            onSelectMissionProfile={setMissionProfile}
            checklistItems={checklistItems}
            onToggleChecklistItem={handleToggleChecklistItem}
            campProtocols={campProtocols}
            onToggleCampProtocol={handleToggleCampProtocol}
          />
        )}

        {activeTab === 'audio' && <AudioView theme={theme} />}

        {activeTab === 'star-cmd' && (
          <StarCommandView
            theme={theme}
            alertState={alertState}
            sosSent={sosSent}
            onTriggerSos={() => setSosSent(true)}
            onResetSos={() => setSosSent(false)}
            gauges={gauges}
            stream={telemetryStream}
            latencySec={usingLive ? formatLatency(live.frames) : '1.1s'}
            onSync={usingLive ? live.syncStarCommand : undefined}
            onStartVigilance={usingLive ? live.startVigilance : undefined}
            onConfirmVigilance={usingLive ? live.confirmVigilance : undefined}
          />
        )}
      </ScrollView>

      <BottomNav
        theme={theme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        alertState={alertState}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#06B6D4" size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#090D16',
  },
});

import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { ChecklistPaquetageView } from './components/ChecklistPaquetageView';
import { CockpitSurvieView } from './components/CockpitSurvieView';
import { GlobalHeader } from './components/GlobalHeader';
import { StarCommandView } from './components/StarCommandView';
import { INITIAL_CAMP_PROTOCOLS, INITIAL_CHECKLIST_ITEMS } from './data/cockpitData';
import type {
  CampProtocolItem,
  ChecklistItem,
  CockpitAlertState,
  DisplayMode,
  MissionProfileId,
  NavTab,
  PaquetageContextTab,
} from './types/cockpit';

export default function App() {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('dark');
  const [activeTab, setActiveTab] = useState<NavTab>('survie');
  const [alertState, setAlertState] = useState<CockpitAlertState>('nominal');
  const [muleRecalled, setMuleRecalled] = useState(false);
  const [thermalShelterActive, setThermalShelterActive] = useState(false);

  const [contextTab, setContextTab] = useState<PaquetageContextTab>('paquetage');
  const [missionProfile, setMissionProfile] = useState<MissionProfileId>('raid');
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>(INITIAL_CHECKLIST_ITEMS);
  const [campProtocols, setCampProtocols] = useState<CampProtocolItem[]>(INITIAL_CAMP_PROTOCOLS);

  const [sosSent, setSosSent] = useState(false);

  useEffect(() => {
    document.body.setAttribute('data-mode', displayMode);
    document.documentElement.classList.toggle('dark', displayMode !== 'light');
  }, [displayMode]);

  useEffect(() => {
    if (alertState === 'critical') {
      document.title = 'NAMIB-1 // Alerte Critique';
    } else if (activeTab === 'paquetage') {
      document.title = 'NAMIB-1 // Check-list & Paquetage';
    } else if (activeTab === 'star-cmd') {
      document.title = 'NAMIB-1 // Star Command';
    } else {
      document.title = 'NAMIB-1 // Cockpit Survie';
    }
  }, [activeTab, alertState]);

  const handleToggleChecklistItem = useCallback(
    (id: string) => {
      setChecklistItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (missionProfile === 'short') {
            return { ...item, checkedShort: !item.checkedShort };
          }
          return { ...item, checkedRaid: !item.checkedRaid };
        })
      );
    },
    [missionProfile]
  );

  const handleToggleCampProtocol = useCallback((id: string) => {
    setCampProtocols((prev) =>
      prev.map((p) => (p.id === id ? { ...p, checked: !p.checked } : p))
    );
  }, []);

  const handleTriggerSos = useCallback(() => {
    setSosSent(true);
  }, []);

  const handleResetSos = useCallback(() => {
    setSosSent(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <GlobalHeader
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
        alertState={alertState}
        latencySec="1.1s"
      />

      {activeTab === 'survie' && (
        <CockpitSurvieView
          alertState={alertState}
          onToggleAlertState={setAlertState}
          muleRecalled={muleRecalled}
          onToggleMuleRecall={() => setMuleRecalled((v) => !v)}
          thermalShelterActive={thermalShelterActive}
          onToggleThermalShelter={() => setThermalShelterActive((v) => !v)}
        />
      )}

      {activeTab === 'paquetage' && (
        <ChecklistPaquetageView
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

      {activeTab === 'star-cmd' && (
        <StarCommandView
          alertState={alertState}
          sosSent={sosSent}
          onTriggerSos={handleTriggerSos}
          onResetSos={handleResetSos}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        alertState={alertState}
      />
    </div>
  );
}

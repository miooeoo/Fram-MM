import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import TankDetail from './components/TankDetail';
import GrowthLog from './components/GrowthLog';
import CCTVMonitor from './components/CCTVMonitor';
import BottomNav from './components/BottomNav';
import EmergencyModal from './components/EmergencyModal';
import { AppRoute } from './types';

const App: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(AppRoute.DASHBOARD);
  const [selectedTankId, setSelectedTankId] = useState<string | null>(null);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
  const [alertResolved, setAlertResolved] = useState(false);

  const navigateTo = (route: AppRoute) => {
    setCurrentRoute(route);
    setSelectedTankId(null);
    window.scrollTo(0, 0);
  };

  const handleTankSelect = (id: string) => {
    setSelectedTankId(id);
    setCurrentRoute(AppRoute.DETAIL);
    window.scrollTo(0, 0);
  };

  const triggerEmergency = () => {
    setIsEmergencyOpen(true);
    setAlertResolved(false);
  };

  const resolveEmergency = () => {
    // Simulate API call to turn on oxygen
    setTimeout(() => {
        setIsEmergencyOpen(false);
        setAlertResolved(true);
        // Navigate to detail to show "stable" (simulated)
        if (!selectedTankId) {
            handleTankSelect('3'); 
        }
    }, 500);
  };

  // Render current view
  const renderView = () => {
    switch (currentRoute) {
      case AppRoute.DETAIL:
        return selectedTankId ? (
          <TankDetail tankId={selectedTankId} onBack={() => navigateTo(AppRoute.DASHBOARD)} />
        ) : (
          <Dashboard onTankSelect={handleTankSelect} triggerEmergency={triggerEmergency} />
        );
      case AppRoute.GROWTH_LOG:
        return <GrowthLog />;
      case AppRoute.CCTV:
        return <CCTVMonitor />;
      case AppRoute.DASHBOARD:
      default:
        return <Dashboard onTankSelect={handleTankSelect} triggerEmergency={triggerEmergency} />;
    }
  };

  return (
    <div className="mx-auto max-w-md bg-surface-dark min-h-screen relative shadow-2xl overflow-hidden">
        {renderView()}
        
        {/* Only show BottomNav on main screens, hide on Detail view for immersion or show if preferred. 
            Design usually dictates hiding it on deep details, but keeping for easy nav is also fine.
            Let's hide it on Detail view to match the provided screenshot style which implies a full screen experience.
        */}
        {currentRoute !== AppRoute.DETAIL && (
            <BottomNav currentRoute={currentRoute} onNavigate={navigateTo} />
        )}

        <EmergencyModal 
            isOpen={isEmergencyOpen} 
            onClose={() => setIsEmergencyOpen(false)} 
            onResolve={resolveEmergency} 
        />
        
        {/* Toast Notification for Resolution */}
        {alertResolved && (
            <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[60] bg-accent/90 backdrop-blur text-black px-6 py-3 rounded-full shadow-lg border border-accent animate-bounce-slight flex items-center gap-2">
                <span className="material-symbols-outlined">check_circle</span>
                <span className="font-bold">산소 공급기 가동 완료. 수치 정상화 중.</span>
            </div>
        )}
    </div>
  );
};

export default App;
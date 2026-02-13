import React, { useState } from 'react';
import { View, Text, StyleSheet, StatusBar, SafeAreaView } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';

import Dashboard from './components/Dashboard';
import TankDetail from './components/TankDetail';
import GrowthLog from './components/GrowthLog';
import CCTVMonitor from './components/CCTVMonitor';
import BottomNav from './components/BottomNav';
import EmergencyModal from './components/EmergencyModal';
import { AppRoute } from './types';

export default function App() {
    const [currentRoute, setCurrentRoute] = useState<AppRoute>(AppRoute.DASHBOARD);
    const [selectedTankId, setSelectedTankId] = useState<string | null>(null);
    const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
    const [alertResolved, setAlertResolved] = useState(false);

    const navigateTo = (route: AppRoute) => {
        setCurrentRoute(route);
        setSelectedTankId(null);
    };

    const handleTankSelect = (id: string) => {
        setSelectedTankId(id);
        setCurrentRoute(AppRoute.DETAIL);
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
                setSelectedTankId('3'); // Default to critical tank for demo
                setCurrentRoute(AppRoute.DETAIL);
            }

            // Hide toast after 3 seconds
            setTimeout(() => setAlertResolved(false), 3000);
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
        <SafeAreaView style={styles.container}>
            <ExpoStatusBar style="light" backgroundColor="#111827" />

            <View style={styles.content}>
                {renderView()}
            </View>

            {/* Bottom Nav */}
            {currentRoute !== AppRoute.DETAIL && (
                <View style={{ height: 75 }}>
                    <BottomNav currentRoute={currentRoute} onNavigate={navigateTo} />
                </View>
            )}

            <EmergencyModal
                isOpen={isEmergencyOpen}
                onClose={() => setIsEmergencyOpen(false)}
                onResolve={resolveEmergency}
            />

            {/* Toast Notification for Resolution */}
            {alertResolved && (
                <View style={styles.toast}>
                    <MaterialIcons name="check-circle" size={20} color="black" />
                    <Text style={styles.toastText}>산소 공급기 가동 완료. 수치 정상화 중.</Text>
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827', // surface-dark
        paddingTop: StatusBar.currentHeight,
    },
    content: {
        flex: 1,
    },
    toast: {
        position: 'absolute',
        top: 50,
        alignSelf: 'center',
        zIndex: 100,
        backgroundColor: 'rgba(0, 251, 188, 0.9)', // accent
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 9999,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: '#00FBBC',
        shadowColor: '#00FBBC',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    toastText: {
        fontWeight: 'bold',
        color: 'black',
    },
});

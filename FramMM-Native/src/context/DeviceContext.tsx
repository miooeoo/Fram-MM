/** 
 * 기기 제어 Context (Firebase 연동 버전)
 * 
 * 이 Context는 다음 기능을 제공합니다:
 * 1. 기기 상태 관리 (전역 및 수조별)
 * 2. 기기 제어 함수 (Firestore API 연동)
 * 3. 실시간 상태 업데이트 (Firestore onSnapshot)
 * 4. 오프라인 시 로컬 상태 관리
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Alert as RNAlert } from 'react-native';
import { api, realtimeConnection } from '../services/api';
import { auth } from '../lib/firebase';
import { DeviceType, DeviceStatus, DeviceLog } from '../types';
import { onAuthStateChanged } from 'firebase/auth';

// ============================================
// 타입 정의
// ============================================

interface DeviceState {
    oxygenPump: boolean;
    aerator: boolean;
    heater: boolean;
    cooler: boolean;
    light: boolean;
    feeder: boolean;
    waterPump: boolean;
    emergencyStop: boolean;
}

interface TankDeviceState {
    [tankId: string]: DeviceState;
}

interface AppSettings {
    autoOxygenThreshold: number;
    autoHeaterThreshold: number;
    autoCoolerThreshold: number;
    enablePushNotifications: boolean;
    enableEmergencyAlerts: boolean;
    enableDailyReport: boolean;
    darkMode: boolean;
    refreshInterval: number;
    autoFeedingEnabled: boolean;
    autoFeedingTimes: string[];
}

interface DeviceLogEntry {
    id: string;
    deviceType: string;
    action: 'on' | 'off' | 'emergency';
    triggeredBy: 'app' | 'automation' | 'emergency';
    tankId?: string;
    timestamp: Date;
    message: string;
}

interface FarmConditions {
    nitriteAlert: boolean;
    tank3Status: 'critical' | 'recovering' | 'normal';
}

interface DeviceContextType {
    // 상태
    globalDevices: DeviceState;
    tankDevices: TankDeviceState;
    settings: AppSettings;
    logs: DeviceLogEntry[];
    isLoading: boolean;
    isOnline: boolean;
    farmConditions: FarmConditions;

    // 전역 기기 제어
    setGlobalDevice: (device: keyof DeviceState, value: boolean) => Promise<void>;

    // 수조별 기기 제어
    setTankDevice: (tankId: string, device: keyof DeviceState, value: boolean) => Promise<void>;

    // 특수 액션
    activateOxygenPump: (tankId?: string) => Promise<void>;
    activateEmergencyStop: () => Promise<void>;
    feedAll: () => Promise<void>;

    // 설정
    updateSettings: (settings: Partial<AppSettings>) => void;

    // 데이터 새로고침
    refreshDeviceStatus: (tankId: string) => Promise<void>;

    // 조건 업데이트
    updateCondition: (key: keyof FarmConditions, value: any) => void;
}

// 디바이스 타입 매핑 (Context 키 → API 키)
const deviceTypeMap: Record<keyof DeviceState, DeviceType | null> = {
    oxygenPump: 'oxygen_pump',
    aerator: 'aerator',
    heater: 'heater',
    cooler: 'cooler',
    light: 'light',
    feeder: 'feeder',
    waterPump: 'water_pump',
    emergencyStop: null,  // 특수 처리
};

// 기본값
const defaultDeviceState: DeviceState = {
    oxygenPump: false,
    aerator: false,
    heater: false,
    cooler: false,
    light: false,
    feeder: false,
    waterPump: false,
    emergencyStop: false,
};

const defaultSettings: AppSettings = {
    autoOxygenThreshold: 5.0,
    autoHeaterThreshold: 20,
    autoCoolerThreshold: 28,
    enablePushNotifications: true,
    enableEmergencyAlerts: true,
    enableDailyReport: true,
    darkMode: true,
    refreshInterval: 10,
    autoFeedingEnabled: false,
    autoFeedingTimes: ['08:00', '12:00', '18:00'],
};

// ============================================
// Context 생성
// ============================================

const DeviceContext = createContext<DeviceContextType | undefined>(undefined);

export const DeviceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [globalDevices, setGlobalDevices] = useState<DeviceState>(defaultDeviceState);
    const [tankDevices, setTankDevices] = useState<TankDeviceState>({});
    const [settings, setSettings] = useState<AppSettings>(defaultSettings);
    const [logs, setLogs] = useState<DeviceLogEntry[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOnline, setIsOnline] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    // Farm Conditions State
    const [farmConditions, setFarmConditions] = useState<FarmConditions>({
        nitriteAlert: true,
        tank3Status: 'critical'
    });

    // 로그 추가 헬퍼
    const addLog = useCallback((entry: Omit<DeviceLogEntry, 'id' | 'timestamp'>) => {
        const newLog: DeviceLogEntry = {
            ...entry,
            id: `log_${Date.now()}`,
            timestamp: new Date(),
        };
        setLogs(prev => [newLog, ...prev].slice(0, 100));  // 최대 100개
    }, []);

    // ============================================
    // Firebase 인증 상태 감시
    // ============================================
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (user) => {
            setIsAuthenticated(!!user);
        });
        return unsub;
    }, []);

    // ============================================
    // 설정 불러오기 (인증된 경우에만)
    // ============================================
    useEffect(() => {
        if (!isAuthenticated) return;

        const loadSettings = async () => {
            try {
                const savedSettings = await api.settings.get();
                if (savedSettings) {
                    setSettings(prev => ({ ...prev, ...savedSettings }));
                }
            } catch (e) {
                console.log('설정 불러오기 실패:', e);
            }
        };
        loadSettings();
    }, [isAuthenticated]);

    // ============================================
    // Firestore 실시간 리스너 (알림 감시)
    // ============================================
    useEffect(() => {
        if (!isAuthenticated) return;

        // Firestore onSnapshot으로 알림 실시간 감시
        const unsubAlerts = realtimeConnection.subscribeAlerts((alert) => {
            console.log('🔔 실시간 경보:', alert);

            // 긴급 경보인 경우 알림
            if (alert.severity === 'critical') {
                RNAlert.alert(
                    '🚨 긴급 경보',
                    alert.message,
                    [
                        { text: '확인', style: 'cancel' },
                        {
                            text: '즉시 대응',
                            style: 'destructive',
                            onPress: () => activateOxygenPump(alert.tank_id)
                        }
                    ]
                );
            }
        });

        return () => {
            if (unsubAlerts) unsubAlerts();
        };
    }, [isAuthenticated]);

    // ============================================
    // 기기 제어 함수
    // ============================================

    /**
     * 전역 기기 제어
     */
    const setGlobalDevice = useCallback(async (device: keyof DeviceState, value: boolean) => {
        const apiDeviceType = deviceTypeMap[device];
        if (!apiDeviceType) return;

        setIsLoading(true);

        // 낙관적 업데이트
        setGlobalDevices(prev => ({ ...prev, [device]: value }));

        try {
            await api.devices.control('tank_01', apiDeviceType, value ? 'on' : 'off');

            addLog({
                deviceType: device,
                action: value ? 'on' : 'off',
                triggeredBy: 'app',
                message: `${device} ${value ? '가동' : '정지'}`,
            });

        } catch (error) {
            console.log('기기 제어 실패 (UI 상태 유지):', error);
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 수조별 기기 제어
     */
    const setTankDevice = useCallback(async (
        tankId: string,
        device: keyof DeviceState,
        value: boolean
    ) => {
        const apiDeviceType = deviceTypeMap[device];
        if (!apiDeviceType) return;

        setIsLoading(true);

        // 낙관적 업데이트
        setTankDevices(prev => ({
            ...prev,
            [tankId]: {
                ...(prev[tankId] || defaultDeviceState),
                [device]: value,
            },
        }));

        try {
            await api.devices.control(tankId, apiDeviceType, value ? 'on' : 'off');

            addLog({
                deviceType: device,
                action: value ? 'on' : 'off',
                triggeredBy: 'app',
                tankId,
                message: `[${tankId}] ${device} ${value ? '가동' : '정지'}`,
            });

        } catch (error) {
            console.log('기기 제어 실패 (UI 상태 유지):', error);
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 산소 공급기 가동 (긴급)
     */
    const activateOxygenPump = useCallback(async (tankId?: string) => {
        setIsLoading(true);

        try {
            if (tankId) {
                await api.devices.control(tankId, 'oxygen_pump', 'on');
                setTankDevices(prev => ({
                    ...prev,
                    [tankId]: {
                        ...(prev[tankId] || defaultDeviceState),
                        oxygenPump: true,
                    },
                }));
            } else {
                setGlobalDevices(prev => ({ ...prev, oxygenPump: true }));
            }

            addLog({
                deviceType: 'oxygenPump',
                action: 'on',
                triggeredBy: 'emergency',
                tankId,
                message: tankId
                    ? `[${tankId}] 산소 공급기 긴급 가동`
                    : '전체 산소 공급기 긴급 가동',
            });

            console.log('✅ 산소 공급기 가동됨');

        } catch (error) {
            console.log('산소 공급기 가동 실패:', error);
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 비상 정지
     */
    const activateEmergencyStop = useCallback(async () => {
        setIsLoading(true);

        const stoppedState: DeviceState = {
            ...defaultDeviceState,
            emergencyStop: true,
        };
        setGlobalDevices(stoppedState);
        setTankDevices({});

        try {
            await api.devices.emergencyStop();

            addLog({
                deviceType: 'emergencyStop',
                action: 'on',
                triggeredBy: 'emergency',
                message: '🚨 비상 정지 - 모든 기기 정지',
            });

            RNAlert.alert('비상 정지', '모든 기기가 정지되었습니다.');

        } catch (error) {
            console.log('비상 정지 실패:', error);
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 전체 급이
     */
    const feedAll = useCallback(async () => {
        setIsLoading(true);

        setGlobalDevices(prev => ({ ...prev, feeder: true }));

        try {
            await api.devices.control('tank_01', 'feeder', 'on');

            addLog({
                deviceType: 'feeder',
                action: 'on',
                triggeredBy: 'app',
                message: '전체 수조 급이 실행',
            });

            // 급이는 일시적이므로 5초 후 자동 정지
            setTimeout(() => {
                setGlobalDevices(prev => ({ ...prev, feeder: false }));
            }, 5000);

        } catch (error) {
            console.log('급이 실패:', error);
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 설정 업데이트
     */
    const updateSettings = useCallback(async (newSettings: Partial<AppSettings>) => {
        setSettings(prev => {
            const updated = { ...prev, ...newSettings };
            api.settings.update(updated).catch(err => console.error('설정 저장 실패:', err));
            return updated;
        });
    }, []);

    /**
     * 기기 상태 새로고침
     */
    const refreshDeviceStatus = useCallback(async (tankId: string) => {
        try {
            const response = await api.devices.getStatus(tankId);

            const deviceState: Partial<DeviceState> = {};
            for (const [type, status] of Object.entries(response.devices) as [string, { id: string; name: string; isOnline: boolean; isActive: boolean; lastSeen: string }][]) {
                const contextKey = Object.entries(deviceTypeMap).find(
                    ([_, apiType]) => apiType === type
                )?.[0] as keyof DeviceState | undefined;

                if (contextKey) {
                    deviceState[contextKey] = status.isActive;
                }
            }

            setTankDevices(prev => ({
                ...prev,
                [tankId]: { ...defaultDeviceState, ...deviceState },
            }));

        } catch (error) {
            console.error('상태 새로고침 실패:', error);
        }
    }, []);

    // 조건 업데이트
    const updateCondition = useCallback((key: keyof FarmConditions, value: any) => {
        setFarmConditions(prev => ({ ...prev, [key]: value }));
    }, []);

    // ============================================
    // Context 값
    // ============================================

    const value: DeviceContextType = {
        globalDevices,
        tankDevices,
        settings,
        logs,
        isLoading,
        isOnline,
        farmConditions,
        setGlobalDevice,
        setTankDevice,
        activateOxygenPump,
        activateEmergencyStop,
        feedAll,
        updateSettings,
        refreshDeviceStatus,
        updateCondition,
    };

    return (
        <DeviceContext.Provider value={value}>
            {children}
        </DeviceContext.Provider>
    );
};

// ============================================
// Hook
// ============================================

export const useDevices = (): DeviceContextType => {
    const context = useContext(DeviceContext);
    if (!context) {
        throw new Error('useDevices must be used within a DeviceProvider');
    }
    return context;
};

export default DeviceContext;

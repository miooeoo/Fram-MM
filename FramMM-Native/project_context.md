# Project Context 
export interface TankData {
    id: string;
    name: string;
    type: string;
    temp: number;
    ph: number;
    oxygen: number;
    status: 'normal' | 'warning' | 'critical';
    lastUpdated: string;
    imageUrl: string;
}

export interface ChartDataPoint {
    time: string;
    value: number;
}

export interface LogEntry {
    id: string;
    date: string;
    feedAmount: number;
    avgWeight: number;
}

export interface CCTVData {
    id: string;
    name: string;
    location: string;
    status: 'online' | 'offline';
    imageUrl: string;
}

export type RootStackParamList = {
    MainTabs: undefined;
    TankDetail: { tankId: string };
    BusinessReport: { tankId: string; tankName?: string };
    DemoSimulation: undefined;
    FeedScan: { tankId: string; tankName: string };
};

export type MainTabParamList = {
    Dashboard: undefined;
    CCTV: undefined;
    GrowthLog: undefined;
    Settings: undefined;
};
 
 
## File: src/context/DeviceContext.tsx 
`	ypescript 
/** 
 * 기기 제어 Context (실제 API 연동 버전)
 * 
 * 이 Context는 다음 기능을 제공합니다:
 * 1. 기기 상태 관리 (전역 및 수조별)
 * 2. 기기 제어 함수 (API 연동)
 * 3. 실시간 상태 업데이트 (WebSocket)
 * 4. 오프라인 시 로컬 상태 관리
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Alert as RNAlert } from 'react-native';
import { api, DeviceType, DeviceStatus, DeviceLog, realtime } from '../services/api';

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
    farmConditions: FarmConditions; // [NEW]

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

    // 조건 업데이트 [NEW]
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

    // [NEW] Farm Conditions State
    const [farmConditions, setFarmConditions] = useState<FarmConditions>({
        nitriteAlert: true, // Start with Nitrite Alert ON
        tank3Status: 'critical' // Start with Tank 3 Critical
    });

    // 로그 추가 헬퍼 (as before)
    const addLog = useCallback((entry: Omit<DeviceLogEntry, 'id' | 'timestamp'>) => {
        const newLog: DeviceLogEntry = {
            ...entry,
            id: `log_${Date.now()}`,
            timestamp: new Date(),
        };
        setLogs(prev => [newLog, ...prev].slice(0, 100));  // 최대 100개
    }, []);

    // WebSocket 연결 및 실시간 업데이트
    useEffect(() => {
        // [DEMO MODE] 백엔드 연결 없음 - 웹소켓 비활성화
        console.log('데모 모드: 웹소켓 연결 안함');

        /*
        // WebSocket 연결
        realtime.connect();

        // 경보 수신 리스너
        const unsubscribeAlerts = realtime.subscribe('alerts', (alert) => {
            console.log('실시간 경보:', alert);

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
                            onPress: () => activateOxygenPump(alert.tankId)
                        }
                    ]
                );
            }
        });

        return () => {
            unsubscribeAlerts();
            realtime.disconnect();
        };
        */
    }, []);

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
            // 모든 수조에 명령 전송 (실제로는 전역 엔드포인트가 있으면 그것을 사용)
            // 여기서는 첫 번째 수조에만 전송 (데모)
            await api.devices.control('tank_01', apiDeviceType, value ? 'on' : 'off');

            addLog({
                deviceType: device,
                action: value ? 'on' : 'off',
                triggeredBy: 'app',
                message: `${device} ${value ? '가동' : '정지'}`,
            });

        } catch (error) {
            // [DEMO MODE] 실패 시 롤백하지 않음 (UI 반영 유지)
            // setGlobalDevices(prev => ({ ...prev, [device]: !value }));
            console.log('데모 모드: 서버 연결 실패 (UI 상태 유지)');
            // RNAlert.alert('오류', '기기 제어에 실패했습니다. 네트워크를 확인해주세요.');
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
            // [DEMO MODE] 실패 시 롤백하지 않음
            /*
            setTankDevices(prev => ({
                ...prev,
                [tankId]: {
                    ...(prev[tankId] || defaultDeviceState),
                    [device]: !value,
                },
            }));
            */
            console.log('데모 모드: 서버 연결 실패 (UI 상태 유지)');
            // RNAlert.alert('오류', '기기 제어에 실패했습니다.');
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
                // 전역 산소 공급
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
            console.log('데모 모드: 산소 공급기 가동 시뮬레이션 (API 실패 무시)');
            // 실패하더라도 UI상으로는 켜진 상태 유지 (위에서 이미 setTankDevices 했음)
            // RNAlert.alert('오류', '산소 공급기 가동에 실패했습니다.');
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 비상 정지
     */
    const activateEmergencyStop = useCallback(async () => {
        setIsLoading(true);

        // Optimistic UI Update: 모든 기기 정지 상태로 업데이트 (API 실패 시에도 적용)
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
            console.log('데모 모드: 비상 정지 시뮬레이션');
            // RNAlert.alert('오류', '비상 정지에 실패했습니다. 수동으로 기기를 확인해주세요.');
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 전체 급이
     */
    const feedAll = useCallback(async () => {
        setIsLoading(true);

        // Optimistic UI Update: 즉시 켜짐 상태 반영
        setGlobalDevices(prev => ({ ...prev, feeder: true }));

        try {
            // 모든 수조에 급이 명령
            // 실제로는 서버에서 모든 수조의 급이기를 제어
            await api.devices.control('tank_01', 'feeder', 'on');

            addLog({
                deviceType: 'feeder',
                action: 'on',
                triggeredBy: 'app',
                message: '전체 수조 급이 실행',
            });

            // 급이는 일시적이므로 3초 후 자동 정지
            setTimeout(() => {
                setGlobalDevices(prev => ({ ...prev, feeder: false }));
            }, 5000);

        } catch (error) {
            console.log('데모 모드: 급이 시뮬레이션');
            // RNAlert.alert('오류', '급이에 실패했습니다.');
        } finally {
            setIsLoading(false);
        }
    }, [addLog]);

    /**
     * 설정 업데이트
     */
    const updateSettings = useCallback((newSettings: Partial<AppSettings>) => {
        setSettings(prev => ({ ...prev, ...newSettings }));
        // TODO: 서버에 설정 저장
    }, []);

    /**
     * 기기 상태 새로고침
     */
    const refreshDeviceStatus = useCallback(async (tankId: string) => {
        try {
            const response = await api.devices.getStatus(tankId);

            // API 응답을 Context 형식으로 변환
            const deviceState: Partial<DeviceState> = {};
            for (const [type, status] of Object.entries(response.devices)) {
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

    // [NEW] Update Condition
    const updateCondition = useCallback((key: keyof FarmConditions, value: any) => {
        setFarmConditions(prev => ({ ...prev, [key]: value }));
    }, []);

    // ... (existing functions)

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
        farmConditions, // [NEW]
        setGlobalDevice,
        setTankDevice,
        activateOxygenPump,
        activateEmergencyStop,
        feedAll,
        updateSettings,
        refreshDeviceStatus,
        updateCondition, // [NEW]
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
 
` 
 
## File: src/screens/DashboardScreen.tsx 
`	ypescript 
import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Image,
    StyleSheet,
    Switch,
    Alert,
    Animated,
    Easing,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { TankData, RootStackParamList } from '../types';
import TankControlModal from '../components/TankControlModal';
import { MOCK_TANKS } from '../constants';
import EmergencyModal from '../components/EmergencyModal';
import ConnectionStatus from '../components/ConnectionStatus';
import { useDevices } from '../context/DeviceContext';
import SaltDosingModal from '../components/SaltDosingModal';
import DOPredictionChart from '../components/DOPredictionChart';
import AlertListModal, { AlertItem } from '../components/AlertListModal';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

/**
 * 대시보드 화면 - FBM (Fogg Behavior Model) 기반 리팩토링
 * 
 * 핵심 원칙:
 * - Signal Trigger: 문제 수조가 있을 때 스마트 헤더로 즉각 알림
 * - Ability: 위험 수조 반전 색상으로 시각적 구분 최대화
 * - Motivation: 빠른 액션을 컨텍스트에 맞게 표시
 */
const DashboardScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
    const [alertResolved, setAlertResolved] = useState(false);
    const [isConnected, setIsConnected] = useState(true);

    // 복구 중 상태 (산소공급기 작동 후)
    const [isRecovering, setIsRecovering] = useState(false);
    const [recoveringTankId, setRecoveringTankId] = useState<string | null>(null);

    // 복구 완료된 수조 목록 (데모용 - 앱 재시작 시 초기화됨)
    const [recoveredTankIds, setRecoveredTankIds] = useState<string[]>([]);

    // Tank Control Logic
    const [controlModalVisible, setControlModalVisible] = useState(false);
    const [selectedTankForControl, setSelectedTankForControl] = useState<{ id: string, name: string } | null>(null);
    const [showSaltModal, setShowSaltModal] = useState(false);

    // Alert Detail Modal Logic
    const [isAlertListModalOpen, setIsAlertListModalOpen] = useState(false);
    const [resolvedAlerts, setResolvedAlerts] = useState<string[]>([]); // To hide resolved mock alerts locally

    const handleResolveAlert = (id: string, type: 'nitrite' | 'tank') => {
        if (type === 'nitrite') {
            updateCondition('nitriteAlert', false);
            Alert.alert('조치 완료', '아질산 경고가 해제되었습니다.');
        } else if (id === '3' && type === 'tank') {
            // Handle Tank 3 specifically since it is in Context
            updateCondition('tank3Status', 'normal');
            Alert.alert('조치 완료', '3번 수조의 상태가 정상으로 변경되었습니다.');
        } else {
            // Mock resolution for static items
            setResolvedAlerts(prev => [...prev, id]);
            Alert.alert('조치 완료', '해당 경고가 목록에서 제거되었습니다.');
        }
        // Force refresh alerts list if needed or rely on re-render
    };



    const handleOpenControl = (id: string, name: string) => {
        setSelectedTankForControl({ id, name });
        setControlModalVisible(true);
    };

    // 기기 제어 Context & Farm Status
    const {
        globalDevices,
        setGlobalDevice,
        activateOxygenPump,
        activateEmergencyStop,
        feedAll,
        farmConditions, // [NEW]
        updateCondition // [NEW]
    } = useDevices();

    // 수조 데이터를 Context 상태 반영하여 처리
    const processedTanks = useMemo(() => {
        return MOCK_TANKS.map(tank => {
            // 0. Check if resolved locally
            if (resolvedAlerts.includes(tank.id)) {
                return { ...tank, status: 'normal' as const, oxygen: 6.5, ph: 7.0 };
            }

            // Tank 3 Status from Context
            if (tank.id === '3') {
                if (farmConditions.tank3Status === 'critical') {
                    return { ...tank, status: 'critical' as const, oxygen: 3.2 };
                } else if (farmConditions.tank3Status === 'recovering') {
                    return { ...tank, status: 'recovering' as const, oxygen: 4.8 };
                } else if (farmConditions.tank3Status === 'normal') {
                    return { ...tank, status: 'normal' as const, oxygen: 6.5 };
                }
            }
            return tank;
        });
    }, [farmConditions.tank3Status, resolvedAlerts]);

    // 수조를 경고 상태 우선으로 정렬 (critical > recovering > warning > normal)
    const sortedTanks = useMemo(() =>
        [...processedTanks].sort((a, b) => {
            const priority: Record<string, number> = { critical: 0, recovering: 1, warning: 2, normal: 3 };
            return (priority[a.status] ?? 3) - (priority[b.status] ?? 3);
        }),
        [processedTanks]);

    // Construct Dynamic Alert List (Moved here to access sortedTanks/processedTanks)
    const currentAlerts: AlertItem[] = useMemo(() => {
        const alerts: AlertItem[] = [];

        // 1. Nitrite Alert
        if (farmConditions.nitriteAlert) {
            alerts.push({
                id: 'nitrite_alert',
                tankName: '전체 수조',
                title: '아질산 농도 위험',
                type: 'critical',
                message: '아질산염 농도가 1.0ppm 이상 검출되었습니다. 소금 투입이 필요합니다.',
                onResolve: () => handleResolveAlert('nitrite', 'nitrite')
            });
        }

        // 2. Tank 3 Context Alert
        if (farmConditions.tank3Status === 'critical') {
            alerts.push({
                id: 'tank_3_critical',
                tankId: '3',
                tankName: '3번 수조',
                title: '용존산소(DO) 부족',
                type: 'critical',
                message: '현재 DO 수치가 2.8mg/L로 매우 낮습니다. 산소 공급기 확인이 필요합니다.',
                onResolve: () => handleResolveAlert('3', 'tank')
            });
        }

        // 3. Other Alerts from Mock Data (excluding resolved ones)
        processedTanks.forEach(tank => {
            // Already handled Tank 3 above via context, skip duplicate unless logic differs
            if (tank.id !== '3' && (tank.status === 'warning' || tank.status === 'critical') && !resolvedAlerts.includes(tank.id)) {
                alerts.push({
                    id: tank.id,
                    tankId: tank.id,
                    tankName: tank.name,
                    title: tank.status === 'critical' ? '장비 오작동 감지' : '수질 주의 단계',
                    type: tank.status,
                    message: tank.status === 'critical'
                        ? '순환 펌프 작동이 불안정합니다. 점검이 필요합니다.'
                        : 'pH 수치가 기준 범위를 벗어나고 있습니다.',
                    onResolve: () => handleResolveAlert(tank.id, 'tank')
                });
            }
        });

        return alerts;
    }, [farmConditions, processedTanks, resolvedAlerts]);

    // 문제 수조 및 환경 경보 카운트 계산
    const alertStats = useMemo(() => {
        const tankCritical = processedTanks.filter(t => t.status === 'critical').length;
        const tankRecovering = processedTanks.filter(t => t.status === 'recovering').length;
        const tankWarning = processedTanks.filter(t => t.status === 'warning').length;

        // nitriteAlert is a 'warning' level alert
        const conditionWarning = farmConditions.nitriteAlert ? 1 : 0;

        const totalCritical = tankCritical;
        const totalWarning = tankWarning + conditionWarning;
        const totalRecovering = tankRecovering;

        return {
            critical: totalCritical,
            recovering: totalRecovering,
            warning: totalWarning,
            total: totalCritical + totalWarning
        };
    }, [processedTanks, farmConditions.nitriteAlert]);

    const handleTankSelect = (id: string) => {
        navigation.navigate('TankDetail', { tankId: id });
    };

    const triggerEmergency = () => {
        setIsEmergencyOpen(true);
        setAlertResolved(false);
    };

    const resolveEmergency = () => {
        setTimeout(() => {
            setIsEmergencyOpen(false);
            setAlertResolved(true);

            // 복구 중 상태로 전환 (Context Update)
            updateCondition('tank3Status', 'recovering');
            setIsRecovering(true);
            setRecoveringTankId('3'); // Keep purely for UI animation/modal tracking if needed, but depend on context

            setTimeout(() => setAlertResolved(false), 3000);

            // 15초 후 복구 완료 (데모용)
            setTimeout(() => {
                setIsRecovering(false);
                setRecoveringTankId(null);

                // 복구 완료 (Context Update)
                updateCondition('tank3Status', 'normal');

                Alert.alert(
                    '✅ 복구 완료',
                    '3번 수조 용존산소가 정상 수치로 회복되었습니다.\n현재: 6.5 mg/L',
                    [{ text: '확인' }]
                );
            }, 15000);
        }, 500);
    };

    // [DEMO] 아질산 급증 시뮬레이션 -> 실시간 시뮬레이션 화면으로 이동
    const triggerNitriteDemo = () => {
        Alert.alert(
            '🧪 데모 시뮬레이션 모드',
            '남원 양식장 실시간 모니터링 시뮬레이션을 시작하시겠습니까?',
            [
                { text: '취소', style: 'cancel' },
                {
                    text: '시뮬레이션 시작',
                    onPress: () => navigation.navigate('DemoSimulation')
                }
            ]
        );
    };

    // [DEMO Scenario] 아질산 경보 트리거 연출 (Context Update)
    useEffect(() => {
        const timer = setTimeout(() => {
            // Only trigger if not already resolved/triggered previously or simple toggle
            updateCondition('nitriteAlert', true);
        }, 8000);
        return () => clearTimeout(timer);
    }, []);

    const handleApplySalt = () => {
        setShowSaltModal(false);
        updateCondition('nitriteAlert', false); // Resolve in Context
        Alert.alert('조치 완료', '소금 투입으로 아질산 독성이 중화되었습니다. 수질이 안정화되었습니다.');
    };

    const showSaltCalculator = () => {
        // 소금 투입량 계산: 아질산 1.0ppm -> 소금 비율 6:1 -> 필요 소금 농도 6.0ppm
        // 수조 용량 100톤 가정 -> 600g 투입 필요
        Alert.alert(
            '🧂 소금 투입량 자동 계산',
            '아질산 농도: 1.0 ppm\n필요 염분 비율: 6 : 1\n\n[투입 처방]\n천일염 600g을 10분 간격으로 분할 투입합니다.',
            [
                { text: '취소', style: 'cancel' },
                {
                    text: '투입 승인 (Auto)',
                    onPress: () => {
                        Alert.alert('✅ 투입 완료', '자동 급이기를 통해 소금이 투입되었습니다.\n예상 중화 시간: 20분');
                    }
                }
            ]
        );
    };

    // 시스템 상태에 따른 헤더 결정
    const hasAlerts = alertStats.total > 0 || farmConditions.tank3Status === 'recovering'; // Use Context status



    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

                {/* 스마트 헤더 - FBM Signal Trigger */}
                {hasAlerts ? (
                    farmConditions.tank3Status === 'recovering' ? (
                        // 복구 중: 노란색 배너
                        <View style={styles.recoveringHeader}>
                            <View style={styles.recoveringHeaderIcon}>
                                <Ionicons name="sync" size={24} color="#422006" />
                            </View>
                            <View style={styles.alertHeaderInfo}>
                                <Text style={styles.recoveringHeaderTitle}>
                                    🔄 수조 03 복구 중...
                                </Text>
                                <Text style={styles.recoveringHeaderSubtitle}>
                                    산소 공급기 가동 중 · 예상 완료 15분
                                </Text>
                            </View>
                            <View style={styles.recoveringProgress}>
                                <Text style={styles.recoveringProgressText}>DO 4.8</Text>
                                <Ionicons name="trending-up" size={16} color="#422006" />
                            </View>
                        </View>
                    ) : (
                        // 문제 발생 시: 빨간색 경고 배너
                        <TouchableOpacity
                            style={styles.alertHeader}
                            onPress={() => setIsAlertListModalOpen(true)}
                            activeOpacity={0.9}
                        >
                            <View style={styles.alertHeaderIcon}>
                                <Ionicons name="warning" size={24} color="#FEF2F2" />
                            </View>
                            <View style={styles.alertHeaderInfo}>
                                <Text style={styles.alertHeaderTitle}>
                                    {alertStats.total}개 수조 주의 필요
                                </Text>
                                <Text style={styles.alertHeaderSubtitle}>
                                    {alertStats.critical > 0 && `위험 ${alertStats.critical}개`}
                                    {alertStats.critical > 0 && alertStats.warning > 0 && ' · '}
                                    {alertStats.warning > 0 && `경고 ${alertStats.warning}개`}
                                </Text>
                            </View>
                            <View style={styles.alertHeaderAction}>
                                <Text style={styles.alertHeaderActionText}>확인</Text>
                                <Ionicons name="chevron-forward" size={16} color="#FEF2F2" />
                            </View>
                        </TouchableOpacity>
                    )
                ) : (
                    // 정상 상태: 기존 프로필 헤더
                    <View style={styles.header}>
                        <View style={styles.avatarContainer}>
                            <Image
                                source={{ uri: 'https://picsum.photos/id/64/200/200' }}
                                style={styles.avatar}
                            />
                            <View style={styles.onlineIndicator} />
                        </View>
                        <View style={styles.headerInfo}>
                            <Text style={styles.greeting}>안녕하세요, 김양식님</Text>
                            <View style={styles.locationRow}>
                                <Ionicons name="location-outline" size={14} color={colors.text.muted} />
                                <Text style={styles.locationText}>제1양식장 - A구역</Text>
                            </View>
                            <View style={styles.locationRow}>
                                <Ionicons name="cloud-outline" size={14} color={colors.text.muted} />
                                <Text style={styles.locationText}>26°C 약간 흐림</Text>
                            </View>
                        </View>
                        <TouchableOpacity style={styles.notiButton}>
                            <Ionicons name="notifications-outline" size={24} color={colors.text.main} />
                            <View style={styles.notiBadge} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* 시스템 상태 배너 - 정상일 때만 표시 */}
                {!hasAlerts && (
                    <View style={styles.statusBanner}>
                        <View style={styles.statusIcon}>
                            <Ionicons name="checkmark-circle" size={28} color={colors.accent} />
                        </View>
                        <View style={styles.statusInfo}>
                            <Text style={styles.statusTitle}>모든 시스템 정상</Text>
                            <Text style={styles.statusSubtitle}>현재 모든 수조의 수질이 최적입니다.</Text>
                        </View>
                    </View>
                )}

                {/* Nitrite Alert Banner (Scenario 3) */}
                {farmConditions.nitriteAlert && (
                    <TouchableOpacity
                        style={styles.nitriteAlertBox}
                        onPress={() => setShowSaltModal(true)}
                    >
                        <View style={styles.nitriteAlertContent}>
                            <Ionicons name="notifications" size={20} color="#fff" />
                            <Text style={styles.nitriteAlertText}>🚨 아질산 1.0ppm 검출되었습니다! (클릭하여 조치)</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#fff" />
                    </TouchableOpacity>
                )}

                {/* Connection Status Banner */}
                <ConnectionStatus
                    isConnected={isConnected}
                    lastUpdated="방금 전"
                />

                {/* BFT 특화 기능 - 우선 순위 상향 */}
                <View style={styles.bftSection}>
                    <Text style={styles.bftSectionTitle}>🧫 BFT 특화 기능</Text>
                    <View style={styles.bftButtonRow}>
                        <TouchableOpacity
                            style={[styles.bftButton, { backgroundColor: '#D97706' }]}
                            onPress={() => navigation.navigate('DemoSimulation')}
                        >
                            <MaterialCommunityIcons name="bacteria" size={22} color="#fff" />
                            <Text style={styles.bftButtonText}>C/N 비율{'\n'}시뮬레이션</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.bftButton, { backgroundColor: colors.primary }]}
                            onPress={() => navigation.navigate('FeedScan', { tankId: '1', tankName: '1번 수조' })}
                        >
                            <MaterialCommunityIcons name="scan-helper" size={22} color="#fff" />
                            <Text style={styles.bftButtonText}>사료 성분표{'\n'}AI 스캔</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>수조 모니터링</Text>
                    <TouchableOpacity>
                        <Text style={styles.seeAllText}>전체보기</Text>
                    </TouchableOpacity>
                </View>

                {sortedTanks.map((tank) => (
                    <TouchableOpacity
                        key={tank.id}
                        activeOpacity={0.9}
                        onPress={() => navigation.navigate('TankDetail', { tankId: tank.id })}
                        style={[styles.tankCard, (styles as any)[`statusBorder${tank.status}`]]}
                    >
                        <View style={styles.cardHeader}>
                            <View>
                                <Text style={styles.tankName}>{tank.name}</Text>
                                <Text style={styles.speciesText}>{tank.type}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <View style={[styles.statusBadge, (styles as any)[`badge${tank.status}`]]}>
                                    <Text style={[styles.statusText, (styles as any)[`text${tank.status}`]]}>
                                        {tank.status === 'normal' ? '정상' :
                                            tank.status === 'warning' ? '주의' :
                                                tank.status === 'recovering' ? '복구 중' : '위험'}
                                    </Text>
                                </View>
                                {/* 설정 버튼 추가 */}
                                <TouchableOpacity
                                    onPress={(e) => {
                                        e.stopPropagation(); // 카드 클릭 방지
                                        handleOpenControl(tank.id, tank.name);
                                    }}
                                    style={styles.settingButton}
                                >
                                    <Ionicons name="settings-sharp" size={20} color={colors.text.muted} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.cardContent}>
                            <View style={styles.metricItem}>
                                <Ionicons name="thermometer" size={16} color={colors.text.muted} />
                                <Text style={styles.metricValue}>{tank.temp}°C</Text>
                            </View>
                            <View style={styles.metricItem}>
                                <Ionicons name="water" size={16} color={colors.text.muted} />
                                <Text style={styles.metricValue}>{tank.ph}pH</Text>
                            </View>
                            <View style={styles.metricItem}>
                                <MaterialCommunityIcons name="molecule" size={16} color={colors.text.muted} />
                                <Text style={styles.metricValue}>{tank.oxygen}mg/L</Text>
                            </View>
                        </View>

                        {tank.status !== 'normal' && (
                            <View style={styles.alertMessage}>
                                <Ionicons
                                    name={tank.status === 'recovering' ? "sync" : "alert-circle"}
                                    size={16}
                                    color={tank.status === 'warning' ? colors.warning :
                                        tank.status === 'recovering' ? '#D97706' : colors.danger}
                                />
                                <Text style={[styles.alertText, {
                                    color: tank.status === 'warning' ? colors.warning :
                                        tank.status === 'recovering' ? '#D97706' : colors.danger
                                }]}>
                                    {tank.status === 'warning' ? '수질 주의 단계' :
                                        tank.status === 'recovering' ? '산소 공급 중 · DO 회복 진행' : '즉각 조치 필요'}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}

                {/* Recent Alerts - 경고가 없을 때만 표시 */}
                {!hasAlerts && (
                    <View style={styles.alertsSection}>
                        <View style={styles.alertsHeader}>
                            <Text style={styles.sectionTitle}>최근 알림</Text>
                            <TouchableOpacity>
                                <Text style={styles.alertsViewAll}>모두 보기</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.alertItem}>
                            <View style={styles.alertIcon}>
                                <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                            </View>
                            <View style={styles.alertContent}>
                                <Text style={styles.alertTitle}>수질 최적화 완료</Text>
                                <Text style={styles.alertDesc}>모든 수조의 수질이 최적 상태입니다.</Text>
                            </View>
                            <Text style={styles.alertTime}>1시간 전</Text>
                        </View>
                    </View>
                )}

                {/* DO 예측 차트 - 가장 하단으로 이동 */}
                <DOPredictionChart />

                {/* [DEMO] 시연용 히든 트리거 (하단 여백에 배치) */}
                <TouchableOpacity
                    style={{ alignItems: 'center', padding: 20, opacity: 0.5 }}
                    onPress={triggerNitriteDemo}
                >
                    <Text style={{ color: colors.text.muted, fontSize: 10 }}>[DEMO] 실시간 시뮬레이션 모드 (Phase 1)</Text>
                </TouchableOpacity>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* New Tank Control Modal */}
            {selectedTankForControl && (
                <TankControlModal
                    isVisible={controlModalVisible}
                    onClose={() => setControlModalVisible(false)}
                    tankId={selectedTankForControl.id}
                    tankName={selectedTankForControl.name}
                />
            )}
            {alertResolved && (
                <View style={styles.toast}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.surface.dark} />
                    <Text style={styles.toastText}>산소 공급기 가동 완료. 수치 정상화 중.</Text>
                </View>
            )}

            <EmergencyModal
                isOpen={isEmergencyOpen}
                onClose={() => setIsEmergencyOpen(false)}
                onResolve={resolveEmergency}
            />

            <SaltDosingModal
                isVisible={showSaltModal}
                nitriteLevel={1.0}
                onClose={() => setShowSaltModal(false)}
                onApprove={handleApplySalt}
            />

            <AlertListModal
                visible={isAlertListModalOpen}
                onClose={() => setIsAlertListModalOpen(false)}
                alerts={currentAlerts}
            />
        </View>
    );
};

// 빠른 액션 버튼 컴포넌트


// 수조 카드 컴포넌트 - FBM 반전 색상
interface TankCardProps {
    tank: TankData;
    onPress: () => void;
}

const TankCard: React.FC<TankCardProps> = ({ tank, onPress }) => {
    const [pumpOn, setPumpOn] = useState(true);
    const isCritical = tank.status === 'critical';
    const isWarning = tank.status === 'warning';

    return (
        <TouchableOpacity
            style={[
                styles.tankCard,
                isCritical && styles.tankCardCritical,
                isWarning && styles.tankCardWarning,
            ]}
            onPress={onPress}
            activeOpacity={0.9}
        >
            {/* Critical 상태: 반전 색상 헤더 */}
            {isCritical ? (
                <View style={styles.criticalHeader}>
                    <View style={styles.criticalIconContainer}>
                        <Ionicons name="warning" size={32} color="#FEF2F2" />
                    </View>
                    <View style={styles.criticalInfo}>
                        <Text style={styles.criticalTitle}>{tank.name} - 위험</Text>
                        <Text style={styles.criticalSubtitle}>용존산소 {tank.oxygen} mg/L - 즉시 조치 필요</Text>
                    </View>
                    <TouchableOpacity style={styles.criticalAction}>
                        <Ionicons name="arrow-forward" size={24} color="#FEF2F2" />
                    </TouchableOpacity>
                </View>
            ) : (
                // 일반/경고 상태: 기존 이미지 헤더
                <View style={styles.tankImageContainer}>
                    <Image source={{ uri: tank.imageUrl }} style={styles.tankImage} />
                    <View style={styles.tankImageOverlay} />

                    {isWarning && (
                        <View style={styles.warningBadge}>
                            <Ionicons name="alert-circle" size={16} color={colors.warning} />
                            <Text style={styles.warningBadgeText}>주의</Text>
                        </View>
                    )}

                    <View style={styles.tankHeaderContent}>
                        <View>
                            <Text style={styles.tankName}>{tank.name} - {tank.type}</Text>
                            <Text style={styles.tankUpdated}>최종 업데이트: {tank.lastUpdated}</Text>
                        </View>
                        <View style={styles.liveBadge}>
                            <View style={styles.liveDot} />
                            <Text style={styles.liveText}>실시간</Text>
                        </View>
                    </View>
                </View>
            )}

            {/* Tank Metrics */}
            <View style={[
                styles.metricsContainer,
                isCritical && styles.metricsContainerCritical
            ]}>
                <MetricBox
                    label="수온"
                    value={`${tank.temp}°C`}
                    icon="thermometer"
                    status={isWarning ? 'low' : 'normal'}
                    inverted={isCritical}
                />
                <MetricBox
                    label="pH"
                    value={tank.ph.toString()}
                    icon="flask"
                    status="normal"
                    inverted={isCritical}
                />
                <MetricBox
                    label="용존산소"
                    value={tank.oxygen.toString()}
                    icon="water"
                    status={tank.oxygen < 4 ? 'critical' : 'normal'}
                    inverted={isCritical}
                />
            </View>

            {/* Quick Controls */}
            <View style={[
                styles.controlsRow,
                isCritical && styles.controlsRowCritical
            ]}>
                <TouchableOpacity style={[
                    styles.settingsButton,
                    isCritical && styles.settingsButtonCritical
                ]}>
                    <Ionicons
                        name={isCritical ? "aperture" : "settings"}
                        size={18}
                        color={isCritical ? "#FEF2F2" : "#93c5fd"}
                    />
                    <Text style={[
                        styles.settingsButtonText,
                        isCritical && styles.settingsButtonTextCritical
                    ]}>
                        {isCritical ? "산소 공급 가동" : "설정 조정"}
                    </Text>
                </TouchableOpacity>
                {!isCritical && (
                    <>
                        <View style={styles.divider} />
                        <View style={styles.pumpControl}>
                            <Switch
                                value={pumpOn}
                                onValueChange={setPumpOn}
                                trackColor={{ false: '#374151', true: colors.primary }}
                                thumbColor={pumpOn ? '#ffffff' : '#f4f4f5'}
                                ios_backgroundColor="#374151"
                            />
                            <Text style={styles.pumpLabel}>펌프</Text>
                        </View>
                    </>
                )}
            </View>
        </TouchableOpacity>
    );
};

// 메트릭 박스 컴포넌트
interface MetricBoxProps {
    label: string;
    value: string;
    icon: string;
    status: 'normal' | 'low' | 'critical';
    inverted?: boolean;
}

const MetricBox: React.FC<MetricBoxProps> = ({ label, value, icon, status, inverted }) => {
    const getStatusConfig = () => {
        switch (status) {
            case 'low':
                return { color: colors.warning, icon: 'arrow-down', text: '낮음' };
            case 'critical':
                return { color: inverted ? '#FEF2F2' : colors.danger, icon: 'warning', text: '위험' };
            default:
                return { color: inverted ? 'rgba(255,255,255,0.7)' : colors.accent, icon: 'checkmark', text: '안정' };
        }
    };

    const config = getStatusConfig();

    return (
        <View style={[
            styles.metricBox,
            status === 'critical' && !inverted && styles.metricBoxCritical,
            inverted && styles.metricBoxInverted
        ]}>
            <View style={styles.metricHeader}>
                <Ionicons
                    name={icon as any}
                    size={14}
                    color={inverted ? "rgba(255,255,255,0.6)" : "#9ca3af"}
                />
                <Text style={[
                    styles.metricLabel,
                    inverted && styles.metricLabelInverted
                ]}>{label}</Text>
            </View>
            <Text style={[
                styles.metricValue,
                inverted && styles.metricValueInverted
            ]}>{value}</Text>
            <View style={styles.metricStatus}>
                <Ionicons name={config.icon as any} size={12} color={config.color} />
                <Text style={[styles.metricStatusText, { color: config.color }]}>{config.text}</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    settingButton: {
        padding: 4,
        backgroundColor: colors.surface.dark,
        borderRadius: 8,
    },
    scrollView: {
        flex: 1,
    },

    // 스마트 경고 헤더 - FBM Signal Trigger
    alertHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.danger,
        marginHorizontal: spacing.lg,
        marginTop: 60,
        marginBottom: spacing.lg,
        padding: spacing.lg,
        borderRadius: borderRadius.xl,
        minHeight: 80,
    },
    alertHeaderIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    alertHeaderInfo: {
        flex: 1,
        marginLeft: spacing.lg,
    },
    alertHeaderTitle: {
        color: '#FEF2F2',
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    alertHeaderSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: fontSize.sm,
        marginTop: 2,
    },
    alertHeaderAction: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.lg,
    },
    alertHeaderActionText: {
        color: '#FEF2F2',
        fontSize: fontSize.sm,
        fontWeight: '600',
        marginRight: 4,
    },

    // 복구 중 헤더 스타일 (노란색)
    recoveringHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FCD34D', // Amber-300
        marginHorizontal: spacing.lg,
        marginTop: 60,
        marginBottom: spacing.lg,
        padding: spacing.lg,
        borderRadius: borderRadius.xl,
        minHeight: 80,
    },
    recoveringHeaderIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(66,32,6,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recoveringHeaderTitle: {
        color: '#422006', // Amber-900
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    recoveringHeaderSubtitle: {
        color: '#78350F', // Amber-800
        fontSize: fontSize.sm,
        marginTop: 2,
    },
    recoveringProgress: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.5)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.lg,
        gap: 4,
    },
    recoveringProgressText: {
        color: '#422006',
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },

    // 일반 헤더
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.xl,
        paddingTop: 60,
    },
    avatarContainer: {
        position: 'relative',
    },
    avatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        borderWidth: 2,
        borderColor: colors.accent,
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 16,
        height: 16,
        backgroundColor: colors.accent,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: colors.surface.dark,
    },
    headerInfo: {
        marginLeft: spacing.lg,
    },
    greeting: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    locationText: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginLeft: 4,
    },

    // 상태 배너
    statusBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: spacing.lg,
        padding: spacing.lg,
        backgroundColor: `${colors.accent}1A`,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: `${colors.accent}33`,
    },
    statusIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: `${colors.accent}33`,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statusInfo: {
        flex: 1,
        marginLeft: spacing.lg,
    },
    statusTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    statusSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },

    // 빠른 액션 그리드
    actionsSection: {
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xl,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginBottom: spacing.md,
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
    },
    actionButton: {
        flex: 1,
        minWidth: '45%',
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
        minHeight: 56, // 야외 터치 최적화
    },
    actionButtonPrimary: {
        borderWidth: 2,
        backgroundColor: `${colors.danger}1A`,
    },
    actionIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.sm,
    },
    actionLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },

    // 수조 목록
    tankList: {
        padding: spacing.lg,
    },
    tankCard: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.gray[700],
        marginBottom: spacing.lg,
    },
    tankCardCritical: {
        backgroundColor: colors.danger,
        borderColor: colors.danger,
    },
    tankCardWarning: {
        borderColor: colors.warning,
        borderWidth: 2,
    },
    // 복구 중 상태 스타일
    statusBorderrecovering: {
        borderColor: '#D97706', // Amber-600
        borderWidth: 2,
    },
    badgerecovering: {
        backgroundColor: 'rgba(217, 119, 6, 0.2)',
    },
    textrecovering: {
        color: '#D97706',
    },

    // 경영 대시보드 스타일
    bizDashboard: {
        marginHorizontal: spacing.lg,
        marginTop: spacing.md,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    bizHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    bizTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    bizTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    bizSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
    },
    bizGrid: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    bizCard: {
        flex: 1,
        backgroundColor: colors.surface.lighter,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
    },
    bizLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginBottom: spacing.xs,
    },
    bizValueHighlight: {
        color: colors.text.main,
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: spacing.xs,
    },
    bizValue: {
        color: colors.text.main,
        fontSize: 20,
        fontWeight: 'bold',
    },
    bizSubValue: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 4,
    },
    bizBadgeSafe: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.accent}20`,
        alignSelf: 'flex-start',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    bizBadgeTextSafe: {
        color: colors.accent,
        fontSize: 10,
        fontWeight: 'bold',
    },
    fcrRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    bizProgressBg: {
        height: 4,
        backgroundColor: colors.gray[600],
        borderRadius: 2,
        marginTop: 8,
        marginBottom: 4,
        overflow: 'hidden',
    },
    bizProgressFill: {
        height: '100%',
        backgroundColor: colors.accent,
        borderRadius: 2,
    },
    bizStatusText: {
        color: colors.accent,
        fontSize: 10,
        textAlign: 'right',
    },

    // Critical 반전 헤더
    criticalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.xl,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    criticalIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    criticalInfo: {
        flex: 1,
        marginLeft: spacing.lg,
    },
    criticalTitle: {
        color: '#FEF2F2',
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    criticalSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: fontSize.sm,
        marginTop: 4,
    },
    criticalAction: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },

    // 일반 이미지 헤더
    tankImageContainer: {
        height: 128,
        position: 'relative',
    },
    tankImage: {
        width: '100%',
        height: '100%',
    },
    tankImageOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    warningBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.warning}E6`,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
    },
    warningBadgeText: {
        color: '#1F2937',
        fontSize: fontSize.xs,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    tankHeaderContent: {
        position: 'absolute',
        bottom: 12,
        left: 16,
        right: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    tankName: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    tankUpdated: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: fontSize.xs,
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.accent}1A`,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: borderRadius.md,
        borderWidth: 1,
        borderColor: `${colors.accent}33`,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.accent,
        marginRight: 4,
    },
    liveText: {
        color: colors.accent,
        fontSize: fontSize.xs,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },

    // 메트릭 컨테이너
    metricsContainer: {
        flexDirection: 'row',
        padding: spacing.lg,
        gap: spacing.md,
    },
    metricsContainerCritical: {
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    metricBox: {
        flex: 1,
        backgroundColor: colors.surface.dark,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: `${colors.gray[700]}80`,
    },
    metricBoxCritical: {
        borderColor: `${colors.danger}80`,
    },
    metricBoxInverted: {
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderColor: 'rgba(255,255,255,0.2)',
    },
    metricHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metricLabel: {
        color: "#9ca3af",
        fontSize: fontSize.xs,
    },
    metricLabelInverted: {
        color: 'rgba(255,255,255,0.6)',
    },
    metricValue: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginTop: 4,
    },
    metricValueInverted: {
        color: '#FEF2F2',
    },
    metricStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 2,
    },
    metricStatusText: {
        fontSize: fontSize.xs,
    },

    // 컨트롤 행
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.lg,
    },
    controlsRowCritical: {
        backgroundColor: 'rgba(0,0,0,0.2)',
        paddingTop: spacing.md,
    },
    settingsButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        backgroundColor: `${colors.primary}1A`,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: `${colors.primary}33`,
        gap: spacing.sm,
        minHeight: 48,
    },
    settingsButtonCritical: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderColor: 'rgba(255,255,255,0.3)',
    },
    settingsButtonText: {
        color: '#93c5fd',
        fontSize: fontSize.sm,
        fontWeight: '600',
    },
    settingsButtonTextCritical: {
        color: '#FEF2F2',
    },
    divider: {
        width: 1,
        height: 30,
        backgroundColor: colors.gray[700],
        marginHorizontal: spacing.md,
    },
    pumpControl: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    pumpLabel: {
        color: "#9ca3af",
        fontSize: fontSize.xs,
    },

    // 알림 섹션
    alertsSection: {
        paddingHorizontal: spacing.lg,
        marginTop: spacing.lg,
    },
    alertsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    alertsViewAll: {
        color: colors.primary,
        fontSize: fontSize.sm,
    },
    alertItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        borderLeftWidth: 4,
        borderLeftColor: colors.accent,
    },
    alertIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: `${colors.accent}1A`,
        justifyContent: 'center',
        alignItems: 'center',
    },
    alertContent: {
        flex: 1,
        marginLeft: spacing.md,
    },
    alertTitle: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: '600',
    },
    alertDesc: {
        color: "#9ca3af",
        fontSize: fontSize.xs,
    },
    alertTime: {
        color: "#6b7280",
        fontSize: fontSize.xs,
    },

    // Toast
    toast: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.accent}E6`,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        gap: spacing.sm,
    },
    toastText: {
        color: colors.surface.dark,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },

    // Missing Styles Added
    nitriteAlertBox: {
        backgroundColor: colors.danger,
        marginHorizontal: spacing.lg,
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: colors.danger,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    nitriteAlertContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    nitriteAlertText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginHorizontal: spacing.lg,
        marginTop: spacing.xl,
        marginBottom: spacing.md,
    },
    notiButton: {
        padding: spacing.sm,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.full,
        position: 'relative',
    },
    notiBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.danger,
        borderWidth: 1,
        borderColor: colors.surface.card,
    },
    seeAllText: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[800],
    },
    speciesText: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
        borderWidth: 1,
    },
    badgenormal: {
        backgroundColor: `${colors.status.normal}1A`,
        borderColor: `${colors.status.normal}33`,
    },
    badgewarning: {
        backgroundColor: `${colors.status.warning}1A`,
        borderColor: `${colors.status.warning}33`,
    },
    badgecritical: {
        backgroundColor: `${colors.status.critical}1A`,
        borderColor: `${colors.status.critical}33`,
    },
    statusText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    textnormal: { color: colors.status.normal },
    textwarning: { color: colors.status.warning },
    textcritical: { color: colors.status.critical },
    statusBordernormal: { borderColor: colors.gray[700] },
    statusBorderwarning: { borderColor: colors.warning },
    statusBordercritical: { borderColor: colors.danger },
    cardContent: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        padding: spacing.md,
    },
    metricItem: {
        alignItems: 'center',
        gap: 4,
    },
    alertMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.2)',
        padding: spacing.sm,
        gap: 4,
    },
    alertText: {
        fontSize: fontSize.xs,
        fontWeight: 'bold',
    },
    bftSection: {
        marginHorizontal: spacing.lg,
        marginTop: spacing.md,
        marginBottom: spacing.lg,
    },
    bftSectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: spacing.md,
    },
    bftButtonRow: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    bftButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.lg,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
    },
    bftButtonText: {
        color: '#fff',
        fontSize: fontSize.sm,
        fontWeight: 'bold',
        textAlign: 'center',
    },
});

export default DashboardScreen;
 
` 
 
## File: src/screens/SettingsScreen.tsx 
`	ypescript 
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Switch,
    StyleSheet,
    TextInput,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { useDevices } from '../context/DeviceContext';
import { useBusiness } from '../context/BusinessContext';
import BusinessEditModal from '../components/BusinessEditModal';
import InsightCard from '../components/InsightCard';

/**
 * 설정 화면 - 기기 제어, 알림, 자동화 설정
 */
const SettingsScreen: React.FC = () => {
    const {
        globalDevices,
        setGlobalDevice,
        settings,
        updateSettings,
        logs: deviceLogs,
        activateEmergencyStop,
        activateOxygenPump,
        feedAll,
    } = useDevices();

    const { businessData } = useBusiness();
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const [activeSection, setActiveSection] = useState<string>('devices');

    // 섹션 토글
    const renderSection = (id: string, title: string, icon: string) => (
        <TouchableOpacity
            style={[
                styles.sectionTab,
                activeSection === id && styles.sectionTabActive
            ]}
            onPress={() => setActiveSection(id)}
        >
            <Ionicons
                name={icon as any}
                size={20}
                color={activeSection === id ? colors.primary : colors.text.muted}
            />
            <Text style={[
                styles.sectionTabText,
                activeSection === id && styles.sectionTabTextActive
            ]}>{title}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* 헤더 */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>설정</Text>
                <Text style={styles.headerSubtitle}>기기 제어 및 앱 설정</Text>
            </View>

            {/* 섹션 탭 */}
            <View style={styles.sectionTabs}>
                {renderSection('devices', '제어', 'game-controller')}
                {renderSection('business', '경영', 'bar-chart')}
                {renderSection('automation', '자동화', 'timer')}
                {renderSection('notifications', '알림', 'notifications')}
                {renderSection('independence', '독립', 'briefcase')}
                {renderSection('logs', '로그', 'document-text')}
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* 기기 제어 섹션 (빠른 액션) */}
                {activeSection === 'devices' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>빠른 액션</Text>
                        <Text style={styles.sectionDescription}>
                            자주 사용하는 기기 제어 기능
                        </Text>

                        <View style={styles.actionsGrid}>
                            <ActionButton
                                icon="aperture"
                                label="산소 공급"
                                color={globalDevices.oxygenPump ? colors.accent : colors.text.muted}
                                onPress={() => {
                                    activateOxygenPump();
                                    Alert.alert('산소 공급', '전체 수조 산소 공급을 시작합니다.');
                                }}
                                isPrimary
                            />
                            <ActionButton
                                icon="thermometer"
                                label="히터 제어"
                                color={globalDevices.heater ? colors.warning : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('heater', !globalDevices.heater);
                                    Alert.alert('히터 제어', globalDevices.heater ? '전체 히터를 끕니다.' : '전체 히터를 가동합니다.');
                                }}
                            />
                            <ActionButton
                                icon="water"
                                label="자동 급이"
                                color={globalDevices.feeder ? '#EC4899' : colors.text.muted}
                                onPress={() => feedAll()}
                            />
                            <ActionButton
                                icon="bulb"
                                label="조명 제어"
                                color={globalDevices.light ? '#fbbf24' : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('light', !globalDevices.light);
                                    Alert.alert('조명 제어', globalDevices.light ? '전체 조명을 끕니다.' : '전체 조명을 켭니다.');
                                }}
                            />
                            <ActionButton
                                icon="snow"
                                label="냉각기"
                                color={globalDevices.cooler ? '#22d3ee' : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('cooler', !globalDevices.cooler);
                                    Alert.alert('냉각기 제어', globalDevices.cooler ? '전체 냉각기를 끕니다.' : '전체 냉각기를 가동합니다.');
                                }}
                            />
                            <ActionButton
                                icon="water-outline"
                                label="수질 펌프"
                                color={globalDevices.waterPump ? colors.primary : colors.text.muted}
                                onPress={() => {
                                    setGlobalDevice('waterPump', !globalDevices.waterPump);
                                    Alert.alert('수질 펌프', globalDevices.waterPump ? '전체 펌프를 정지합니다.' : '전체 펌프를 가동합니다.');
                                }}
                            />
                            <ActionButton
                                icon="stop-circle"
                                label="비상 정지"
                                color="#ef4444"
                                onPress={() => {
                                    Alert.alert(
                                        '비상 정지',
                                        '모든 기기를 정지하시겠습니까?',
                                        [
                                            { text: '취소', style: 'cancel' },
                                            {
                                                text: '정지',
                                                style: 'destructive',
                                                onPress: () => activateEmergencyStop()
                                            }
                                        ]
                                    );
                                }}
                            />
                        </View>
                    </View>
                )}

                {/* 경영 섹션 (New) */}
                {activeSection === 'business' && (
                    <View style={styles.section}>
                        <View style={styles.bizHeader}>
                            <View style={styles.bizTitleRow}>
                                <Ionicons name="bar-chart" size={20} color={colors.primary} />
                                <Text style={styles.bizTitle}>2026년 예상 경영 성과</Text>
                            </View>
                            <TouchableOpacity onPress={() => setIsEditModalOpen(true)}>
                                <Ionicons name="create-outline" size={24} color={colors.text.muted} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.bizGrid}>
                            {/* Net Profit Card */}
                            <View style={styles.bizCard}>
                                <Text style={styles.bizLabel}>예상 순수익</Text>
                                <CountUp
                                    end={businessData.netProfit}
                                    suffix="원"
                                    style={styles.bizValueHighlight}
                                />
                                <View style={styles.bizBadgeSafe}>
                                    <Text style={styles.bizBadgeTextSafe}>
                                        전년 대비 +{(Number(businessData.netProfit) / 48000000 * 10 - 10).toFixed(1)}%
                                    </Text>
                                </View>
                            </View>

                            {/* FCR Card */}
                            <View style={styles.bizCard}>
                                <View style={styles.fcrRow}>
                                    <Text style={styles.bizLabel}>목표 FCR </Text>
                                    <Text style={[styles.bizLabel, { color: colors.primary }]}>
                                        {businessData.targetFcr}
                                    </Text>
                                </View>

                                <View style={styles.bizProgressBg}>
                                    <View style={[styles.bizProgressFill, { width: `${(Number(businessData.targetFcr) / Number(businessData.currentFcr)) * 100}%` }]} />
                                </View>

                                <Text style={styles.bizValue}>{businessData.currentFcr}</Text>
                                <Text style={styles.bizStatusText}>
                                    {Number(businessData.currentFcr) <= Number(businessData.targetFcr) ? '목표 달성!' : '개선 필요'}
                                </Text>
                            </View>
                        </View>

                        {/* Insight Card */}
                        <View style={{ marginTop: spacing.lg }}>
                            <InsightCard onPress={() => { }} />
                        </View>
                    </View>
                )}

                {/* 자동화 섹션 */}
                {activeSection === 'automation' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>자동화 설정</Text>
                        <Text style={styles.sectionDescription}>
                            센서 데이터 기반 자동 제어
                        </Text>

                        {/* 자동 산소 공급 */}
                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: `${colors.accent}1A` }]}>
                                    <Ionicons name="water" size={20} color={colors.accent} />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>자동 산소 공급</Text>
                                    <Text style={styles.automationDesc}>
                                        용존산소가 {settings.autoOxygenThreshold}mg/L 이하일 때 자동 가동
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.thresholdRow}>
                                <Text style={styles.thresholdLabel}>임계값 (mg/L)</Text>
                                <View style={styles.thresholdInput}>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoOxygenThreshold: Math.max(3, settings.autoOxygenThreshold - 0.5)
                                        })}
                                    >
                                        <Ionicons name="remove" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                    <Text style={styles.thresholdValue}>{settings.autoOxygenThreshold}</Text>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoOxygenThreshold: Math.min(8, settings.autoOxygenThreshold + 0.5)
                                        })}
                                    >
                                        <Ionicons name="add" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 자동 히터 */}
                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: `${colors.warning}1A` }]}>
                                    <Ionicons name="thermometer" size={20} color={colors.warning} />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>자동 히터</Text>
                                    <Text style={styles.automationDesc}>
                                        수온이 {settings.autoHeaterThreshold}°C 이하일 때 자동 가동
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.thresholdRow}>
                                <Text style={styles.thresholdLabel}>임계값 (°C)</Text>
                                <View style={styles.thresholdInput}>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoHeaterThreshold: Math.max(15, settings.autoHeaterThreshold - 1)
                                        })}
                                    >
                                        <Ionicons name="remove" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                    <Text style={styles.thresholdValue}>{settings.autoHeaterThreshold}</Text>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoHeaterThreshold: Math.min(25, settings.autoHeaterThreshold + 1)
                                        })}
                                    >
                                        <Ionicons name="add" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 자동 냉각 */}
                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: '#22d3ee1A' }]}>
                                    <Ionicons name="snow" size={20} color="#22d3ee" />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>자동 냉각</Text>
                                    <Text style={styles.automationDesc}>
                                        수온이 {settings.autoCoolerThreshold}°C 이상일 때 자동 가동
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.thresholdRow}>
                                <Text style={styles.thresholdLabel}>임계값 (°C)</Text>
                                <View style={styles.thresholdInput}>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoCoolerThreshold: Math.max(25, settings.autoCoolerThreshold - 1)
                                        })}
                                    >
                                        <Ionicons name="remove" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                    <Text style={styles.thresholdValue}>{settings.autoCoolerThreshold}</Text>
                                    <TouchableOpacity
                                        style={styles.thresholdButton}
                                        onPress={() => updateSettings({
                                            autoCoolerThreshold: Math.min(35, settings.autoCoolerThreshold + 1)
                                        })}
                                    >
                                        <Ionicons name="add" size={20} color={colors.text.main} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 자동 급이 */}
                        <DeviceToggle
                            icon="restaurant"
                            label="자동 급이"
                            description="설정된 시간에 자동 급이"
                            value={settings.autoFeedingEnabled}
                            onToggle={(v) => updateSettings({ autoFeedingEnabled: v })}
                            color="#a78bfa"
                        />

                        {settings.autoFeedingEnabled && (
                            <View style={styles.feedingTimes}>
                                <Text style={styles.feedingTimesLabel}>급이 시간</Text>
                                <View style={styles.feedingTimesList}>
                                    {settings.autoFeedingTimes.map((time, index) => (
                                        <View key={index} style={styles.feedingTimeItem}>
                                            <Ionicons name="time" size={14} color={colors.primary} />
                                            <Text style={styles.feedingTimeText}>{time}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}
                    </View>
                )}

                {/* 알림 섹션 */}
                {activeSection === 'notifications' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>알림 설정</Text>

                        <DeviceToggle
                            icon="notifications"
                            label="푸시 알림"
                            description="앱 알림 수신"
                            value={settings.enablePushNotifications}
                            onToggle={(v) => updateSettings({ enablePushNotifications: v })}
                            color={colors.primary}
                        />
                        <DeviceToggle
                            icon="warning"
                            label="긴급 알림"
                            description="위험 수치 감지 시 즉시 알림"
                            value={settings.enableEmergencyAlerts}
                            onToggle={(v) => updateSettings({ enableEmergencyAlerts: v })}
                            color={colors.danger}
                        />
                        <DeviceToggle
                            icon="document-text"
                            label="일일 리포트"
                            description="매일 아침 양식장 현황 보고"
                            value={settings.enableDailyReport}
                            onToggle={(v) => updateSettings({ enableDailyReport: v })}
                            color={colors.accent}
                        />

                        <View style={styles.divider} />

                        <Text style={styles.sectionTitle}>디스플레이 설정</Text>

                        <DeviceToggle
                            icon="moon"
                            label="다크 모드"
                            description="어두운 테마 사용"
                            value={settings.darkMode}
                            onToggle={(v) => updateSettings({ darkMode: v })}
                            color="#8b5cf6"
                        />

                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Ionicons name="refresh" size={20} color={colors.primary} />
                                <View style={styles.settingText}>
                                    <Text style={styles.settingLabel}>데이터 갱신 주기</Text>
                                    <Text style={styles.settingDesc}>{settings.refreshInterval}초마다 갱신</Text>
                                </View>
                            </View>
                            <View style={styles.thresholdInput}>
                                <TouchableOpacity
                                    style={styles.thresholdButtonSmall}
                                    onPress={() => updateSettings({
                                        refreshInterval: Math.max(10, settings.refreshInterval - 10)
                                    })}
                                >
                                    <Ionicons name="remove" size={16} color={colors.text.main} />
                                </TouchableOpacity>
                                <Text style={styles.thresholdValueSmall}>{settings.refreshInterval}s</Text>
                                <TouchableOpacity
                                    style={styles.thresholdButtonSmall}
                                    onPress={() => updateSettings({
                                        refreshInterval: Math.min(120, settings.refreshInterval + 10)
                                    })}
                                >
                                    <Ionicons name="add" size={16} color={colors.text.main} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}

                {/* 5년 독립 대비 섹션 */}
                {activeSection === 'independence' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>5년 독립 대비</Text>
                        <Text style={styles.sectionDescription}>
                            남원시 양식장 입주자는 5년 후 독립을 위한 나만의 데이터가 필요합니다.
                        </Text>

                        <View style={styles.automationCard}>
                            <View style={styles.automationHeader}>
                                <View style={[styles.automationIcon, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
                                    <Ionicons name="document-text" size={24} color="#6366F1" />
                                </View>
                                <View style={styles.automationInfo}>
                                    <Text style={styles.automationTitle}>양식 표준 매뉴얼</Text>
                                    <Text style={styles.automationDesc}>
                                        1년간 최적 성장 데이터 기반
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.thresholdRow}>
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>수온</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>25°C</Text>
                                    </View>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>pH</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>7.2</Text>
                                    </View>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>DO</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>6.5</Text>
                                    </View>
                                    <View style={{ backgroundColor: colors.surface.lighter, padding: 8, borderRadius: 8 }}>
                                        <Text style={{ color: colors.text.muted, fontSize: 10 }}>FCR</Text>
                                        <Text style={{ color: colors.text.main, fontWeight: 'bold' }}>2.4</Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: '#6366F1',
                                paddingVertical: spacing.lg,
                                borderRadius: borderRadius.xl,
                                gap: spacing.md,
                                marginTop: spacing.md,
                            }}
                            onPress={() => {
                                Alert.alert(
                                    '📄 문서 생성 중...',
                                    '지난 1년간의 양식 데이터를 분석하고 있습니다.',
                                    [{
                                        text: '확인', onPress: () => {
                                            setTimeout(() => {
                                                Alert.alert(
                                                    '✅ 문서 생성 완료!',
                                                    "지난 1년간의 최적 성장 데이터를 기반으로\n'2026년형 표준 사육 매뉴얼.pdf'\n를 생성했습니다.\n\n포함 내용:\n• 최적 수온: 25°C\n• 최적 pH: 7.2\n• 최적 DO: 6.5 mg/L\n• 권장 급이량: 체중의 3%\n• FCR 목표: 2.4",
                                                    [{ text: '확인' }]
                                                );
                                            }, 1500);
                                        }
                                    }]
                                );
                            }}
                        >
                            <Ionicons name="folder-open" size={20} color="#fff" />
                            <Text style={{ color: '#fff', fontSize: fontSize.md, fontWeight: 'bold' }}>
                                📂 나만의 양식 표준 내보내기
                            </Text>
                        </TouchableOpacity>

                        <View style={[styles.automationCard, { marginTop: spacing.lg }]}>
                            <Text style={[styles.automationTitle, { marginBottom: spacing.sm }]}>📊 데이터 누적 현황</Text>
                            <View style={{ gap: 8 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                    <Text style={styles.automationDesc}>수집기간</Text>
                                    <Text style={{ color: colors.text.main }}>2025.03 ~ 현재</Text>
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                    <Text style={styles.automationDesc}>총 데이터 포인트</Text>
                                    <Text style={{ color: colors.text.main }}>128,450건</Text>
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                    <Text style={styles.automationDesc}>성장 레코드</Text>
                                    <Text style={{ color: colors.accent }}>2배치 완료</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                )}

                {/* 로그 섹션 */}
                {activeSection === 'logs' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>기기 작동 로그</Text>
                        <Text style={styles.sectionDescription}>
                            최근 50개 기록
                        </Text>

                        {deviceLogs.length === 0 ? (
                            <View style={styles.emptyLogs}>
                                <Ionicons name="document-text-outline" size={48} color={colors.text.muted} />
                                <Text style={styles.emptyLogsText}>아직 기록이 없습니다</Text>
                            </View>
                        ) : (
                            deviceLogs.map((log) => (
                                <View key={log.id} style={styles.logItem}>
                                    <View style={[
                                        styles.logIcon,
                                        log.action === ('emergency' as any) && styles.logIconEmergency,
                                        log.action === 'on' && styles.logIconOn,
                                        log.action === 'off' && styles.logIconOff,
                                    ]}>
                                        <Ionicons
                                            name={
                                                log.action === ('emergency' as any) ? 'warning' :
                                                    log.action === 'on' ? 'power' : 'power-outline'
                                            }
                                            size={16}
                                            color={
                                                log.action === ('emergency' as any) ? colors.danger :
                                                    log.action === 'on' ? colors.accent : colors.text.muted
                                            }
                                        />
                                    </View>
                                    <View style={styles.logContent}>
                                        <Text style={styles.logMessage}>{log.message}</Text>
                                        <Text style={styles.logTime}>
                                            {log.timestamp.toLocaleTimeString('ko-KR', {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </Text>
                                    </View>
                                </View>
                            ))
                        )}
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            <BusinessEditModal
                isVisible={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
            />
        </View>
    );
};

// 기기 토글 컴포넌트
interface DeviceToggleProps {
    icon: string;
    label: string;
    description: string;
    value: boolean;
    onToggle: (value: boolean) => void;
    color: string;
}

const DeviceToggle: React.FC<DeviceToggleProps> = ({
    icon, label, description, value, onToggle, color
}) => (
    <View style={styles.deviceToggle}>
        <View style={[styles.deviceIcon, { backgroundColor: `${color}1A` }]}>
            <Ionicons name={icon as any} size={20} color={color} />
        </View>
        <View style={styles.deviceInfo}>
            <Text style={styles.deviceLabel}>{label}</Text>
            <Text style={styles.deviceDesc}>{description}</Text>
        </View>
        <Switch
            value={value}
            onValueChange={onToggle}
            trackColor={{ false: colors.gray[700], true: color }}
            thumbColor={'#ffffff'}
            ios_backgroundColor={colors.gray[700]}
        />
    </View>
);

// CountUp Animation Component (Internal)
const CountUp = ({ end, duration = 2000, suffix = '', decimals = 0, style }: any) => {
    const [value, setValue] = useState(0);

    useEffect(() => {
        const target = Number(end) || 0;
        let start = 0;
        const increment = target / (duration / 16); // 60fps
        const timer = setInterval(() => {
            start += increment;
            if (start >= target) {
                setValue(target);
                clearInterval(timer);
            } else {
                setValue(start);
            }
        }, 16);
        return () => clearInterval(timer);
    }, [end, duration]);

    return (
        <Text style={style}>
            {value.toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}{suffix}
        </Text>
    );
};

// 빠른 액션 버튼 컴포넌트
interface ActionButtonProps {
    icon: string;
    label: string;
    color: string;
    onPress?: () => void;
    isPrimary?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({
    icon, label, color, onPress, isPrimary
}) => (
    <TouchableOpacity
        style={[
            styles.actionButton,
            isPrimary && styles.actionButtonPrimary,
            isPrimary && { borderColor: color }
        ]}
        onPress={onPress}
        activeOpacity={0.8}
    >
        <View style={[styles.actionIconContainer, { backgroundColor: `${color}1A` }]}>
            <Ionicons name={icon as any} size={20} color={color} />
        </View>
        <Text style={[
            styles.actionLabel,
            isPrimary && { color: colors.text.main }
        ]}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.surface.dark,
    },
    header: {
        paddingHorizontal: spacing.xl,
        paddingTop: 60,
        paddingBottom: spacing.lg,
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize['2xl'],
        fontWeight: 'bold',
    },
    headerSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 4,
    },
    sectionTabs: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    sectionTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        gap: spacing.xs,
    },
    sectionTabActive: {
        backgroundColor: `${colors.primary}1A`,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    sectionTabText: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        fontWeight: '500',
    },
    sectionTabTextActive: {
        color: colors.primary,
    },
    content: {
        flex: 1,
        paddingHorizontal: spacing.lg,
    },
    section: {
        marginBottom: spacing.xl,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginBottom: spacing.xs,
    },
    sectionDescription: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.lg,
    },
    emergencyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.danger,
        paddingVertical: spacing.lg,
        borderRadius: borderRadius.xl,
        gap: spacing.md,
        marginBottom: spacing.xl,
    },
    emergencyButtonText: {
        color: '#FEF2F2',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    deviceToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface.card,
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.md,
    },
    deviceIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    deviceInfo: {
        flex: 1,
    },
    deviceLabel: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: '600',
    },
    deviceDesc: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    automationCard: {
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
    },
    automationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    automationIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    automationInfo: {
        flex: 1,
    },
    automationTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: '600',
    },
    automationDesc: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    thresholdRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.gray[700],
    },
    thresholdLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    thresholdInput: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    thresholdButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.surface.lighter,
        justifyContent: 'center',
        alignItems: 'center',
    },
    thresholdButtonSmall: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.surface.lighter,
        justifyContent: 'center',
        alignItems: 'center',
    },
    thresholdValue: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        minWidth: 40,
        textAlign: 'center',
    },
    thresholdValueSmall: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
        minWidth: 36,
        textAlign: 'center',
    },
    feedingTimes: {
        backgroundColor: colors.surface.card,
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        marginTop: spacing.md,
    },
    feedingTimesLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.sm,
    },
    feedingTimesList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    feedingTimeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.primary}1A`,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        gap: spacing.xs,
    },
    feedingTimeText: {
        color: colors.primary,
        fontSize: fontSize.sm,
        fontWeight: '500',
    },
    divider: {
        height: 1,
        backgroundColor: colors.gray[700],
        marginVertical: spacing.xl,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface.card,
        padding: spacing.lg,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.md,
    },
    settingInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    settingText: {

    },
    settingLabel: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: '500',
    },
    settingDesc: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },
    emptyLogs: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    emptyLogsText: {
        color: colors.text.muted,
        marginTop: spacing.md,
    },
    logItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
    },
    logIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.surface.lighter,
        marginRight: spacing.md,
    },
    logIconEmergency: {
        backgroundColor: `${colors.danger}1A`,
    },
    logIconOn: {
        backgroundColor: `${colors.accent}1A`,
    },
    logIconOff: {
        backgroundColor: colors.surface.lighter,
    },
    logContent: {
        flex: 1,
    },
    logMessage: {
        color: colors.text.main,
        fontSize: fontSize.sm,
    },
    logTime: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginTop: 2,
    },

    // Action Grid Styles
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
    },
    actionButton: {
        width: '47%', // 2 columns
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    actionButtonPrimary: {
        backgroundColor: `${colors.accent}05`, // Very subtle tint
    },
    actionIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        fontWeight: '600',
    },

    // Biz Dashboard Styles
    bizHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
        paddingHorizontal: spacing.sm,
    },
    bizTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    bizTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    bizGrid: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    bizCard: {
        flex: 1,
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        justifyContent: 'space-between',
        minHeight: 120, // ensure height match
    },
    bizLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginBottom: spacing.xs,
    },
    bizValue: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    bizValueHighlight: {
        color: colors.primary, // Money color
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    bizBadgeSafe: {
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
        alignSelf: 'flex-start',
        marginTop: spacing.sm,
    },
    bizBadgeTextSafe: {
        color: colors.accent,
        fontSize: 10,
        fontWeight: 'bold',
    },
    fcrRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    bizProgressBg: {
        height: 6,
        backgroundColor: colors.surface.lighter,
        borderRadius: 3,
        marginBottom: spacing.md,
        overflow: 'hidden',
    },
    bizProgressFill: {
        height: '100%',
        backgroundColor: colors.primary,
        borderRadius: 3,
    },
    bizStatusText: {
        color: colors.text.muted,
        fontSize: 10,
        marginTop: spacing.xs,
    },
});

export default SettingsScreen;
 
` 
 
## File: src/components/AlertListModal.tsx 
`	ypescript 
` 
import React from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';

export interface AlertItem {
    id: string;
    tankId?: string;
    tankName: string;
    type: 'critical' | 'warning';
    title: string;
    message: string;
    onResolve?: () => void;
}

interface AlertListModalProps {
    visible: boolean;
    onClose: () => void;
    alerts: AlertItem[];
}

const AlertListModal: React.FC<AlertListModalProps> = ({ visible, onClose, alerts }) => {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerTitleRow}>
                            <View style={styles.warningIcon}>
                                <Ionicons name="warning" size={24} color="#FEF2F2" />
                            </View>
                            <View>
                                <Text style={styles.headerTitle}>현재 발생한 경고</Text>
                                <Text style={styles.headerSubtitle}>총 {alerts.length}건의 조치가 필요합니다</Text>
                            </View>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text.main} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                        {alerts.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="checkmark-circle" size={48} color={colors.accent} />
                                <Text style={styles.emptyStateText}>모든 수조가 안전합니다</Text>
                            </View>
                        ) : (
                            alerts.map((alert) => (
                                <View key={alert.id} style={styles.alertItem}>
                                    <View style={[
                                        styles.alertIcon,
                                        alert.type === 'critical' ? styles.iconCritical : styles.iconWarning
                                    ]}>
                                        <Ionicons
                                            name={alert.type === 'critical' ? "alert-circle" : "warning"}
                                            size={24}
                                            color={alert.type === 'critical' ? colors.danger : colors.warning}
                                        />
                                    </View>
                                    <View style={styles.alertContent}>
                                        <View style={styles.alertTopRow}>
                                            <Text style={[
                                                styles.tankName,
                                                alert.type === 'critical' ? { color: colors.danger } : { color: colors.warning }
                                            ]}>
                                                {alert.tankName}
                                            </Text>
                                            <View style={[
                                                styles.badge,
                                                alert.type === 'critical' ? styles.badgeCritical : styles.badgeWarning
                                            ]}>
                                                <Text style={[
                                                    styles.badgeText,
                                                    alert.type === 'critical' ? styles.badgeTextCritical : styles.badgeTextWarning
                                                ]}>
                                                    {alert.type === 'critical' ? '위험' : '주의'}
                                                </Text>
                                            </View>
                                        </View>
                                        <Text style={styles.alertTitle}>{alert.title}</Text>
                                        <Text style={styles.alertMessage}>{alert.message}</Text>

                                        {alert.onResolve && (
                                            <TouchableOpacity
                                                style={styles.resolveButton}
                                                onPress={() => {
                                                    Alert.alert(
                                                        '조치 확인',
                                                        '해당 경고에 대한 조치를 완료하시겠습니까?',
                                                        [
                                                            { text: '취소', style: 'cancel' },
                                                            { text: '완료', onPress: alert.onResolve }
                                                        ]
                                                    );
                                                }}
                                            >
                                                <Text style={styles.resolveButtonText}>조치 완료</Text>
                                                <Ionicons name="checkmark" size={16} color="#fff" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            ))
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        height: '80%',
        padding: spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
        paddingBottom: spacing.lg,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    warningIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.danger,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    headerSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    closeButton: {
        padding: 4,
    },
    scrollView: {
        flex: 1,
    },
    alertItem: {
        flexDirection: 'row',
        backgroundColor: colors.surface.dark,
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
        borderWidth: 1,
        borderColor: '#374151',
    },
    alertIcon: {
        marginRight: spacing.md,
        paddingTop: 4,
    },
    iconCritical: {
        opacity: 0.9,
    },
    iconWarning: {
        opacity: 0.9,
    },
    alertContent: {
        flex: 1,
    },
    alertTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    tankName: {
        fontSize: fontSize.sm,
        fontWeight: 'bold',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    badgeCritical: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
    },
    badgeWarning: {
        backgroundColor: 'rgba(245, 158, 11, 0.2)',
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    badgeTextCritical: {
        color: colors.danger,
    },
    badgeTextWarning: {
        color: colors.warning,
    },
    alertTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    alertMessage: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        lineHeight: 20,
        marginBottom: spacing.md,
    },
    resolveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface.lighter,
        paddingVertical: 8,
        borderRadius: borderRadius.md,
        gap: 6,
    },
    resolveButtonText: {
        color: '#fff',
        fontSize: fontSize.sm,
        fontWeight: '600',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: spacing.lg,
    },
    emptyStateText: {
        color: colors.text.muted,
        fontSize: fontSize.md,
    },
});

export default AlertListModal;
 

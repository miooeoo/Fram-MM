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
import { api } from '../services/api';
import EmergencyModal from '../components/EmergencyModal';
import ConnectionStatus from '../components/ConnectionStatus';
import { useDevices } from '../context/DeviceContext';
import SaltDosingModal from '../components/SaltDosingModal';
import DOPredictionChart from '../components/DOPredictionChart';
import AlertListModal, { AlertItem } from '../components/AlertListModal';
import SubscriptionGuard from '../components/SubscriptionGuard';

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

    // [NEW] Real Data State
    const [tanks, setTanks] = useState<TankData[]>(MOCK_TANKS);

    useEffect(() => {
        const fetchTanks = async () => {
            try {
                const { tanks: data } = await api.tanks.getAll();
                if (data && data.length > 0) {
                    setTanks(data);
                }
            } catch (error) {
                console.error('Failed to fetch tanks:', error);
            }
        };

        fetchTanks();

        // Refresh every 30s as a simple "Realtime" fallback
        const interval = setInterval(fetchTanks, 30000);
        return () => clearInterval(interval);
    }, []);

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
        return tanks.map(tank => {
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
    }, [farmConditions.tank3Status, resolvedAlerts, tanks]);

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
                    <SubscriptionGuard lockMessage="BFT 특화 기능은 프리미엄 구독자만 이용하실 수 있습니다.\n물오름팜의 강력한 AI를 활용해보세요!">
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
                    </SubscriptionGuard>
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

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions, Alert } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, borderRadius, spacing, fontSize } from '../theme';
import { useMockLogic } from '../hooks/useMockLogic';
import { NAMWON_TARGETS } from '../constants/MockData';
import MolassesDosingModal from '../components/bft/MolassesDosingModal';

const { width } = Dimensions.get('window');

const DemoSimulationScreen: React.FC = () => {
    const navigation = useNavigation();
    const { tanks, isEmergency, emergencyType, triggerEmergency, resolveEmergency } = useMockLogic();

    // 암모니아 관련 상태
    const [ammonia, setAmmonia] = useState(0.3);
    const [turbidity, setTurbidity] = useState(45);
    const [showMolassesModal, setShowMolassesModal] = useState(false);
    const [ammoniaAlert, setAmmoniaAlert] = useState(false);

    // 점멸 애니메이션 값
    const warningOpacity = useRef(new Animated.Value(0)).current;

    // 긴급 상황 시 붉은색 점멸 효과 실행
    useEffect(() => {
        if (isEmergency || ammoniaAlert) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(warningOpacity, {
                        toValue: 0.5,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                    Animated.timing(warningOpacity, {
                        toValue: 0,
                        duration: 500,
                        useNativeDriver: true,
                    })
                ])
            ).start();
        } else {
            warningOpacity.setValue(0); // 정지 및 초기화
        }
    }, [isEmergency, ammoniaAlert]);

    // 암모니아 급증 시뮬레이션
    const triggerAmmoniaAlert = () => {
        setAmmonia(1.2);
        setAmmoniaAlert(true);
        Alert.alert(
            '⚠️ 암모니아 경고',
            'TAN 농도가 1.2 ppm으로 급증했습니다!\n\nBFT에서는 환수 대신 당밀을 투입하여 C/N 비율을 조정합니다.',
            [{ text: '확인' }]
        );
    };

    // 당밀 투입 완료 처리
    const handleMolassesComplete = (newAmmonia: number, newTurbidity: number) => {
        setAmmonia(newAmmonia);
        setTurbidity(newTurbidity);
        setAmmoniaAlert(false);
    };

    return (
        <View style={styles.container}>
            {/* 긴급 상황 시 배경 붉은 점멸 오버레이 */}
            <Animated.View style={[styles.warningOverlay, { opacity: warningOpacity }]} pointerEvents="none" />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>남원 BFT 양식장 모니터링</Text>
                <View style={styles.liveIndicator}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>LIVE</Text>
                </View>
            </View>

            <ScrollView style={styles.content}>
                {/* 상단 타겟 지표 요약 */}
                <View style={styles.summaryGrid}>
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryLabel}>목표 생존율</Text>
                        <Text style={styles.summaryValue}>{NAMWON_TARGETS.survivalRate}%</Text>
                        <Text style={styles.summarySub}>현재 예상: 82%</Text>
                    </View>
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryLabel}>마리당 원가</Text>
                        <Text style={styles.summaryValue}>₩{NAMWON_TARGETS.productionCost.toLocaleString()}</Text>
                        <Text style={styles.summarySub}>절감액: ₩450</Text>
                    </View>
                </View>

                {/* BFT 수질 모니터링 카드 */}
                <View style={[styles.bftCard, ammoniaAlert && styles.bftCardAlert]}>
                    <View style={styles.bftHeader}>
                        <MaterialCommunityIcons name="bacteria" size={20} color="#FCD34D" />
                        <Text style={styles.bftTitle}>BFT 수질 모니터링</Text>
                        <View style={styles.bftBadge}>
                            <Text style={styles.bftBadgeText}>Biofloc</Text>
                        </View>
                    </View>

                    <View style={styles.bftMetrics}>
                        <View style={[styles.bftMetricItem, ammonia > 0.5 && styles.bftMetricDanger]}>
                            <Text style={styles.bftMetricLabel}>암모니아 (TAN)</Text>
                            <Text style={[
                                styles.bftMetricValue,
                                ammonia > 0.5 && { color: colors.danger }
                            ]}>{ammonia.toFixed(2)}</Text>
                            <Text style={styles.bftMetricUnit}>ppm</Text>
                        </View>
                        <View style={styles.bftMetricItem}>
                            <Text style={styles.bftMetricLabel}>탁도</Text>
                            <Text style={styles.bftMetricValue}>{turbidity.toFixed(0)}</Text>
                            <Text style={styles.bftMetricUnit}>NTU</Text>
                        </View>
                        <View style={styles.bftMetricItem}>
                            <Text style={styles.bftMetricLabel}>C/N 비율</Text>
                            <Text style={styles.bftMetricValue}>15:1</Text>
                            <Text style={styles.bftMetricUnit}>목표</Text>
                        </View>
                    </View>

                    {/* 암모니아 경고 시 액션 버튼 */}
                    {ammoniaAlert && (
                        <View style={styles.alertActions}>
                            <Text style={styles.alertText}>⚠️ 암모니아 농도 위험 수준!</Text>
                            <View style={styles.alertButtonRow}>
                                <TouchableOpacity
                                    style={styles.waterChangeButton}
                                    onPress={() => Alert.alert('환수', 'BFT에서는 환수보다 당밀 투입을 권장합니다.')}
                                >
                                    <Ionicons name="water" size={18} color="#fff" />
                                    <Text style={styles.waterChangeText}>환수</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.molassesButton}
                                    onPress={() => setShowMolassesModal(true)}
                                >
                                    <MaterialCommunityIcons name="beaker-plus" size={18} color="#fff" />
                                    <Text style={styles.molassesText}>당밀 투입</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>

                {/* 시뮬레이션 컨트롤 패널 (데모용) */}
                <View style={styles.controlPanel}>
                    <Text style={styles.sectionTitle}>[DEMO] 상황 시뮬레이션</Text>
                    <View style={styles.buttonRow}>
                        <TouchableOpacity
                            style={[styles.simButton, { backgroundColor: colors.danger }]}
                            onPress={() => triggerEmergency('do_drop')}
                        >
                            <Text style={styles.buttonText}>용존산소 급락</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.simButton, { backgroundColor: '#D97706' }]}
                            onPress={triggerAmmoniaAlert}
                        >
                            <Text style={styles.buttonText}>암모니아 급증</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.simButton, { backgroundColor: colors.accent }]}
                            onPress={() => {
                                resolveEmergency();
                                setAmmoniaAlert(false);
                                setAmmonia(0.3);
                            }}
                        >
                            <Text style={styles.buttonText}>정상 복구</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 수조 상태 그리드 */}
                <Text style={styles.sectionTitle}>수조별 실시간 현황</Text>
                {tanks.map((tank) => (
                    <View key={tank.id} style={[
                        styles.tankCard,
                        tank.status === 'critical' && styles.tankCardCritical,
                        tank.status === 'warning' && styles.tankCardWarning
                    ]}>
                        <View style={styles.tankHeader}>
                            <Text style={styles.tankName}>{tank.name}</Text>
                            <View style={[
                                styles.statusBadge,
                                { backgroundColor: tank.status === 'normal' ? colors.accent : tank.status === 'warning' ? colors.warning : colors.danger }
                            ]}>
                                <Text style={styles.statusText}>
                                    {tank.status === 'normal' ? '정상' : tank.status === 'warning' ? '주의' : '위험'}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.metricsRow}>
                            <View style={styles.metricItem}>
                                <Ionicons name="water" size={16} color="#aaa" />
                                <Text style={styles.metricLabel}>DO (mg/L)</Text>
                                <Text style={[
                                    styles.metricValue,
                                    tank.do < 4.0 && { color: colors.danger, fontWeight: 'bold' }
                                ]}>{tank.do.toFixed(2)}</Text>
                            </View>
                            <View style={styles.metricItem}>
                                <Ionicons name="flask" size={16} color="#aaa" />
                                <Text style={styles.metricLabel}>pH</Text>
                                <Text style={[
                                    styles.metricValue,
                                    (tank.ph < 6.5 || tank.ph > 8.5) && { color: colors.warning, fontWeight: 'bold' }
                                ]}>{tank.ph.toFixed(2)}</Text>
                            </View>
                            <View style={styles.metricItem}>
                                <Ionicons name="thermometer" size={16} color="#aaa" />
                                <Text style={styles.metricLabel}>수온 (°C)</Text>
                                <Text style={styles.metricValue}>{tank.temp.toFixed(1)}</Text>
                            </View>
                        </View>
                    </View>
                ))}

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* 당밀 투입 모달 */}
            <MolassesDosingModal
                isOpen={showMolassesModal}
                onClose={() => setShowMolassesModal(false)}
                currentAmmonia={ammonia}
                currentTurbidity={turbidity}
                onDosingComplete={handleMolassesComplete}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A', // Dark Mode Background
    },
    warningOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'red',
        zIndex: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#334155',
    },
    backButton: {
        marginRight: 16,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        flex: 1,
    },
    liveIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.5)',
    },
    liveDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#EF4444',
        marginRight: 6,
    },
    liveText: {
        color: '#EF4444',
        fontSize: 10,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        padding: 20,
    },
    sectionTitle: {
        color: '#94A3B8',
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
        marginTop: 24,
        textTransform: 'uppercase',
    },
    summaryGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    summaryCard: {
        flex: 1,
        backgroundColor: '#1E293B',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#334155',
    },
    summaryLabel: {
        color: '#94A3B8',
        fontSize: 12,
        marginBottom: 4,
    },
    summaryValue: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    summarySub: {
        color: '#22C55E',
        fontSize: 12,
        fontWeight: '500',
    },
    // BFT 카드 스타일
    bftCard: {
        backgroundColor: '#1E293B',
        borderRadius: 12,
        padding: 16,
        marginTop: 20,
        borderWidth: 1,
        borderColor: '#FCD34D',
    },
    bftCardAlert: {
        borderColor: colors.danger,
        borderWidth: 2,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    bftHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        gap: 8,
    },
    bftTitle: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1,
    },
    bftBadge: {
        backgroundColor: 'rgba(252, 211, 77, 0.2)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    bftBadgeText: {
        color: '#FCD34D',
        fontSize: 10,
        fontWeight: 'bold',
    },
    bftMetrics: {
        flexDirection: 'row',
        gap: 12,
    },
    bftMetricItem: {
        flex: 1,
        backgroundColor: '#0F172A',
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    bftMetricDanger: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        borderWidth: 1,
        borderColor: colors.danger,
    },
    bftMetricLabel: {
        color: '#94A3B8',
        fontSize: 10,
        marginBottom: 4,
    },
    bftMetricValue: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    bftMetricUnit: {
        color: '#64748B',
        fontSize: 10,
        marginTop: 2,
    },
    alertActions: {
        marginTop: 16,
        padding: 12,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderRadius: 8,
    },
    alertText: {
        color: colors.danger,
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 12,
        textAlign: 'center',
    },
    alertButtonRow: {
        flexDirection: 'row',
        gap: 12,
    },
    waterChangeButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#64748B',
        borderRadius: 8,
        padding: 12,
        gap: 6,
    },
    waterChangeText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    molassesButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#D97706',
        borderRadius: 8,
        padding: 12,
        gap: 6,
    },
    molassesText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    controlPanel: {
        backgroundColor: '#1E293B',
        padding: 16,
        borderRadius: 12,
        marginTop: 20,
        borderWidth: 1,
        borderColor: '#475569',
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 8,
    },
    simButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 11,
    },
    tankCard: {
        backgroundColor: '#1E293B',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#334155',
    },
    tankCardCritical: {
        borderColor: '#EF4444',
        borderWidth: 2,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    tankCardWarning: {
        borderColor: '#FBBF24',
        borderWidth: 1,
    },
    tankHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    tankName: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    statusText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    metricsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    metricItem: {
        alignItems: 'center',
        flex: 1,
    },
    metricLabel: {
        color: '#94A3B8',
        fontSize: 12,
        marginBottom: 4,
    },
    metricValue: {
        color: '#F8FAFC',
        fontSize: 18,
        fontWeight: '600',
        fontVariant: ['tabular-nums'], // 숫자 너비 고정
    },
});

export default DemoSimulationScreen;


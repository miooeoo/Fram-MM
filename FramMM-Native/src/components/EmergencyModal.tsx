import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    StyleSheet,
    Animated,
    Dimensions,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { useDevices } from '../context/DeviceContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface EmergencyModalProps {
    isOpen: boolean;
    onClose: () => void;
    onResolve: () => void;
}

/**
 * 비상 경보 모달 - FBM (Fogg Behavior Model) 기반 리팩토링
 * 
 * 핵심 원칙:
 * - Ability: 위기 상황에서 최소한의 인지 부하 (단일 주요 액션)
 * - Trigger: 풀스크린 빨간 오버레이로 즉각적 경각심 유발
 * - Motivation: "산소 공급기 가동" 버튼을 지배적으로 배치
 */
const EmergencyModal: React.FC<EmergencyModalProps> = ({
    isOpen,
    onClose,
    onResolve,
}) => {
    // 기기 제어 Context
    const { activateOxygenPump } = useDevices();

    // 펄스 애니메이션
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const overlayAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isOpen) {
            // 오버레이 페이드 인
            Animated.timing(overlayAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();

            // 버튼 펄스 애니메이션
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.02,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulse.start();

            return () => pulse.stop();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <Modal
            visible={isOpen}
            transparent
            animationType="none"
            onRequestClose={onClose}
        >
            {/* 풀스크린 빨간 오버레이 - Spark Trigger */}
            <Animated.View
                style={[
                    styles.dangerOverlay,
                    { opacity: overlayAnim }
                ]}
            />

            <View style={styles.container}>
                {/* 상단: 경보 정보 (40%) */}
                <View style={styles.infoSection}>
                    {/* 닫기 버튼 */}
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={onClose}
                        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                    >
                        <Ionicons name="close" size={24} color="rgba(255,255,255,0.6)" />
                    </TouchableOpacity>

                    {/* 경고 아이콘 */}
                    <View style={styles.iconContainer}>
                        <View style={styles.iconPulseOuter} />
                        <View style={styles.iconPulseInner} />
                        <View style={styles.iconCircle}>
                            <Ionicons name="warning" size={56} color="#FEF2F2" />
                        </View>
                    </View>

                    {/* 경보 텍스트 */}
                    <Text style={styles.alertTitle}>긴급 경보</Text>
                    <Text style={styles.alertMessage}>3번 수조 용존산소량 급락!</Text>

                    {/* 데이터 카드 */}
                    <View style={styles.dataCard}>
                        <View style={styles.dataMain}>
                            <Text style={styles.dataLabel}>현재 수치</Text>
                            <View style={styles.dataValueRow}>
                                <Text style={styles.dataValue}>3.2</Text>
                                <Text style={styles.dataUnit}>mg/L</Text>
                            </View>
                        </View>
                        <View style={styles.dataDivider} />
                        <View style={styles.dataTrend}>
                            <View style={styles.trendBadge}>
                                <Ionicons name="arrow-down" size={16} color="#FEF2F2" />
                                <Text style={styles.trendValue}>-0.4</Text>
                            </View>
                            <Text style={styles.targetText}>목표: {'>'} 6.0 mg/L</Text>
                        </View>
                    </View>
                </View>

                {/* 하단: 주요 액션 (60%) - Dominant Action */}
                <View style={styles.actionSection}>
                    {/* 메인 액션 버튼 - 50% 이상 차지 */}
                    <Animated.View
                        style={[
                            styles.mainActionContainer,
                            { transform: [{ scale: pulseAnim }] }
                        ]}
                    >
                        <TouchableOpacity
                            style={styles.mainActionButton}
                            onPress={() => {
                                // 실제 산소 공급기 가동
                                activateOxygenPump('3'); // 3번 수조
                                Alert.alert(
                                    '산소 공급기 가동',
                                    '3번 수조 산소 공급기가 가동되었습니다.\n용존산소 회복까지 약 15분 소요 예상',
                                    [{ text: '확인', onPress: onResolve }]
                                );
                            }}
                            activeOpacity={0.9}
                        >
                            <View style={styles.mainActionIcon}>
                                <Ionicons name="aperture" size={48} color="#FEF2F2" />
                            </View>
                            <Text style={styles.mainActionText}>산소 공급기 가동</Text>
                            <Text style={styles.mainActionSubtext}>즉시 실행하려면 터치하세요</Text>
                        </TouchableOpacity>
                    </Animated.View>

                    {/* 보조 액션 - 최소화된 텍스트 링크 */}
                    <View style={styles.secondaryActions}>
                        <TouchableOpacity style={styles.ghostButton}>
                            <Ionicons name="call-outline" size={18} color="rgba(255,255,255,0.5)" />
                            <Text style={styles.ghostButtonText}>담당자 호출</Text>
                        </TouchableOpacity>

                        <View style={styles.actionDivider} />

                        <TouchableOpacity style={styles.ghostButton}>
                            <Ionicons name="time-outline" size={18} color="rgba(255,255,255,0.5)" />
                            <Text style={styles.ghostButtonText}>5분 후 알림</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    // 풀스크린 빨간 오버레이 - Spark Trigger
    dangerOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(220, 38, 38, 0.85)', // Red-600 with high opacity
    },
    container: {
        flex: 1,
        justifyContent: 'space-between',
    },

    // 상단 정보 섹션 (40%)
    infoSection: {
        flex: 0.4,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingTop: 60,
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconContainer: {
        position: 'relative',
        marginBottom: spacing.lg,
    },
    iconPulseOuter: {
        position: 'absolute',
        top: -20,
        left: -20,
        right: -20,
        bottom: -20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 100,
    },
    iconPulseInner: {
        position: 'absolute',
        top: -10,
        left: -10,
        right: -10,
        bottom: -10,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: 100,
    },
    iconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    alertTitle: {
        color: '#FEF2F2',
        fontSize: 32,
        fontWeight: 'bold',
        letterSpacing: 4,
        textTransform: 'uppercase',
        marginBottom: spacing.sm,
    },
    alertMessage: {
        color: 'rgba(255, 255, 255, 0.9)',
        fontSize: fontSize.xl,
        textAlign: 'center',
        marginBottom: spacing.xl,
    },
    dataCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        borderRadius: borderRadius.xl,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xl,
    },
    dataMain: {
        alignItems: 'center',
    },
    dataLabel: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: fontSize.xs,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    dataValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    dataValue: {
        color: '#FEF2F2',
        fontSize: 48,
        fontWeight: 'bold',
    },
    dataUnit: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: fontSize.lg,
        marginLeft: 4,
    },
    dataDivider: {
        width: 1,
        height: 60,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        marginHorizontal: spacing.xl,
    },
    dataTrend: {
        alignItems: 'center',
    },
    trendBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        marginBottom: spacing.sm,
    },
    trendValue: {
        color: '#FEF2F2',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    targetText: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: fontSize.sm,
    },

    // 하단 액션 섹션 (60%) - Dominant Action
    actionSection: {
        flex: 0.6,
        justifyContent: 'flex-end',
        paddingBottom: 40,
    },
    mainActionContainer: {
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.xl,
    },
    mainActionButton: {
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        borderRadius: borderRadius.xl,
        paddingVertical: 40,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        minHeight: 180, // 최소 높이 보장
    },
    mainActionIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    mainActionText: {
        color: '#FEF2F2',
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: spacing.sm,
    },
    mainActionSubtext: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: fontSize.md,
    },

    // 보조 액션 - 최소화된 텍스트 링크
    secondaryActions: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
    },
    ghostButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
    },
    ghostButtonText: {
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: fontSize.sm,
        marginLeft: spacing.sm,
    },
    actionDivider: {
        width: 1,
        height: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        marginHorizontal: spacing.md,
    },
});

export default EmergencyModal;

/**
 * 당밀 투입 모달 (C/N Ratio 제어)
 * 
 * BFT 양식의 핵심 - 암모니아 제거를 위한 탄소원 투입 시뮬레이션
 */

import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../../theme';

interface MolassesDosingModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentAmmonia: number;
    currentTurbidity: number;
    onDosingComplete: (newAmmonia: number, newTurbidity: number) => void;
}

const MolassesDosingModal: React.FC<MolassesDosingModalProps> = ({
    isOpen,
    onClose,
    currentAmmonia,
    currentTurbidity,
    onDosingComplete,
}) => {
    const [isDosing, setIsDosing] = useState(false);
    const [ammonia, setAmmonia] = useState(currentAmmonia);
    const [turbidity, setTurbidity] = useState(currentTurbidity);
    const [showSuccess, setShowSuccess] = useState(false);

    const ammoniaAnim = useRef(new Animated.Value(currentAmmonia)).current;
    const turbidityAnim = useRef(new Animated.Value(currentTurbidity)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isOpen) {
            setAmmonia(currentAmmonia);
            setTurbidity(currentTurbidity);
            setShowSuccess(false);
            setIsDosing(false);
            ammoniaAnim.setValue(currentAmmonia);
            turbidityAnim.setValue(currentTurbidity);
            progressAnim.setValue(0);

            // 모달 등장 애니메이션
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 50,
                friction: 7,
            }).start();
        } else {
            scaleAnim.setValue(0);
        }
    }, [isOpen, currentAmmonia, currentTurbidity]);

    // 암모니아 값 변화 리스너
    useEffect(() => {
        const id = ammoniaAnim.addListener(({ value }) => {
            setAmmonia(parseFloat(value.toFixed(2)));
        });
        return () => ammoniaAnim.removeListener(id);
    }, []);

    // 탁도 값 변화 리스너
    useEffect(() => {
        const id = turbidityAnim.addListener(({ value }) => {
            setTurbidity(parseFloat(value.toFixed(1)));
        });
        return () => turbidityAnim.removeListener(id);
    }, []);

    const handleDoseMolasses = () => {
        setIsDosing(true);

        // C/N 비율 조정 토스트
        Alert.alert(
            '🍯 당밀 투입 시작',
            'C/N 비율을 15:1로 조정합니다.\n\n탄소원 공급으로 유익균이 암모니아를 단백질로 전환합니다.',
            [{ text: '확인' }]
        );

        // 프로그레스 바 애니메이션
        Animated.timing(progressAnim, {
            toValue: 1,
            duration: 4000,
            useNativeDriver: false,
        }).start();

        // 암모니아 감소 애니메이션 (1.0 → 0.3)
        Animated.timing(ammoniaAnim, {
            toValue: 0.3,
            duration: 4000,
            useNativeDriver: false,
        }).start();

        // 탁도 상승 애니메이션 (45 → 52)
        Animated.timing(turbidityAnim, {
            toValue: currentTurbidity + 7,
            duration: 4000,
            useNativeDriver: false,
        }).start(() => {
            setIsDosing(false);
            setShowSuccess(true);
            onDosingComplete(0.3, currentTurbidity + 7);
        });
    };

    if (!isOpen) return null;

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    return (
        <Modal
            visible={isOpen}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Animated.View
                    style={[
                        styles.modal,
                        { transform: [{ scale: scaleAnim }] }
                    ]}
                >
                    {/* 헤더 */}
                    <View style={styles.header}>
                        <View style={styles.iconContainer}>
                            <MaterialCommunityIcons name="water-plus" size={28} color="#FCD34D" />
                        </View>
                        <Text style={styles.title}>BFT 탄질비 제어</Text>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.text.muted} />
                        </TouchableOpacity>
                    </View>

                    {/* 설명 카드 */}
                    <View style={styles.infoCard}>
                        <MaterialCommunityIcons name="lightbulb-outline" size={18} color="#FCD34D" />
                        <Text style={styles.infoText}>
                            BFT(Biofloc Technology)는 환수 대신{'\n'}
                            <Text style={styles.highlight}>당밀(탄소원)</Text>을 투입하여 암모니아를 제거합니다.
                        </Text>
                    </View>

                    {/* 현재 수치 표시 */}
                    <View style={styles.metricsContainer}>
                        {/* 암모니아 */}
                        <View style={[styles.metricCard, ammonia > 0.5 && styles.metricCardDanger]}>
                            <Text style={styles.metricLabel}>암모니아 (TAN)</Text>
                            <View style={styles.metricValueRow}>
                                <Text style={[
                                    styles.metricValue,
                                    ammonia > 0.5 ? styles.textDanger : styles.textSuccess
                                ]}>
                                    {ammonia}
                                </Text>
                                <Text style={styles.metricUnit}>ppm</Text>
                            </View>
                            {ammonia <= 0.5 && (
                                <View style={styles.statusBadge}>
                                    <Ionicons name="checkmark-circle" size={12} color={colors.accent} />
                                    <Text style={styles.statusText}>안전</Text>
                                </View>
                            )}
                            {ammonia > 0.5 && (
                                <View style={[styles.statusBadge, styles.statusBadgeDanger]}>
                                    <Ionicons name="warning" size={12} color={colors.danger} />
                                    <Text style={[styles.statusText, { color: colors.danger }]}>위험</Text>
                                </View>
                            )}
                        </View>

                        {/* 탁도 */}
                        <View style={styles.metricCard}>
                            <Text style={styles.metricLabel}>탁도 (Turbidity)</Text>
                            <View style={styles.metricValueRow}>
                                <Text style={styles.metricValue}>{turbidity}</Text>
                                <Text style={styles.metricUnit}>NTU</Text>
                            </View>
                            <View style={styles.statusBadge}>
                                <Ionicons name="information-circle" size={12} color={colors.text.muted} />
                                <Text style={styles.statusText}>BFT 정상범위</Text>
                            </View>
                        </View>
                    </View>

                    {/* C/N 비율 표시 */}
                    <View style={styles.ratioContainer}>
                        <Text style={styles.ratioLabel}>C/N 비율 목표</Text>
                        <View style={styles.ratioValue}>
                            <Text style={styles.ratioNumber}>15</Text>
                            <Text style={styles.ratioSeparator}>:</Text>
                            <Text style={styles.ratioNumber}>1</Text>
                        </View>
                    </View>

                    {/* 프로그레스 바 */}
                    {isDosing && (
                        <View style={styles.progressContainer}>
                            <Text style={styles.progressLabel}>당밀 투입 중...</Text>
                            <View style={styles.progressBar}>
                                <Animated.View
                                    style={[
                                        styles.progressFill,
                                        { width: progressWidth }
                                    ]}
                                />
                            </View>
                        </View>
                    )}

                    {/* 성공 메시지 */}
                    {showSuccess && (
                        <View style={styles.successCard}>
                            <Ionicons name="checkmark-circle" size={24} color={colors.accent} />
                            <View style={styles.successContent}>
                                <Text style={styles.successTitle}>C/N 비율 조정 완료!</Text>
                                <Text style={styles.successText}>
                                    암모니아가 안전 수준으로 감소했습니다.
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* 액션 버튼 */}
                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={[
                                styles.dosingButton,
                                (isDosing || showSuccess) && styles.dosingButtonDisabled
                            ]}
                            onPress={handleDoseMolasses}
                            disabled={isDosing || showSuccess}
                        >
                            <MaterialCommunityIcons
                                name="beaker-plus"
                                size={24}
                                color={isDosing || showSuccess ? 'rgba(255,255,255,0.5)' : '#fff'}
                            />
                            <Text style={[
                                styles.dosingButtonText,
                                (isDosing || showSuccess) && styles.dosingButtonTextDisabled
                            ]}>
                                {isDosing ? '투입 중...' : showSuccess ? '투입 완료' : '당밀 투입'}
                            </Text>
                        </TouchableOpacity>

                        {showSuccess && (
                            <TouchableOpacity style={styles.closeModalButton} onPress={onClose}>
                                <Text style={styles.closeModalButtonText}>확인</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    modal: {
        width: '100%',
        backgroundColor: colors.surface.card,
        borderRadius: borderRadius.xl,
        padding: spacing.xl,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(252, 211, 77, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        flex: 1,
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        marginLeft: spacing.md,
    },
    closeButton: {
        padding: spacing.sm,
    },
    infoCard: {
        flexDirection: 'row',
        backgroundColor: 'rgba(252, 211, 77, 0.1)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    infoText: {
        flex: 1,
        color: colors.text.muted,
        fontSize: fontSize.sm,
        lineHeight: 20,
    },
    highlight: {
        color: '#FCD34D',
        fontWeight: 'bold',
    },
    metricsContainer: {
        flexDirection: 'row',
        gap: spacing.md,
        marginBottom: spacing.lg,
    },
    metricCard: {
        flex: 1,
        backgroundColor: colors.surface.lighter,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    metricCardDanger: {
        borderColor: colors.danger,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    metricLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginBottom: spacing.xs,
    },
    metricValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    metricValue: {
        color: colors.text.main,
        fontSize: 28,
        fontWeight: 'bold',
    },
    metricUnit: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginLeft: 4,
    },
    textDanger: {
        color: colors.danger,
    },
    textSuccess: {
        color: colors.accent,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: spacing.sm,
    },
    statusBadgeDanger: {},
    statusText: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
    },
    ratioContainer: {
        alignItems: 'center',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
    },
    ratioLabel: {
        color: colors.text.muted,
        fontSize: fontSize.xs,
        marginBottom: spacing.xs,
    },
    ratioValue: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratioNumber: {
        color: '#6366F1',
        fontSize: 32,
        fontWeight: 'bold',
    },
    ratioSeparator: {
        color: '#6366F1',
        fontSize: 24,
        marginHorizontal: spacing.sm,
    },
    progressContainer: {
        marginBottom: spacing.lg,
    },
    progressLabel: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginBottom: spacing.xs,
    },
    progressBar: {
        height: 8,
        backgroundColor: colors.gray[700],
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#FCD34D',
        borderRadius: 4,
    },
    successCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: colors.accent,
    },
    successContent: {
        marginLeft: spacing.md,
    },
    successTitle: {
        color: colors.accent,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    successText: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 2,
    },
    actionButtons: {
        gap: spacing.md,
    },
    dosingButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#D97706',
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        gap: spacing.sm,
    },
    dosingButtonDisabled: {
        backgroundColor: colors.gray[600],
    },
    dosingButtonText: {
        color: '#fff',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    dosingButtonTextDisabled: {
        color: 'rgba(255,255,255,0.5)',
    },
    closeModalButton: {
        alignItems: 'center',
        padding: spacing.md,
    },
    closeModalButtonText: {
        color: colors.text.muted,
        fontSize: fontSize.md,
    },
});

export default MolassesDosingModal;
